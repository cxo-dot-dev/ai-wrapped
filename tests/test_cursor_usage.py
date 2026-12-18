"""Run with python3 -m unittest discover -s tests. No network or real home needed."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "extract.py"
HEADER = ("Date,User,Service Account Name,Service Account ID,Repo,Cloud Agent ID,"
          "Kind,Model,Cache Read,Total Tokens,Cost\n")
EVENT = "2024-01-02T08:13:00Z,member@example.test,,,secret-repo,bc-private,Included,private-model,80,100,0.10\n"


class CursorUsageTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)
        self.csv = self.home / "usage.csv"
        self.out = self.home / "wrapped.json"

    def extract(self, body=None, *args):
        cmd = [sys.executable, "-IB", str(SCRIPT), "--name", "Example", "--year", "2024",
               "--out", str(self.out), "--web-dir", str(self.home / "viewer")]
        if body is not None:
            self.csv.write_text(body, encoding="utf-8-sig")
            cmd.extend(["--cursor-usage-csv", str(self.csv)])
        return subprocess.run(
            [*cmd, *args], cwd=self.home, text=True, capture_output=True, timeout=10,
            env=dict(os.environ, HOME=str(self.home), USERPROFILE=str(self.home),
                     CLAUDE_CONFIG_DIR="", CODEX_HOME="", TZ="UTC"),
        )

    def test_aggregate_and_scrub(self):
        (self.home / ".cursor").mkdir()
        result = self.extract(
            HEADER + EVENT
            + EVENT.replace("Included", "On-Demand").replace("0.10", "$0.20")
            + "2024-01-04T00:30:00+02:00,member@example.test,,,,,Credit,,,12,0.04\n"
            + "2024-01-04T10:00:00Z,member@example.test,,,,,Included,,,,Free\n"
            + EVENT.replace("2024", "2023"),
            "--no-serve",
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        output = self.out.read_text()
        for private in ("member@example.test", "secret-repo", "bc-private", "private-model"):
            self.assertNotIn(private, output + result.stdout + result.stderr)
        data = json.loads(output)
        self.assertEqual(data["cursor"], {
            "usage_events": 4, "tokens_total": 212, "missing_token_events": 1,
            "cloud_events": 2, "cloud_agents": 1, "cloud_tokens": 200,
            "active_days": 3, "first_date": "2024-01-02", "last_date": "2024-01-04",
            "cost_usd": 0.34, "included_usd": 0.10, "on_demand_usd": 0.20,
            "credit_usd": 0.04, "other_usd": 0, "free_events": 1, "unpriced_events": 0,
        })
        self.assertEqual(data["headline"]["total_tokens"], 212)
        self.assertEqual(data["headline"]["cursor_tokens"], 212)
        self.assertEqual(data["headline"]["connected_tools"], 1)
        self.assertEqual(data["headline"]["active_days"], 3)
        self.assertEqual(data["headline"]["longest_streak"], 3)
        self.assertEqual(data["market_cost"]["total_usd"], 0)
        self.assertEqual(data["rhythm"]["peak_hour"], 8)
        self.assertEqual(data["rhythm"]["daily"][2]["cursor_tokens"], 12)
        self.assertEqual(data["eras"][0]["cursor_events"], 4)
        self.assertEqual(data["eras"][0]["cursor_commits"], 0)
        self.assertEqual(data["wildest_day"]["tokens_total"], 200)
        self.assertEqual(data["linguistics"]["prompts_analyzed"], 0)

    def test_optional_columns_and_local_only_default(self):
        self.assertEqual(self.extract().returncode, 0)
        self.assertNotIn("cursor", json.loads(self.out.read_text()))
        result = self.extract("Date,Total Tokens\n2024-02-01T12:15:00Z,25\n")
        self.assertEqual(result.returncode, 0, result.stderr)
        cursor = json.loads(self.out.read_text())["cursor"]
        self.assertIsNone(cursor["cost_usd"])
        self.assertEqual(cursor["unpriced_events"], 1)
        self.assertEqual(cursor["cloud_agents"], 0)

    def test_unsafe_or_incomplete_export_leaves_existing_deck_intact(self):
        self.out.write_text("original")
        for row in (
            EVENT.replace("member@", "other@"),
            EVENT.replace("member@example.test", ""),
            EVENT.replace(",,,", ",robot,,"),
            EVENT.replace(",,,", ",,svc-123,"),
            EVENT.replace("100,", "invalid,"),
            EVENT.replace("2024-01-02", "invalid"),
            "# Export incomplete: the download failed\n",
        ):
            with self.subTest(row=row):
                result = self.extract(HEADER + EVENT + row)
                self.assertEqual(result.returncode, 2)
                self.assertNotIn("example.test", result.stderr)
                self.assertEqual(self.out.read_text(), "original")

    def test_unpriced_credit(self):
        result = self.extract("Date,Kind,Total Tokens,Cost\n2024-01-01T00:00:00Z,Credit,,-\n")
        self.assertEqual(result.returncode, 0, result.stderr)
        cursor = json.loads(self.out.read_text())["cursor"]
        self.assertEqual(cursor["missing_token_events"], 1)
        self.assertEqual(cursor["unpriced_events"], 1)
        self.assertIsNone(cursor["cost_usd"])

    def test_member_filter_with_whitespace(self):
        for header in (HEADER.replace(",User,", ", user ,"), HEADER.replace(",User,", ",User, USER ,")):
            result = self.extract(header + EVENT + EVENT.replace("member@", "other@"))
            self.assertEqual(result.returncode, 2)

    def test_reject_input_link_in_web_directory(self):
        web = self.home / "viewer"
        web.mkdir()
        link = web / "link.csv"
        try:
            link.symlink_to(self.csv)
        except OSError:
            self.skipTest("symlinks not available")
        result = self.extract(HEADER + EVENT, "--cursor-usage-csv", str(link))
        self.assertEqual(result.returncode, 2)

    def test_protect_input(self):
        body = HEADER + EVENT
        for args in (("--out", str(self.csv)), ("--web-dir", str(self.home)), ("--serve-only",)):
            result = self.extract(body, *args)
            self.assertEqual(result.returncode, 2)
            self.assertEqual(self.csv.read_text(encoding="utf-8-sig"), body)
