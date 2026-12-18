---
name: ai-wrapped
description: Generate a 100% local, interactive 2026 AI Wrapped deck (plus shareable 16-bit PNGs and 20-slide ZIP) from the user's local Claude Code, Codex, Cursor, Antigravity, OpenClaw, MCP/skills, and Git history — with zero uploads and strict alpha/EAP/secret scrubbing.
---

# AI Wrapped 2026 (Local-First Skill)

Generate the user's personal **2026 AI Wrapped** strictly on their local machine and launch the interactive web deck + PNG Share Studio automatically in their browser.

## Hard Privacy & Safety Rules (NON-NEGOTIABLE)

1. **100% Local Only:** Never upload raw transcripts, SQLite databases, prompts, or `wrapped-2026.json` to any remote server.
2. **ZERO Alpha / EAP / Unreleased Model Leaks:**
   - NEVER include any alpha, EAP, preview, canary, internal, codename, or unreleased model names anywhere in `wrapped-2026.json`, quotes, headlines, or summaries.
   - `scripts/extract.py` automatically filters unreleased/alpha/EAP model IDs via generic pattern matching — verify the final JSON contains only publicly released model names.
3. **ZERO Secrets or Sensitive Data:**
   - Never include API keys, bearer tokens, `.env` values, passwords, private emails, or confidential client names in quotes, timeline beats, or repo summaries.
   - Populate `public_quote` with a clean redacted version whenever a quote references an internal project or private name so Privacy Mode (`P`) works cleanly.
4. **Read-Only Telemetry Access:** Never modify `~/.claude`, `~/.codex`, `~/.cursor`, `~/.gemini`, or any Git repository.

---

## Step-by-Step Procedure

### Step 1: Locate or Clone the `ai-wrapped` Bundle
If this skill was installed locally, use its own folder (`scripts/extract.py` and `web/`).  
If the user pasted a link to `SKILL.md` without cloning first, clone cleanly into a local working directory (e.g., `./ai-wrapped-2026` or `/tmp/ai-wrapped-2026`):

```bash
git clone --depth 1 https://github.com/cxo-dot-dev/ai-wrapped.git ./ai-wrapped-2026
```

### Step 2: Inspect This Machine's Setup & Run the Local Extractor
**Important — every machine is set up differently!** Treat `scripts/extract.py` as a fast starting point, NOT the final source of truth. Different versions of Codex, Claude Code, Cursor, OS layouts, env vars, and repo folders store data in different places and schemas.

