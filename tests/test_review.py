import collections
import datetime
import json
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from extract import collect_codex, collect_claude, collect_skills, collect_mcp_integrations, extract_all

class ReviewTests(unittest.TestCase):
    def test_overrides_and_personal_skills_only(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            codex, claude = root / 'custom-codex', root / 'custom-claude'
            for skill in (codex / 'skills' / 'folder-a', claude / 'skills' / 'folder-a', codex / 'plugins' / 'cache' / 'vendor'):
                skill.mkdir(parents=True)
            (codex / 'skills' / 'folder-a' / 'SKILL.md').write_text('---\nname: codex-workflow\ndescription: test\n---\n')
            (claude / 'skills' / 'folder-a' / 'SKILL.md').write_text('---\nname: claude-workflow\ndescription: test\n---\n')
            (codex / 'plugins' / 'cache' / 'vendor' / 'SKILL.md').write_text('---\nname: vendor\n---\n')
            ts = int(datetime.datetime(2026, 7, 27, 11).timestamp())
            with sqlite3.connect(codex / 'state_7.sqlite') as conn:
                conn.execute('CREATE TABLE threads (id, created_at, tokens_used)')
                conn.execute('INSERT INTO threads VALUES (1,?,99)', (ts,))
            (claude / 'history.jsonl').write_text(json.dumps({'timestamp': ts*1000, 'display': 'Review the change'})+'\n')
            with patch.dict(os.environ, {'CODEX_HOME': str(codex), 'CLAUDE_CONFIG_DIR': str(claude)}):
                daily = collections.defaultdict(collections.Counter)
                hourly = collections.Counter()
                self.assertEqual(collect_codex(temp, 2026, daily, hourly, [])['tokens_total'], 99)
                self.assertEqual(collect_claude(temp, 2026, daily, hourly, [])['cli_prompts'], 1)
                self.assertEqual(set(collect_skills(temp)), {'codex-workflow', 'claude-workflow'})

    def test_fallback_counts_and_largest_timeline(self):
        with tempfile.TemporaryDirectory() as temp:
            codex = Path(temp) / 'custom-codex'
            sessions = codex / 'sessions'
            sessions.mkdir(parents=True)
            for i in range(6):
                timestamp = datetime.datetime(2026, 7, 27, 10+i).astimezone().isoformat()
                rows = [{'timestamp': timestamp, 'type': 'session_meta', 'payload': {'id': str(i)}}, {'timestamp': timestamp, 'type': 'event_msg', 'payload': {'type': 'token_count', 'info': {'total_token_usage': {'total_tokens': (i+1)*1000000}}}}]
                (sessions / f'{i}.jsonl').write_text('\n'.join(map(json.dumps,rows)))
            with patch.dict(os.environ, {'CODEX_HOME': str(codex), 'CLAUDE_CONFIG_DIR': str(Path(temp)/'missing')}):
                data, candidates = extract_all(temp, 2026, 'Test')
                self.assertEqual(data['wildest_day']['tokens_total'], 21000000)
                self.assertEqual(data['wildest_day']['codex_main'], 6)
                self.assertEqual([row[3] for row in candidates['wildest_day_events']], [2000000,3000000,4000000,5000000,6000000])

    def test_history_only_counts_distinct_sessions(self):
        with tempfile.TemporaryDirectory() as temp:
            codex = Path(temp) / 'codex'
            codex.mkdir()
            ts = int(datetime.datetime(2026, 7, 27, 11).timestamp())
            rows = [{'session_id': 'one', 'ts': ts, 'text': 'Review these changes'},
                    {'session_id': 'one', 'ts': ts + 30, 'text': 'Continue reviewing'},
                    {'ts': ts + 60, 'text': 'Unidentified session prompt'}]
            (codex / 'history.jsonl').write_text('\n'.join(map(json.dumps, rows)))
            with patch.dict(os.environ, {'CODEX_HOME': str(codex), 'CLAUDE_CONFIG_DIR': str(Path(temp)/'missing')}):
                data, _ = extract_all(temp, 2026, 'Display Name')
            self.assertEqual(data['headline']['active_days'], 1)
            self.assertEqual(data['wildest_day']['codex_main'], 1)
            self.assertEqual(data['wildest_day']['tokens_total'], 0)
            self.assertEqual(data['market_cost']['macbooks_equiv'], 0)
            self.assertEqual(data['market_cost']['lattes_equiv'], 0)

    def test_git_identity_independent_of_display_name(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            repo = root / 'Developer' / 'sample'
            repo.mkdir(parents=True)
            timestamp = datetime.datetime(2026, 7, 27, 11).astimezone().isoformat()
            env = {**os.environ, 'GIT_AUTHOR_DATE': timestamp, 'GIT_COMMITTER_DATE': timestamp}
            def git(*args):
                subprocess.run(['git', '-C', str(repo), *args], check=True, capture_output=True, env=env)
            git('init')
            git('config', 'user.name', 'Alice Example')
            git('config', 'user.email', 'alice@example.invalid')
            git('commit', '--allow-empty', '-m', 'Example')
            with patch.dict(os.environ, {'CODEX_HOME': str(root/'missing-codex'), 'CLAUDE_CONFIG_DIR': str(root/'missing-claude')}):
                data, _ = extract_all(temp, 2026, 'Display Name')
            self.assertEqual(data['headline']['git_commits'], 1)

    def test_configured_mcp_aliases_are_deduplicated_and_private(self):
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            codex = home / 'custom-codex'
            claude = home / 'custom-claude'
            codex.mkdir()
            claude.mkdir()
            (codex / 'config.toml').write_text('[mcp_servers.private_workflow]\ncommand = "secret-command"\n[mcp_servers.disabled]\nenabled = false\n')
            (claude / 'settings.json').write_text(json.dumps({'mcpServers': {'PRIVATE_WORKFLOW': {'url': 'https://secret.example.invalid'}, 'local_search': {'command': 'secret-command'}, 'disabled_json': {'disabled': True}}}))
            with patch.dict(os.environ, {'CODEX_HOME': str(codex), 'CLAUDE_CONFIG_DIR': str(claude)}):
                tools = collect_mcp_integrations(temp)
                data, _ = extract_all(temp, 2026, 'Display Name')
            self.assertEqual({tool['name'] for tool in tools}, {'private_workflow', 'local_search'})
            self.assertTrue(all(tool['private'] for tool in tools))
            self.assertNotIn('secret-command', json.dumps(data))
            self.assertNotIn('secret.example.invalid', json.dumps(data))
            self.assertEqual(data['headline']['connected_tools'], 2)
            self.assertEqual(data['ecosystem']['connected_tools_total'], 2)
            self.assertEqual(data['ecosystem']['tool_stack'][0]['category'], 'Configured MCP Integrations')

if __name__ == '__main__': unittest.main()
