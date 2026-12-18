import collections
import datetime
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from extract import build_default_visuals, collect_claude


class ClaudeDedupAndVarietyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.day = datetime.datetime(2026, 9, 14, 15, 30).astimezone()
        self.daily = collections.defaultdict(collections.Counter)
        self.hourly = collections.Counter()

    def test_multi_block_assistant_message_counted_once(self):
        projects = self.home / ".claude" / "projects" / "demo"
        projects.mkdir(parents=True)
        usage = {
            "input_tokens": 100,
            "output_tokens": 500,
            "cache_read_input_tokens": 40_000,
            "cache_creation_input_tokens": 4_000,
        }
        # Claude Code emits separate JSONL rows per content block (thinking, text, tool_use)
        # sharing the same message.id and repeating the full usage object.
        rows = [
            {
                "type": "assistant",
                "timestamp": self.day.isoformat(),
                "requestId": "req_01",
                "message": {
                    "id": "msg_01_shared",
                    "model": "claude-opus-4-6",
                    "usage": dict(usage, output_tokens=50),
                    "content": [{"type": "thinking", "thinking": "..."}],
                },
            },
            {
                "type": "assistant",
                "timestamp": self.day.isoformat(),
                "requestId": "req_01",
                "message": {
                    "id": "msg_01_shared",
                    "model": "claude-opus-4-6",
                    "usage": usage,
                    "content": [{"type": "text", "text": "Running checks."}],
                },
            },
            {
                "type": "assistant",
                "timestamp": self.day.isoformat(),
                "requestId": "req_01",
                "message": {
                    "id": "msg_01_shared",
                    "model": "claude-opus-4-6",
                    "usage": usage,
                    "content": [{"type": "tool_use", "id": "toolu_01", "name": "Bash", "input": {}}],
                },
            },
            {
                "type": "assistant",
                "timestamp": self.day.isoformat(),
                "requestId": "req_01",
                "message": {
                    "id": "msg_01_shared",
                    "model": "claude-opus-4-6",
                    "usage": usage,
                    "content": [{"type": "tool_use", "id": "toolu_02", "name": "Read", "input": {}}],
                },
            },
        ]
        with (projects / "session.jsonl").open("w") as f:
            for r in rows:
                f.write(json.dumps(r) + "\n")

        # Duplicate resumed transcript replaying toolu_01 and msg_01_shared
        with (projects / "session-copy.jsonl").open("w") as f:
            f.write(json.dumps(rows[2]) + "\n")

        res = collect_claude(str(self.home), 2026, self.daily, self.hourly, [])
        self.assertEqual(res["tokens_total"], 100 + 500 + 40_000 + 4_000)
        self.assertEqual(res["output_tokens"], 500)
        self.assertEqual(res["tool_calls"], 2)
        self.assertEqual(len(res["models"]), 1)
        self.assertEqual(res["models"][0]["messages"], 1)
        self.assertEqual(res["models"][0]["tokens"], 44_600)

    def test_distinct_users_get_distinct_visuals(self):
        h1 = {"total_tokens": 12_000_000_000, "git_commits": 420}
        h2 = {"total_tokens": 88_000_000_000, "git_commits": 2100}
        v1 = build_default_visuals("Maya Lin", h1, {"title": "THE POLITE ARCHITECT"}, 10)
        v2 = build_default_visuals("Devon Park", h2, {"title": "THE 2 A.M. DEPLOYER"}, 2)
        self.assertNotEqual(v1["hero_hat"], v2["hero_hat"])
        self.assertNotEqual(v1["sky_mood"], v2["sky_mood"])


if __name__ == "__main__":
    unittest.main()