1. **Quickly inspect what actually exists on disk (read-only):**
   - Check env overrides (`CODEX_HOME`, `CLAUDE_CONFIG_DIR`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME`) and inspect directories like `~/.codex`, `~/.claude`, `~/.cursor`, `~/.gemini`, and where the user actually keeps their git repos (e.g. `~/projects`, `~/code`, `~/dev`, `~/work`, `~/github`, `~/Documents`).
   - Run the zero-dependency stdlib extractor:
     ```bash
     python3 scripts/extract.py --out web/data/wrapped-2026.json --candidates /tmp/ai-wrapped-candidates.json
     ```
     *(Optional flags: `--year 2026`, `--name "Display Name"`, `--projects-dir <dir>` — pass `--projects-dir` if their repos live elsewhere.)*

2. **Sanity-check the extracted numbers against what's actually on disk:**
   - If a tool the user clearly uses (e.g., Codex, Claude Code, Cursor, or Git) came back `0` or suspiciously low compared to the files you saw on disk, **their local version or schema differs from `extract.py`'s defaults** — DO NOT just accept `0`!
   - Inspect their actual local layout read-only and merge the real data into `web/data/wrapped-2026.json`:
     - **Codex variations:** Different versions store data in `state_*.sqlite` (with varying table/column names — inspect via `PRAGMA table_info(...)` / `.tables`), `thread_history_*.sqlite`, `sessions/YYYY/MM/DD/*.jsonl`, `archived_sessions/*.jsonl`, `history.jsonl`, or a custom `$CODEX_HOME`.
     - **Claude Code variations:** Check `$CLAUDE_CONFIG_DIR`, `~/.claude/projects/**/*.jsonl`, `~/.claude/history.jsonl`, `~/.config/claude`, or different JSONL usage field names.
     - **Cursor variations:** Check `~/.cursor/ai-tracking/`, `~/.cursor/projects/`, and `~/Library/Application Support/Cursor/User/globalStorage/state.vscdb` (or Linux/Windows equivalents).
     - **Git variations:** Check all folders where the user keeps repos and match both their `git config user.name` and `git config user.email` (or work + personal emails).
   - Patch or extend `web/data/wrapped-2026.json` (and `/tmp/ai-wrapped-candidates.json`) with the real numbers you discovered so every tool they actually used is accurately represented.

### Cursor on more than one machine

Keep the whole analysis offline. Local AI tracking records scored commits. A personal **Usage events** CSV can fill in usage from other machines and Cloud Agents. Chat history is a separate source.

1. If the user supplies a personal export, add `--cursor-usage-csv "/path/to/usage.csv"` to the extraction command above. Otherwise continue with local history and state the coverage. Never request an API key, read cookies, open the dashboard automatically, or search Downloads for private exports.
2. To explain how to get the file, direct the user to [Cursor Usage](https://cursor.com/dashboard/usage). In a team workspace, select **Filter usage → Member → your own account (you)**. Check the member and date range above **Usage events**, then choose **More actions for usage events → Export CSV**. Use the usage date picker, which can use UTC. Include the UTC days on either side of the local year if needed. Save one complete export outside the web directory and the checkout.
3. If the export says it stopped early, discard that attempt and re-export. Check the first and last local dates, event count, and any missing token or cost fields. Cloud Agent IDs count distinct observed agents. Cloud tokens and cached tokens are already in Total Tokens. Never add a second copy from another machine, an overlapping export, or a per-agent report. Show Cursor's usage cost separately from estimated API value. Included usage, credits, and on-demand entries describe the export, not an invoice.
4. For prompt highlights, inspect local `~/.cursor/projects/*/agent-transcripts/` and local conversation storage read-only. In JSONL, take the user's own text from user turns (often inside `<user_query>`). Exclude injected context, system notices, automated requests, subagents and tool results. Deduplicate mirrored turns by conversation and message ID, or by normalized text within the same conversation when IDs are missing. Check actual message timestamps. A file's modification date or chat update time cannot date an individual turn. A cached cloud conversation may only have a title. Never infer a prompt from that title, a usage row or a commit.
5. The CSV importer does not read prompts. If adding verified Cursor messages to the local prompt sample, apply the same privacy checks as in Step 3, recompute prompt statistics from the combined sample, and report its coverage separately. Keep raw transcripts and the CSV out of the viewer, commits and exports.

### Step 2b: Discover Any Other Local AI Tools & Sessions You’re Aware Of
Do **not** stop at just the built-in paths in `extract.py`! Check read-only for any other local AI coding / agent session logs on the user's machine (including your own agent's local history if different), such as:
- **Windsurf** (`~/.codeium/windsurf`)
- **OpenCode** (`~/.local/share/opencode`, `~/.opencode`)
- **Amp** (`~/.local/share/amp`)
- **Aider** (`~/.aider.chat.history.md`, project `.aider*` histories)
- **Cline / Roo Code** (`~/Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev` or `rooveterinaryinc.roo-cline`)
- **Goose** (`~/.local/share/Block/goose` or `~/.config/goose`)
- **Continue** (`~/.continue/sessions`)
- **Zed AI** (`~/Library/Application Support/Zed` / `~/.local/share/zed`)
- **Gemini CLI / Copilot CLI / Warp AI / Factory / Devin / custom local agent logs**

When you find real 2026 sessions in any of those tools:
1. Merge their active dates into `rhythm.daily` and monthly totals into `eras`.
2. Add any **publicly released** model usage into `unified_models` (still strictly excluding any non-public, preview, or internal model IDs).
3. Add each detected tool into `ecosystem.tool_stack` and increment `headline.connected_tools` and `ecosystem.connected_tools_total`.
4. Include any great secret-free candidate prompts from those tools when curating quotes in Step 3.

### Step 3: Curate the Comedy, Wildest Day & Bespoke Archetype (~15 seconds)
Read `/tmp/ai-wrapped-candidates.json` (which contains only short candidate prompts and top-day activity summaries — never raw secrets). Using those real local receipts, polish **five fields** in `web/data/wrapped-2026.json`:

1. **`moments.spicy`** (up to 5 verbatim prompts where the user roasted bad output, called out slop, used ALL-CAPS, or set firm boundaries — funny, authentic, zero secrets, zero alpha/EAP names).
2. **`moments.happy`** (up to 5 verbatim prompts showing genuine excitement, `10/10` praise, trust, or late-night delegation).
3. **`moments.funny`** (up to 5 verbatim prompts showing hilarious side quests, founder existentialism, family/hobby builds, or out-of-context gold — NEVER referencing alpha/EAP models).
4. **`wildest_day.timeline`** (4–5 crisp chronological beats telling the story of their single biggest day of the year from the real timestamps in `candidates.json`).
5. **`archetype.title` AND `archetype.tagline` — MAKE IT BESPOKE & CREATIVE:**
   - **Do NOT settle for `"THE FLEET COMMANDER"` or a generic multi-agent label.** Most heavy AI builders run lots of agents and tokens — that's table stakes, not what makes *this* person funny or unique!
   - Look closely at their actual personality fingerprint: their funniest side quests, favorite projects, recurring obsessions, schedule quirks (2 AM deploys vs. 6 AM dawn sprints vs. weekend founder), prompting style (4-word sniper vs. 400-word spec writer vs. ALL-CAPS design roaster vs. ultra-polite), model switching habits, or wild skill collection.
   - Write a **sharp, original, 2–4 word ALL-CAPS `archetype.title`** (≤ 26 characters so it fits cleanly on the Slide 1 stamp and Slide 19 trading card badge) — e.g. `"THE 2 A.M. MIGRATOR"`, `"THE CSS PERFECTIONIST"`, `"THE SERIAL REWRITER"`, `"THE SIDE-QUEST GOBLIN"`, `"THE POLITE SABOTEUR"`, `"THE MCP HOARDER"`, `"THE ALL-CAPS DIRECTOR"`, `"THE WEEKEND FOUNDER"`, `"THE ONE-LINER SNIPER"`, `"THE ULTRA-THINK MAXIMALIST"` — paired with a witty 1–2 sentence **`archetype.tagline`** referencing their real 2026 receipts!

Delete `/tmp/ai-wrapped-candidates.json` right after updating `web/data/wrapped-2026.json`.

### Step 4: Audit Before Launching
Verify `web/data/wrapped-2026.json` has:
- Zero alpha / EAP / codename / preview model strings
- Zero API keys, tokens, or secrets
- Valid JSON syntax

### Step 5: Launch Locally & Open Browser Automatically
Start the built-in no-cache local server and open the user's browser straight to Slide 1:

```bash
python3 scripts/extract.py --serve-only --web-dir web
```

Tell the user:
- Their local URL (e.g. `http://localhost:4173`)
- That everything ran 100% locally with zero uploads
- How to toggle **Privacy Mode (`P`)**, open the **Share Card Studio (`S` or download icon)**, or click **Download All Slides (.zip)** on the final slide for X’s 20-image slideshow.
