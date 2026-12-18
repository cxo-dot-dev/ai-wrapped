import { renderToolLogos, renderProviderLogo } from "./logos.js";
import {
  drawCollectiblePoster,
  renderSlideCardCanvas,
  exportSlideToPng,
  exportAllSlidesZip,
  copyCanvasImageToClipboard,
  triggerDownload,
  FORMAT_DIMS,
} from "./export.js";
import { renderFleetScene, playPixelTransition, spawnEmojiEffect } from "./px-scenes.js";
import { cursorActivity, cursorEras } from "./cursor.js";
import { invaderCells, invaderInk } from "./invader.js";

const INVADER_COLORS_LIGHT = {
  red: "#FF3707",
  indigo: "#1A22D6",
  gold: "#C88A16",
  ink: "#1B1B18",
};
const INVADER_COLORS_DARK = {
  red: "#FF3707",
  indigo: "#7B86FF",
  gold: "#E7A92C",
  ink: "#FAFAF8",
};

function renderInvaderSvg(seed, { size = 24, onDark = false } = {}) {
  const cells = invaderCells(seed);
  const inkKey = invaderInk(seed);
  const fill = (onDark ? INVADER_COLORS_DARK : INVADER_COLORS_LIGHT)[inkKey] || (onDark ? "#FAFAF8" : "#1B1B18");
  const rects = [];
  for (let y = 0; y < cells.length; y++) {
    for (let x = 0; x < cells[y].length; x++) {
      if (cells[y][x]) rects.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    }
  }
  const h = Math.round((size * 7) / 8);
  return `<svg class="invader-svg" width="${size}" height="${h}" viewBox="0 0 8 7" shape-rendering="crispEdges" fill="${fill}" aria-hidden="true">${rects.join("")}</svg>`;
}

const state = {
  data: null,
  slide: 0,
  privacy: false,
  autoplay: false,
  autoplayTimer: null,
  animRaf: null,
  skillsTab: "Video, Audio & Media",
  posterFormat: "4:5",
  posterTheme: "ink",
  shareFormat: "4:5",
  shareTheme: "auto",
};

// Varied per-slide 16-bit transition styles + selective surprise emoji effects (never repetitive!)
const SLIDE_FX = {
  cover:          { wipe: "checker", col: "#FF3707" },
  compute:        { wipe: "columns", col: "#1B1B18" },
  cost:           { wipe: "blinds",  col: "#1B1B18", emojis: ["💸", "🪙", "💵", "🤯"], mode: "rain" },
  rhythm:         { wipe: "checker", col: "#1B1B18" },
  wildest:        { wipe: "iris",    col: "#FF3707", emojis: ["🏎️", "💨", "🔥", "💾"], mode: "zoom" },
  eras:           { wipe: "blinds",  col: "#1A22D6" },
  models:         { wipe: "columns", col: "#FF3707" },
  effort:         { wipe: "iris",    col: "#E7A92C", emojis: ["🧠", "⚡", "🎓"], mode: "burst" },
  delegation:     { wipe: "curtain", col: "#1A22D6" },
  crew:           { wipe: "iris",    col: "#1B1B18", emojis: ["👑", "👾", "🏆"], mode: "float" },
  workstreams:    { wipe: "blinds",  col: "#1B1B18" },
  linguistics:    { wipe: "columns", col: "#FF3707" },
  "moments-spicy":{ wipe: "curtain", col: "#1B1B18", emojis: ["🌶️", "🚨", "🤬", "💥"], mode: "burst" },
  "moments-happy":{ wipe: "iris",    col: "#E7A92C", emojis: ["🤩", "✨", "🙌", "🎉"], mode: "float" },
  "moments-funny":{ wipe: "checker", col: "#FF3707", emojis: ["😂", "💀", "👾"], mode: "burst" },
  os:             { wipe: "columns", col: "#1B1B18" },
  skills:         { wipe: "blinds",  col: "#FF3707" },
  receipts:       { wipe: "checker", col: "#E7A92C" },
  poster:         { wipe: "iris",    col: "#FF3707" },
  cta:            { wipe: "curtain", col: "#1B1B18", emojis: ["🏆", "👾", "🚀", "🔥"], mode: "float" },
};

const SLIDES = [
  { id: "cover", theme: "cover", light: false, label: "Cover" },
  { id: "compute", theme: "compute", light: false, label: "Year in Compute" },
  { id: "cost", theme: "cost", light: true, label: "API Market Value" },
  { id: "rhythm", theme: "rhythm", light: false, label: "318 Days & Streak" },
  { id: "wildest", theme: "wildest", light: true, label: "Wildest Day: Dec 4" },
  { id: "eras", theme: "eras", light: false, label: "2026 AI Eras" },
  { id: "models", theme: "models", light: true, label: "Favorite Models" },
  { id: "effort", theme: "effort", light: false, label: "Reasoning Effort" },
  { id: "delegation", theme: "delegation", light: false, label: "Delegation Flip" },
  { id: "crew", theme: "crew", light: true, label: "Meet Your 2026 Crew" },
  { id: "workstreams", theme: "workstreams", light: false, label: "Workstreams & Marathons" },
  { id: "linguistics", theme: "linguistics", light: true, label: "Prompting Fingerprint" },
  { id: "moments-spicy", theme: "moments-spicy", light: false, label: "Spicy Quotes" },
  { id: "moments-happy", theme: "moments-happy", light: false, label: "Pure Joy Quotes" },
  { id: "moments-funny", theme: "moments-funny", light: true, label: "Unhinged Side Quests" },
  { id: "os", theme: "os", light: false, label: "AI Studio Stack" },
  { id: "skills", theme: "skills", light: false, label: "68 Custom Skills" },
  { id: "receipts", theme: "receipts", light: true, label: "Git Receipts" },
  { id: "poster", theme: "poster", light: false, label: "Archetype & Poster" },
  { id: "cta", theme: "cta", light: false, label: "Share & CXO.dev" },
];

/* ---------- Formatting Helpers ---------- */
const fmtInt = (n) => Math.round(n || 0).toLocaleString("en-US");
const fmtUsd = (n) => `$${Math.round(n || 0).toLocaleString("en-US")}`;
const fmtUsdCompact = (n) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : `$${Math.round(n || 0)}`);

function fmtTokens(n) {
  if (!n) return "0";
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 100e9 ? 1 : 2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 100e6 ? 0 : 1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
  return String(n);
}

function fmtHour(h) {
  const hr = ((h % 24) + 24) % 24;
  const suffix = hr >= 12 ? "PM" : "AM";
  const twelve = hr % 12 === 0 ? 12 : hr % 12;
  return `${twelve}:00 ${suffix}`;
}

function fmtDateShort(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function displayModel(name) {
  if (!name) return "";
  return name;
}

function displayMarathonTitle(item, idx) {
  if (!state.privacy) return item.title;
  const map = [
    "ChatPRD · Automated Trust & Ops Marathon",
    "Backlog Triage & Classification Sprint",
    "CXO.dev · AI Platform Architecture",
    "ChatPRD · Support Tooling Migration",
    "CXO.dev · Core Repo Refactor & CLI",
  ];
  return map[idx] || `${item.workstream} · Deep Marathon`;
}

function displayRepo(name) {
  if (!state.privacy) return name;
  if (name.includes("client")) return "cxo-client-workspace";
  return name;
}

function buildSocialSummary(d) {
  const h = d.headline;
  const topModels = (d.unified_models || []).slice(0, 5).map((m) => m.model).join(", ");
  return [
    `My 2026 AI Wrapped (${d.archetype.title}) via cxo.dev/wrapped:`,
    d.cursor
      ? `• ${fmtTokens(h.total_tokens)} tokens including cache · ${fmtTokens(h.cursor_tokens)} via Cursor`
      : `• ${fmtTokens(h.total_tokens)} tokens processed (${fmtUsd(h.api_market_value_usd)} in API market value · ${d.market_cost.roi_multiplier}× sub arbitrage)`,
    d.cursor
      ? `• ${fmtInt(d.cursor.usage_events)} Cursor events · ${fmtInt(d.cursor.cloud_agents)} distinct cloud agent IDs`
      : `• ${fmtInt(h.agent_runtime_hours)} hrs (${h.agent_runtime_days} full days) of agent runtime`,
    `• Active ${h.active_days}/${d.meta.days_elapsed} days (${h.longest_streak}-day streak)`,
    topModels ? `• Top Models: ${topModels}` : null,
    `• ${h.delegation_token_pct}% delegated across ${d.codex.subagent_unique_names || 0} named subagents`,
    `• ${fmtInt(h.git_commits)} unique commits · ${h.connected_tools} tools · ${h.skills_installed} skills`,
    `• “Please” in ${d.linguistics.please_pct}% of prompts · ${d.linguistics.slop_callouts} “slop” callouts`,
    ``,
    `Run yours 100% locally → cxo.dev/wrapped (by Claire Vo · How I AI)`,
  ].filter(Boolean).join("\n");
}

/* ---------- DOM References ---------- */
const deckEl = document.getElementById("storyDeck");
const wipeCanvasEl = document.getElementById("wipeCanvas");
const fxLayerEl = document.getElementById("fxLayer");
const progressEl = document.getElementById("progressRail");
const viewportEl = document.getElementById("slideViewport");
const counterEl = document.getElementById("slideCounter");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shareSlideBtn = document.getElementById("shareSlideBtn");
const privacyBtn = document.getElementById("privacyToggle");
const privacyLabel = document.getElementById("privacyLabel");
const autoplayBtn = document.getElementById("autoplayToggle");
const autoplayLabel = document.getElementById("autoplayLabel");
const sourcesBtn = document.getElementById("sourcesBtn");
const sourcesDialog = document.getElementById("sourcesDialog");
const closeSourcesBtn = document.getElementById("closeSourcesBtn");
const jumpPosterBtn = document.getElementById("jumpPosterBtn");

const shareDialog = document.getElementById("shareDialog");
const shareDialogTitle = document.getElementById("shareDialogTitle");
const closeShareBtn = document.getElementById("closeShareBtn");
const sharePreviewCanvas = document.getElementById("sharePreviewCanvas");
const shareDimLabel = document.getElementById("shareDimLabel");
const shareFormatRow = document.getElementById("shareFormatRow");
const shareThemeRow = document.getElementById("shareThemeRow");
const sharePrivacyBtn = document.getElementById("sharePrivacyBtn");
const shareDownloadBtn = document.getElementById("shareDownloadBtn");
const shareCopyImgBtn = document.getElementById("shareCopyImgBtn");
const shareDownloadAllBtn = document.getElementById("shareDownloadAllBtn");
const shareXLink = document.getElementById("shareXLink");
const shareStatusNote = document.getElementById("shareStatusNote");

function renderProgress() {
  progressEl.innerHTML = SLIDES.map((s, idx) => {
    const cls = idx < state.slide ? "done" : idx === state.slide ? "active" : "";
    return `
      <button class="progress-seg ${cls}" type="button" data-goto="${idx}"
        aria-label="Go to slide ${idx + 1}: ${s.label}"
        aria-current="${idx === state.slide ? "step" : "false"}">
        <span class="progress-seg-track"><span class="progress-seg-fill"></span></span>
      </button>
    `;
  }).join("");

  progressEl.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => goTo(Number(btn.dataset.goto)));
  });
}

