#!/usr/bin/env python3
"""
AI Wrapped 2026 — 100% Local, Zero-Dependency Extractor & Viewer Server.
Scans local Claude Code, Codex, Cursor, Antigravity/Gemini, OpenClaw,
MCP/Skills configs, and Git repos in strict read-only mode.

Privacy guarantees:
- Zero network calls, zero uploads, zero external dependencies (Python 3 stdlib only).
- Automatically excludes alpha, EAP, preview, canary, internal, and unreleased model IDs.
- Automatically scrubs API keys, tokens, and secrets from candidate prompts.
"""
import argparse
import collections
import datetime
import functools
import glob
import http.server
import json
import os
import re
import socket
import sqlite3
import statistics
import subprocess
import sys
import threading
import webbrowser


# Generic filter to exclude unreleased, alpha, EAP, internal, or preview model IDs
UNRELEASED_MODEL_RE = re.compile(
    r"(?:^|[-_/.:\s])(alpha|eap|preview|internal|nightly|canary|exp|experimental|staging|unreleased|dev|test|ev\d+)(?:$|[-_/.:\s])",
    re.I,
)

# Publicly recognized model family prefixes (prevents leaking unrecognized private codenames)
PUBLIC_MODEL_PREFIXES = (
    "claude-",
    "gpt-",
    "o1",
    "o3",
    "o4",
    "codex",
    "gemini-",
    "llama-",
    "deepseek-",
    "qwen",
    "mistral",
    "grok-",
)

# Secret & credential scrubbers for prompt quotes
SECRET_RE = re.compile(
    r"(?:sk-[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{20,}|xox[baprs]-[a-zA-Z0-9-]{10,}|"
    r"AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|Bearer\s+[A-Za-z0-9._-]{16,}|"
    r"(?:API_KEY|SECRET|PASSWORD|TOKEN)\s*=\s*\S+)",
    re.I,
)

# Public API list rates (USD per 1M tokens: input, output, cache_read, cache_create)
CLAUDE_API_RATES = {
    "opus": (5.0, 25.0, 0.50, 6.25),
    "fable": (8.0, 40.0, 0.80, 10.0),
    "sonnet": (3.0, 15.0, 0.30, 3.75),
    "haiku": (1.0, 5.0, 0.10, 1.25),
    "default": (4.0, 20.0, 0.40, 5.0),
}

# Codex per-1M rates (input, output, cache_read)
CODEX_API_RATES = {
    "astra": (8.0, 40.0, 0.40),
    "pro": (8.0, 40.0, 0.40),
    "terra": (3.0, 15.0, 0.15),
    "sol": (2.0, 10.0, 0.10),
    "mini": (1.0, 5.0, 0.05),
    "luna": (0.8, 4.0, 0.04),
    "auto-review": (0.5, 2.0, 0.025),
    "default": (3.0, 15.0, 0.15),
}
CODEX_SPLIT = (0.95, 0.045, 0.005)  # conservative cached / fresh input / output ratio

STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "have", "your", "just",
    "make", "like", "what", "when", "into", "some", "more", "about", "there",
    "they", "them", "will", "would", "could", "should", "need", "want", "please",
    "here", "also", "then", "than", "only", "very", "much", "good", "look",
    "file", "code", "work", "does", "dont", "cant", "been", "were", "being",
    "sure", "okay", "yeah", "still", "back", "over", "after", "before", "where",
    "which", "these", "those", "because", "using", "used", "right", "now", "let",
    "lets", "keep", "take", "give", "know", "think", "really", "actually", "maybe",
}

ACTION_VERBS = [
    "make", "add", "update", "fix", "check", "create", "build", "run",
    "remove", "write", "refactor", "clean", "test", "review", "ship", "deploy",
]


def is_public_model(raw):
    if not raw:
        return False
    low = raw.strip().lower()
    if UNRELEASED_MODEL_RE.search(low):
        return False
    return any(low.startswith(p) for p in PUBLIC_MODEL_PREFIXES)


def format_public_model(raw):
    """Return a clean human-readable name for a publicly released model, or None if unreleased."""
    if not is_public_model(raw):
        return None
    s = raw.strip()
    low = s.lower()
    # Strip trailing YYYYMMDD date stamps like -20250514
    s_clean = re.sub(r"-\d{8}$", "", s)
    low_clean = s_clean.lower()

    if low_clean.startswith("claude-"):
        parts = low_clean.split("-")[1:]
        # e.g., claude-opus-4-6 -> Claude Opus 4.6
        out = ["Claude"]
        i = 0
        while i < len(parts):
            tok = parts[i]
            if tok.isdigit() and i + 1 < len(parts) and parts[i + 1].isdigit():
                out.append(f"{tok}.{parts[i + 1]}")
                i += 2
            else:
                out.append(tok.capitalize())
                i += 1
        return " ".join(out)

    if low_clean.startswith("gpt-"):
        rest = s_clean[4:]
        tokens = [t for t in rest.split("-") if t]
        formatted = []
        for t in tokens:
            if re.match(r"^\d", t):
                formatted.append(t)
            else:
                formatted.append(t.capitalize())
        return "GPT-" + " ".join(formatted)

    if low_clean.startswith("gemini-"):
        tokens = s_clean.split("-")[1:]
        return "Gemini " + " ".join(t if re.match(r"^\d", t) else t.capitalize() for t in tokens)

    if low_clean == "codex-auto-review":
        return "Codex Auto Review"

    return s_clean.replace("-", " ").title()


def detect_provider(model_name):
    low = (model_name or "").lower()
    if "claude" in low:
        return "Anthropic"
    if "gpt" in low or "codex" in low or low.startswith(("o1", "o3", "o4")):
        return "OpenAI"
    if "gemini" in low:
        return "Google"
    return "AI"


def estimate_claude_cost(model_name, inp, out, cache_read, cache_create):
    low = (model_name or "").lower()
    rate = CLAUDE_API_RATES["default"]
    for key, val in CLAUDE_API_RATES.items():
        if key != "default" and key in low:
            rate = val
            break
    pi, po, pcr, pcc = rate
    cached = (inp * pi + out * po + cache_read * pcr + cache_create * pcc) / 1e6
    uncached = ((inp + cache_read + cache_create) * pi + out * po) / 1e6
    return cached, uncached


def estimate_codex_cost(model_name, tokens):
    if not tokens:
        return 0.0, 0.0
    low = (model_name or "").lower()
    rate = CODEX_API_RATES["default"]
    for key, val in CODEX_API_RATES.items():
        if key != "default" and key in low:
            rate = val
            break
    pi, po, pcr = rate
    sc, si, so = CODEX_SPLIT
    cached = (tokens * sc * pcr + tokens * si * pi + tokens * so * po) / 1e6
    uncached = (tokens * (sc + si) * pi + tokens * so * po) / 1e6
    return cached, uncached


def open_ro_sqlite(path):
    try:
        conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        conn.execute("SELECT 1").fetchone()
        return conn
    except Exception:
        return sqlite3.connect(f"file:{path}?mode=ro&immutable=1", uri=True)


def ts_to_dt(ts):
    if ts is None:
        return None
    try:
        v = float(ts)
        if v > 1e12:
            v /= 1000.0
        return datetime.datetime.fromtimestamp(v)
    except Exception:
        return None


def parse_iso(s):
    if not s:
        return None
    try:
        return datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone().replace(tzinfo=None)
    except Exception:
        return None


def detect_user_name(explicit_name=None):
    if explicit_name:
        return explicit_name.strip()
    try:
        res = subprocess.run(
            ["git", "config", "--global", "user.name"],
            capture_output=True, text=True, timeout=3,
        )
        if res.returncode == 0 and res.stdout.strip():
            return res.stdout.strip()
    except Exception:
        pass
    return os.environ.get("USER") or os.environ.get("USERNAME") or "Builder"


def clean_prompt_text(text):
    if not text:
        return ""
    s = re.sub(r"\s+", " ", str(text)).strip()
    if not s or len(s) < 6 or len(s) > 260:
        return ""
    if s.startswith(("<", "{", "[", "```", "http://", "https://", "/")):
        return ""
    if SECRET_RE.search(s):
        return ""
    if UNRELEASED_MODEL_RE.search(s):
        return ""
    return s


def canonical_repo_name(name_or_url):
    s = (name_or_url or "").strip()
    if not s:
        return ""
    s = re.sub(r"\.git$", "", s.rstrip("/"))
    if "/" in s:
        s = s.split("/")[-1]
    return s


def codex_config_dir(home):
    return os.path.expanduser(os.environ.get("CODEX_HOME") or os.path.join(home, ".codex"))


