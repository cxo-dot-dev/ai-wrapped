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
import csv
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
from decimal import Decimal
from pathlib import Path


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
    }
    codex_home = os.environ.get("CODEX_HOME") or os.path.join(home, ".codex")
    if not os.path.isdir(codex_home):
        return out

    # Discover newest state_*.sqlite (handles state_4, state_5, state_6, etc.)
    state_dbs = sorted(
        glob.glob(os.path.join(codex_home, "state_*.sqlite")),
        key=lambda p: (os.path.getmtime(p), p),
        reverse=True,
    )
    db_path = state_dbs[0] if state_dbs else os.path.join(codex_home, "state_5.sqlite")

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

            if not is_sub and not is_guardian and title:
                clean_t = clean_prompt_text(title)
                if clean_t:
                    candidate_prompts.append((clean_t, dkey, "Codex"))
                if tok >= 50_000_000:
                    repo = os.path.basename((cwd or "").rstrip("/")) or "Workspace"
                    marathons.append({
                        "title": (title or "Deep Session").strip()[:78],
                        "date": dkey,
                        "tokens": tok,
                        "model": pub_model or "Codex",
                        "workstream": repo,
                    })
                out["daily_events"][dkey].append((dt.strftime("%I:%M %p"), "Codex", (title or "").strip()[:80], tok))
        conn.close()
      except Exception:
        pass

    # Fallback: scan Codex JSONL sessions (sessions/**/*.jsonl, archived_sessions/*.jsonl) & history.jsonl
    # for setups that don't use state_*.sqlite or have a different SQLite schema
    if out["main_threads"] == 0 and out["tokens_total"] == 0:
        jsonl_files = (
            glob.glob(os.path.join(codex_home, "sessions", "**", "*.jsonl"), recursive=True)
            + glob.glob(os.path.join(codex_home, "archived_sessions", "**", "*.jsonl"), recursive=True)
        )
        for jf in jsonl_files:
            sess_dt = None
            sess_tok = 0
            sess_model = None
            sess_effort = None
            sess_title = ""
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
                if sess_title:
                    out["daily_events"][dkey].append((sess_dt.strftime("%I:%M %p"), "Codex", sess_title[:80], sess_tok))

        # Also check codex history.jsonl for prompts if still empty
        hist_jsonl = os.path.join(codex_home, "history.jsonl")
        if os.path.exists(hist_jsonl):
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
                        if out["main_threads"] == 0:
                            daily[dkey]["cx"] += 1
                            hourly[dt.hour] += 1
                        cp = clean_prompt_text(obj.get("text") or obj.get("prompt") or "")
                        if cp:
                            candidate_prompts.append((cp, dkey, "Codex"))
            except Exception:
                pass

    # Optional runtime hours from thread_history_*.sqlite if present
    hist_dbs = sorted(
        glob.glob(os.path.join(codex_home, "thread_history_*.sqlite")),
        key=lambda p: (os.path.getmtime(p), p),
        reverse=True,
    )
    hist_db = hist_dbs[0] if hist_dbs else os.path.join(codex_home, "thread_history_1.sqlite")
    if os.path.exists(hist_db):
        try:
            conn = open_ro_sqlite(hist_db)
            tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            if "turns" in tables:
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
    }
    claude_dir = os.environ.get("CLAUDE_CONFIG_DIR") or os.path.join(home, ".claude")
    if not os.path.isdir(claude_dir):
        alt_claude = os.path.join(home, ".config", "claude")
        claude_dir = alt_claude if os.path.isdir(alt_claude) else claude_dir
    if not os.path.isdir(claude_dir):
        return out

    slash_counts = collections.Counter()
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
    model_tok = collections.Counter()
    model_msgs = collections.Counter()
    proj_root = os.path.join(claude_dir, "projects")
    if os.path.isdir(proj_root):
        for path in glob.glob(os.path.join(proj_root, "**", "*.jsonl"), recursive=True):
            is_sub = "subagents" in path.split(os.sep) or os.path.basename(path).startswith("agent-")
            saw_year = False
            try:
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    for line in f:
                        if not line.strip():
                            continue
                        try:
                            obj = json.loads(line)
                        except Exception:
                            continue
                        dt = parse_iso(obj.get("timestamp"))
                        if not dt or dt.year != year:
                            continue
                        saw_year = True
                        dkey = dt.strftime("%Y-%m-%d")
                        t_type = obj.get("type")
                        msg = obj.get("message") or {}

                        if t_type == "user":
                            out["daily_msgs"][dkey] += 1
                            content = msg.get("content")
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
                                out["tokens_total"] += tot
                                out["output_tokens"] += out_t
                                pub_model = format_public_model(msg.get("model"))
                                c_usd, u_usd = estimate_claude_cost(pub_model or "default", inp, out_t, cr, cc)
                                out["api_cost_usd"] += c_usd
                                out["api_uncached_usd"] += u_usd
                                if pub_model:
                                    model_tok[pub_model] += tot
                                    model_msgs[pub_model] += 1
                            content = msg.get("content")
                            if isinstance(content, list):
                                tc = sum(1 for item in content if isinstance(item, dict) and item.get("type") == "tool_use")
                                out["tool_calls"] += tc
                                out["daily_tools"][dkey] += tc
            except Exception:
                continue
            if saw_year:
                if is_sub:
                    out["subagent_sessions"] += 1
                else:
                    out["sessions"] += 1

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