/* ---------- Individual Slide Renderers ---------- */
function renderCover(d) {
  const h = d.headline;
  const coverTools = d.cursor ? d.ecosystem.tool_stack.flatMap(group => group.tools.map(tool => tool.name)) : ["Claude Code", "Codex", "Cursor", "Antigravity", "OpenClaw", "GitHub"];
  const toolBadges = coverTools
    .map(
      (name) => `
      <span class="cover-tool-pill">
        ${renderToolLogos(name)}
        <span>${escapeHtml(name === "GitHub" ? "Git" : name)}</span>
      </span>`
    )
    .join("");

  return `
    <div class="slide-content cover-slide-content">
      <div class="cover-top-row">
        <div class="kicker">
          <span class="kicker-pill cover-pill-accent">AI WRAPPED 2026</span>
          <span>${d.cursor ? "LOCAL LOGS + CURSOR EXPORT" : "JAN 1 – DEC 17 · LOCAL RECEIPTS"}</span>
        </div>
        <div class="cover-live-status">
          <span class="cover-live-dot" aria-hidden="true"></span>
          <span>20 SLIDES · 100% ON-DEVICE</span>
        </div>
      </div>

      <div class="cover-hero">
        <div class="cover-copy-col">
          <div class="cover-owner-tag">${escapeHtml(d.meta.user).toUpperCase()}’S YEAR IN AI</div>
          <h1 class="cover-title">
            AI Wrapped<br/>
            <span class="accent-red"><em>2026</em></span>
          </h1>
          <p class="cover-hook">
            ${d.cursor ? `<strong>${fmtTokens(h.total_tokens)} tokens.</strong> Cursor accounted for <strong>${fmtTokens(h.cursor_tokens)}</strong> across ${fmtInt(d.cursor.active_days)} active days.` :
              `<strong>${fmtTokens(h.total_tokens)} tokens.</strong> <strong>${fmtUsd(h.api_market_value_usd)}</strong> in API damage. <strong>${d.linguistics.slop_callouts}</strong> slop roasts. One MacBook fan fighting for its life.`}
          </p>

          <div class="cover-stat-strip">
            <div class="cover-stat-card bar-red">
              <div class="cover-stat-val accent-red">${fmtTokens(h.total_tokens)}</div>
              <div class="cover-stat-lbl">TOKENS</div>
            </div>
            <div class="cover-stat-card bar-gold">
              <div class="cover-stat-val accent-gold">${d.cursor ? fmtTokens(h.cursor_tokens) : fmtUsdCompact(h.api_market_value_usd)}</div>
              <div class="cover-stat-lbl">${d.cursor ? "VIA CURSOR" : "API VALUE"}</div>
            </div>
            <div class="cover-stat-card bar-paper">
              <div class="cover-stat-val">${h.active_days}d</div>
              <div class="cover-stat-lbl">${h.longest_streak}D STREAK</div>
            </div>
          </div>

          <div class="cover-cta-row">
            <button id="startWrappedBtn" class="cta-btn cover-start-btn" type="button">
              Unwrap 2026 <span aria-hidden="true">→</span>
            </button>
            <span class="cover-key-hint">or press → / Space</span>
          </div>
        </div>

        <div class="cover-stage-frame">
          <canvas id="coverPxCanvas" class="px-stage-canvas" aria-label="Animated 16-bit Fleet Commander pixel diorama"></canvas>
          <div class="cover-stage-caption">
            <span class="cover-stage-archetype">👑 ${escapeHtml(d.archetype.title)}</span>
            <span class="cover-stage-meta">${d.codex.subagent_unique_names || (d.cursor ? 0 : 159)} CREW · ${h.skills_installed} SKILLS</span>
          </div>
        </div>
      </div>

      <div class="cover-tools-footer">
        <span class="cover-tools-label">VERIFIED FROM</span>
        <div class="cover-tools-list">${toolBadges}</div>
      </div>
    </div>
  `;
}

function renderCompute(d) {
  const h = d.headline;
  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">01 // SCALE 💻🔥</span><span>YOUR YEAR IN COMPUTE</span></div>
        <h2 class="hero-title">Your MacBook fan deserves <span class="accent-gold">hazard pay</span>.</h2>
      </div>
      <div>
        <div class="mega-num accent-gold">${fmtTokens(h.total_tokens)}</div>
        <p class="hero-sub">
          ${d.cursor ? `Tokens including cache across Cursor (<strong>${fmtTokens(h.cursor_tokens)}</strong>), Codex (<strong>${fmtTokens(h.codex_tokens)}</strong>) and Claude Code (<strong>${fmtTokens(h.claude_tokens)}</strong>).` :
            `Tokens processed locally across Codex (<strong>${fmtTokens(h.codex_tokens)}</strong>) and Claude Code (<strong>${fmtTokens(h.claude_tokens)}</strong>) — basically a small datacenter pretending to be a laptop.`}
        </p>
      </div>
      <div class="grid-3">
        <div class="glass-box">
          <div class="stat-label">Codex Agent Runtime</div>
          <div class="stat-value accent-gold">${fmtInt(h.agent_runtime_hours)} hrs</div>
          <div class="stat-note"><strong>${h.agent_runtime_days} full 24-hour days</strong> across ${fmtInt(d.codex.turns_count)} turns${d.cursor ? "" : " (~40 workweeks of AI labor)"}.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Claude Output Generated</div>
          <div class="stat-value">${fmtTokens(h.claude_output_tokens)}</div>
          <div class="stat-note">Pure generated output — roughly <strong>${fmtInt(h.novels_written_equiv)} full-length novels</strong> (zero of them licensed by Penguin).</div>
        </div>
        <div class="glass-box">
          ${d.cursor ? `
          <div class="stat-label">Cursor Cloud Agents</div>
          <div class="stat-value">${fmtInt(d.cursor.cloud_agents)}</div>
          <div class="stat-note">Distinct IDs across ${fmtInt(d.cursor.cloud_events)} events. Their <strong>${fmtTokens(d.cursor.cloud_tokens)} tokens</strong> count toward Cursor’s total.</div>` : `
          <div class="stat-label">Sessions &amp; Spawns</div>
          <div class="stat-value">${fmtInt(h.total_sessions_direct + h.total_subagents_and_reviews)}</div>
          <div class="stat-note"><strong>${fmtInt(h.total_sessions_direct)}</strong> direct sessions + <strong>${fmtInt(h.total_subagents_and_reviews)}</strong> subagents &amp; Guardian reviews.</div>`}
        </div>
      </div>
    </div>
  `;
}

function renderCursorCost(d) {
  const c = d.cursor;
  const showPrices = !state.privacy && c.cost_usd != null;
  const usd = n => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const stats = showPrices
    ? [["On-demand", usd(c.on_demand_usd)], ["Included", usd(c.included_usd)], ["Credit", usd(c.credit_usd)]]
    : [["Active days", fmtInt(c.active_days)], ["Cursor tokens", fmtTokens(c.tokens_total)], ["Cloud agent IDs", fmtInt(c.cloud_agents)]];
  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">02 // CURSOR USAGE</span><span>${fmtDateShort(c.first_date)} – ${fmtDateShort(c.last_date)}</span></div>
        <h2 class="hero-title">Your Cursor <em>${showPrices ? "usage value" : "activity"}</em>.</h2>
      </div>
      <div>
        <div class="mega-num" style="color:var(--cxo-ink)">${showPrices ? usd(c.cost_usd) : fmtInt(c.usage_events)}</div>
        <p class="hero-sub">${showPrices
          ? `Sum of reported costs across ${fmtInt(c.usage_events)} events. Included usage and credits can differ from what you paid. ${fmtInt(c.unpriced_events)} events had no price. Other costs totaled ${usd(c.other_usd)}.`
          : "Usage events in your Cursor export. Each cloud agent can produce multiple events."}</p>
      </div>
      <div class="grid-3">${stats.map(([label, value]) => `
        <div class="glass-box"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`).join("")}</div>
      <div class="stat-note">Separate API estimates for local logs only · Codex ${fmtUsd(d.market_cost.codex_usd)} · Claude Code ${fmtUsd(d.market_cost.claude_usd)}</div>
    </div>
  `;
}