def claude_config_dir(home):
    override = os.environ.get("CLAUDE_CONFIG_DIR")
    if override:
        return os.path.expanduser(override)
    default = os.path.join(home, ".claude")
    alternate = os.path.join(os.environ.get("XDG_CONFIG_HOME") or os.path.join(home, ".config"), "claude")
    return default if os.path.isdir(default) or not os.path.isdir(alternate) else alternate


def find_versioned_db(directory, stem):
    """Select the latest numbered local database if this Codex build has one."""
    candidates = []
    for path in glob.glob(os.path.join(directory, f"{stem}_*.sqlite")):
        match = re.fullmatch(rf"{re.escape(stem)}_(\d+)\.sqlite", os.path.basename(path))
        if match and os.path.isfile(path):
            candidates.append((int(match.group(1)), path))
    unversioned = os.path.join(directory, f"{stem}.sqlite")
    return max(candidates)[1] if candidates else unversioned


def collect_codex(home, year, daily, hourly, candidate_prompts):
    out = {
        "main_threads": 0,
        "subagent_threads": 0,
        "guardian_threads": 0,
        "tokens_total": 0,
        "tokens_main": 0,
        "tokens_subagent": 0,
        "tokens_guardian": 0,
        "turns_count": 0,
        "runtime_hours": 0.0,
        "late_night_threads": 0,
        "models": [],
        "reasoning_effort_detail": [],
        "subagent_cast": [],
        "subagent_top_spenders": [],
        "subagent_unique_names": 0,
        "marathons": [],
        "api_cost_usd": 0.0,
        "api_uncached_usd": 0.0,
        "daily_events": collections.defaultdict(list),
        "daily_counts": collections.defaultdict(collections.Counter),
    }
    codex_home = codex_config_dir(home)
    db_path = find_versioned_db(codex_home, "state")

    y_start = int(datetime.datetime(year, 1, 1).timestamp())
    y_end = int(datetime.datetime(year + 1, 1, 1).timestamp())

    model_tok = collections.Counter()
    model_threads = collections.Counter()
    effort_tok = collections.Counter()
    effort_threads = collections.Counter()
    sub_runs = collections.Counter()
    sub_tok = collections.Counter()
    marathons = []

    if os.path.exists(db_path):
        try:
            conn = open_ro_sqlite(db_path)
            tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if "threads" in tables:
                cols = {r[1] for r in conn.execute("PRAGMA table_info(threads)").fetchall()}
                select_cols = [
                    "id", "created_at",
                    "tokens_used" if "tokens_used" in cols else "0 as tokens_used",
                    "title" if "title" in cols else "NULL as title",
                    "cwd" if "cwd" in cols else "NULL as cwd",
                    "source" if "source" in cols else "NULL as source",
                    "model" if "model" in cols else "NULL as model",
                    "reasoning_effort" if "reasoning_effort" in cols else "NULL as reasoning_effort",
                    "agent_nickname" if "agent_nickname" in cols else "NULL as agent_nickname",
                ]
                rows = conn.execute(
                    f"SELECT {', '.join(select_cols)} FROM threads WHERE created_at >= ? AND created_at < ?",
                    (y_start, y_end),
                ).fetchall()
            else:
                rows = []
            for row in rows:
                tid, created_at, tok, title, cwd, source, raw_model, effort, nickname = row
                tok = int(tok or 0)
                dt = ts_to_dt(created_at)
                if not dt or dt.year != year:
                    continue
                dkey = dt.strftime("%Y-%m-%d")
                hourly[dt.hour] += 1
                src = (source or "").lower()
                is_guardian = "guardian" in src or (raw_model or "").lower() == "codex-auto-review"
                is_sub = ("subagent" in src or bool(nickname)) and not is_guardian
                day_counts = out["daily_counts"][dkey]
                day_counts["tokens"] += tok
                day_counts["reviews" if is_guardian else "subagents" if is_sub else "direct"] += 1

                out["tokens_total"] += tok
                if is_guardian:
                    out["guardian_threads"] += 1
                    out["tokens_guardian"] += tok
                elif is_sub:
                    out["subagent_threads"] += 1
                    out["tokens_subagent"] += tok
                    if nickname:
                        sub_runs[nickname] += 1
                        sub_tok[nickname] += tok
                else:
                    out["main_threads"] += 1
                    out["tokens_main"] += tok
                    daily[dkey]["cx"] += 1
                    if 0 <= dt.hour <= 4:
                        out["late_night_threads"] += 1

                pub_model = format_public_model(raw_model)
                c_usd, u_usd = estimate_codex_cost(pub_model or "default", tok)
                out["api_cost_usd"] += c_usd
                out["api_uncached_usd"] += u_usd

                if pub_model and not is_guardian:
                    model_tok[pub_model] += tok
                    if not is_sub:
                        model_threads[pub_model] += 1

                if effort:
                    ef = str(effort).strip().lower()
                    effort_tok[ef] += tok
                    effort_threads[ef] += 1

                if not is_sub and not is_guardian:
                    clean_t = clean_prompt_text(title or "")
                    if clean_t:
                        candidate_prompts.append((clean_t, dkey, "Codex"))
                    if tok >= 50_000_000:
                        repo = os.path.basename((cwd or "").rstrip("/")) or "Workspace"
                        marathons.append({
                            "title": clean_t[:78] or "Deep Codex session",
                            "date": dkey,
                            "tokens": tok,
                            "model": pub_model or "Codex",
                            "workstream": repo,
                        })
                    out["daily_events"][dkey].append((dt, "Codex", clean_t[:80] or "Codex session", tok))
            conn.close()
        except Exception:
            pass

    # Fallback: scan Codex JSONL sessions (sessions/**/*.jsonl, archived_sessions/*.jsonl) & history.jsonl
    # for setups that don't use state_*.sqlite or have a different SQLite schema
    if not (out["main_threads"] or out["subagent_threads"] or out["guardian_threads"]):
        jsonl_files = (
            glob.glob(os.path.join(codex_home, "sessions", "**", "*.jsonl"), recursive=True)
            + glob.glob(os.path.join(codex_home, "archived_sessions", "**", "*.jsonl"), recursive=True)
        )
        seen_sessions = set()
        for jf in jsonl_files:
            sess_dt = None
            sess_tok = 0
            sess_model = None
            sess_effort = None
            sess_title = ""
            sess_id = None
            try:
                with open(jf, "r", encoding="utf-8", errors="ignore") as f:
                    for line in f:
                        if not line.strip():
                            continue
                        try:
                            ev = json.loads(line)
                        except Exception:
                            continue
                        ts = ev.get("timestamp")
                        dt = parse_iso(ts) if isinstance(ts, str) else ts_to_dt(ts)
                        if dt and dt.year == year and sess_dt is None:
                            sess_dt = dt
                        payload = ev.get("payload") if isinstance(ev.get("payload"), dict) else {}
                        etype = ev.get("type") or payload.get("type") or ""
                        if etype in ("session_meta", "turn_context"):
                            if etype == "session_meta":
                                sess_id = payload.get("id") or sess_id
                            m = payload.get("model") or ev.get("model")
                            if m:
                                sess_model = m
                            ef = payload.get("effort") or payload.get("reasoning_effort")
                            if ef:
                                sess_effort = str(ef).strip().lower()
                        elif etype == "event_msg" and payload.get("type") == "token_count":
                            info = payload.get("info") or {}
                            tot_u = info.get("total_token_usage") or {}
                            t_val = int(tot_u.get("total_tokens") or 0)
                            if t_val > sess_tok:
                                sess_tok = t_val
                        elif etype == "response_item" and payload.get("role") == "user":
                            content = payload.get("content")
                            if isinstance(content, list):
                                for part in content:
                                    if isinstance(part, dict) and part.get("text"):
                                        cp = clean_prompt_text(part["text"])
                                        if cp:
                                            if not sess_title:
                                                sess_title = cp
                                            if sess_dt:
                                                candidate_prompts.append((cp, sess_dt.strftime("%Y-%m-%d"), "Codex"))
            except Exception:
                continue
            if sess_dt and sess_dt.year == year:
                session_key = sess_id or os.path.basename(jf)
                if session_key in seen_sessions:
                    continue
                seen_sessions.add(session_key)
                dkey = sess_dt.strftime("%Y-%m-%d")
                out["main_threads"] += 1
                out["tokens_total"] += sess_tok
                out["tokens_main"] += sess_tok
                daily[dkey]["cx"] += 1
                hourly[sess_dt.hour] += 1
                if 0 <= sess_dt.hour <= 4:
                    out["late_night_threads"] += 1
                pub_model = format_public_model(sess_model)
                c_usd, u_usd = estimate_codex_cost(pub_model or "default", sess_tok)
                out["api_cost_usd"] += c_usd
                out["api_uncached_usd"] += u_usd
                if pub_model:
                    model_tok[pub_model] += sess_tok
                    model_threads[pub_model] += 1
                if sess_effort:
                    effort_tok[sess_effort] += sess_tok
                    effort_threads[sess_effort] += 1
                out["daily_counts"][dkey]["tokens"] += sess_tok
                out["daily_counts"][dkey]["direct"] += 1
                out["daily_events"][dkey].append((sess_dt, "Codex", sess_title[:80] or "Codex session", sess_tok))

        # Also check codex history.jsonl for prompts if still empty
        hist_jsonl = os.path.join(codex_home, "history.jsonl")
        if os.path.exists(hist_jsonl):
            history_sessions = {}
            try:
                with open(hist_jsonl, "r", encoding="utf-8", errors="ignore") as f:
                    for line in f:
                        if not line.strip():
                            continue
                        try:
                            obj = json.loads(line)
                        except Exception:
                            continue
                        dt = ts_to_dt(obj.get("ts") or obj.get("timestamp"))
                        if not dt or dt.year != year:
                            continue
                        dkey = dt.strftime("%Y-%m-%d")
                        cp = clean_prompt_text(obj.get("text") or obj.get("prompt") or "")
                        if cp:
                            candidate_prompts.append((cp, dkey, "Codex"))
                        session_id = obj.get("session_id")
                        if isinstance(session_id, str) and session_id and session_id not in seen_sessions:
                            previous = history_sessions.get(session_id)
                            if previous is None or dt < previous[0]:
                                history_sessions[session_id] = (dt, cp or "Codex session")
            except Exception:
                pass
            for dt, title in history_sessions.values():
                dkey = dt.strftime("%Y-%m-%d")
                out["main_threads"] += 1
                out["daily_counts"][dkey]["direct"] += 1
                daily[dkey]["cx"] += 1
                hourly[dt.hour] += 1
                if 0 <= dt.hour <= 4:
                    out["late_night_threads"] += 1
                out["daily_events"][dkey].append((dt, "Codex", title[:80], 0))

    # Optional runtime hours, independent of the state database.
    hist_db = find_versioned_db(codex_home, "thread_history")
    if os.path.exists(hist_db):
        try:
            conn = open_ro_sqlite(hist_db)
            tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if "thread_turns" in tables:
                tcols = {r[1] for r in conn.execute("PRAGMA table_info(thread_turns)").fetchall()}
                if {"started_at", "completed_at", "duration_ms"}.issubset(tcols):
                    # Newer Codex records elapsed time in milliseconds. Some
                    # historical turns only have a completion time and duration.
                    r = conn.execute(
                        """
                        SELECT COUNT(*), SUM(MAX(0, duration_ms))
                        FROM (
                            SELECT duration_ms,
                                   COALESCE(started_at, completed_at - duration_ms / 1000.0) AS turn_start
                            FROM thread_turns
                            WHERE duration_ms IS NOT NULL
                        )
                        WHERE turn_start >= ? AND turn_start < ?
                        """,
                        (y_start, y_end),
                    ).fetchone()
                    if r:
                        out["turns_count"] = int(r[0] or 0)
                        out["runtime_hours"] = round(float(r[1] or 0) / 3600000.0, 1)
            elif "turns" in tables:
                tcols = {r[1] for r in conn.execute("PRAGMA table_info(turns)").fetchall()}
                if {"started_at", "ended_at"}.issubset(tcols):
                    r = conn.execute(
                        "SELECT COUNT(*), SUM(MAX(0, MIN(3600, ended_at - started_at))) FROM turns WHERE started_at >= ? AND started_at < ?",
                        (y_start, y_end),
                    ).fetchone()
                    if r:
                        out["turns_count"] = int(r[0] or 0)
                        out["runtime_hours"] = round(float(r[1] or 0) / 3600.0, 1)
            conn.close()
        except Exception:
            pass

    out["models"] = [
        {"model": m, "tokens": t, "threads": model_threads[m]}
        for m, t in model_tok.most_common(10)
    ]
    out["reasoning_effort_detail"] = [
        {
            "effort": ef,
            "tokens": t,
            "threads": effort_threads[ef],
            "avg_tokens": int(t / max(effort_threads[ef], 1)),
        }
        for ef, t in effort_tok.most_common(8)
    ]
    out["subagent_unique_names"] = len(sub_runs)
    out["subagent_cast"] = [
        {"name": n, "count": c, "tokens": sub_tok[n]}
        for n, c in sub_runs.most_common(20)
    ]
    out["subagent_top_spenders"] = [
        {"name": n, "count": sub_runs[n], "tokens": t}
        for n, t in sub_tok.most_common(10)
    ]
    out["marathons"] = sorted(marathons, key=lambda x: x["tokens"], reverse=True)[:8]
    return out