def collect_cursor_usage(path, start_date, end_date, daily, hourly):
    """Read one personal dashboard export. Never copy labels or identifiers to the deck."""
    member = None
    cloud_ids = set()
    active = set()
    events = tokens = cloud_events = cloud_tokens = unpriced = free = missing_tokens = 0
    kinds = {"included": "included", "on-demand": "on_demand", "credit": "credit"}
    costs = collections.defaultdict(Decimal)
    with open(path, encoding="utf-8-sig", newline="") as stream:
        rows = csv.DictReader(stream, strict=True)
        canonical = {name.casefold(): name for name in (
            "Date", "User", "Total Tokens", "Cost", "Kind", "Cloud Agent ID",
            "Service Account Name", "Service Account ID",
        )}
        headers = [canonical.get(h.strip().casefold(), h.strip()) for h in rows.fieldnames or []]
        rows.fieldnames = headers
        if len(set(headers)) != len(headers) or not {"Date", "Total Tokens"}.issubset(headers):
            raise ValueError("Expected a Cursor usage events CSV with Date and Total Tokens.")
        service_fields = ("Service Account Name", "Service Account ID")
        if set(service_fields).intersection(headers) and "User" not in headers:
            raise ValueError("Team exports must include the User column.")
        for row in rows:
            if (row["Date"] or "").strip().casefold().startswith("# export incomplete"):
                raise ValueError("Cursor marked this export incomplete. Export a shorter date range.")
            if None in row or None in row.values():
                raise ValueError(f"Unexpected CSV field count on line {rows.line_num}.")
            if any(row.get(key, "").strip() for key in service_fields):
                raise ValueError("Export only your own Cursor events. Exclude service accounts.")
            if "User" in row:
                user = row["User"].strip().casefold()
                if not user or (member is not None and member != user):
                    raise ValueError("Filter the Cursor export to one identified member.")
                member = user

            dt = parse_iso(row["Date"].strip())
            if dt is None:
                raise ValueError(f"Invalid Cursor date on line {rows.line_num}.")
            if not start_date <= dt.date() <= end_date:
                continue
            price = row.get("Cost", "").strip()
            is_free = price.casefold() == "free"
            raw_tokens = row["Total Tokens"].strip()
            if not raw_tokens and (is_free or price in ("", "-")):
                missing_tokens += 1
            elif not re.fullmatch(r"[0-9]{1,18}", raw_tokens):
                raise ValueError(f"Invalid Total Tokens on line {rows.line_num}.")
            count = int(raw_tokens or 0)
            events += 1
            tokens += count  # The export already includes cached input and cloud usage.
            agent = row.get("Cloud Agent ID", "").strip()
            if agent:
                cloud_ids.add(agent)
                cloud_events += 1
                cloud_tokens += count

            day = dt.date().isoformat()
            active.add(day)
            daily[day]["cursor_events"] += 1
            daily[day]["cursor_tokens"] += count
            hourly[dt.hour] += 1

            if is_free:
                free += 1
            elif re.fullmatch(r"\$?-?[0-9]{1,12}(?:\.[0-9]+)?", price):
                kind = row.get("Kind", "").strip().casefold()
                costs[kinds.get(kind, "other")] += Decimal(price.lstrip("$"))
            else:
                unpriced += 1

    if not events:
        raise ValueError("No Cursor events found in the requested local date range.")
    return {
        "usage_events": events,
        "tokens_total": tokens,
        "missing_token_events": missing_tokens,
        "cloud_events": cloud_events,
        "cloud_agents": len(cloud_ids),
        "cloud_tokens": cloud_tokens,
        "active_days": len(active),
        "first_date": min(active),
        "last_date": max(active),
        "cost_usd": float(sum(costs.values())) if events > unpriced else None,
        "included_usd": float(costs["included"]),
        "on_demand_usd": float(costs["on_demand"]),
        "credit_usd": float(costs["credit"]),
        "other_usd": float(costs["other"]),
        "free_events": free,
        "unpriced_events": unpriced,
    }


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