function renderCost(d) {
  if (d.cursor) return renderCursorCost(d);
  const c = d.market_cost;
  const cxPct = Math.round((c.codex_usd / Math.max(c.total_usd, 1)) * 100);
  const clPct = 100 - cxPct;

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">02 // THE TAB YOU DIDN’T PAY 💸</span><span>MARKET API VALUE</span></div>
        <h2 class="hero-title">Two AI labs’ CFOs just woke up in a <em>cold sweat</em>.</h2>
      </div>

      <div>
        <div class="mega-num" style="color:var(--cxo-ink)">${fmtUsd(c.total_usd)}</div>
        <p class="hero-sub">
          Estimated 2026 <strong>market API cost</strong> (with full 90–95% prompt caching applied) across your local Codex &amp; Claude Code logs — and Claude only kept Jul–Dec on disk.
        </p>
      </div>

      <div class="cost-bar-wrap">
        <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:11.5px; gap:10px; flex-wrap:wrap">
          <span><strong style="color:#ff5b32">Codex API value: ${fmtUsd(c.codex_usd)}</strong> (${cxPct}%)</span>
          <span><strong style="color:#e7a92c">Claude Code (Jul–Dec): ${fmtUsd(c.claude_usd)}</strong> (${clPct}%)</span>
        </div>
        <div class="cost-split-bar">
          <div class="cost-seg-codex" style="width:${cxPct}%"></div>
          <div class="cost-seg-claude" style="width:${clPct}%"></div>
        </div>
        <div class="stat-note">Priced from 2026 API rate cards &amp; real sampled cache/output ratios (97.8% cache hit rate on Codex).</div>
      </div>

      <div class="grid-3">
        <div class="glass-box">
          <div class="stat-label">Subscription Arbitrage</div>
          <div class="stat-value accent-gold">${c.roi_multiplier}× ROI</div>
          <div class="stat-note">vs. ~${fmtUsd(c.est_subscription_usd)}/yr in flat-rate plans. You are literally the reason pricing pages get updated.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Prompt Caching Saved</div>
          <div class="stat-value accent-mint">${fmtUsd(c.cache_saved_usd)}</div>
          <div class="stat-note">Without prompt caching, this exact workload would have rung up at <strong>${fmtUsd(c.no_cache_usd)}</strong>.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">In Real-World Currency</div>
          <div class="stat-value">${c.macbooks_equiv} MacBooks</div>
          <div class="stat-note">Or <strong>${fmtInt(c.lattes_equiv)}</strong> San Francisco oat milk lattes. You chose tokens.</div>
        </div>
      </div>
    </div>
  `;
}

function renderRhythm(d) {
  const h = d.headline;
  const r = d.rhythm;
  const maxHour = Math.max(...r.hourly.map((x) => x.count), 1);

  const cells = r.daily.map((day) => {
    let lv = 0;
    if (day.s > 0) lv = 1;
    if (day.s >= 12) lv = 2;
    if (day.s >= 35) lv = 3;
    if (day.s >= 80) lv = 4;
    const cursor = d.cursor ? ` · ${fmtInt(day.cursor_events)} Cursor events · ${fmtTokens(day.cursor_tokens)} Cursor tokens` : "";
    const tip = `${fmtDateShort(day.d)}: ${day.cx} Codex · ${day.cl} Claude · ${day.gt} git commits${cursor}`;
    return `<div class="hm-cell" data-lv="${lv}" data-tip="${escapeHtml(tip)}" title="${escapeHtml(tip)}"></div>`;
  }).join("");

  const hourBars = r.hourly.map((item) => {
    const pct = Math.max(6, Math.round((item.count / maxHour) * 100));
    const isPeak = item.hour === r.peak_hour;
    const isNight = item.hour >= 0 && item.hour <= 4;
    const cls = isPeak ? "peak" : isNight ? "night" : "";
    return `<div class="hour-bar ${cls}" style="height:${pct}%" title="${fmtHour(item.hour)}: ${fmtInt(item.count)} events"></div>`;
  }).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">03 // CADENCE</span><span>ALWAYS ON</span></div>
        <h2 class="hero-title">Active <span class="accent-red">${h.active_days} of ${d.meta.days_elapsed}</span> days. Only <em>${d.meta.days_elapsed - h.active_days} days off</em> — were you in the woods?</h2>
      </div>

      <div class="heatmap-wrap">
        <div class="heatmap-header">
          <span>2026 DAILY AI ACTIVITY HEATMAP (JAN → DEC)</span>
          <span id="heatmapHoverInfo" class="accent-gold">Hover any square to inspect</span>
        </div>
        <div class="heatmap-grid">${cells}</div>
      </div>

      <div class="grid-3">
        <div class="glass-box">
          <div class="stat-label">Active Streak</div>
          <div class="stat-value accent-gold">${h.longest_streak} days</div>
          <div class="stat-note">${fmtDateShort(h.streak_start)} → ${fmtDateShort(h.streak_end)}${d.cursor ? "" : " (unbroken today)"}.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Peak Build Hour</div>
          <div class="stat-value">${fmtHour(r.peak_hour)}</div>
          <div class="stat-note">Plus <strong>${fmtInt(r.codex_late_night_threads)}</strong> midnight–5 AM Codex threads.</div>
          <div class="hourly-bars">${hourBars}</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Weekend Shipping</div>
          <div class="stat-value">${r.weekend_active_days} days</div>
          <div class="stat-note">Weekend days with live AI builds out of ${r.weekday_active_days + r.weekend_active_days} total active days.</div>
        </div>
      </div>
    </div>
  `;
}

function renderWildest(d) {
  const w = d.wildest_day;
  const [wy, wm, wd] = (w.date || "2026-12-04").split("-").map(Number);
  const dt = new Date(wy, (wm || 1) - 1, wd || 1);
  const dow = dt.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
  const mon = dt.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const fullDate = dt.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const dayPad = String(wd || 1).padStart(2, "0");
  const topTitle = w.headline || `${fullDate}: your single highest-intensity AI build sprint of ${wy}.`;

  const beats = (w.timeline || []).map((b) => `
    <div class="tl-item">
      <div>
        <span class="tl-time">${escapeHtml(b.time)}</span>
        <span class="tl-tool">${escapeHtml(b.tool)}</span>
      </div>
      <div>
        <div class="tl-title">${escapeHtml(b.title)}</div>
        <div class="tl-detail">${escapeHtml(b.detail)}</div>
      </div>
    </div>
  `).join("");

  return `
    <div class="slide-content">
      <div class="wildest-header">
        <div class="date-stamp" aria-label="${escapeHtml(fullDate)}, ${wy}">
          <div class="date-stamp-top">${dow} · ${mon}</div>
          <div class="date-stamp-day">${dayPad}</div>
          <div class="date-stamp-year">${wy}</div>
        </div>
        <div>
          <div class="kicker"><span class="kicker-pill">04 // YOUR WILDEST DAY</span><span>${w.tokens_total ? fmtTokens(w.tokens_total) + " TOKENS" : "PEAK 24H SPRINT"}</span></div>
          <h2 class="hero-title" style="font-size:clamp(28px,4.1vw,44px)">${escapeHtml(topTitle)}</h2>
        </div>
      </div>

      <div class="grid-3">
        <div class="glass-box">
          <div class="stat-label">Codex Swarm</div>
          <div class="stat-value accent-red">${fmtInt(w.codex_subagents)} subagents</div>
          <div class="stat-note">From <strong>${fmtInt(w.codex_main)}</strong> direct threads + <strong>${fmtInt(w.codex_guardian)}</strong> auto-reviews.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Claude Code Sprint</div>
          <div class="stat-value" style="color:var(--cxo-cobalt)">${fmtInt(w.claude_msgs)} msgs</div>
          <div class="stat-note">Triggering <strong>${fmtInt(w.claude_tools)}</strong> tool calls in a single day.</div>
        </div>
        <div class="glass-box">
          ${w.cursor_events ? `
          <div class="stat-label">Cursor</div>
          <div class="stat-value">${fmtTokens(w.cursor_tokens)} tokens</div>
          <div class="stat-note">${fmtInt(w.cursor_events)} usage events.</div>` : `
          <div class="stat-label">Antigravity Burst</div>
          <div class="stat-value">${fmtInt(w.antigravity_runs)} runs</div>
          <div class="stat-note">All running in parallel on the exact same day.</div>`}
        </div>
      </div>

      <div class="timeline-list">${beats}</div>
    </div>
  `;
}