def collect_claude(home, year, daily, hourly, candidate_prompts):
    out = {
        "sessions": 0,
        "subagent_sessions": 0,
        "cli_prompts": 0,
        "tokens_total": 0,
        "output_tokens": 0,
        "tool_calls": 0,
        "models": [],
        "slash_commands": [],
        "scheduled_tasks": [],
        "api_cost_usd": 0.0,
        "api_uncached_usd": 0.0,
        "daily_msgs": collections.Counter(),
        "daily_tools": collections.Counter(),
        "monthly_sessions": collections.Counter(),
    }
    claude_dir = claude_config_dir(home)
    if not os.path.isdir(claude_dir):
        return out

    slash_counts = collections.Counter()
    cli_hours = collections.defaultdict(collections.Counter)
    # history.jsonl
    hist_path = os.path.join(claude_dir, "history.jsonl")
    if os.path.exists(hist_path):
        try:
            with open(hist_path, "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        obj = json.loads(line)
                    except Exception:
                        continue
                    dt = ts_to_dt(obj.get("timestamp"))
                    if not dt or dt.year != year:
                        continue
                    dkey = dt.strftime("%Y-%m-%d")
                    out["cli_prompts"] += 1
                    daily[dkey]["cl"] += 1
                    hourly[dt.hour] += 1
                    cli_hours[dkey][dt.hour] += 1
                    disp = (obj.get("display") or "").strip()
                    if disp.startswith("/"):
                        cmd = disp.split()[0][:32]
                        slash_counts[cmd] += 1
                    else:
                        cp = clean_prompt_text(disp)
                        if cp:
                            candidate_prompts.append((cp, dkey, "Claude Code"))
        except Exception:
            pass

    # Project JSONL transcripts
    # Claude Code logs one JSONL row per assistant content block (thinking, text,
    # each tool_use) with the SAME message.id / requestId and identical usage
    # totals. Deduplicate assistant usage by message.id (or requestId) taking the
    # max of each token bucket so multi-block/tool-calling turns are counted once.
    model_tok = collections.Counter()
    model_msgs = collections.Counter()
    assistant_usage = {}
    seen_tool_ids = set()
    transcript_prompts = collections.Counter()
    transcript_hours = collections.defaultdict(collections.Counter)
    proj_root = os.path.join(claude_dir, "projects")
    if os.path.isdir(proj_root):
        for path in glob.glob(os.path.join(proj_root, "**", "*.jsonl"), recursive=True):
            is_sub = "subagents" in path.split(os.sep) or os.path.basename(path).startswith("agent-")
            first_day = None
            try:
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    for line_idx, line in enumerate(f):
                        if not line.strip():
                            continue
                        try:
                            obj = json.loads(line)
                        except Exception:
                            continue
                        dt = parse_iso(obj.get("timestamp"))
                        if not dt or dt.year != year:
                            continue
                        dkey = dt.strftime("%Y-%m-%d")
                        first_day = min(first_day, dkey) if first_day else dkey
                        t_type = obj.get("type")
                        msg = obj.get("message") or {}

                        if t_type == "user":
                            out["daily_msgs"][dkey] += 1
                            content = msg.get("content")
                            has_text = isinstance(content, str) and bool(content.strip())
                            if isinstance(content, list):
                                has_text = any(
                                    isinstance(item, dict) and item.get("type") == "text"
                                    and str(item.get("text") or "").strip()
                                    for item in content
                                )
                            if not is_sub and has_text:
                                transcript_prompts[dkey] += 1
                                transcript_hours[dkey][dt.hour] += 1
                            if isinstance(content, str):
                                cp = clean_prompt_text(content)
                                if cp:
                                    candidate_prompts.append((cp, dkey, "Claude Code"))
                        elif t_type == "assistant":
                            usage = msg.get("usage") or {}
                            inp = int(usage.get("input_tokens") or 0)
                            out_t = int(usage.get("output_tokens") or 0)
                            cr = int(usage.get("cache_read_input_tokens") or 0)
                            cc = int(usage.get("cache_creation_input_tokens") or 0)
                            tot = inp + out_t + cr + cc
                            if tot > 0:
                                dedup_id = msg.get("id") or obj.get("requestId") or f"{path}:{line_idx}"
                                prev = assistant_usage.get(dedup_id)
                                raw_model = msg.get("model")
                                if prev is None:
                                    assistant_usage[dedup_id] = {
                                        "inp": inp,
                                        "out": out_t,
                                        "cr": cr,
                                        "cc": cc,
                                        "model": raw_model,
                                    }
                                else:
                                    prev["inp"] = max(prev["inp"], inp)
                                    prev["out"] = max(prev["out"], out_t)
                                    prev["cr"] = max(prev["cr"], cr)
                                    prev["cc"] = max(prev["cc"], cc)
                                    if not prev["model"] and raw_model:
                                        prev["model"] = raw_model
                            content = msg.get("content")
                            if isinstance(content, list):
                                tc = 0
                                for item in content:
                                    if isinstance(item, dict) and item.get("type") == "tool_use":
                                        tid = item.get("id")
                                        if tid:
                                            if tid in seen_tool_ids:
                                                continue
                                            seen_tool_ids.add(tid)
                                        tc += 1
                                out["tool_calls"] += tc
                                out["daily_tools"][dkey] += tc
            except Exception:
                continue
            if first_day:
                if is_sub:
                    out["subagent_sessions"] += 1
                else:
                    out["sessions"] += 1
                    out["monthly_sessions"][first_day[:7]] += 1

    # Aggregate deduplicated Claude assistant API responses once per unique message
    for rec in assistant_usage.values():
        inp, out_t, cr, cc = rec["inp"], rec["out"], rec["cr"], rec["cc"]
        tot = inp + out_t + cr + cc
        if tot <= 0:
            continue
        out["tokens_total"] += tot
        out["output_tokens"] += out_t
        pub_model = format_public_model(rec["model"])
        c_usd, u_usd = estimate_claude_cost(pub_model or "default", inp, out_t, cr, cc)
        out["api_cost_usd"] += c_usd
        out["api_uncached_usd"] += u_usd
        if pub_model:
            model_tok[pub_model] += tot
            model_msgs[pub_model] += 1

    # CLI history can be missing or incomplete. Use transcript prompts on those
    # dates without adding duplicate CLI records for the same activity.
    for dkey, count in transcript_prompts.items():
        if count > daily[dkey]["cl"]:
            daily[dkey]["cl"] = count
            hourly.subtract(cli_hours[dkey])
            hourly.update(transcript_hours[dkey])

    # Scheduled tasks
    sched_dir = os.path.join(claude_dir, "scheduled-tasks")
    if os.path.isdir(sched_dir):
        for entry in sorted(os.listdir(sched_dir)):
            if not entry.startswith("."):
                out["scheduled_tasks"].append(entry)

    out["models"] = [
        {"model": m, "messages": model_msgs[m], "tokens": t}
        for m, t in model_tok.most_common(10)
    ]
    out["slash_commands"] = [{"cmd": c, "count": n} for c, n in slash_counts.most_common(8)]
    return out


def collect_cursor_and_ag(home, year, daily):
    cursor_commits = collections.Counter()
    ag_runs = collections.Counter()

    # Cursor AI tracking DB
    cur_db = os.path.join(home, ".cursor", "ai-tracking", "ai-code-tracking.db")
    if os.path.exists(cur_db):
        try:
            conn = open_ro_sqlite(cur_db)
            tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if "scored_commits" in tables:
                for (ts,) in conn.execute("SELECT commitTimestamp FROM scored_commits").fetchall():
                    dt = ts_to_dt(ts)
                    if dt and dt.year == year:
                        cursor_commits[dt.strftime("%Y-%m")] += 1
                        daily[dt.strftime("%Y-%m-%d")]["cu"] += 1
            conn.close()
        except Exception:
            pass

    # Antigravity CLI conversations
    for base in [
        os.path.join(home, ".gemini", "antigravity-cli", "conversations"),
        os.path.join(home, ".gemini", "antigravity", "brain"),
    ]:
        if os.path.isdir(base):
            for entry in os.listdir(base):
                full = os.path.join(base, entry)
                try:
                    dt = datetime.datetime.fromtimestamp(os.path.getmtime(full))
                    if dt.year == year:
                        ag_runs[dt.strftime("%Y-%m")] += 1
                        daily[dt.strftime("%Y-%m-%d")]["ag"] += 1
                except Exception:
                    continue

    return cursor_commits, ag_runs


def collect_mcp_integrations(home):
    """Read configured server aliases only; never copy endpoints, args, or credentials."""
    names = {}

    def add_servers(servers):
        if not isinstance(servers, dict):
            return
        for name, config in servers.items():
            if not isinstance(name, str) or not isinstance(config, dict):
                continue
            if config.get("enabled") is False or config.get("disabled") is True:
                continue
            if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,59}", name) or SECRET_RE.search(name):
                continue
            names.setdefault(name.casefold(), name)

    codex_config = os.path.join(codex_config_dir(home), "config.toml")
    try:
        with open(codex_config, "rb") as config_file:
            raw = config_file.read()
        try:
            import tomllib
        except ImportError:
            # Python 3.9/3.10: read only ordinary top-level server sections.
            servers = {}
            current = None
            for line in raw.decode("utf-8").splitlines():
                if line.lstrip().startswith("["):
                    match = re.match(r'^\s*\[mcp_servers\.(?:"([^"]+)"|\'([^\']+)\'|([A-Za-z0-9_-]+))\]\s*(?:#.*)?$', line)
                    current = next((group for group in match.groups() if group), None) if match else None
                    if current:
                        servers.setdefault(current, {})
                elif current and re.match(r"^\s*enabled\s*=\s*false\s*(?:#.*)?$", line):
                    servers[current]["enabled"] = False
            add_servers(servers)
        else:
            add_servers(tomllib.loads(raw.decode("utf-8")).get("mcp_servers"))
    except (OSError, UnicodeError, ValueError):
        pass

    claude_dir = claude_config_dir(home)
    for path in dict.fromkeys([
        os.path.join(home, ".claude.json"),
        os.path.join(claude_dir, ".claude.json"),
        os.path.join(claude_dir, "settings.json"),
        os.path.join(claude_dir, ".mcp.json"),
        os.path.join(home, ".cursor", "mcp.json"),
    ]):
        try:
            with open(path, encoding="utf-8") as config_file:
                config = json.load(config_file)
            if isinstance(config, dict):
                add_servers(config.get("mcpServers"))
                projects = config.get("projects") or {}
                if isinstance(projects, dict):
                    for project in projects.values():
                        if isinstance(project, dict):
                            add_servers(project.get("mcpServers"))
        except (OSError, UnicodeError, ValueError):
            continue

    return [{"name": name, "detail": "Configured MCP server", "private": True} for name in names.values()]


