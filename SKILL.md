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
   - For every curated quote, populate `public_quote` with the original quote if reviewed and safe to share, or a clean redacted version that preserves the joke or sentiment. This keeps funny, spicy, and joyful receipts available in Privacy Mode (`P`). If a quote cannot be safely shared, omit `public_quote`.
4. **Read-Only Telemetry Access:** Never modify `~/.claude`, `~/.codex`, `~/.cursor`, `~/.gemini`, or any Git repository.

---

## Step-by-Step Procedure

Treat this procedure as a baseline for the agent, not a fixed inventory of software or a required schema. Discover the current machine's tools and local data locations using read-only checks. Paths, database versions, transcript formats, and available metrics can differ by OS, app version, and configuration. A useful Wrapped may come from just one source. If a collector misses a tool or metric, inspect the actual local format, adapt or add a collector as appropriate, and continue with the available evidence. Leave unavailable data empty or explain the limitation; never substitute an example user's numbers or invent activity. Keep reusable fixes generic and carry them into the bundle rather than hardcoding any user's paths, project names, dates, or models.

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

Inspect the available local project directories first. Pass `--projects-dir` for extra directories containing Git repositories, including organization subdirectories. Check that runtime and turn counts are plausible whenever a tool exposes timings, and that transcript activity appears in the daily heatmap even when a CLI history is missing. For example, some Codex versions use `thread_turns.duration_ms`, while others use a different schema. Cumulative runtime can include concurrent agents.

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

Also discover the **broader AI ecosystem** separately from coding sessions. Inspect configured MCP server aliases (Codex, Claude Code, Cursor, and any other harness), enabled integrations or installed plugin manifests, and the current agent's available connected-tool inventory where accessible. Look for actual tool-call evidence in local session logs when available. The extractor discovers common local MCP configurations, but it cannot see every managed or remote integration automatically. Include stable, meaningful tool or service names once, group them by category, and describe whether they were observed in activity or merely configured. Do not treat a catalog cache, an installed-but-disabled integration, or an available tool as evidence of use. Never copy endpoints, commands, credentials, or private project identifiers. Mark private aliases with `private: true` and provide a reviewed `public_name` only when safe. Recompute the distinct count from the resulting lanes and keep both headline and ecosystem totals aligned. A small or empty ecosystem is valid.

When you find real 2026 sessions in any of those tools:
1. Merge their active dates into `rhythm.daily` and monthly totals into `eras`.
2. Add any **publicly released** model usage into `unified_models` (still strictly excluding any non-public, preview, or internal model IDs).
3. Add each detected tool into `ecosystem.tool_stack` and increment `headline.connected_tools` and `ecosystem.connected_tools_total`.
4. Include any great secret-free candidate prompts from those tools when curating quotes in Step 3.

After merging additional activity, recompute all dependent statistics together, including active days, streak dates, monthly totals, archetype traits, and the wildest day's activity score, counts and timeline. Obtain real per-day counts for the selected date; do not carry over a prior day's details or infer subagent/review counts. The extractor's default wildest-day score is a weighted activity heuristic (4 × direct Codex threads + Claude prompts + 2 × Cursor commits + 3 × Antigravity runs + 2 × Git commits). Adapt the inputs or scoring to available sources when it makes the story more meaningful, and set `wildest_day.score_explanation` to describe the calculation on the slide when it differs from the default. Count personal skills from explicit skill directories; plugin/catalog caches do not establish installation. If plugin skills are useful, verify installed plugins separately and report them distinctly.

### Step 3: Curate Comedy, Bespoke Archetype, Fresh Copy & Unique Visuals (~20 seconds)
Read `/tmp/ai-wrapped-candidates.json` (which contains only short candidate prompts and top-day activity summaries — never raw secrets). Using those real local receipts, customize **`web/data/wrapped-2026.json`** so it feels built **specifically for this user** (treat any demo deck or sample jokes — like *"hazard pay"*, *"cold sweat"*, *"in the woods"*, *"PhD thesis"*, or *"The Fleet Commander"* — strictly as **examples of tone, NOT copy to repeat verbatim**):