function renderEras(d) {
  const maxCodex = Math.max(...d.eras.map((m) => m.codex_main), 1);
  const maxClaude = Math.max(...d.eras.map((m) => m.claude_cli + m.claude_sessions * 4), 1);
  const maxCursor = Math.max(...d.eras.map(cursorActivity), 1);
  const maxAg = Math.max(...d.eras.map((m) => m.antigravity), 1);

  const cols = d.eras.map((m) => {
    const cClaude = Math.round(((m.claude_cli + m.claude_sessions * 4) / maxClaude) * 58);
    const cCursor = Math.round((cursorActivity(m) / maxCursor) * 42);
    const cCodex = Math.round((m.codex_main / maxCodex) * 65);
    const cAg = Math.round((m.antigravity / maxAg) * 45);
    const cursor = d.cursor ? `${fmtInt(m.cursor_events)} events · ${fmtTokens(m.cursor_tokens)} tokens` : `${m.cursor_commits} scored`;
    const tip = `${m.label} 2026: Codex ${m.codex_main} threads | Claude ${m.claude_cli} CLI + ${m.claude_sessions} sessions | Cursor ${cursor} | Antigravity ${m.antigravity}`;
    return `
      <div class="era-col" title="${escapeHtml(tip)}">
        <div class="era-stack">
          ${cClaude > 0 ? `<div class="era-seg claude" style="height:${Math.max(4, cClaude)}px"></div>` : ""}
          ${cCursor > 0 ? `<div class="era-seg cursor" style="height:${Math.max(4, cCursor)}px"></div>` : ""}
          ${cCodex > 0 ? `<div class="era-seg codex" style="height:${Math.max(4, cCodex)}px"></div>` : ""}
          ${cAg > 0 ? `<div class="era-seg ag" style="height:${Math.max(4, cAg)}px"></div>` : ""}
        </div>
        <div class="era-month">${m.label}</div>
      </div>
    `;
  }).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">05 // YOUR 2026 ERAS</span><span>MULTI-TOOL EVOLUTION</span></div>
        <h2 class="hero-title">${d.cursor ? "Your stack, <em>month by month</em>." : "Loyalty is overrated — you moved in <em>three distinct eras</em>."}</h2>
      </div>

      <div>
        <div class="legend-row" style="margin-bottom:10px">
          <span class="legend-item"><span class="legend-swatch" style="background:var(--cxo-orange)"></span>Claude Code</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--cxo-teal)"></span>Cursor</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--cxo-gold)"></span>Codex</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--cxo-pink)"></span>Antigravity CLI</span>
        </div>
        <div class="eras-chart">${cols}</div>
      </div>

      <div class="grid-3">
        ${d.cursor ? cursorEras(d.eras, fmtTokens).map(({ label, val, note }) => `
          <div class="glass-box">
            <div class="stat-label">${label}</div>
            <div class="stat-value">${val} tokens</div>
            <div class="stat-note">${note}</div>
          </div>`).join("") : `
        <div class="glass-box">
          <div class="stat-label accent-coral">Q1 · Jan – Mar</div>
          <div class="stat-value" style="font-size:20px">Claude CLI + Cursor</div>
          <div class="stat-note"><strong>2,051</strong> Claude prompts in Jan–Feb alongside heavy Cursor Composer shipping.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label accent-gold">Q2–Q3 · Apr – Sep</div>
          <div class="stat-value" style="font-size:20px">Codex Ascent &amp; OpenClaw</div>
          <div class="stat-note">Codex grows <strong>10×</strong> from Jan to Sep while OpenClaw (${fmtInt(d.ecosystem.openclaw_mb)} MB) spins up in July.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label accent-pink">Q4 · Oct – Dec</div>
          <div class="stat-value" style="font-size:20px">Parallel Agent Fleet</div>
          <div class="stat-note">Codex surges to <strong>229/mo</strong> + Guardian reviews; Claude hits <strong>548</strong> sessions in Nov; Antigravity rockets to <strong>103</strong> in Dec.</div>
        </div>`}
      </div>
    </div>
  `;
}

function renderModels(d) {
  const list = d.unified_models || [];
  const maxScore = Math.max(...list.map((x) => x.score), 1);

  const barColor = (prov) => {
    if (prov === "Anthropic") return "#ff3707";
    if (prov === "OpenAI") return "#1b1b18";
    return "#5256cb";
  };

  const rowsHtml = list.map((item, i) => `
    <div class="model-row">
      <div class="rank-num">#${i + 1}</div>
      <div>${renderProviderLogo(item.provider)}</div>
      <div class="rank-main">
        <div class="rank-title">
          ${escapeHtml(displayModel(item.model))}
          <span class="provider-tag">${escapeHtml(item.tool)}</span>
        </div>
        <div class="rank-bar-bg">
          <div class="rank-bar-fill" style="width:${Math.max(12, Math.round((item.score / maxScore) * 100))}%; background:${barColor(item.provider)}"></div>
        </div>
      </div>
      <div class="rank-val">${escapeHtml(item.metric)}</div>
    </div>
  `).join("");

  const m1 = list[0]?.model || "Your #1 Model";
  const m2 = list[1]?.model;
  const modelHeading = m2
    ? `At the top of your stack: <em>${escapeHtml(m1)}</em> &amp; <em>${escapeHtml(m2)}</em>.`
    : `Your clear #1 model of 2026: <em>${escapeHtml(m1)}</em>.`;

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">06 // FAVORITE MODELS</span><span>ANTHROPIC · OPENAI · GOOGLE</span></div>
        <h2 class="hero-title">${modelHeading}</h2>
      </div>

      <div class="rank-list">${rowsHtml}</div>

      <div class="kicker" style="opacity:.68">
        <span>${d.cursor ? "LOCAL LOGS ONLY · CURSOR MODEL NAMES OMITTED" : "COMBINED ACROSS CLAUDE CODE, CODEX &amp; ANTIGRAVITY · RANKED BY COMPUTE FOOTPRINT"}</span>
      </div>
    </div>
  `;
}

function renderEffort(d) {
  const list = d.codex.reasoning_effort_detail || [];
  const totalTok = list.reduce((acc, x) => acc + x.tokens, 0) || 1;
  const highPlusTok = list
    .filter((x) => ["ultra", "persistent", "xhigh", "high"].includes(x.effort))
    .reduce((acc, x) => acc + x.tokens, 0);
  const highPlusPct = ((100 * highPlusTok) / totalTok).toFixed(1);
  const maxTok = Math.max(...list.map((x) => x.tokens), 1);

  const palette = {
    ultra: "#ff3707",
    persistent: "#f744bd",
    xhigh: "#e7a92c",
    high: "#abcfd2",
    medium: "#cfd0a2",
    low: "#6b7280",
  };
  const labels = {
    ultra: "Ultra (Max Autonomy)",
    persistent: "Persistent (Long-Horizon)",
    xhigh: "XHigh (Deep Reasoning)",
    high: "High",
    medium: "Medium",
    low: "Low (Fast)",
  };

  const rows = list.map((item, i) => `
    <div class="rank-row">
      <div class="rank-num" style="color:${palette[item.effort] || "#fff"}">0${i + 1}</div>
      <div class="rank-main">
        <div class="rank-title">${escapeHtml(labels[item.effort] || item.effort)}</div>
        <div class="rank-bar-bg">
          <div class="rank-bar-fill" style="width:${Math.max(4, Math.round((item.tokens / maxTok) * 100))}%; background:${palette[item.effort] || "#e7a92c"}"></div>
        </div>
      </div>
      <div class="rank-val">${fmtTokens(item.tokens)} · ${fmtInt(item.threads)} threads (${fmtTokens(item.avg_tokens)}/ea)</div>
    </div>
  `).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">07 // REASONING EFFORT</span><span>HOW HARD YOU MADE THEM THINK</span></div>
        <h2 class="hero-title"><span class="accent-gold">${highPlusPct}%</span> ran on <em>High, XHigh, Persistent, or Ultra</em>.</h2>
        <p class="hero-sub">Less than 0.5% ran on Low. You never once told a model to “keep it quick” — you made them write a PhD dissertation for every button.</p>
      </div>

      <div class="rank-list">${rows}</div>
    </div>
  `;
}