def collect_skills(home):
    skills = {}
    for root in [
        os.path.join(home, ".agents", "skills"),
        os.path.join(claude_config_dir(home), "skills"),
        os.path.join(codex_config_dir(home), "skills"),
    ]:
        if not os.path.isdir(root):
            continue
        for skill_md in sorted(glob.glob(os.path.join(root, "**", "SKILL.md"), recursive=True)):
            if not os.path.isfile(skill_md):
                continue
            if ".system" in os.path.relpath(skill_md, root).split(os.sep):
                continue
            entry = os.path.basename(os.path.dirname(skill_md))
            desc = ""
            try:
                with open(skill_md, "r", encoding="utf-8", errors="ignore") as skill_file:
                    txt = skill_file.read(2500)
                frontmatter = re.match(r"\A---\s*\n(.*?)\n---(?:\n|$)", txt, re.S)
                if frontmatter:
                    name = re.search(r"^name:\s*([^\n]+)", frontmatter.group(1), re.M)
                    if name:
                        entry = name.group(1).strip().strip('"').strip("'") or entry
                m = re.search(r"description:\s*(?:[|>]-?\s*\n((?:\s+.+\n)+)|(.+))", txt)
                if m:
                    raw_d = m.group(1) or m.group(2) or ""
                    desc = re.sub(r"\s+", " ", raw_d).strip().strip('"').strip("'")
            except Exception:
                pass
            if len(desc) > 120:
                desc = desc[:119].rstrip() + "…"
            skills[entry] = desc or "Custom local workflow skill"
    return skills


