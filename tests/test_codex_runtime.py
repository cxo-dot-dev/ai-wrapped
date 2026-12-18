import collections
import datetime
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from extract import collect_codex


class CodexRuntimeTests(unittest.TestCase):
    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        self.codex_dir = Path(self.home.name) / ".codex"
        self.codex_dir.mkdir()
        with sqlite3.connect(self.codex_dir / "state_5.sqlite") as conn:
            conn.execute("CREATE TABLE threads (id, created_at, tokens_used, title, cwd, source)")
        self.start = int(datetime.datetime(2026, 6, 1).timestamp())
        self.next_year = int(datetime.datetime(2027, 1, 1).timestamp())

    def collect(self):
        return collect_codex(self.home.name, 2026, collections.defaultdict(collections.Counter), collections.Counter(), [])

    def test_current_history_schema_counts_recorded_durations(self):
        with sqlite3.connect(self.codex_dir / "thread_history_1.sqlite") as conn:
            conn.execute("CREATE TABLE thread_turns (started_at, completed_at, duration_ms)")
            conn.executemany("INSERT INTO thread_turns VALUES (?, ?, ?)", [
                (self.start, self.start + 7200, 7200000),
                (None, self.start + 1800, 1800000),
                (self.start, None, None),
                (self.next_year, self.next_year + 3600, 3600000),
            ])
        result = self.collect()
        self.assertEqual(result["turns_count"], 2)
        self.assertEqual(result["runtime_hours"], 2.5)

    def test_legacy_history_schema_preserves_runtime_calculation(self):
        with sqlite3.connect(self.codex_dir / "thread_history_1.sqlite") as conn:
            conn.execute("CREATE TABLE turns (started_at, ended_at)")
            conn.executemany("INSERT INTO turns VALUES (?, ?)", [
                (self.start, self.start + 7200),
                (self.start, self.start + 1800),
                (self.next_year, self.next_year + 1800),
            ])
        result = self.collect()
        self.assertEqual(result["turns_count"], 2)
        self.assertEqual(result["runtime_hours"], 1.5)

    def test_missing_history_is_optional(self):
        result = self.collect()
        self.assertEqual(result["turns_count"], 0)
        self.assertEqual(result["runtime_hours"], 0.0)

    def test_newer_numbered_history_is_discovered_without_state(self):
        (self.codex_dir / "state_5.sqlite").unlink()
        with sqlite3.connect(self.codex_dir / "thread_history_2.sqlite") as conn:
            conn.execute("CREATE TABLE thread_turns (started_at, completed_at, duration_ms)")
            conn.execute("INSERT INTO thread_turns VALUES (?, ?, ?)", (self.start, self.start + 3600, 3600000))
        result = self.collect()
        self.assertEqual(result["turns_count"], 1)
        self.assertEqual(result["runtime_hours"], 1.0)


if __name__ == "__main__":
    unittest.main()