function renderDelegation(d) {
  const cx = d.codex;
  const h = d.headline;

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">08 // THE DELEGATION FLIP</span><span>MIDDLE MANAGEMENT FOR ROBOTS</span></div>
        <h2 class="hero-title"><span class="accent-mint">${h.delegation_token_pct}%</span> of your Codex compute ran inside <em>subagents &amp; reviewers</em>.</h2>
        <p class="hero-sub">You stopped doing the work and started managing a middle-management layer of AI agents who manage other AI agents.</p>
      </div>

      <div class="grid-3">
        <div class="glass-box">
          <div class="stat-label">Direct Sessions</div>
          <div class="stat-value">${fmtInt(h.total_sessions_direct)}</div>
          <div class="stat-note">Conversations you initiated directly across ${d.cursor ? "Codex and Claude Code" : "Codex, Claude, Cursor &amp; Antigravity"}.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Subagents Spawned</div>
          <div class="stat-value accent-mint">${fmtInt(cx.subagent_threads + d.claude.subagent_sessions)}</div>
          <div class="stat-note"><strong>${fmtInt(cx.subagent_threads)}</strong> Codex workers (${fmtTokens(cx.tokens_subagent)} tok!) + <strong>${fmtInt(d.claude.subagent_sessions)}</strong> Claude subagents.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Guardian Auto-Reviews</div>
          <div class="stat-value">${fmtInt(cx.guardian_threads)}</div>
          <div class="stat-note">Automated safety &amp; code-review passes running behind the scenes (${fmtTokens(cx.tokens_guardian)} tok).</div>
        </div>
      </div>

      <div class="glass-box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <div class="stat-label">Delegation Multiplier</div>
          <div class="stat-value accent-mint" style="font-size:26px">${(h.total_subagents_and_reviews / Math.max(h.total_sessions_direct, 1)).toFixed(1)}× background agents per direct session</div>
        </div>
        <span class="cast-pill">Next up: Meet your ${cx.subagent_unique_names || 159} named crew →</span>
      </div>
    </div>
  `;
}

function renderCrew(d) {
  const cx = d.codex;
  const topRuns = cx.subagent_cast || [];
  const topSpend = cx.subagent_top_spenders || [];
  const empOfYear = topRuns[0] || { name: "Herschel", count: 12, tokens: 980e6 };
  const biggestBrain = topSpend[0] || { name: "Aristotle", count: 10, tokens: 1.64e9 };
  const runnerUp = topRuns[1] || { name: "Huygens", count: 11, tokens: 1.56e9 };

  const rosterCards = topRuns.slice(0, 16).map((c) => `
    <div class="crew-card">
      ${renderInvaderSvg(c.name, { size: 24, onDark: false })}
      <div class="crew-card-body">
        <strong>${escapeHtml(c.name)}</strong>
        <span>${c.count}× · ${fmtTokens(c.tokens)}</span>
      </div>
    </div>
  `).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">09 // YOUR 2026 AI STAFF</span><span>${cx.subagent_unique_names || 0} NAMED SUBAGENTS DISPATCHED</span></div>
        <h2 class="hero-title"><em>${escapeHtml(biggestBrain.name)}</em> burned ${fmtTokens(biggestBrain.tokens)} tokens thinking hard. Classic ${escapeHtml(biggestBrain.name)}.</h2>
      </div>

      <div class="crew-podium">
        <div class="crew-award">
          <div class="crew-award-badge">🏆 Employee of the Year</div>
          <div class="crew-award-head">
            <div class="crew-award-name">${escapeHtml(empOfYear.name)}</div>
            ${renderInvaderSvg(empOfYear.name, { size: 40, onDark: true })}
          </div>
          <div class="crew-award-meta">${empOfYear.count} missions · ${fmtTokens(empOfYear.tokens)} tokens</div>
        </div>
        <div class="crew-award">
          <div class="crew-award-badge">🧠 Heaviest Thinker</div>
          <div class="crew-award-head">
            <div class="crew-award-name">${escapeHtml(biggestBrain.name)}</div>
            ${renderInvaderSvg(biggestBrain.name, { size: 40, onDark: true })}
          </div>
          <div class="crew-award-meta">${fmtTokens(biggestBrain.tokens)} tokens · ${biggestBrain.count} runs</div>
        </div>
        <div class="crew-award">
          <div class="crew-award-badge">⚡ Most Reliable Co-Pilot</div>
          <div class="crew-award-head">
            <div class="crew-award-name">${escapeHtml(runnerUp.name)}</div>
            ${renderInvaderSvg(runnerUp.name, { size: 40, onDark: true })}
          </div>
          <div class="crew-award-meta">${runnerUp.count} missions · ${fmtTokens(runnerUp.tokens)} tokens</div>
        </div>
      </div>

      <div>
        <div class="stat-label" style="margin-bottom:8px">Top 16 Crew Roster (Out of ${cx.subagent_unique_names || 159} Unique Agent Names)</div>
        <div class="crew-grid">${rosterCards}</div>
      </div>
    </div>
  `;
}

function renderWorkstreams(d) {
  const ws = d.workstreams.slice(0, 5);
  const maxTok = Math.max(...ws.map((x) => x.codex_tokens), 1);
  const wsHtml = ws.map((w, i) => `
    <div class="rank-row">
      <div class="rank-num">#${i + 1}</div>
      <div class="rank-main">
        <div class="rank-title">${escapeHtml(w.name)}</div>
        <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${Math.max(8, Math.round((w.codex_tokens / maxTok) * 100))}%; background:var(--cxo-gold)"></div></div>
      </div>
      <div class="rank-val">${fmtTokens(w.codex_tokens)} · ${fmtInt(w.git_commits)} commits</div>
    </div>
  `).join("");

  const marathonsHtml = d.codex.marathons.slice(0, 5).map((m, i) => `
    <div class="rank-row">
      <div class="rank-num">#${i + 1}</div>
      <div class="rank-main">
        <div class="rank-title">${escapeHtml(displayMarathonTitle(m, i))}</div>
        <div class="stat-note" style="margin-top:2px">${fmtDateShort(m.date)} · ${escapeHtml(displayModel(m.model))}</div>
      </div>
      <div class="rank-val accent-gold">${fmtTokens(m.tokens)}</div>
    </div>
  `).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">10 // TOP ALBUMS &amp; MARATHONS</span><span>WHERE YOUR BRAIN LIVED</span></div>
        <h2 class="hero-title">Most time spent shipping <em>${escapeHtml(ws[0]?.name || "your core repos")}</em>${ws[1] ? ` &amp; <em>${escapeHtml(ws[1].name)}</em>` : ""}.</h2>
      </div>

      <div class="grid-2">
        <div>
          <div class="stat-label" style="margin-bottom:8px">Top Workstreams</div>
          <div class="rank-list">${wsHtml}</div>
        </div>
        <div>
          <div class="stat-label" style="margin-bottom:8px">Heaviest Single Threads (Marathon Sessions)</div>
          <div class="rank-list">${marathonsHtml}</div>
        </div>
      </div>
    </div>
  `;
}

function renderLinguistics(d) {
  const l = d.linguistics;
  const verbs = l.top_verbs.slice(0, 6).map((v) => `<span class="chip"><strong>${escapeHtml(v.verb)}</strong> · ${v.count}</span>`).join("");
  const topics = l.top_topics.slice(0, 10).map((t) => `<span class="chip">${escapeHtml(t.word)}</span>`).join("");
  const cmds = d.claude.slash_commands.slice(0, 6).map((c) => `<span class="chip"><code>${escapeHtml(c.cmd)}</code> ×${c.count}</span>`).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">11 // PROMPTING FINGERPRINT</span><span>${fmtInt(l.prompts_analyzed)} PROMPTS ANALYZED</span></div>
        <h2 class="hero-title">“Please” in <em>${l.please_pct}%</em>. “Thanks” in <em>${l.thanks_pct}%</em>.<br/>When the AI uprising comes, you’re negotiating from strength.</h2>
      </div>

      <div class="grid-3">
        <div class="glass-box">
          <div class="stat-label">Median Prompt</div>
          <div class="stat-value">${l.median_words} words</div>
          <div class="stat-note"><strong>${l.short_punchy_pct}%</strong> are crisp ≤15-word directives; <strong>${l.deep_brief_pct}%</strong> are 60+ word specs.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Slop Detector</div>
          <div class="stat-value">${fmtInt(l.slop_callouts)} callouts</div>
          <div class="stat-note">Times you called out AI “slop” directly — plus <strong>${l.caps_yells}</strong> ALL-CAPS interventions.</div>
        </div>
        <div class="glass-box">
          <div class="stat-label">Hype &amp; Trust</div>
          <div class="stat-value">${fmtInt(l.exclaim_bursts)} !!!</div>
          <div class="stat-note">Triple-exclamation hype bursts, <strong>${l.trust_moments}</strong> “i trust you” moments &amp; <strong>${l.sleep_handoffs}</strong> overnight sleep handoffs.</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-box">
          <div class="stat-label" style="margin-bottom:8px">Favorite Action Verbs</div>
          <div class="pill-cloud">${verbs}</div>
          <div class="stat-label" style="margin:12px 0 8px">Top Slash Commands</div>
          <div class="pill-cloud">${cmds}</div>
        </div>
        <div class="glass-box">
          <div class="stat-label" style="margin-bottom:8px">Signature Prompt Vocabulary</div>
          <div class="pill-cloud">${topics}</div>
        </div>
      </div>
    </div>
  `;
}