def collect_git(home, year, daily, author_hint=None, extra_dirs=None):
    roots = []
    for cand in (extra_dirs or []) + [
        os.path.join(home, "projects"),
        os.path.join(home, "code"),
        os.path.join(home, "dev"),
        os.path.join(home, "src"),
        os.path.join(home, "workspace"),
        os.path.join(home, "repos"),
        os.path.join(home, "github"),
        os.path.join(home, "work"),
        os.path.join(home, "Documents", "GitHub"),
        os.path.join(home, "Documents", "projects"),
        os.path.join(home, "Developer"),
        os.path.join(home, "Projects"),
        os.path.join(home, "GitHub"),
        os.path.join(home, "git"),
        os.path.join(home, "source", "repos"),
        os.path.join(home, "personal"),
    ]:
        if cand and os.path.isdir(cand) and cand not in roots:
            roots.append(cand)

    repo_dirs = []
    for root in roots:
        if os.path.exists(os.path.join(root, ".git")):
            repo_dirs.append(root)
            continue
        try:
            entries = os.listdir(root)
        except OSError:
            continue
        for entry in entries:
            if entry.startswith("."):
                continue
            full = os.path.join(root, entry)
            if os.path.exists(os.path.join(full, ".git")):
                repo_dirs.append(full)
            elif os.path.isdir(full):
                # Organization/project-group folders are common under ~/code.
                # Look one level deeper, without traversing repository contents.
                try:
                    for child in os.listdir(full):
                        nested = os.path.join(full, child)
                        if not child.startswith(".") and os.path.exists(os.path.join(nested, ".git")):
                            repo_dirs.append(nested)
                except OSError:
                    continue

    seen_commits = set()
    repo_counts = collections.Counter()
    coauthors = collections.Counter()
    since = f"{year}-01-01"
    until = f"{year + 1}-01-01"

    for rdir in dict.fromkeys(os.path.realpath(path) for path in repo_dirs):
        try:
            rem = subprocess.run(
                ["git", "-C", rdir, "remote", "get-url", "origin"],
                capture_output=True, text=True, timeout=2,
            )
            rname = canonical_repo_name(rem.stdout.strip()) if rem.returncode == 0 and rem.stdout.strip() else os.path.basename(rdir)
            cmd = [
                "git", "-C", rdir, "log",
                f"--since={since}", f"--until={until}",
                "--format=%H%x1f%ad%x1f%an%x1f%b%x1e", "--date=short",
            ]
            identities = []
            for setting in ("user.email", "user.name"):
                identity = subprocess.run(
                    ["git", "-C", rdir, "config", "--get", setting],
                    capture_output=True, text=True, timeout=2,
                ).stdout.strip()
                if identity:
                    identities.append(identity)
            if not identities and author_hint:
                identities.append(author_hint)
            if identities:
                cmd.extend(["--fixed-strings", *[f"--author={identity}" for identity in identities]])
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            if res.returncode != 0:
                continue
            for rec in res.stdout.split("\x1e"):
                parts = rec.strip().split("\x1f")
                if len(parts) < 3:
                    continue
                sha, dkey, _an = parts[0], parts[1], parts[2]
                body = parts[3] if len(parts) > 3 else ""
                key = (rname.lower(), sha)
                if key in seen_commits:
                    continue
                seen_commits.add(key)
                repo_counts[rname] += 1
                if re.match(r"^\d{4}-\d{2}-\d{2}$", dkey):
                    daily[dkey]["gt"] += 1
                for cm in re.findall(r"Co-Authored-By:\s*([^\n<]+)", body, re.I):
                    partner = cm.strip()
                    if UNRELEASED_MODEL_RE.search(partner):
                        continue
                    coauthors[partner] += 1
        except Exception:
            continue

    return {
        "total_commits": sum(repo_counts.values()),
        "repos_shipped": len(repo_counts),
        "top_repos": [{"repo": r, "commits": c} for r, c in repo_counts.most_common(12)],
        "coauthors": [{"partner": p, "commits": c} for p, c in coauthors.most_common(8)],
    }


def analyze_linguistics(candidate_prompts):
    word_lens = []
    please_n = 0
    thanks_n = 0
    slop_n = 0
    caps_n = 0
    exclaim_n = 0
    trust_n = 0
    sleep_n = 0
    verb_counts = collections.Counter()
    topic_counts = collections.Counter()

    spicy_cands = []
    happy_cands = []
    funny_cands = []

    for text, dkey, tool in candidate_prompts:
        words = re.findall(r"[A-Za-z']+", text)
        if not words:
            continue
        word_lens.append(len(words))
        low = text.lower()
        if re.search(r"\bplease\b", low):
            please_n += 1
        if re.search(r"\b(thanks|thank you|thx)\b", low):
            thanks_n += 1
        if "slop" in low:
            slop_n += 1
        alpha_chars = [c for c in text if c.isalpha()]
        is_caps = len(alpha_chars) >= 12 and (sum(1 for c in alpha_chars if c.isupper()) / len(alpha_chars)) >= 0.65
        if is_caps:
            caps_n += 1
        if "!!!" in text:
            exclaim_n += 1
        if "i trust you" in low:
            trust_n += 1
        if re.search(r"going to sleep|while i sleep|overnight", low):
            sleep_n += 1

        for w in [x.lower() for x in words]:
            if w in ACTION_VERBS:
                verb_counts[w] += 1
            elif len(w) >= 4 and w not in STOPWORDS:
                topic_counts[w] += 1

        # Bucket starter quotes
        if is_caps or "slop" in low or re.search(r"\b(garbage|ugly|broken|terrible|yuck|wtf|stop)\b", low):
            tag = "Slop Police" if "slop" in low else ("All-Caps Intervention" if is_caps else "Direct Feedback")
            spicy_cands.append({"quote": text, "date": dkey, "tool": tool, "tag": tag})
        elif "!!!" in text or re.search(r"\b(10/10|love it|exceptional|beautiful|awesome|amazing|sick|i trust you)\b", low):
            tag = "Peak Hype" if "!!!" in text else "Pure Joy"
            happy_cands.append({"quote": text, "date": dkey, "tool": tool, "tag": tag})
        elif re.search(r"\b(lol|haha|lmao|weird|game|husband|wife|kid|cat|dog|music|song)\b", low):
            funny_cands.append({"quote": text, "date": dkey, "tool": tool, "tag": "Side Quest"})

    n = max(len(word_lens), 1)
    ling = {
        "prompts_analyzed": len(word_lens),
        "median_words": int(statistics.median(word_lens)) if word_lens else 0,
        "short_punchy_pct": round(100.0 * sum(1 for x in word_lens if x <= 15) / n, 1),
        "deep_brief_pct": round(100.0 * sum(1 for x in word_lens if x >= 60) / n, 1),
        "please_pct": round(100.0 * please_n / n, 1),
        "thanks_pct": round(100.0 * thanks_n / n, 1),
        "slop_callouts": slop_n,
        "caps_yells": caps_n,
        "exclaim_bursts": exclaim_n,
        "trust_moments": trust_n,
        "sleep_handoffs": sleep_n,
        "top_verbs": [{"verb": v, "count": c} for v, c in verb_counts.most_common(8)],
        "top_topics": [{"word": w, "count": c} for w, c in topic_counts.most_common(12)],
    }

    # Deduplicate candidate quotes
    def dedup(lst, limit):
        seen = set()
        res = []
        for item in lst:
            k = item["quote"].lower()[:60]
            if k not in seen:
                seen.add(k)
                res.append(item)
            if len(res) >= limit:
                break
        return res

    return ling, dedup(spicy_cands, 20), dedup(happy_cands, 20), dedup(funny_cands, 20)


