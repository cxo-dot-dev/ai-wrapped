# AI Wrapped 2026

**100% local, zero-upload "Spotify Wrapped" across Claude Code, Codex, Cursor, Antigravity, OpenClaw, and your Git history — with 16-bit collectible posters and a 1-click 20-slide PNG pack for X, LinkedIn, and Instagram.**

Built by [Claire Vo](https://cxo.dev) (Founder of [cxo.dev](https://cxo.dev) & Host of [How I AI](https://www.youtube.com/@howiaipodcast)).  
Live example: **[cxo.dev/wrapped](https://cxo.dev/wrapped)**

---

## Privacy First

- **Zero backend. Zero uploads. Zero API keys.**
- Every script is plain, readable Python standard library (`scripts/extract.py`) with zero external dependencies.
- **Automatic Secret Scrubbing:** API keys, tokens, `.env` secrets, and any non-public/preview model IDs are automatically excluded before anything renders.
- **Privacy Mode (`P`):** One toggle masks private repo and project names across every slide and exported PNG.

---

## Quickstart (20 Seconds)

### Option 1: Tell Your Agent (Recommended — Best Quote Curation)

Paste this prompt into **Claude Code**, **Codex**, **Cursor**, or **Antigravity**:

```text
Read https://raw.githubusercontent.com/cxo-dot-dev/ai-wrapped/main/SKILL.md and generate my local 2026 AI Wrapped from my Claude Code, Codex, Cursor, and git history. Keep everything strictly local, scrub any secrets or non-public model IDs, and launch the interactive viewer in my browser.
```

Or install it as a reusable agent skill:

```bash
npx skills add cxo-dot-dev/ai-wrapped
```

### Option 2: Zero-Dependency Local Python Run

```bash
git clone https://github.com/cxo-dot-dev/ai-wrapped.git
python3 ai-wrapped/scripts/extract.py --serve
```

Your browser opens automatically to `http://localhost:4173` with your full interactive deck, Share Card Studio (`S`), Collectible Poster, and **Download All Slides (.zip)** ready for X’s 20-image slideshow.

### Option 3: `npx` One-Liner

```bash
npx @cxo-dot-dev/ai-wrapped
```

---

### Optional Cursor usage across machines

If you already have a personal Cursor **Usage events** export, point the extractor at one complete CSV. The import runs offline. No credentials, browser automation or API calls are required.

```bash
python3 scripts/extract.py --cursor-usage-csv "$HOME/Downloads/usage.csv" --serve
```

[How to export and check your Cursor data](SKILL.md#cursor-on-more-than-one-machine). Keep the CSV outside the repository and the served folder. It can contain names, emails, repository details and agent IDs. Team exports must be filtered to your own account. The importer rejects multiple members, service accounts and exports marked incomplete.

The importer uses local calendar dates and the **Total Tokens** column, including cache. Cloud usage is a subset of that total. Cursor cost fields describe usage. They do not establish what you paid. The CSV contains no prompt text.

## What It Scans (Read-Only)

| Source | Local Path | What’s Extracted |
|---|---|---|
| **Claude Code** | `~/.claude/projects`, `~/.claude/history.jsonl`, `~/.claude/scheduled-tasks` | Sessions, turns, token buckets, public model mix, slash commands, subagents, prompt style |
| **Codex** | `~/.codex/state_5.sqlite`, `~/.codex/thread_history_1.sqlite` | Threads, agent runtime hours, token spend, reasoning effort, named subagent cast, Guardian reviews |
| **Cursor** | `~/.cursor/ai-tracking`, optional personal usage CSV | Scored AI commits plus exported events, tokens, unique cloud agents and usage costs when available |
| **Antigravity / Gemini** | `~/.gemini/antigravity-cli`, `~/.gemini/antigravity` | Conversation counts & active dates |
| **Skills & MCPs** | `~/.agents/skills`, `~/.claude/skills`, `~/.codex/config.toml`, `~/.cursor/mcp.json` | Installed custom skills & connected tool ecosystem |
| **Other Local AI Agents** | Auto-discovered by `SKILL.md` | Windsurf, OpenCode, Amp, Aider, Cline/Roo Code, Goose, Continue, Zed AI, Gemini CLI & any other local session logs your agent finds |
| **Git Shipping Receipts** | `~/projects`, `~/code`, `~/dev`, `~/src` | Commits authored by you, deduplicated by canonical remote + commit SHA, plus AI co-authors |

Only have **one** tool (e.g., only Claude Code or only Cursor)? The web viewer automatically adapts and skips empty sections so your deck still looks sharp.

---

## Sharing & Exporting

- **Single Slide PNG (`S` or footer download icon):** Opens the live **Share Card Studio** with `4:5 Feed` (`1080×1350`), `16:9 X Card` (`1600×900`), and `9:16 Story` (`1080×1920`) formats, 4 flat Pantone CXO palettes (`CXO Ink`, `Paper`, `Cobalt`, `Gold`), 1-click **Copy PNG Image**, and **Download PNG**.
- **All Slides Pack (`.zip`):** Click **Download All Slides (.zip)** on the final slide or inside the Share Card Studio to bundle cleanly numbered PNGs (`01-cover.png` … `20-cta.png`) ready to drop straight into X’s 20-image carousel or LinkedIn/Instagram.

---

## Contributing

PRs welcome! Adding a new local AI tool (Windsurf, Aider, Cline, OpenCode, Zed, Amp) is just one read-only collector function in `scripts/extract.py`.

## License

MIT © 2026 CXO.dev / Claire Vo