function renderQuoteSpotlight(d, kind, kickerNum, kickerLabel, headingHtml) {
  const list = d.moments[kind] || [];
  const hero = list[0];
  const rest = list.slice(1, 5);
  const heroText = state.privacy && hero.public_quote ? hero.public_quote : hero.quote;

  const restCards = rest.map((q) => {
    const text = state.privacy && q.public_quote ? q.public_quote : q.quote;
    return `
      <article class="quote-card">
        <div class="quote-text">“${escapeHtml(text)}”</div>
        <div class="quote-meta">
          <span class="quote-tag">${escapeHtml(q.tag)}</span>
          <span>${fmtDateShort(q.date)} · ${escapeHtml(q.tool)}</span>
        </div>
      </article>
    `;
  }).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">${kickerNum} // ${kickerLabel}</span><span>VERBATIM 2026 RECEIPTS</span></div>
        <h2 class="hero-title" style="font-size:clamp(28px,4vw,42px)">${headingHtml}</h2>
      </div>

      <div class="hero-quote-box ${kind}">
        <div class="hero-quote-text">“${escapeHtml(heroText)}”</div>
        <div class="hero-quote-meta">
          <span class="quote-tag">${escapeHtml(hero.tag)}</span>
          <span>${fmtDateShort(hero.date)} · ${escapeHtml(hero.tool)}</span>
        </div>
      </div>

      <div class="quote-grid">${restCards}</div>
    </div>
  `;
}

function renderOS(d) {
  const eco = d.ecosystem;
  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">15 // ECOSYSTEM OF TOOLS</span><span>${eco.connected_tools_total} SEPARATE TOOLS WIRED INTO ONE MAC</span></div>
        <h2 class="hero-title" style="font-size:clamp(28px,4.2vw,44px)">More integrations than most <span class="accent-gold">Series B startups</span>.</h2>
      </div>

      <div class="eco-lanes">
        ${eco.tool_stack.map((lane, idx) => `
          <div class="eco-lane ${idx === eco.tool_stack.length - 1 ? "wide" : ""}">
            <div class="eco-lane-title">
              <span class="eco-dot" style="background:${lane.color}"></span>
              <span>${escapeHtml(lane.category)}</span>
            </div>
            <div class="eco-chips">
              ${lane.tools.map((t) => `
                <span class="eco-chip" title="${escapeHtml(t.name)} — ${escapeHtml(t.detail)}">
                  ${renderToolLogos(t.name)}
                  <strong>${escapeHtml(t.name)}</strong>
                </span>
              `).join("")}
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderSkills(d) {
  const eco = d.ecosystem;
  const cats = Object.keys(eco.skills_by_category);
  if (!eco.skills_by_category[state.skillsTab]) state.skillsTab = cats[0];
  const activeSkills = eco.skills_by_category[state.skillsTab] || [];

  const seen = new Set();
  const spotlight = [];
  for (const s of [...(eco.top_skills || []), ...(eco.featured_skills || [])]) {
    if (!seen.has(s.name) && spotlight.length < 6) {
      seen.add(s.name);
      spotlight.push(s);
    }
  }

  const spotlightHtml = spotlight.map((s) => `
    <div class="skill-feature-card">
      <div class="skill-feature-name">/${escapeHtml(s.name)}</div>
      <div class="skill-feature-desc">${escapeHtml(s.desc || "Custom workflow skill")}</div>
      <div class="skill-feature-meta">${s.uses > 0 ? `${fmtInt(s.uses)} attributed turns` : "Signature custom skill"}</div>
    </div>
  `).join("");

  const catTabs = cats.map((c) => `
    <button class="choice-btn ${c === state.skillsTab ? "active" : ""}" data-skill-cat="${escapeHtml(c)}" type="button">
      ${escapeHtml(c)} (${eco.skills_by_category[c].length})
    </button>
  `).join("");

  const skillPills = activeSkills.map((s) => `<span class="skill-pill" title="${escapeHtml((eco.skill_meta || {})[s] || s)}">/${escapeHtml(s)}</span>`).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">16 // YOUR PERSONAL SKILL OS</span><span>${eco.skills_total} CUSTOM SKILLS + ${d.claude.scheduled_tasks.length} CRON AGENTS</span></div>
        <h2 class="hero-title" style="font-size:clamp(28px,4vw,42px)">${eco.skills_total} custom skills wired into your <em>personal AI OS</em>.</h2>
      </div>

      <div>
        <div class="stat-label" style="margin-bottom:8px">Signature &amp; Most-Invoked Skills</div>
        <div class="skills-spotlight">${spotlightHtml}</div>
      </div>

      <div class="glass-box" style="padding:12px 14px">
        <div class="choice-row" style="margin-bottom:8px">${catTabs}</div>
        <div class="pill-cloud">${skillPills}</div>
      </div>
    </div>
  `;
}

function renderReceipts(d) {
  const g = d.git;
  const topRepos = g.top_repos.slice(0, 6);
  const maxC = Math.max(...topRepos.map((x) => x.commits), 1);

  const repoRows = topRepos.map((r, i) => `
    <div class="rank-row">
      <div class="rank-num">#${i + 1}</div>
      <div class="rank-main">
        <div class="rank-title">${escapeHtml(displayRepo(r.repo))}</div>
        <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${Math.round((r.commits / maxC) * 100)}%"></div></div>
      </div>
      <div class="rank-val">${fmtInt(r.commits)} commits</div>
    </div>
  `).join("");

  const partners = g.coauthors.slice(0, 6);
  const maxP = Math.max(...partners.map((x) => x.commits), 1);
  const partnerRows = partners.map((p, i) => `
    <div class="rank-row">
      <div class="rank-num">#${i + 1}</div>
      <div class="rank-main">
        <div class="rank-title">${escapeHtml(displayModel(p.partner))}</div>
        <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${Math.round((p.commits / maxP) * 100)}%; background:var(--cxo-cobalt)"></div></div>
      </div>
      <div class="rank-val">${fmtInt(p.commits)} co-authored</div>
    </div>
  `).join("");

  return `
    <div class="slide-content">
      <div>
        <div class="kicker"><span class="kicker-pill">17 // THE RECEIPTS</span><span>NOT JUST TOKEN THEATER</span></div>
        <h2 class="hero-title"><span class="accent-coral">${fmtInt(g.total_commits)} unique commits</span> shipped across <em>${g.repos_shipped} repos</em>.</h2>
      </div>

      <div class="grid-2">
        <div>
          <div class="stat-label" style="margin-bottom:8px">Top Shipped Repositories</div>
          <div class="rank-list">${repoRows}</div>
        </div>
        <div>
          <div class="stat-label" style="margin-bottom:8px">Top AI Co-Authors in Git History</div>
          <div class="rank-list">${partnerRows}</div>
        </div>
      </div>
    </div>
  `;
}

function renderPosterSlide(d) {
  const a = d.archetype;
  const traitsHtml = (a.traits || [])
    .slice(0, 6)
    .map((tr) => `<div class="poster-trait-cell"><span>${escapeHtml(tr.label)}</span><strong>${tr.score}</strong></div>`)
    .join("");

  return `
    <div class="slide-content">
      <div class="poster-layout">
        <div class="poster-controls-col">
          <div>
            <div class="kicker"><span class="kicker-pill">18 // YOUR 2026 ARCHETYPE 👑</span><span>COLLECTIBLE PRINT</span></div>
            <h2 class="hero-title" style="font-size:clamp(28px,3.7vw,42px); margin-top:8px">
              <span class="accent-red">${escapeHtml(a.title)}</span>
            </h2>
            <p class="hero-sub" style="font-size:14.5px; margin-top:8px">${escapeHtml(a.tagline)}</p>
          </div>

          <div class="poster-traits-strip">${traitsHtml}</div>

          <div class="control-group">
            <span class="control-label">Format</span>
            <div class="choice-row">
              <button class="choice-btn ${state.posterFormat === "4:5" ? "active" : ""}" data-fmt="4:5" type="button">4:5 Feed</button>
              <button class="choice-btn ${state.posterFormat === "9:16" ? "active" : ""}" data-fmt="9:16" type="button">9:16 Story</button>
              <button class="choice-btn ${state.posterFormat === "16:9" ? "active" : ""}" data-fmt="16:9" type="button">16:9 X Card</button>
            </div>
          </div>

          <div class="control-group">
            <span class="control-label">CXO.dev Palette</span>
            <div class="choice-row">
              <button class="choice-btn ${state.posterTheme === "ink" ? "active" : ""}" data-ptheme="ink" type="button"><span class="swatch-dot ink"></span>CXO Ink</button>
              <button class="choice-btn ${state.posterTheme === "paper" ? "active" : ""}" data-ptheme="paper" type="button"><span class="swatch-dot paper"></span>Paper</button>
              <button class="choice-btn ${state.posterTheme === "indigo" ? "active" : ""}" data-ptheme="indigo" type="button"><span class="swatch-dot indigo"></span>Cobalt</button>
              <button class="choice-btn ${state.posterTheme === "gold" ? "active" : ""}" data-ptheme="gold" type="button"><span class="swatch-dot gold"></span>Gold</button>
            </div>
          </div>

          <div class="poster-actions-row">
            <button id="downloadPosterBtn" class="arcade-btn accent-cta" type="button">
              Download High-Res PNG ↓
            </button>
            <button id="copyPosterImgBtn" class="arcade-btn paper" type="button">
              Copy Image 📋
            </button>
            <button id="copyCaptionBtn" class="arcade-btn red" type="button">
              Copy Summary
            </button>
          </div>
        </div>

        <div class="poster-preview-wrap">
          <canvas id="posterCanvas" class="poster-canvas" title="Click to open Share Card Studio" aria-label="2026 AI Wrapped 16-bit collectible poster preview"></canvas>
          <span class="poster-preview-hint">Click poster to open full-size Share Studio</span>
        </div>
      </div>
    </div>
  `;
}

function renderCtaSlide(d) {
  const tweetText = encodeURIComponent(buildSocialSummary(d));
  const xShareUrl = `https://twitter.com/intent/tweet?text=${tweetText}`;
  const liShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent("https://cxo.dev")}`;

  return `
    <div class="slide-content">
      <div class="px-stage-box">
        <canvas id="paradePxCanvas" class="px-stage-canvas parade" aria-label="16-bit CXO bots victory parade"></canvas>
      </div>

      <div>
        <h2 class="hero-title" style="font-size:clamp(30px,4.4vw,48px)">Your turn. <em>Drop the receipts.</em> 👾🔥</h2>
        <div class="cta-actions-row">
          <button id="ctaDownloadAllBtn" class="arcade-btn accent-cta" type="button">
            Download All 20 Slides (.zip) ↓
          </button>
          <button id="ctaDownloadPosterBtn" class="arcade-btn" type="button">
            Download Poster ↓
          </button>
          <a class="arcade-btn paper" href="${xShareUrl}" target="_blank" rel="noopener noreferrer">
            Post to X ↗
          </a>
          <button id="ctaCopyBtn" class="arcade-btn paper" type="button">
            Copy Summary 📋
          </button>
          <a class="arcade-btn paper" href="${liShareUrl}" target="_blank" rel="noopener noreferrer">
            LinkedIn ↗
          </a>
          <button id="replayWrappedBtn" class="arcade-btn red" type="button">
            ↺ Replay
          </button>
        </div>
      </div>

      <div class="grid-2">
        <a class="arcade-link-card" href="https://cxo.dev" target="_blank" rel="noopener noreferrer">
          <img src="./assets/brand/logo-cxo-dev-white.svg" alt="CXO.DEV" style="height:22px; width:auto; align-self:flex-start" />
          <div style="font-size:14px; line-height:1.4; opacity:.92">Where I help engineering &amp; product teams actually build with AI (no slideware, zero slop).</div>
          <div class="cta-promo-link">cxo.dev ↗</div>
        </a>

        <a class="arcade-link-card" href="https://www.youtube.com/@howiaipodcast" target="_blank" rel="noopener noreferrer">
          <div style="font-family:var(--font-mono); font-size:13px; font-weight:700; color:#ffca28">▶ HOW I AI ON YOUTUBE</div>
          <div style="font-size:14px; line-height:1.4; opacity:.92">Weekly live AI workflows, model benchmarks &amp; real builder chaos — hosted by Claire Vo.</div>
          <div class="cta-promo-link">youtube.com/@howiaipodcast ↗</div>
        </a>
      </div>
    </div>
  `;
}

/* ---------- Main Render Loop ---------- */
function stopPxAnim() {
  if (state.animRaf) {
    cancelAnimationFrame(state.animRaf);
    state.animRaf = null;
  }
}

function startPxLoop(canvasId, variant) {
  stopPxAnim();
  const el = document.getElementById(canvasId);
  if (!el || !window.PX) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  function loop(now) {
    const t = reduced ? 1.2 : (now - t0) / 1000;
    renderFleetScene(el, t, variant);
    if (!reduced) state.animRaf = requestAnimationFrame(loop);
  }
  state.animRaf = requestAnimationFrame(loop);
}

function render(withWipe = false) {
  if (!state.data) return;
  stopPxAnim();
  const meta = SLIDES[state.slide];
  deckEl.dataset.theme = meta.theme;
  deckEl.classList.toggle("theme-light", meta.light);

  renderProgress();

  const d = state.data;
  let html = "";
  switch (meta.id) {
    case "cover": html = renderCover(d); break;
    case "compute": html = renderCompute(d); break;
    case "cost": html = renderCost(d); break;
    case "rhythm": html = renderRhythm(d); break;
    case "wildest": html = renderWildest(d); break;
    case "eras": html = renderEras(d); break;
    case "models": html = renderModels(d); break;
    case "effort": html = renderEffort(d); break;
    case "delegation": html = renderDelegation(d); break;
    case "crew": html = renderCrew(d); break;
    case "workstreams": html = renderWorkstreams(d); break;
    case "linguistics": html = renderLinguistics(d); break;
    case "moments-spicy":
      html = renderQuoteSpotlight(d, "spicy", "12", "SPICY MOMENTS 🌶️", 'When the agents <span class="accent-red">pushed your buttons</span>.');
      break;
    case "moments-happy":
      html = renderQuoteSpotlight(d, "happy", "13", "PURE JOY ✨", 'When the models <span class="accent-gold">actually nailed it</span>.');
      break;
    case "moments-funny":
      html = renderQuoteSpotlight(d, "funny", "14", "UNHINGED & WHOLESOME 😂", 'Your funniest <span class="accent-red"><em>2026 side quests</em></span>.');
      break;
    case "os": html = renderOS(d); break;
    case "skills": html = renderSkills(d); break;
    case "receipts": html = renderReceipts(d); break;
    case "poster": html = renderPosterSlide(d); break;
    case "cta": html = renderCtaSlide(d); break;
  }

  viewportEl.innerHTML = html;
  counterEl.textContent = `${String(state.slide + 1).padStart(2, "0")} / ${String(SLIDES.length).padStart(2, "0")}`;
  prevBtn.disabled = state.slide === 0;
  nextBtn.disabled = state.slide === SLIDES.length - 1;

  if (withWipe) {
    const fx = SLIDE_FX[meta.id] || { wipe: "checker", col: "#1B1B18" };
    playPixelTransition(wipeCanvasEl, fx.wipe, fx.col);
    if (fx.emojis) {
      spawnEmojiEffect(fxLayerEl, fx.emojis, fx.mode || "float", 10);
    }
  }

  wireSlideEvents(meta.id);
}

function wireSlideEvents(id) {
  if (id === "cover") {
    startPxLoop("coverPxCanvas", "command");
    document.getElementById("startWrappedBtn")?.addEventListener("click", () => goTo(1));
  }
  if (id === "rhythm") {
    const info = document.getElementById("heatmapHoverInfo");
    viewportEl.querySelectorAll(".hm-cell").forEach((cell) => {
      cell.addEventListener("mouseenter", () => {
        if (info) info.textContent = cell.dataset.tip;
      });
    });
  }
  if (id === "skills") {
    viewportEl.querySelectorAll("[data-skill-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.skillsTab = btn.dataset.skillCat;
        render(false);
      });
    });
  }
  if (id === "poster") {
    const canvas = document.getElementById("posterCanvas");
    drawCollectiblePoster(canvas, state.data, {
      format: state.posterFormat,
      themeKey: state.posterTheme,
      privacy: state.privacy,
    });
    canvas?.addEventListener("click", () => {
      state.shareFormat = state.posterFormat;
      state.shareTheme = state.posterTheme;
      openShareStudio();
    });
    viewportEl.querySelectorAll("[data-fmt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.posterFormat = btn.dataset.fmt;
        render(false);
      });
    });
    viewportEl.querySelectorAll("[data-ptheme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.posterTheme = btn.dataset.ptheme;
        render(false);
      });
    });
    document.getElementById("downloadPosterBtn")?.addEventListener("click", () => {
      spawnEmojiEffect(fxLayerEl, ["🎨", "👾", "✨", "🔥"], "burst", 10);
      exportSlideToPng("poster", state.data, {
        privacy: state.privacy,
        posterFormat: state.posterFormat,
        posterTheme: state.posterTheme,
      });
    });
    document.getElementById("copyPosterImgBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      try {
        const ok = await copyCanvasImageToClipboard(canvas);
        if (ok) {
          btn.textContent = "Copied PNG ✓";
          setTimeout(() => { btn.textContent = "Copy Image 📋"; }, 1800);
        } else {
          btn.textContent = "Use Download ↓";
          setTimeout(() => { btn.textContent = "Copy Image 📋"; }, 1800);
        }
      } catch {
        btn.textContent = "Use Download ↓";
        setTimeout(() => { btn.textContent = "Copy Image 📋"; }, 1800);
      }
    });
    document.getElementById("copyCaptionBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(buildSocialSummary(state.data));
        btn.textContent = "Copied ✓";
        setTimeout(() => { btn.textContent = "Copy Summary"; }, 1800);
      } catch {
        btn.textContent = "Copy failed";
      }
    });
  }
  if (id === "cta") {
    startPxLoop("paradePxCanvas", "parade");
    document.getElementById("ctaDownloadAllBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      if (btn.disabled) return;
      btn.disabled = true;
      const orig = btn.textContent;
      try {
        await exportAllSlidesZip(
          SLIDES.map((s) => s.id),
          state.data,
          {
            format: state.posterFormat || "4:5",
            themeKey: "auto",
            privacy: state.privacy,
            onProgress: (i, total) => {
              btn.textContent = `Packing ${String(i).padStart(2, "0")} / ${total}…`;
            },
          }
        );
        spawnEmojiEffect(fxLayerEl, ["📦", "🏆", "👾", "✨"], "burst", 12);
        btn.textContent = "Downloaded 20 PNGs (.zip) ✓";
        setTimeout(() => {
          btn.textContent = orig;
          btn.disabled = false;
        }, 2200);
      } catch {
        btn.textContent = "Export failed";
        setTimeout(() => {
          btn.textContent = orig;
          btn.disabled = false;
        }, 2000);
      }
    });
    document.getElementById("ctaCopyBtn")?.addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(buildSocialSummary(state.data));
        spawnEmojiEffect(fxLayerEl, ["📋", "🔥", "👾"], "burst", 8);
        e.currentTarget.textContent = "Copied ✓";
        setTimeout(() => { e.currentTarget.textContent = "Copy Summary 📋"; }, 1800);
      } catch {
        e.currentTarget.textContent = "Copy failed";
      }
    });
    document.getElementById("ctaDownloadPosterBtn")?.addEventListener("click", () => {
      spawnEmojiEffect(fxLayerEl, ["🏆", "👾", "✨"], "float", 12);
      exportSlideToPng("poster", state.data, {
        privacy: state.privacy,
        posterFormat: state.posterFormat,
        posterTheme: state.posterTheme,
      });
    });
    document.getElementById("replayWrappedBtn")?.addEventListener("click", () => goTo(0));
  }
}

/* ---------- Navigation & Global Controls ---------- */
function goTo(idx) {
  const next = Math.max(0, Math.min(SLIDES.length - 1, idx));
  const changed = next !== state.slide;
  state.slide = next;
  render(changed);
}

function togglePrivacy() {
  state.privacy = !state.privacy;
  privacyBtn.setAttribute("aria-pressed", String(state.privacy));
  privacyLabel.textContent = `Privacy Mode: ${state.privacy ? "On" : "Off"}`;
  render();
  if (shareDialog?.open) {
    renderShareStudioPreview();
  }
}

function syncShareStudioControls() {
  shareFormatRow?.querySelectorAll("[data-sfmt]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.sfmt === state.shareFormat);
  });
  shareThemeRow?.querySelectorAll("[data-stheme]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.stheme === state.shareTheme);
  });
  if (sharePrivacyBtn) {
    sharePrivacyBtn.setAttribute("aria-pressed", String(state.privacy));
    sharePrivacyBtn.classList.toggle("active", state.privacy);
    sharePrivacyBtn.textContent = `Privacy Mode: ${state.privacy ? "On" : "Off"}`;
  }
  const dims = FORMAT_DIMS[state.shareFormat] || FORMAT_DIMS["4:5"];
  if (shareDimLabel) {
    shareDimLabel.textContent = `${dims.w} × ${dims.h} PX · HIGH-RES PNG`;
  }
}

async function renderShareStudioPreview() {
  if (!state.data || !sharePreviewCanvas) return;
  const meta = SLIDES[state.slide];
  if (shareDialogTitle) {
    shareDialogTitle.textContent = `${meta.label}`;
  }
  if (shareXLink) {
    const tweetText = encodeURIComponent(buildSocialSummary(state.data));
    shareXLink.href = `https://twitter.com/intent/tweet?text=${tweetText}`;
  }
  syncShareStudioControls();
  await renderSlideCardCanvas(sharePreviewCanvas, meta.id, state.data, {
    format: state.shareFormat,
    themeKey: state.shareTheme,
    privacy: state.privacy,
  });
}