def build_dynamic_copy_and_visuals(user_name, year, days_elapsed, headline, market_cost, ling, codex, archetype, peak_hour):
    """Generate unique, user-seeded jokes/headlines and 16-bit scene visuals so
    every person's AI Wrapped feels bespoke rather than recycling one template."""
    seed_src = f"{user_name}|{archetype.get('title','')}|{headline.get('total_tokens',0)}|{headline.get('git_commits',0)}"
    seed = sum((i + 1) * ord(ch) for i, ch in enumerate(seed_src))

    def pick(options, salt=0):
        return options[(seed + salt * 7) % len(options)]

    title_u = (archetype.get("title") or "").upper()
    days_off = max(0, days_elapsed - headline.get("active_days", 0))
    top_crew = ((codex.get("subagent_top_spenders") or codex.get("subagent_cast") or [{}])[0]).get("name") or "Your lead agent"
    top_crew_tok = ((codex.get("subagent_top_spenders") or codex.get("subagent_cast") or [{}])[0]).get("tokens") or 0
    if top_crew_tok >= 1e9:
        tok_str = f"{top_crew_tok / 1e9:.2f}B"
    elif top_crew_tok >= 1e6:
        tok_str = f"{top_crew_tok / 1e6:.0f}M"
    else:
        tok_str = f"{top_crew_tok:,}"

    compute_lines = [
        "Your fans never once spun down.",
        "Laptop on life support since spring.",
        "Half a datacenter in a backpack.",
        "Certified thermal-throttling legend.",
        "Silicon pushed well past its warranty.",
        "That battery health number is classified.",
        "Your CPU earned a sabbatical.",
    ]
    cost_lines = [
        "Flat-rate pricing was a mistake (for them).",
        "You turned a subscription into a compute heist.",
        "Somewhere a billing alert just tripped.",
        "The best arbitrage trade of the year.",
        "Enterprise token burn. Indie invoice.",
        "You definitely voided the unit economics.",
    ]
    rhythm_lines = [
        f"Only {days_off} days off. Touch grass? Never heard of it." if days_off <= 60 else f"{headline.get('active_days_pct', 0)}% of {year} spent shipping.",
        f"Only {days_off} quiet days all year." if days_off <= 60 else f"Showed up {headline.get('active_days', 0)} days in {year}.",
        f"Consistent enough to set a cron job by.",
        f"Your keyboard barely cooled down all {year}.",
    ]
    eras_lines = [
        "Zero nostalgia. Whatever ships wins.",
        "New model drops, old habit dies.",
        "Your tool stack never sat still.",
        "Built across distinct model eras.",
    ]
    effort_headlines = [
        "You never asked a model to keep it brief.",
        "Max reasoning, zero chill.",
        "Fast mode collected dust all year.",
        "Deep thought on every single diff.",
    ]
    effort_punchlines = [
        "You paid for the whole context window, you’re using it.",
        "Even the one-line tweaks got a dissertation.",
        "No shortcuts, no shallow answers.",
        "Every button earned maximum thinking tokens.",
    ]
    delegation_lines = [
        "Why code solo when you can dispatch a platoon?",
        "More background agents than human coworkers.",
        "You turned prompts into a staffed org chart.",
        "Delegation at industrial scale.",
        "Hands off the keyboard, fleet on the clock.",
    ]
    crew_lines = [
        f"{top_crew} carried {tok_str} tokens and never asked for equity.",
        f"{top_crew} clocked {tok_str} tokens without a single coffee break.",
        f"Put {top_crew} on the cap table already ({tok_str} tokens).",
        f"{top_crew} did the heavy lifting ({tok_str} tokens) while you shipped.",
    ]
    workstream_lines = [
        "Your real org chart.",
        "The repos that ate your year.",
        "Where the tokens actually went.",
        "What you obsessed over all year.",
    ]
    ling_lines = (
        ["Polite enough to survive the singularity.", "Manners intact, diffs merged."]
        if ling.get("please_pct", 0) >= 18
        else ["Short prompts. Fast diffs. Zero fluff.", "Direct. Surgical. No filler.", "High standards, sharper prompts."]
    )

    # Unique 16-bit mascot & atmosphere per user (never identical for everyone!)
    bots = ["terminal", "ai-brain", "rocket"]
    colors = ["orange", "pink", "gold", "lightblue", "green"]
    hats = ["crown", "hardhat", "wizard", "cap", "halo", "antennae", "lamp"]
    wildest_scenes = ["rocket-launch", "overdrive-rack", "ship-sprint", "orbital-beacon"]

    if "2 A.M." in title_u or peak_hour in (22, 23, 0, 1, 2, 3, 4):
        sky_mood = "midnight"
        hero_hat = "antennae"
    elif "DAWN" in title_u or peak_hour in (5, 6, 7, 8):
        sky_mood = "sunrise"
        hero_hat = "cap"
    elif "POLITE" in title_u:
        sky_mood = "dusk"
        hero_hat = "halo"
    elif "ULTRA-THINK" in title_u or "SPEC" in title_u:
        sky_mood = "blueprint"
        hero_hat = "wizard"
    elif "SLOP" in title_u or "SNIPER" in title_u:
        sky_mood = "midnight"
        hero_hat = "hardhat"
    else:
        sky_mood = pick(["midnight", "sunrise", "dusk", "blueprint"], 3)
        hero_hat = pick(hats, 5)

    copy = {
        "compute_headline": pick(compute_lines, 1),
        "cost_headline": pick(cost_lines, 2),
        "rhythm_headline": pick(rhythm_lines, 3),
        "eras_headline": pick(eras_lines, 4),
        "effort_headline": pick(effort_headlines, 5),
        "effort_punchline": pick(effort_punchlines, 6),
        "delegation_headline": pick(delegation_lines, 7),
        "crew_punchline": pick(crew_lines, 8),
        "workstreams_headline": pick(workstream_lines, 9),
        "linguistics_headline": pick(ling_lines, 10),
    }
    visuals = {
        "seed": seed,
        "hero_bot": pick(bots, 11),
        "hero_color": pick(colors, 13),
        "hero_hat": hero_hat,
        "sky_mood": sky_mood,
        "wildest_scene": pick(wildest_scenes, 17),
    }
    return copy, visuals


def assign_archetype(headline, cost, ling, codex, peak_hour=11, weekend_active=0, unified_models=None):
    deleg = headline["delegation_token_pct"]
    roi = cost["roi_multiplier"]
    active = max(headline["active_days"], 1)
    weekend_ratio = weekend_active / active
    main_threads = max(codex.get("main_threads", 0), 1)
    late_ratio = codex.get("late_night_threads", 0) / main_threads

    # Reasoning effort intensity
    eff = codex.get("reasoning_effort_detail") or []
    eff_tot = sum(e.get("tokens", 0) for e in eff) or 1
    eff_high = sum(e.get("tokens", 0) for e in eff if e.get("effort") in ("ultra", "persistent", "xhigh", "high"))
    high_effort_pct = (100.0 * eff_high / eff_tot) if eff else 0.0

    # Multi-lab balance (peaks near 50/50 split between Codex & Claude)
    tot_tok = max(headline["total_tokens"], 1)
    codex_share = headline["codex_tokens"] / tot_tok
    claude_share = headline["claude_tokens"] / tot_tok
    balance = min(codex_share, claude_share) * 2.0  # 0.0 (mono-lab) .. 1.0 (50/50)
    top_marathon = (codex.get("marathons") or [{}])[0].get("tokens", 0)

    # Score 14 distinct personality-driven archetypes so heavy multi-agent users
    # don't all collapse into the same generic label.
    candidates = [
        (
            (38 if peak_hour in (22, 23, 0, 1, 2, 3, 4) else 0) + min(45, late_ratio * 160) + min(20, ling.get("sleep_handoffs", 0) * 8),
            "THE 2 A.M. DEPLOYER",
            "Your best commits happen after everyone else closed their laptop. Your agents have never seen daylight.",
        ),
        (
            (46 if peak_hour in (5, 6, 7, 8) else 0) + min(30, headline["longest_streak"] * 0.7),
            "THE DAWN PATROL",
            "Shipping PRs before sunrise while the rest of the industry is still hitting snooze.",
        ),
        (
            min(85, max(0, (weekend_ratio - 0.20) * 420)) + (15 if weekend_active >= 40 else 0),
            "THE WEEKEND FOUNDER",
            "Saturdays and Sundays are just uninterrupted shipping sprints with zero calendar invites.",
        ),
        (
            min(50, ling["slop_callouts"] * 5.5) + min(35, ling["caps_yells"] * 3.5) + (12 if ling["please_pct"] < 5.0 else 0),
            "THE SLOP ASSASSIN",
            "Zero tolerance for generic AI boilerplate. High taste, sharp ALL-CAPS interventions, real commits.",
        ),
        (
            (42 if ling["median_words"] <= 12 and ling["prompts_analyzed"] >= 30 else 0)
            + min(38, max(0, (ling["short_punchy_pct"] - 45) * 1.4))
            + min(15, headline["git_commits"] / 150),
            "THE ONE-LINER SNIPER",
            "Why write a 3-page PRD when six surgical words and an Enter key ship the whole feature?",
        ),
        (
            (40 if ling["median_words"] >= 32 else 0) + min(45, max(0, (ling["deep_brief_pct"] - 18) * 1.8)),
            "THE SPEC WHISPERER",
            "You feed models crisp architecture briefs and watch them one-shot entire features cleanly.",
        ),
        (
            min(60, ling["please_pct"] * 3.0) + min(35, ling["thanks_pct"] * 5.0),
            "THE POLITE ARCHITECT",
            "When the AI uprising arrives, your manners have already secured you a corner office.",
        ),
        (
            min(55, ling["exclaim_bursts"] * 2.2) + min(35, ling.get("trust_moments", 0) * 9.0),
            "THE HYPE DIRECTOR",
            "Half ruthless editor, half biggest cheerleader — when the model nails it, everyone in the room hears about it.",
        ),
        (
            min(65, max(0, (high_effort_pct - 55) * 2.2)) + (20 if codex.get("tokens_total", 0) >= 15e9 else 0),
            "THE ULTRA-THINK MAXIMALIST",
            "You never once asked a model to keep it quick. Every button deserves a PhD dissertation.",
        ),
        (
            min(55, balance * 65) + min(30, len(unified_models or []) * 5.5),
            "THE POLYGLOT MERCENARY",
            "Zero lab loyalty. You pit frontier models against each other and ship with whoever wins the diff.",
        ),
        (
            min(50, headline["skills_installed"] * 1.6) + min(40, headline["connected_tools"] * 2.0),
            "THE PERSONAL OS ARCHITECT",
            "You didn't just use AI tools — you wired your whole machine into a custom-built studio.",
        ),
        (
            min(60, headline["git_commits"] / 35.0) + min(30, headline["repos_shipped"] * 1.4),
            "THE COMMIT MACHINE",
            "Not token theater — pure shipping velocity measured in thousands of merged diffs.",
        ),
        (
            min(55, roi * 4.5) + min(35, cost["total_usd"] / 1400.0),
            "THE LAB CFO’S NIGHTMARE",
            "You turned flat-rate subscriptions into a private supercomputer and never looked back.",
        ),
        (
            min(50, top_marathon / 35e6) + min(35, headline["longest_streak"] * 0.65),
            "THE MARATHON BUILDER",
            "While others bounce between toy prompts, you lock into billion-token threads until it ships.",
        ),
    ]

    # Pick highest-scoring distinct archetype
    candidates.sort(key=lambda x: x[0], reverse=True)
    _, title, tagline = candidates[0]

    return {
        "title": title,
        "tagline": tagline,
        "traits": [
            {"label": "Delegation", "score": min(99, max(45, int(55 + deleg)))},
            {"label": "Multi-Tool", "score": min(99, max(55, 60 + headline["connected_tools"] * 4))},
            {"label": "Shipping", "score": min(99, max(50, int(60 + min(39, headline["git_commits"] / 40))))},
            {"label": "Consistency", "score": min(99, max(45, int(headline["active_days_pct"])))},
            {"label": "Directness", "score": min(99, max(50, int(98 - min(45, ling["please_pct"] * 1.5))))},
            {"label": "Ambition", "score": min(99, max(60, int(70 + min(29, roi * 2))))},
        ],
    }


