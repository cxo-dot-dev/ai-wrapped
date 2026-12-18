import collections
import datetime
import json
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from extract import collect_claude, collect_codex


class ActivityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.day = datetime.datetime(2026, 7, 27, 11, 0).astimezone()
        self.daily = collections.defaultdict(collections.Counter)
        self.hourly = collections.Counter()

    def test_claude_transcripts_fill_missing_history_without_tool_results(self):
        projects = self.home / ".claude" / "projects"
        projects.mkdir(parents=True)
        prompts = [
            {"type": "user", "message": {"content": "Review the change"}},
            {"type": "user", "message": {"content": [{"type": "text", "text": "Test the fix"}]}},
            {"type": "user", "message": {"content": [{"type": "tool_result", "content": "ok"}]}},
        ]
        with (projects / "session.jsonl").open("w") as f:
            for prompt in prompts:
                f.write(json.dumps(dict(prompt, timestamp=self.day.isoformat())) + "\n")
        history = self.home / ".claude" / "history.jsonl"
        history.write_text(json.dumps({"timestamp": int(self.day.timestamp() * 1000), "display": "Review the change"}) + "\n")
        result = collect_claude(str(self.home), 2026, self.daily, self.hourly, [])
        self.assertEqual(self.daily["2026-07-27"]["cl"], 2)
        self.assertEqual(self.hourly[11], 2)
        self.assertEqual(result["daily_msgs"]["2026-07-27"], 3)
        self.assertEqual(result["monthly_sessions"]["2026-07"], 1)

    def test_codex_daily_counts_include_all_thread_categories(self):
        codex = self.home / ".codex"
        codex.mkdir()
        with sqlite3.connect(codex / "state_5.sqlite") as conn:
            conn.execute("CREATE TABLE threads (id, created_at, tokens_used, title, cwd, source, model, agent_nickname)")
            conn.executemany("INSERT INTO threads VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
                (1, int(self.day.timestamp()), 100, "Review the fix", "repo", "cli", None, None),
                (2, int(self.day.timestamp()), 200, "Worker", "repo", "subagent", None, "Worker"),
                (3, int(self.day.timestamp()), 300, "Review", "repo", "guardian", None, None),
            ])
        result = collect_codex(str(self.home), 2026, self.daily, self.hourly, [])
        self.assertEqual(result["daily_counts"]["2026-07-27"], {"direct": 1, "subagents": 1, "reviews": 1, "tokens": 600})


if __name__ == "__main__":
    unittest.main()