async function openShareStudio() {
  if (!state.data || !shareDialog) return;
  stopAutoplay();
  const meta = SLIDES[state.slide];
  if (meta.id === "poster") {
    state.shareFormat = state.posterFormat;
    state.shareTheme = state.posterTheme;
  } else {
    state.shareTheme = "auto";
  }
  if (shareStatusNote) shareStatusNote.textContent = "";
  if (!shareDialog.open) shareDialog.showModal();
  await renderShareStudioPreview();
}

shareFormatRow?.querySelectorAll("[data-sfmt]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.shareFormat = btn.dataset.sfmt;
    renderShareStudioPreview();
  });
});

shareThemeRow?.querySelectorAll("[data-stheme]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.shareTheme = btn.dataset.stheme;
    renderShareStudioPreview();
  });
});

sharePrivacyBtn?.addEventListener("click", () => {
  togglePrivacy();
});

shareDownloadBtn?.addEventListener("click", async () => {
  if (!state.data || !sharePreviewCanvas) return;
  const meta = SLIDES[state.slide];
  const suffix = state.shareFormat.replace(":", "x");
  const dl = await triggerDownload(sharePreviewCanvas, `ai-wrapped-2026-${meta.id}-${suffix}.png`);
  if (shareStatusNote) {
    shareStatusNote.innerHTML = `Saved ${escapeHtml(dl.filename)} ✓ <a href="${dl.url}" download="${escapeHtml(dl.filename)}">Click here if download didn’t start</a>`;
  }
});