def extract_all(home, year, user_name, extra_project_dirs=None):
    today = datetime.date.today()
    end_date = min(today, datetime.date(year, 12, 31))
    start_date = datetime.date(year, 1, 1)
    days_elapsed = max(1, (end_date - start_date).days + 1)

    daily = collections.defaultdict(lambda: {"cx": 0, "cl": 0, "cu": 0, "ag": 0, "gt": 0})
    hourly = collections.Counter()
    candidate_prompts = []

    codex = collect_codex(home, year, daily, hourly, candidate_prompts)
    claude = collect_claude(home, year, daily, hourly, candidate_prompts)
    cursor_m, ag_m = collect_cursor_and_ag(home, year, daily)
    skills_map = collect_skills(home)
    git_data = collect_git(home, year, daily, author_hint=user_name, extra_dirs=extra_project_dirs)
    ling, spicy_c, happy_c, funny_c = analyze_linguistics(candidate_prompts)

    # Build 365/YTD daily heatmap & streak
    daily_list = []
    cur_streak = 0
    best_streak = 0
    best_start = start_date.isoformat()
    best_end = start_date.isoformat()
    run_start = None
    active_days = 0
    weekday_active = 0
    weekend_active = 0
    best_day = (start_date.isoformat(), 0)

    for i in range(days_elapsed):
        d = start_date + datetime.timedelta(days=i)
        iso = d.isoformat()
        rec = daily[iso]
        score = rec["cx"] * 4 + rec["cl"] + rec["cu"] * 2 + rec["ag"] * 3 + rec["gt"] * 2
        daily_list.append({"d": iso, "s": score, **rec})
        if score > best_day[1]:
            best_day = (iso, score)
        if score > 0:
            active_days += 1
            if d.weekday() >= 5:
                weekend_active += 1
            else:
                weekday_active += 1
            if cur_streak == 0:
                run_start = iso
            cur_streak += 1
            if cur_streak >= best_streak:
                best_streak = cur_streak
                best_start = run_start
                best_end = iso
        else:
            cur_streak = 0

    # Unified Favorite Models (strictly publicly released names!)
    unified = []
    for m in claude["models"]:
        unified.append({
            "model": m["model"],
            "provider": detect_provider(m["model"]),
            "tool": "Claude Code",
            "tokens": m["tokens"],
            "metric": f"{m['messages']:,} turns · {m['tokens']/1e9:.2f}B tok" if m["tokens"] >= 1e9 else f"{m['messages']:,} turns · {m['tokens']/1e6:.0f}M tok",
            "score": m["tokens"],
        })
    for m in codex["models"]:
        unified.append({
            "model": m["model"],
            "provider": detect_provider(m["model"]),
            "tool": "Codex",
            "tokens": m["tokens"],
            "metric": f"{m['threads']:,} threads · {m['tokens']/1e9:.2f}B tok" if m["tokens"] >= 1e9 else f"{m['threads']:,} threads · {m['tokens']/1e6:.0f}M tok",
            "score": m["tokens"],
        })
    unified.sort(key=lambda x: x["score"], reverse=True)
    unified = unified[:7]

    # Monthly eras
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    eras = []
    for idx, label in enumerate(months, 1):
        ym = f"{year}-{idx:02d}"
        cx_m = sum(v["cx"] for k, v in daily.items() if k.startswith(ym))
        cl_m = sum(v["cl"] for k, v in daily.items() if k.startswith(ym))
        eras.append({
            "label": label,
            "codex_main": cx_m,
            "claude_cli": cl_m,
            "claude_sessions": claude["monthly_sessions"][ym],
            "cursor_commits": cursor_m[ym],
            "antigravity": ag_m[ym],
        })

    total_tokens = codex["tokens_total"] + claude["tokens_total"]
    codex_usd = round(codex["api_cost_usd"])
    claude_usd = round(claude["api_cost_usd"])
    total_usd = codex_usd + claude_usd
    no_cache_usd = round(codex["api_uncached_usd"] + claude["api_uncached_usd"])
    cache_saved_usd = max(0, no_cache_usd - total_usd)
    est_sub = 2400 if (codex_usd > 0 and claude_usd > 0) else 1200
    roi = round(total_usd / max(est_sub, 1), 1)

    deleg_pct = round(
        100.0 * (codex["tokens_subagent"] + codex["tokens_guardian"]) / max(codex["tokens_total"], 1), 1
    ) if codex["tokens_total"] > 0 else 0.0

    # Connected tools detected
    detected_agents = []
    if codex["main_threads"] > 0:
        detected_agents.append({"name": "Codex", "detail": f"{codex['main_threads']} threads"})
    if claude["sessions"] > 0 or claude["cli_prompts"] > 0:
        detected_agents.append({"name": "Claude Code", "detail": f"{claude['sessions']} sessions"})
    if sum(cursor_m.values()) > 0 or os.path.isdir(os.path.join(home, ".cursor")):
        detected_agents.append({"name": "Cursor", "detail": "Local AI IDE"})
    if sum(ag_m.values()) > 0:
        detected_agents.append({"name": "Antigravity", "detail": f"{sum(ag_m.values())} conversations"})
    if os.path.isdir(os.path.join(home, ".openclaw")):
        detected_agents.append({"name": "OpenClaw", "detail": "Local agent runtime"})
    if git_data["total_commits"] > 0:
        detected_agents.append({"name": "Git", "detail": f"{git_data['total_commits']:,} commits"})

    tool_stack = []
    if detected_agents:
        tool_stack.append({"category": "Detected AI Agents & Dev Tools", "color": "#FF3707", "tools": detected_agents})
    detected_names = {tool["name"].casefold() for tool in detected_agents}
    configured_mcp = [tool for tool in collect_mcp_integrations(home) if tool["name"].casefold() not in detected_names]
    if configured_mcp:
        tool_stack.append({"category": "Configured MCP Integrations", "color": "#E7A92C", "tools": configured_mcp})
    connected_tools_total = len(detected_agents) + len(configured_mcp)

    # Skills categorized
    skill_list = sorted(skills_map.keys())
    skills_by_cat = {"Installed Skills": skill_list} if skill_list else {}
    featured_skills = [
        {"name": s, "desc": skills_map[s], "uses": 0}
        for s in skill_list[:6]
    ]

    # Workstreams from top repos
    workstreams = [
        {
            "name": r["repo"],
            "codex_tokens": max(1, int(total_tokens * (r["commits"] / max(git_data["total_commits"], 1)))),
            "git_commits": r["commits"],
        }
        for r in git_data["top_repos"][:6]
    ]

    # Wildest day
    wd_iso = best_day[0]
    wd_counts = codex["daily_counts"][wd_iso]
    largest_events = sorted(codex["daily_events"].get(wd_iso, []), key=lambda event: event[3], reverse=True)[:5]
    wd_events = sorted(largest_events, key=lambda event: event[0])
    wd_events = [(tm.strftime("%I:%M %p"), tool, title, tokens) for tm, tool, title, tokens in wd_events]
    wd_timeline = [
        {"time": tm, "tool": tl, "title": ttl or "Active build sprint", "detail": f"{tok/1e6:.1f}M tokens" if tok >= 1e6 else "Local agent session"}
        for tm, tl, ttl, tok in wd_events
    ] or [
        {"time": "All Day", "tool": "AI Stack", "title": f"Peak activity day on {wd_iso}", "detail": f"{daily[wd_iso]['cx']} Codex · {daily[wd_iso]['cl']} Claude · {daily[wd_iso]['gt']} git commits"}
    ] if best_day[1] else []

    peak_hour = hourly.most_common(1)[0][0] if hourly else 11
    headline = {
        "total_tokens": total_tokens,
        "codex_tokens": codex["tokens_total"],
        "claude_tokens": claude["tokens_total"],
        "claude_output_tokens": claude["output_tokens"],
        "novels_written_equiv": max(1, int(claude["output_tokens"] / 106_000)) if claude["output_tokens"] else 0,
        "api_market_value_usd": total_usd,
        "agent_runtime_hours": codex["runtime_hours"],
        "agent_runtime_days": round(codex["runtime_hours"] / 24.0, 1),
        "total_sessions_direct": codex["main_threads"] + claude["sessions"],
        "total_subagents_and_reviews": codex["subagent_threads"] + codex["guardian_threads"] + claude["subagent_sessions"],
        "active_days": active_days,
        "active_days_pct": round(100.0 * active_days / days_elapsed, 1),
        "longest_streak": best_streak,
        "streak_start": best_start,
        "streak_end": best_end,
        "delegation_token_pct": deleg_pct,
        "connected_tools": connected_tools_total,
        "skills_installed": len(skill_list),
        "git_commits": git_data["total_commits"],
        "repos_shipped": git_data["repos_shipped"],
    }

    market_cost = {
        "total_usd": total_usd,
        "codex_usd": codex_usd,
        "claude_usd": claude_usd,
        "no_cache_usd": no_cache_usd,
        "cache_saved_usd": cache_saved_usd,
        "est_subscription_usd": est_sub,
        "roi_multiplier": roi,
        "macbooks_equiv": max(0, round(total_usd / 4000)),
        "lattes_equiv": max(0, round(total_usd / 7)),
    }

    archetype = assign_archetype(
        headline,
        market_cost,
        ling,
        codex,
        peak_hour=peak_hour,
        weekend_active=weekend_active,
        unified_models=unified,
    )
    copy_bundle, visuals_bundle = build_dynamic_copy_and_visuals(
        user_name,
        year,
        days_elapsed,
        headline,
        market_cost,
        ling,
        codex,
        archetype,
        peak_hour,
    )

    data = {
        "meta": {
            "user": user_name,
            "year": year,
            "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
            "days_elapsed": days_elapsed,
        },
        "headline": headline,
        "market_cost": market_cost,
        "rhythm": {
            "daily": daily_list,
            "hourly": [{"hour": h, "count": hourly[h]} for h in range(24)],
            "peak_hour": peak_hour,
            "codex_late_night_threads": codex["late_night_threads"],
            "weekday_active_days": weekday_active,
            "weekend_active_days": weekend_active,
        },
        "wildest_day": {
            "date": wd_iso,
            "tokens_total": wd_counts["tokens"],
            "activity_score": best_day[1],
            "git_commits": daily[wd_iso]["gt"],
            "cursor_commits": daily[wd_iso]["cu"],
            "claude_prompts": daily[wd_iso]["cl"],
            "codex_main": daily[wd_iso]["cx"],
            "codex_subagents": wd_counts["subagents"],
            "codex_guardian": wd_counts["reviews"],
            "claude_msgs": claude["daily_msgs"][wd_iso] or daily[wd_iso]["cl"],
            "claude_tools": claude["daily_tools"][wd_iso],
            "antigravity_runs": daily[wd_iso]["ag"],
            "timeline": wd_timeline,
        },
        "eras": eras,
        "unified_models": unified,
        "codex": {k: v for k, v in codex.items() if k not in ("daily_events", "daily_counts")},
        "claude": {k: v for k, v in claude.items() if k not in ("daily_msgs", "daily_tools", "monthly_sessions")},
        "workstreams": workstreams,
        "linguistics": ling,
        "moments": {
            "spicy": spicy_c[:5],
            "happy": happy_c[:5],
            "funny": funny_c[:5],
        },
        "ecosystem": {
            "connected_tools_total": connected_tools_total,
            "tool_stack": tool_stack,
            "skills_total": len(skill_list),
            "skills_by_category": skills_by_cat,
            "skill_meta": skills_map,
            "top_skills": [],
            "featured_skills": featured_skills,
            "openclaw_mb": 0,
        },
        "git": git_data,
        "archetype": archetype,
        "copy": copy_bundle,
        "visuals": visuals_bundle,
    }

    candidates = {
        "spicy_candidates": spicy_c,
        "happy_candidates": happy_c,
        "funny_candidates": funny_c,
        "wildest_day": wd_iso,
        "wildest_day_events": wd_events,
    }
    return data, candidates


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        super().end_headers()

    def log_message(self, format, *args):
        pass