def collect_skills(home):
    skills = {}
    for root in [
        os.path.join(home, ".agents", "skills"),
        os.path.join(home, ".claude", "skills"),
        os.path.join(home, ".codex", "skills"),
    ]:
        if not os.path.isdir(root):
            continue
        for entry in sorted(os.listdir(root)):
            skill_md = os.path.join(root, entry, "SKILL.md")
            if not os.path.isfile(skill_md):
                continue
            desc = ""
            try:
                txt = open(skill_md, "r", encoding="utf-8", errors="ignore").read(2500)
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
    ]:
        if cand and os.path.isdir(cand) and cand not in roots:
            roots.append(cand)

    repo_dirs = []
    for root in roots:
        for entry in os.listdir(root):
            full = os.path.join(root, entry)
            if os.path.isdir(os.path.join(full, ".git")):
                repo_dirs.append(full)

    seen_commits = set()
    repo_counts = collections.Counter()
    coauthors = collections.Counter()
    since = f"{year}-01-01"
    until = f"{year + 1}-01-01"

    for rdir in repo_dirs:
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
            if author_hint:
                cmd.append(f"--author={author_hint}")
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
        "median_words": int(statistics.median(word_lens)) if word_lens else 14,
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


def extract_all(home, year, user_name, extra_project_dirs=None, cursor_usage_csv=None):
    today = datetime.date.today()
    end_date = min(today, datetime.date(year, 12, 31))
    start_date = datetime.date(year, 1, 1)
    days_elapsed = max(1, (end_date - start_date).days + 1)

    day_defaults = {"cx": 0, "cl": 0, "cu": 0, "ag": 0, "gt": 0}
    if cursor_usage_csv:
        day_defaults.update(cursor_events=0, cursor_tokens=0)
    daily = collections.defaultdict(day_defaults.copy)
    hourly = collections.Counter()
    candidate_prompts = []

    cursor = None
    if cursor_usage_csv:
        cursor = collect_cursor_usage(cursor_usage_csv, start_date, end_date, daily, hourly)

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
        score += rec.get("cursor_events", 0)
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
            "claude_sessions": max(0, cl_m // 10),
            "cursor_commits": cursor_m[ym],
            "antigravity": ag_m[ym],
        })
        if cursor:
            for field in ("cursor_events", "cursor_tokens"):
                eras[-1][field] = sum(v[field] for k, v in daily.items() if k.startswith(ym))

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
    if cursor:
        detected_agents.append({"name": "Cursor", "detail": f"{cursor['usage_events']:,} usage events"})
    elif sum(cursor_m.values()) > 0 or os.path.isdir(os.path.join(home, ".cursor")):
        detected_agents.append({"name": "Cursor", "detail": "Local AI IDE"})
    if sum(ag_m.values()) > 0:
        detected_agents.append({"name": "Antigravity", "detail": f"{sum(ag_m.values())} conversations"})
    if os.path.isdir(os.path.join(home, ".openclaw")):
        detected_agents.append({"name": "OpenClaw", "detail": "Local agent runtime"})
    if git_data["total_commits"] > 0:
        detected_agents.append({"name": "GitHub", "detail": f"{git_data['total_commits']:,} commits"})

    tool_stack = [
        {"category": "Detected AI Agents & Dev Tools", "color": "#FF3707", "tools": detected_agents or [{"name": "GitHub", "detail": "Local Git"}]},
    ]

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
    wd_events = codex["daily_events"].get(wd_iso, [])[:5]
    wd_timeline = [
        {"time": tm, "tool": tl, "title": ttl or "Active build sprint", "detail": f"{tok/1e6:.1f}M tokens" if tok >= 1e6 else "Local agent session"}
        for tm, tl, ttl, tok in wd_events
    ] or [
        {"time": "All Day", "tool": "AI Stack", "title": f"Peak activity day on {wd_iso}", "detail": f"{daily[wd_iso]['cx']} Codex · {daily[wd_iso]['cl']} Claude · {daily[wd_iso]['gt']} git commits"}
    ]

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
        "connected_tools": len(detected_agents),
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
        "macbooks_equiv": max(1, round(total_usd / 4000)),
        "lattes_equiv": max(1, round(total_usd / 7)),
    }

    if cursor:
        # No per-repo attribution or comparable API list price in a usage export.
        headline["cursor_tokens"] = cursor["tokens_total"]
        headline["total_tokens"] += cursor["tokens_total"]
    archetype = assign_archetype(
        headline,
        market_cost,
        ling,
        codex,
        peak_hour=peak_hour,
        weekend_active=weekend_active,
        unified_models=unified,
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
            "tokens_total": sum(x[3] for x in wd_events),
            "codex_main": daily[wd_iso]["cx"],
            "codex_subagents": max(0, daily[wd_iso]["cx"] * 2),
            "codex_guardian": 0,
            "claude_msgs": claude["daily_msgs"][wd_iso] or daily[wd_iso]["cl"],
            "claude_tools": claude["daily_tools"][wd_iso],
            "antigravity_runs": daily[wd_iso]["ag"],
            "timeline": wd_timeline,
        },
        "eras": eras,
        "unified_models": unified,
        "codex": {k: v for k, v in codex.items() if k != "daily_events"},
        "claude": {k: v for k, v in claude.items() if k not in ("daily_msgs", "daily_tools")},
        "workstreams": workstreams,
        "linguistics": ling,
        "moments": {
            "spicy": spicy_c[:5] or [{"quote": "No spicy prompts captured yet — you stayed remarkably calm in 2026.", "date": end_date.isoformat(), "tool": "Local Logs", "tag": "Zen Mode"}],
            "happy": happy_c[:5] or [{"quote": "Shipped clean code all year with zero drama.", "date": end_date.isoformat(), "tool": "Local Logs", "tag": "Quiet Builder"}],
            "funny": funny_c[:5] or [{"quote": "Strictly business in 2026 — zero side quests detected.", "date": end_date.isoformat(), "tool": "Local Logs", "tag": "Locked In"}],
        },
        "ecosystem": {
            "connected_tools_total": len(detected_agents),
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
    }

    if cursor:
        data["cursor"] = cursor
        peak = data["wildest_day"]
        peak["cursor_events"] = daily[wd_iso]["cursor_events"]
        peak["cursor_tokens"] = daily[wd_iso]["cursor_tokens"]
        peak["tokens_total"] += peak["cursor_tokens"]
        if peak["cursor_events"]:
            peak["timeline"].insert(0, {
                "time": "All Day", "tool": "Cursor",
                "title": f"{peak['cursor_events']:,} Cursor usage events",
                "detail": f"{peak['cursor_tokens']:,} tokens",
            })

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
    parser.add_argument("--cursor-usage-csv", help="Path to one personal Cursor usage events CSV")
    parser.add_argument("--web-dir", type=str, default=default_web, help="Path to web viewer directory")
    parser.add_argument("--out", type=str, default=None, help="Output JSON path (default: <web-dir>/data/wrapped-2026.json)")
    parser.add_argument("--candidates", type=str, default=None, help="Optional path to write candidate prompts for agent curation")
    parser.add_argument("--serve", action="store_true", help="Launch local HTTP server and open browser after extracting")
    parser.add_argument("--no-serve", action="store_false", dest="serve", help="Extract without starting the viewer")
    parser.add_argument("--serve-only", action="store_true", help="Serve existing web-dir without re-extracting")
    parser.add_argument("--port", type=int, default=4173, help="Preferred localhost port (default: 4173)")
    parser.add_argument("--no-open", action="store_true", help="Do not auto-open browser when serving")
    args = parser.parse_args()

    out_path = args.out or os.path.join(args.web_dir, "data", "wrapped-2026.json")
    if args.cursor_usage_csv:
        if args.serve_only:
            parser.error("--serve-only skips extraction. Use --serve to import Cursor usage.")
        source = Path(args.cursor_usage_csv).absolute()
        web = Path(args.web_dir).absolute()
        if any(root in path.parents for path in (source, source.resolve())
               for root in (web, web.resolve())):
            parser.error("Keep the private Cursor CSV outside the viewer directory.")
        for target in (out_path, args.candidates):
            if target and Path(target).exists() and source.exists() and source.samefile(target):
                parser.error("Choose output paths separate from the private Cursor CSV.")

    if args.serve_only:
        serve_web(args.web_dir, preferred_port=args.port, open_browser=not args.no_open)
        return

    home = os.path.expanduser("~")
    user_name = detect_user_name(args.name)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    print(f"Scanning local {args.year} AI activity for {user_name} (100% read-only, zero uploads)...")
    try:
        data, candidates = extract_all(home, args.year, user_name, extra_project_dirs=args.projects_dir,
                                       cursor_usage_csv=args.cursor_usage_csv)
    except (csv.Error, OSError, ValueError) as exc:
        parser.error(str(exc))

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    print(f"Wrote {out_path}")
    print(
        f"Summary: {data['headline']['total_tokens']:,} tokens · "
        f"${data['headline']['api_market_value_usd']:,} est. API value for Codex and Claude Code · "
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