shareDownloadAllBtn?.addEventListener("click", async () => {
  if (!state.data || shareDownloadAllBtn.disabled) return;
  shareDownloadAllBtn.disabled = true;
  const orig = shareDownloadAllBtn.textContent;
  try {
    const res = await exportAllSlidesZip(
      SLIDES.map((s) => s.id),
      state.data,
      {
        format: state.shareFormat,
        themeKey: state.shareTheme,
        privacy: state.privacy,
        onProgress: (i, total) => {
          shareDownloadAllBtn.textContent = `Packing ${String(i).padStart(2, "0")} / ${total}…`;
        },
      }
    );
    const mb = (res.bytes / (1024 * 1024)).toFixed(1);
    shareDownloadAllBtn.textContent = "Downloaded 20 PNGs (.zip) ✓";
    if (shareStatusNote) {
      shareStatusNote.innerHTML = `Packed 20 PNGs (${escapeHtml(state.shareFormat)} · ${mb} MB). <a href="${res.url}" download="${escapeHtml(res.filename)}">Click here if ZIP didn’t auto-save</a>`;
    }
    setTimeout(() => {
      shareDownloadAllBtn.textContent = orig;
      shareDownloadAllBtn.disabled = false;
    }, 2200);
  } catch (err) {
    console.error("ZIP export error:", err);
    shareDownloadAllBtn.textContent = "ZIP export failed";
    setTimeout(() => {
      shareDownloadAllBtn.textContent = orig;
      shareDownloadAllBtn.disabled = false;
    }, 2000);
  }
});

/* ---------- Make Yours (Local) Landing Controls ---------- */
document.querySelectorAll("[data-my-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.myTab;
    document.querySelectorAll("[data-my-tab]").forEach((b) => {
      const active = b.dataset.myTab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-my-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.myPanel !== tab;
    });
  });
});

async function wireCopyCodeBtn(btnId, preId, defaultLabel) {
  const btn = document.getElementById(btnId);
  const pre = document.getElementById(preId);
  if (!btn || !pre) return;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent.trim());
      btn.textContent = "Copied ✓";
      setTimeout(() => { btn.textContent = defaultLabel; }, 1800);
    } catch {
      btn.textContent = "Copy failed";
      setTimeout(() => { btn.textContent = defaultLabel; }, 1800);
    }
  });
}
wireCopyCodeBtn("copyAgentPromptBtn", "agentPromptCode", "Copy Prompt 📋");
wireCopyCodeBtn("copyCliInstallBtn", "cliInstallCode", "Copy Commands 📋");

shareCopyImgBtn?.addEventListener("click", async () => {
  if (!sharePreviewCanvas) return;
  try {
    const ok = await copyCanvasImageToClipboard(sharePreviewCanvas);
    if (ok) {
      shareCopyImgBtn.textContent = "Copied PNG ✓";
      if (shareStatusNote) shareStatusNote.textContent = "PNG copied to clipboard — paste right into X, Slack, or Figma.";
      setTimeout(() => { shareCopyImgBtn.textContent = "Copy PNG Image 📋"; }, 1800);
    } else if (shareStatusNote) {
      shareStatusNote.textContent = "Browser blocked image clipboard — click Download PNG ↓ instead.";
    }
  } catch {
    if (shareStatusNote) shareStatusNote.textContent = "Clipboard write unavailable here — click Download PNG ↓.";
  }
});

closeShareBtn?.addEventListener("click", () => shareDialog.close());
shareDialog?.addEventListener("click", (e) => {
  if (e.target === shareDialog) shareDialog.close();
});

function stopAutoplay() {
  state.autoplay = false;
  clearInterval(state.autoplayTimer);
  autoplayBtn.setAttribute("aria-pressed", "false");
  autoplayLabel.textContent = "Auto-Play";
}

function toggleAutoplay() {
  if (state.autoplay) {
    stopAutoplay();
    return;
  }
  state.autoplay = true;
  autoplayBtn.setAttribute("aria-pressed", "true");
  autoplayLabel.textContent = "Pause";
  state.autoplayTimer = setInterval(() => {
    if (state.slide < SLIDES.length - 1) {
      goTo(state.slide + 1);
    } else {
      stopAutoplay();
    }
  }, 5500);
}

prevBtn.addEventListener("click", () => { stopAutoplay(); goTo(state.slide - 1); });
nextBtn.addEventListener("click", () => { stopAutoplay(); goTo(state.slide + 1); });
shareSlideBtn.addEventListener("click", openShareStudio);
privacyBtn.addEventListener("click", togglePrivacy);
autoplayBtn.addEventListener("click", toggleAutoplay);
jumpPosterBtn.addEventListener("click", () => { stopAutoplay(); goTo(SLIDES.length - 2); });

sourcesBtn.addEventListener("click", () => sourcesDialog.showModal());
closeSourcesBtn.addEventListener("click", () => sourcesDialog.close());
sourcesDialog.addEventListener("click", (e) => {
  if (e.target === sourcesDialog) sourcesDialog.close();
});

document.addEventListener("keydown", (e) => {
  if (sourcesDialog.open || shareDialog?.open) return;
  if (e.key === "ArrowRight" || e.key === " ") {
    e.preventDefault();
    stopAutoplay();
    goTo(state.slide + 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    stopAutoplay();
    goTo(state.slide - 1);
  } else if (e.key.toLowerCase() === "p") {
    togglePrivacy();
  } else if (e.key.toLowerCase() === "s") {
    openShareStudio();
  }
});

let touchStartX = null;
deckEl.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
}, { passive: true });
deckEl.addEventListener("touchend", (e) => {
  if (touchStartX === null) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  touchStartX = null;
  if (Math.abs(dx) > 48) {
    stopAutoplay();
    goTo(state.slide + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

/* ---------- Boot ---------- */
async function boot() {
  try {
    const res = await fetch(`./data/wrapped-2026.json?v=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    render();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (SLIDES[state.slide].id === "poster") {
          const canvas = document.getElementById("posterCanvas");
          drawCollectiblePoster(canvas, state.data, {
            format: state.posterFormat,
            themeKey: state.posterTheme,
            privacy: state.privacy,
          });
        }
      });
    }
  } catch (err) {
    viewportEl.innerHTML = `<div class="slide-content"><p class="hero-sub">Could not load <code>data/wrapped-2026.json</code>: ${escapeHtml(err.message)}</p></div>`;
  }
}

boot();