def find_free_port(preferred=4173):
    for port in range(preferred, preferred + 40):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return 0


def serve_web(web_dir, preferred_port=4173, open_browser=True):
    port = find_free_port(preferred_port)
    handler = functools.partial(NoCacheHandler, directory=web_dir)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    actual_port = httpd.server_address[1]
    url = f"http://127.0.0.1:{actual_port}/"
    print(f"\nAI Wrapped 2026 running locally (100% private) at: {url}")
    print("Press Ctrl+C to stop.\n")
    if open_browser:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped local AI Wrapped server.")
        httpd.server_close()


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    default_web = os.path.abspath(os.path.join(script_dir, "..", "web"))

    parser = argparse.ArgumentParser(description="Generate and serve your 100% local AI Wrapped 2026.")
    parser.add_argument("--year", type=int, default=2026, help="Calendar year to analyze (default: 2026)")
    parser.add_argument("--name", type=str, default=None, help="Display name for your Wrapped")
    parser.add_argument("--projects-dir", action="append", default=[], help="Extra directory containing git repos")
    parser.add_argument("--web-dir", type=str, default=default_web, help="Path to web viewer directory")
    parser.add_argument("--out", type=str, default=None, help="Output JSON path (default: <web-dir>/data/wrapped-2026.json)")
    parser.add_argument("--candidates", type=str, default=None, help="Optional path to write candidate prompts for agent curation")
    parser.add_argument("--serve", action="store_true", help="Launch local HTTP server and open browser after extracting")
    parser.add_argument("--serve-only", action="store_true", help="Serve existing web-dir without re-extracting")
    parser.add_argument("--port", type=int, default=4173, help="Preferred localhost port (default: 4173)")
    parser.add_argument("--no-open", action="store_true", help="Do not auto-open browser when serving")
    args = parser.parse_args()

    if args.serve_only:
        serve_web(args.web_dir, preferred_port=args.port, open_browser=not args.no_open)
        return

    home = os.path.expanduser("~")
    user_name = detect_user_name(args.name)
    out_path = args.out or os.path.join(args.web_dir, "data", "wrapped-2026.json")
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    print(f"Scanning local {args.year} AI activity for {user_name} (100% read-only, zero uploads)...")
    data, candidates = extract_all(home, args.year, user_name, extra_project_dirs=args.projects_dir)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    print(f"Wrote {out_path}")
    print(
        f"Summary: {data['headline']['total_tokens']:,} tokens · "
        f"${data['headline']['api_market_value_usd']:,} est. API value · "
        f"{data['headline']['active_days']} active days · "
        f"{data['headline']['git_commits']:,} git commits · "
        f"Archetype: {data['archetype']['title']}"
    )

    if args.candidates:
        with open(args.candidates, "w", encoding="utf-8") as f:
            json.dump(candidates, f, indent=2)
        print(f"Wrote quote candidates to {args.candidates}")

    if args.serve:
        serve_web(args.web_dir, preferred_port=args.port, open_browser=not args.no_open)


if __name__ == "__main__":
    main()