1. **`moments.spicy`** (up to 5 verbatim prompts where the user roasted bad output, called out slop, used ALL-CAPS, or set firm boundaries — funny, authentic, zero secrets, zero alpha/EAP names).
2. **`moments.happy`** (up to 5 verbatim prompts showing genuine excitement, `10/10` praise, trust, or late-night delegation).
3. **`moments.funny`** (up to 5 verbatim prompts showing hilarious side quests, founder existentialism, family/hobby builds, or out-of-context gold — NEVER referencing alpha/EAP models).
4. **`wildest_day.timeline`** (4–5 crisp chronological beats telling the story of their single biggest day of the year from the real timestamps in `candidates.json`).
5. **`archetype.title` AND `archetype.tagline` — MAKE IT BESPOKE & CREATIVE:**
   - **Do NOT settle for `"THE FLEET COMMANDER"` or a generic multi-agent label.** Most heavy AI builders run lots of agents and tokens — that's table stakes, not what makes *this* person funny or unique!
   - Look closely at their actual personality fingerprint: their funniest side quests, favorite projects, recurring obsessions, schedule quirks (2 AM deploys vs. 6 AM dawn sprints vs. weekend founder), prompting style (4-word sniper vs. 400-word spec writer vs. ALL-CAPS design roaster vs. ultra-polite), model switching habits, or wild skill collection.
   - Write a **sharp, original, 2–4 word ALL-CAPS `archetype.title`** (≤ 26 characters so it fits cleanly on the Slide 1 stamp and Slide 19 trading card badge) — e.g. `"THE 2 A.M. MIGRATOR"`, `"THE CSS PERFECTIONIST"`, `"THE SERIAL REWRITER"`, `"THE SIDE-QUEST GOBLIN"`, `"THE POLITE SABOTEUR"`, `"THE MCP HOARDER"`, `"THE ALL-CAPS DIRECTOR"`, `"THE WEEKEND FOUNDER"`, `"THE ONE-LINER SNIPER"`, `"THE ULTRA-THINK MAXIMALIST"` — paired with a witty 1–2 sentence **`archetype.tagline`** referencing their real 2026 receipts!
6. **`copy` (write your own jokes & slide headlines — `copy` starts empty!):**
   - Write fresh, original, witty one-liners directly into `copy` (`compute_headline`, `cost_headline`, `rhythm_headline`, `eras_headline`, `effort_headline`, `effort_punchline`, `delegation_headline`, `crew_punchline`, `workstreams_headline`, `linguistics_headline`).
   - There are no canned joke templates — invent jokes specifically for *this* user's real numbers, repos, late-night habits, tool stack, and quirks (keep each punchy, ~4–10 words so it fits cleanly in the poster layouts).
7. **`visuals` (unique 16-bit mascot & scene styling):**
   - `extract.py` picks a distinct `visuals` profile (`hero_bot`: `"terminal" | "ai-brain" | "rocket"`, `hero_color`: `"orange" | "pink" | "gold" | "lightblue" | "green"`, `hero_hat`: `"crown" | "hardhat" | "wizard" | "cap" | "halo" | "antennae" | "lamp"`, `sky_mood`: `"midnight" | "sunrise" | "dusk" | "blueprint"`, `wildest_scene`: `"rocket-launch" | "overdrive-rack" | "ship-sprint" | "orbital-beacon"`). Adjust these if a specific combo fits their archetype & wildest day even better so their 16-bit PNGs look uniquely theirs!

Delete `/tmp/ai-wrapped-candidates.json` right after updating `web/data/wrapped-2026.json`.

### Step 4: Audit Before Launching
Verify `web/data/wrapped-2026.json` has:
- Zero alpha / EAP / codename / preview model strings
- Zero API keys, tokens, or secrets
- Valid JSON syntax
- No placeholder quotes presented as verbatim receipts, and no sample-user dates, counts, model names, or project names in the actual slide copy or exports.
- The longest streak's dates agree with the heatmap. An ongoing streak should end on the last day covered by the data.
- Privacy Mode masks repository names, private session titles and quotes. Use a reviewed `public_quote` or a generic placeholder when a quote cannot safely be shared.

Click through the local deck and inspect Share Card Studio previews (including the wildest day and workstreams). Compare the viewer and exported statistics against the JSON, especially single-tool or empty sections and singular/plural counts. Fix recurring extraction, formatting, or rendering defects in `scripts/extract.py`, `web/app.js`, and `web/export.js` so subsequent runs benefit; never commit the user's generated JSON or candidates.

### Step 5: Launch Locally & Open Browser Automatically
Start the built-in no-cache local server and open the user's browser straight to Slide 1:

```bash
python3 scripts/extract.py --serve-only --web-dir web
```

Tell the user:
- Their local URL (e.g. `http://localhost:4173`)
- That everything ran 100% locally with zero uploads
- How to toggle **Privacy Mode (`P`)**, open the **Share Card Studio (`S` or download icon)**, or click **Download All Slides (.zip)** on the final slide for X’s 20-image slideshow.
