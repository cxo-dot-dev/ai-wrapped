import collections
import contextlib
import datetime
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from extract import collect_cursor_and_ag


class CursorTrackingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.tracking_dir = self.home / ".cursor" / "ai-tracking"
        self.daily = collections.defaultdict(collections.Counter)
        self.july_day = datetime.datetime(2026, 7, 14, 12, 0).astimezone()
        self.aug_day = datetime.datetime(2026, 8, 3, 12, 0).astimezone()
        self.prev_year = datetime.datetime(2025, 12, 20, 12, 0).astimezone()
        self.next_year = datetime.datetime(2027, 1, 5, 12, 0).astimezone()

    def _connect_db(self):
        self.tracking_dir.mkdir(parents=True, exist_ok=True)
        return contextlib.closing(sqlite3.connect(self.tracking_dir / "ai-code-tracking.db"))

    def test_current_schema_uses_commit_date_and_scored_at_fallback(self):
        git_date = self.july_day.strftime("%a %b %d %H:%M:%S %Y %z")
        iso_date = self.aug_day.isoformat()
        july_ms = int(self.july_day.timestamp() * 1000)
        aug_ms = int(self.aug_day.timestamp() * 1000)
        prev_ms = int(self.prev_year.timestamp() * 1000)
        next_ms = int(self.next_year.timestamp() * 1000)

        with self._connect_db() as conn:
            conn.execute(
                """
                CREATE TABLE scored_commits (
                    commitHash TEXT NOT NULL,
                    branchName TEXT NOT NULL,
                    scoredAt INTEGER NOT NULL,
                    commitDate TEXT,
                    PRIMARY KEY (commitHash, branchName)
                )
                """
            )
            conn.executemany(
                "INSERT INTO scored_commits (commitHash, branchName, scoredAt, commitDate) VALUES (?, ?, ?, ?)",
                [
                    # Git default date string in commitDate (preferred over scoredAt)
                    ("sha-git-date", "main", aug_ms, git_date),
                    # NULL commitDate on older rows falls back to scoredAt (epoch ms)
                    ("sha-null-date", "main", july_ms, None),
                    # ISO-8601 commitDate also supported
                    ("sha-iso-date", "main", july_ms, iso_date),
                    # Unparseable commitDate falls back to scoredAt
                    ("sha-bad-date", "main", aug_ms, "not-a-valid-date"),
                    # Out-of-year rows excluded
                    ("sha-2025", "main", prev_ms, None),
                    ("sha-2027", "main", next_ms, self.next_year.strftime("%a %b %d %H:%M:%S %Y %z")),
                ],
            )
            conn.commit()

        cursor_commits, _ = collect_cursor_and_ag(str(self.home), 2026, self.daily)
        self.assertEqual(dict(cursor_commits), {"2026-07": 2, "2026-08": 2})
        self.assertEqual(self.daily["2026-07-14"]["cu"], 2)
        self.assertEqual(self.daily["2026-08-03"]["cu"], 2)

    def test_current_schema_deduplicates_commit_hash_across_branches(self):
        git_date = self.july_day.strftime("%a %b %d %H:%M:%S %Y %z")
        july_ms = int(self.july_day.timestamp() * 1000)
        aug_ms = int(self.aug_day.timestamp() * 1000)
        prev_ms = int(self.prev_year.timestamp() * 1000)

        with self._connect_db() as conn:
            conn.execute(
                """
                CREATE TABLE scored_commits (
                    commitHash TEXT NOT NULL,
                    branchName TEXT NOT NULL,
                    scoredAt INTEGER,
                    commitDate TEXT,
                    PRIMARY KEY (commitHash, branchName)
                )
                """
            )
            conn.executemany(
                "INSERT INTO scored_commits (commitHash, branchName, scoredAt, commitDate) VALUES (?, ?, ?, ?)",
                [
                    # Same commit scored on feature branch and main should count once
                    ("sha-shared", "feature", july_ms, git_date),
                    ("sha-shared", "main", aug_ms, git_date),
                    # Earlier row with NULL timestamps must not block valid row on another branch
                    ("sha-recovered", "feature", None, None),
                    ("sha-recovered", "main", aug_ms, None),
                    # 2025 commit re-scored in 2026 should not sneak into 2026 via second branch
                    ("sha-old-commit", "feature", prev_ms, self.prev_year.strftime("%a %b %d %H:%M:%S %Y %z")),
                    ("sha-old-commit", "main", aug_ms, None),
                ],
            )
            conn.commit()

        cursor_commits, _ = collect_cursor_and_ag(str(self.home), 2026, self.daily)
        self.assertEqual(dict(cursor_commits), {"2026-07": 1, "2026-08": 1})
        self.assertEqual(self.daily["2026-07-14"]["cu"], 1)
        self.assertEqual(self.daily["2026-08-03"]["cu"], 1)

    def test_legacy_commit_timestamp_schema_preserved(self):
        july_sec = int(self.july_day.timestamp())
        aug_ms = int(self.aug_day.timestamp() * 1000)
        next_sec = int(self.next_year.timestamp())

        with self._connect_db() as conn:
            conn.execute("CREATE TABLE scored_commits (commitTimestamp INTEGER)")
            conn.executemany(
                "INSERT INTO scored_commits VALUES (?)",
                [(july_sec,), (aug_ms,), (next_sec,)],
            )
            conn.commit()

        cursor_commits, _ = collect_cursor_and_ag(str(self.home), 2026, self.daily)
        self.assertEqual(dict(cursor_commits), {"2026-07": 1, "2026-08": 1})
        self.assertEqual(self.daily["2026-07-14"]["cu"], 1)
        self.assertEqual(self.daily["2026-08-03"]["cu"], 1)

    def test_missing_db_or_unknown_columns_are_optional(self):
        cursor_commits, _ = collect_cursor_and_ag(str(self.home), 2026, self.daily)
        self.assertEqual(dict(cursor_commits), {})

        with self._connect_db() as conn:
            conn.execute("CREATE TABLE scored_commits (commitHash TEXT)")
            conn.execute("INSERT INTO scored_commits VALUES ('abc')")
            conn.commit()

        cursor_commits, _ = collect_cursor_and_ag(str(self.home), 2026, self.daily)
        self.assertEqual(dict(cursor_commits), {})


if __name__ == "__main__":
    unittest.main()
