import { ecosystemLanes } from "./ecosystem.js";
// Purpose-Built 600x1600 Viral X Tall-Strip Renderer (20 Slides)
// Engineered for X's 20-image carousel & tall tap-to-expand format:
// - Top band (0..470): Bold Swiss masthead + dramatic editorial headline
// - Center band (470..1080): X timeline feed preview sweet spot (huge number / hero quote / 16-bit diorama!)
// - Bottom band (1080..1520): Deep receipts, timelines, rosters, supporting quotes
// - Quiet footer (1525..1580): Subtle CXO.DEV mark + cxo.dev/wrapped
// Strict flat Pantone CXO grounds (Ink / Paper / Cobalt / Gold — ZERO full-red backgrounds, ZERO gradients!)

import { renderFleetScene, renderSlideVignette } from "./px-scenes.js";
import { invaderCells, invaderInk } from "./invader.js";
import { preloadBrandLogos, drawBrandTile, providerToBrandKey, matchToolKey } from "./logo-canvas.js";

const W = 600;
const H = 1600;
const PAD = 34;
const CW = W - PAD * 2; // 532px content width

const THEMES = {
  ink: {
    bg: "#1B1B18",
    fg: "#FAFAF8",
    muted: "rgba(250,250,248,0.68)",
    accent: "#FF3707",
    accent2: "#E7A92C",
    accent3: "#CFD0A2",
    card: "#242420",
    cardFg: "#FAFAF8",
    cardMuted: "rgba(250,250,248,0.68)",
    border: "#3D3D35",
    borderStrong: "#FAFAF8",
    shadow: "#0A0A08",
    grid: "rgba(250,250,248,0.045)",
    isLight: false,
    logoVariant: "white",
  },
  paper: {
    bg: "#FAFAF8",
    fg: "#1B1B18",
    muted: "rgba(27,27,24,0.66)",
    accent: "#FF3707",
    accent2: "#1A22D6",
    accent3: "#1B1B18",
    card: "#FFFFFF",
    cardFg: "#1B1B18",
    cardMuted: "rgba(27,27,24,0.66)",
    border: "#1B1B18",
    borderStrong: "#1B1B18",
    shadow: "#1B1B18",
    grid: "rgba(27,27,24,0.055)",
    isLight: true,
    logoVariant: "black",
  },
  cobalt: {
    bg: "#1A22D6",
    fg: "#FAFAF8",
    muted: "rgba(250,250,248,0.78)",
    accent: "#E7A92C",
    accent2: "#FF3707",
    accent3: "#CFD0A2",
    card: "#1B1B18",
    cardFg: "#FAFAF8",
    cardMuted: "rgba(250,250,248,0.72)",
    border: "#1B1B18",
    borderStrong: "#FAFAF8",
    shadow: "#0C106E",
    grid: "rgba(250,250,248,0.075)",
    isLight: false,
    logoVariant: "white",
  },
  gold: {
    bg: "#E7A92C",
    fg: "#1B1B18",
    muted: "rgba(27,27,24,0.74)",
    accent: "#FF3707",
    accent2: "#1A22D6",
    accent3: "#1B1B18",
    card: "#FAFAF8",
    cardFg: "#1B1B18",
    cardMuted: "rgba(27,27,24,0.68)",
    border: "#1B1B18",
    borderStrong: "#1B1B18",
    shadow: "#1B1B18",
    grid: "rgba(27,27,24,0.07)",
    isLight: true,
    logoVariant: "black",
  },
};

const SLIDE_THEME = {
  cover: "ink",
  compute: "cobalt",
  cost: "gold",
  rhythm: "ink",
  wildest: "gold",
  eras: "ink",
  models: "paper",
  effort: "cobalt",
  delegation: "ink",
  crew: "paper",
  workstreams: "cobalt",
  linguistics: "gold",
  "moments-spicy": "ink",
  "moments-happy": "cobalt",
  "moments-funny": "paper",
  os: "ink",
  skills: "cobalt",
  receipts: "paper",
  poster: "ink",
  cta: "cobalt",
};

const SLIDE_LABEL = {
  cover: "YEAR IN REVIEW",
  compute: "YEAR IN COMPUTE",
  cost: "MARKET API VALUE",
  rhythm: "ALWAYS ON",
  wildest: "WILDEST DAY",
  eras: "2026 AI ERAS",
  models: "FAVORITE MODELS",
  effort: "REASONING EFFORT",
  delegation: "DELEGATION FLIP",
  crew: "YOUR 2026 CREW",
  workstreams: "WORKSTREAMS",
  linguistics: "FINGERPRINT",
  "moments-spicy": "SPICY RECEIPTS",
  "moments-happy": "PURE JOY",
  "moments-funny": "SIDE QUESTS",
  os: "AI STUDIO STACK",
  skills: "INSTALLED SKILLS",
  receipts: "GIT RECEIPTS",
  poster: "ARCHETYPE NO. 01",
  cta: "YOUR TURN",
};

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
function fmtDateShort(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function fmtHour(h) {
  const hr = ((h % 24) + 24) % 24;
  return `${hr % 12 === 0 ? 12 : hr % 12}:00 ${hr >= 12 ? "PM" : "AM"}`;
}

const logos = {};
function loadLogo(variant) {
  if (!logos[variant]) {
    logos[variant] = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = variant === "black" ? "./assets/brand/logo-cxo-dev-black.svg" : "./assets/brand/logo-cxo-dev-white.svg";
    });
  }
  return logos[variant];
}

function drawGround(ctx, t) {
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = t.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 24; x < W; x += 24) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
  for (let y = 24; y < H; y += 24) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
  ctx.stroke();

  const m = 14;
  ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.22)" : "rgba(250,250,248,0.16)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(m, m, W - m * 2, H - m * 2);

  ctx.strokeStyle = t.isLight ? "#1B1B18" : t.accent;
  ctx.lineWidth = 2.5;
  const tk = 12;
  [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * tk);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * tk, y);
    ctx.stroke();
  });
}

function drawCard(ctx, x, y, w, h, t, { fill, border, shadow, off = 6, topBar = null } = {}) {
  const s = shadow || t.shadow;
  if (off > 0) {
    ctx.fillStyle = s;
    ctx.fillRect(x + off, y + off, w, h);
  }
  ctx.fillStyle = fill || t.card;
  ctx.fillRect(x, y, w, h);
  if (topBar) {
    ctx.fillStyle = topBar;
    ctx.fillRect(x, y, w, 5);
  }
  ctx.strokeStyle = border || t.border;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
}

function drawPill(ctx, text, x, y, { bg = "#FF3707", fg = "#FAFAF8", font = '700 13px "JetBrains Mono", monospace', padX = 10, h = 26 } = {}) {
  ctx.save();
  ctx.font = font;
  const tw = Math.ceil(ctx.measureText(text).width);
  const bw = tw + padX * 2;
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, bw, h);
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + h / 2 + 0.5);
  ctx.restore();
  return bw;
}

function fitText(ctx, text, maxW) {
  const s = String(text || "");
  if (ctx.measureText(s).width <= maxW) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(s.slice(0, mid) + "…").width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, Math.max(1, lo)).trimEnd() + "…";
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines = 4) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  const lines = [];
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length + 2) {
    lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1].replace(/\s+\S*$/, "") + "…", maxW);
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}

function drawHeadline(ctx, text, x, y, maxW, size, baseCol, italicCol, maxLines = 4) {
  const lh = Math.round(size * 1.07);
  const tokens = [];
  const rx = /(\*[^*]+\*|\S+)/g;
  let m;
  while ((m = rx.exec(text)) !== null) {
    const raw = m[0];
    if (raw.startsWith("*") && raw.endsWith("*")) {
      const inner = raw.slice(1, -1).split(/\s+/);
      inner.forEach((w, i) => tokens.push({ w, italic: true, sp: i < inner.length - 1 }));
      tokens[tokens.length - 1].sp = true;
    } else {
      tokens.push({ w: raw, italic: false, sp: true });
    }
  }
  const f = (it) =>
    it ? `italic 400 ${Math.round(size * 1.08)}px "Instrument Serif", Georgia, serif` : `700 ${size}px "Space Grotesk", sans-serif`;

  const lines = [[]];
  let curW = 0;
  for (const tok of tokens) {
    ctx.font = f(tok.italic);
    const ww = ctx.measureText(tok.w).width;
    const sw = ctx.measureText(" ").width;
    if (lines[lines.length - 1].length > 0 && curW + ww > maxW) {
      if (lines.length >= maxLines) break;
      lines.push([]);
      curW = 0;
    }
    lines[lines.length - 1].push({ ...tok, ww, sw });
    curW += ww + (tok.sp ? sw : 0);
  }
  lines.forEach((ln, li) => {
    let cx = x;
    const ly = y + li * lh;
    ln.forEach((tok, ti) => {
      ctx.font = f(tok.italic);
      ctx.fillStyle = tok.italic ? italicCol : baseCol;
      ctx.fillText(tok.w, cx, ly);
      cx += tok.ww + (ti < ln.length - 1 ? tok.sw : 0);
    });
  });
  return y + lines.length * lh;
}

function drawHeader(ctx, t, idx, label) {
  ctx.fillStyle = t.fg;
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText("AI WRAPPED 2026", PAD, 56);

  ctx.fillStyle = t.accent;
  ctx.fillText("//", PAD + 140, 56);
  ctx.fillStyle = t.muted;
  ctx.fillText(label, PAD + 166, 56);

  ctx.textAlign = "right";
  ctx.fillStyle = t.muted;
  ctx.fillText(`${String(idx + 1).padStart(2, "0")} / 20`, W - PAD, 56);
  ctx.textAlign = "left";

  ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.25)" : "rgba(250,250,248,0.2)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, 72);
  ctx.lineTo(W - PAD, 72);
  ctx.stroke();
}

function drawFooter(ctx, t, logo) {
  const ry = H - 64;
  ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.22)" : "rgba(250,250,248,0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, ry);
  ctx.lineTo(W - PAD, ry);
  ctx.stroke();

  if (logo && logo.naturalWidth > 0) {
    const lh = 13;
    const lw = Math.round((logo.naturalWidth / logo.naturalHeight) * lh);
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(logo, PAD, H - 44, lw, lh);
    ctx.restore();
  }
  ctx.textAlign = "right";
  ctx.fillStyle = t.muted;
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText("cxo.dev/wrapped", W - PAD, H - 33);
  ctx.textAlign = "left";
}

function drawPixelBox(ctx, src, x, y, w, h, t, accentBorder = true, cropAnchor = 0.74) {
  const sw = src.width, sh = src.height;
  const tr = w / h, sr = sw / sh;
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (tr > sr) {
    ch = Math.round(sw / tr);
    sy = Math.max(0, Math.min(sh - ch, Math.round((sh - ch) * cropAnchor)));
  } else if (tr < sr) {
    cw = Math.round(sh * tr);
    sx = Math.round((sw - cw) / 2);
  }
  ctx.fillStyle = t.shadow;
  ctx.fillRect(x + 7, y + 7, w, h);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, sx, sy, cw, ch, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = accentBorder ? (t.isLight ? "#1B1B18" : "#FF3707") : t.borderStrong;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function drawInvader(ctx, seed, x, y, cellPx, onDark = true) {
  const cells = invaderCells(seed);
  const ink = invaderInk(seed);
  const map = onDark
    ? { red: "#FF3707", indigo: "#7B86FF", gold: "#E7A92C", ink: "#FAFAF8" }
    : { red: "#FF3707", indigo: "#1A22D6", gold: "#C88A16", ink: "#1B1B18" };
  ctx.fillStyle = map[ink] || (onDark ? "#FAFAF8" : "#1B1B18");
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      if (cells[r][c]) ctx.fillRect(x + c * cellPx, y + r * cellPx, cellPx, cellPx);
    }
  }
}

function drawStatStack(ctx, items, x, y, w, itemH, gap, t) {
  let cy = y;
  items.forEach((it, idx) => {
    const bar = idx === 0 ? "#FF3707" : idx === 1 ? "#E7A92C" : t.isLight ? "#1A22D6" : "#FAFAF8";
    drawCard(ctx, x, cy, w, itemH, t, { topBar: bar });
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(it.label.toUpperCase(), x + 18, cy + 30);

    ctx.fillStyle = idx === 0 ? (t.isLight ? "#FF3707" : "#FF3707") : idx === 1 ? (t.isLight ? "#1A22D6" : "#E7A92C") : t.cardFg;
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.fillText(it.val, x + 18, cy + 78);

    ctx.fillStyle = t.cardMuted;
    ctx.font = '500 16px "Space Grotesk", sans-serif';
    wrapText(ctx, it.note || "", x + 18, cy + 106, w - 36, 22, 2);
    cy += itemH + gap;
  });
  return cy;
}

function makeScene(variant, opts = {}) {
  const c = document.createElement("canvas");
  renderFleetScene(c, 1.35, variant, opts);
  return c;
}

function makeVignette(kind, themeKey, opts = {}) {
  const c = document.createElement("canvas");
  renderSlideVignette(c, kind, themeKey, opts);
  return c;
}

const TALL_ORDER = [
  "cover", "compute", "cost", "rhythm", "wildest",
  "eras", "models", "effort", "delegation", "crew",
  "workstreams", "linguistics", "moments-spicy", "moments-happy", "moments-funny",
  "os", "skills", "receipts", "poster", "cta",
];

export async function renderTallSlide(canvas, slideId, d, { themeKey = "auto", privacy = false } = {}) {
  const idx = Math.max(0, TALL_ORDER.indexOf(slideId));
  const resolvedTheme = themeKey === "auto" ? SLIDE_THEME[slideId] || "ink" : themeKey;
  const t = THEMES[resolvedTheme] || THEMES.ink;
  const h = d.headline || {};
  const userName = privacy ? "Builder" : (d.meta?.user || "Your");
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const sceneOpts = {
    tokensLabel: fmtTokens(h.total_tokens).toUpperCase(),
    roiLabel: `${d.market_cost?.roi_multiplier ?? 0}X ROI`,
  };
  const [logo, logos] = await Promise.all([
    loadLogo(t.logoVariant),
    preloadBrandLogos(),
  ]);

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  drawGround(ctx, t);
  drawHeader(ctx, t, idx, SLIDE_LABEL[slideId] || slideId.toUpperCase());

  const italicCol = t.isLight ? "#FF3707" : t.accent;

  if (slideId === "cover") {
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText(`${userName.toUpperCase()}  //  ${d.meta?.year || 2026}`, PAD, 118);

    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 84px "Space Grotesk", sans-serif';
    ctx.fillText("AI WRAPPED", PAD - 4, 212);
    const tokStr = fmtTokens(h.total_tokens);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 84px "Space Grotesk", sans-serif';
    ctx.fillText(tokStr, PAD - 4, 306);
    const tokW = Math.ceil(ctx.measureText(tokStr).width);
    ctx.fillStyle = "#E7A92C";
    ctx.font = 'italic 400 50px "Instrument Serif", Georgia, serif';
    ctx.fillText("tokens burned.", Math.min(PAD + tokW + 14, W - PAD - 260), 302);

    // CENTER BAND (354..858): Composed 16-Bit Fleet Commander Scene + Real Brand Logo Strip!
    drawPixelBox(ctx, makeScene("command", sceneOpts), PAD, 354, CW, 360, t, true, 0.72);

    ["claude", "codex", "cursor", "antigravity", "github", "figma", "linear"].forEach((k, i) => {
      drawBrandTile(ctx, logos, k, PAD + i * 77, 742, 66, { border: "#FAFAF8", borderWidth: 3, shadow: "#0A0A08", shadowOff: 4 });
    });

    drawCard(ctx, PAD, 826, CW, 42, t, { fill: "#141412", off: 0, border: "#FF3707" });
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(`👑 ${d.archetype?.title || "THE FLEET COMMANDER"}`, PAD + 16, 852);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(250,250,248,0.72)";
    ctx.fillText(`${d.codex?.subagent_unique_names || 0} CREW · ${h.skills_installed || 0} SKILLS`, W - PAD - 16, 852);
    ctx.textAlign = "left";

    // BOTTOM RECEIPTS (886..1496)
    drawStatStack(ctx, [
      { label: "Tokens Processed", val: fmtTokens(h.total_tokens), note: `${fmtTokens(h.codex_tokens)} Codex + ${fmtTokens(h.claude_tokens)} Claude Code` },
      { label: "Market API Value", val: fmtUsd(h.api_market_value_usd), note: `${d.market_cost?.roi_multiplier ?? 0}× subscription arbitrage ROI` },
      { label: `Days Active in ${d.meta?.year || 2026}`, val: `${h.active_days} / ${d.meta?.days_elapsed || 365}`, note: `Unbroken ${h.longest_streak}-day active streak` },
      { label: "Real Shipping Receipts", val: `${fmtInt(h.git_commits)} commits`, note: `Across ${h.repos_shipped} repos · ${h.connected_tools} tools wired` },
    ], PAD, 886, CW, 138, 16, t);

  } else if (slideId === "compute") {
    drawHeadline(ctx, "Your MacBook deserves *hazard pay.*", PAD, 152, CW, 52, t.fg, "#E7A92C", 3);

    // CENTER HERO NUMBER
    drawCard(ctx, PAD, 340, CW, 240, t, { fill: "#1B1B18", border: "#FAFAF8", topBar: "#E7A92C" });
    ctx.fillStyle = "rgba(250,250,248,0.65)";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("TOTAL LOCAL TOKENS PROCESSED", PAD + 22, 382);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 112px "Space Grotesk", sans-serif';
    ctx.fillText(fmtTokens(h.total_tokens), PAD + 20, 502);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '500 18px "Space Grotesk", sans-serif';
    ctx.fillText(`Codex ${fmtTokens(h.codex_tokens)}  ·  Claude Code ${fmtTokens(h.claude_tokens)}`, PAD + 22, 548);

    // 16-bit Compute Rack Vignette right in center crop
    drawPixelBox(ctx, makeVignette("compute", "indigo", sceneOpts), PAD, 616, CW, 298, t, true, 0.72);

    // 3 Stacked Stat Cards below
    drawStatStack(ctx, [
      { label: "Codex Agent Runtime", val: `${fmtInt(h.agent_runtime_hours)} hrs`, note: `${h.agent_runtime_days} full 24-hour days (~40 workweeks of AI labor)` },
      { label: "Claude Output Generated", val: fmtTokens(h.claude_output_tokens), note: `Roughly ${fmtInt(h.novels_written_equiv)} full-length novels of generated output` },
      { label: "Total Sessions & Spawns", val: fmtInt(h.total_sessions_direct + h.total_subagents_and_reviews), note: `${fmtInt(h.total_sessions_direct)} direct + ${fmtInt(h.total_subagents_and_reviews)} subagents & reviews` },
    ], PAD, 954, CW, 162, 20, t);

  } else if (slideId === "cost") {
    const c = d.market_cost;
    drawHeadline(ctx, "Two AI labs’ CFOs just woke up in a *cold sweat.*", PAD, 150, CW, 48, t.fg, "#1B1B18", 3);

    // CENTER BILL HERO
    drawCard(ctx, PAD, 336, CW, 250, t, { fill: "#1B1B18", border: "#1B1B18", topBar: "#FF3707" });
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("ESTIMATED 2026 MARKET API TAB", PAD + 22, 378);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 102px "Space Grotesk", sans-serif';
    ctx.fillText(fmtUsd(c.total_usd), PAD + 20, 486);

    const cxPct = Math.round((c.codex_usd / Math.max(c.total_usd, 1)) * 100);
    ctx.fillStyle = "#33332C";
    ctx.fillRect(PAD + 22, 514, CW - 44, 14);
    ctx.fillStyle = "#FF3707";
    ctx.fillRect(PAD + 22, 514, Math.round(((CW - 44) * cxPct) / 100), 14);
    ctx.fillStyle = "#E7A92C";
    ctx.fillRect(PAD + 22 + Math.round(((CW - 44) * cxPct) / 100), 514, c.total_usd ? (CW - 44) - Math.round(((CW - 44) * cxPct) / 100) : 0, 14);
    ctx.fillStyle = "rgba(250,250,248,0.8)";
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(`CODEX ${fmtUsd(c.codex_usd)} (${cxPct}%)  ·  CLAUDE ${fmtUsd(c.claude_usd)} (${c.total_usd ? 100 - cxPct : 0}%)`, PAD + 22, 558);

    // 16-bit Coin Vault Vignette
    drawPixelBox(ctx, makeVignette("coins", "gold", sceneOpts), PAD, 620, CW, 298, t, true, 0.72);

    drawStatStack(ctx, [
      { label: "Subscription Arbitrage", val: `${c.roi_multiplier}× ROI`, note: `vs ~${fmtUsd(c.est_subscription_usd)}/yr in flat-rate plans` },
      { label: "Prompt Caching Saved", val: fmtUsd(c.cache_saved_usd), note: `Uncached list bill would have been ${fmtUsd(c.no_cache_usd)}` },
      { label: "In Real-World Currency", val: `${c.macbooks_equiv} MacBooks`, note: `Or ${fmtInt(c.lattes_equiv)} San Francisco oat milk lattes` },
    ], PAD, 956, CW, 162, 20, t);

  } else if (slideId === "rhythm") {
    const r = d.rhythm;
    drawHeadline(ctx, `Active ${h.active_days} of ${d.meta.days_elapsed} days. Only *${d.meta.days_elapsed - h.active_days} days off.*`, PAD, 150, CW, 48, t.fg, "#FF3707", 3);

    // Center streak & 52-week heatmap
    drawCard(ctx, PAD, 336, CW, 180, t, { topBar: "#FF3707" });
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("LONGEST ACTIVE STREAK", PAD + 20, 374);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 84px "Space Grotesk", sans-serif';
    ctx.fillText(`${h.longest_streak} days`, PAD + 20, 460);
    ctx.fillStyle = t.cardMuted;
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(h.longest_streak ? `${fmtDateShort(h.streak_start)} → ${fmtDateShort(h.streak_end)}  ·  ${h.active_days_pct}% OF 2026` : "No activity recorded", PAD + 20, 496);

    // 52-week heatmap card (26 weeks x 2 rows so squares are BIG & legible in 600px width!)
    drawCard(ctx, PAD, 544, CW, 340, t, { topBar: "#E7A92C" });
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText("JAN – JUN 2026 (TOP) · JUL – DEC 2026 (BOTTOM)", PAD + 18, 578);
    const lvCol = ["#2F2F29", "#6B4E16", "#B87E14", "#E7A92C", "#FF3707"];
    const cell = 15, gap = 3.5;
    r.daily.forEach((day, i) => {
      let lv = 0;
      if (day.s > 0) lv = 1;
      if (day.s >= 12) lv = 2;
      if (day.s >= 35) lv = 3;
      if (day.s >= 80) lv = 4;
      const half = i < 182 ? 0 : 1;
      const local = i - half * 182;
      const wk = Math.floor(local / 7);
      const dow = local % 7;
      const cx = PAD + 18 + wk * (cell + gap);
      const cy = (half === 0 ? 598 : 740) + dow * (cell + gap);
      ctx.fillStyle = lvCol[lv];
      ctx.fillRect(cx, cy, cell, cell);
    });

    // 24-hour clock sparkline card
    drawCard(ctx, PAD, 912, CW, 210, t);
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`24-HOUR BUILD CADENCE · PEAK ${fmtHour(r.peak_hour)}`, PAD + 18, 944);
    const maxH = Math.max(...r.hourly.map((x) => x.count), 1);
    const bw = (CW - 36 - 23 * 4) / 24;
    r.hourly.forEach((item, i) => {
      const bh = Math.max(6, Math.round((item.count / maxH) * 124));
      const bx = PAD + 18 + i * (bw + 4);
      ctx.fillStyle = item.hour === r.peak_hour ? "#FF3707" : item.hour <= 4 ? "#E7A92C" : "#4A4A40";
      ctx.fillRect(bx, 1084 - bh, bw, bh);
    });
    ctx.fillStyle = t.cardMuted;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText("12 AM", PAD + 18, 1106);
    ctx.fillText("12 PM", PAD + CW / 2 - 18, 1106);
    ctx.textAlign = "right";
    ctx.fillText("11 PM", W - PAD - 18, 1106);
    ctx.textAlign = "left";

    // Bottom 2 stat cards
    drawStatStack(ctx, [
      { label: "Weekend Shipping", val: `${r.weekend_active_days} days`, note: `Weekend days with live AI builds out of ${h.active_days} active days` },
      { label: "Late-Night Sessions", val: `${fmtInt(r.codex_late_night_threads)} threads`, note: `Midnight to 5:00 AM builds when nobody else is awake` },
    ], PAD, 1152, CW, 162, 20, t);

  } else if (slideId === "wildest") {
    const w = d.wildest_day || {};
    const day = d.rhythm?.daily?.find((item) => item.d === w.date) || {};
    const score = w.activity_score ?? day.s ?? 0;
    if (score === 0) {
      drawHeadline(ctx, "No activity recorded yet", PAD, 146, CW, 46, t.fg, italicCol, 3);
      drawFooter(ctx, t, logo); return;
    }
    const dt = w.date && /^\d{4}-\d{2}-\d{2}/.test(w.date) ? new Date(...w.date.slice(0, 10).split("-").map((v, i) => (i === 1 ? Number(v) - 1 : Number(v)))) : new Date(2026, 11, 1);
    const dows = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const mons = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    // Big Red-Top Calendar Stamp + Headline
    drawCard(ctx, PAD, 106, 124, 134, t, { fill: "#FAFAF8", border: "#1B1B18" });
    ctx.fillStyle = "#FF3707";
    ctx.fillRect(PAD, 106, 124, 34);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(`${dows[dt.getDay()]} · ${mons[dt.getMonth()]}`, PAD + 62, 128);
    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 62px "Space Grotesk", sans-serif';
    ctx.fillText(String(dt.getDate()).padStart(2, "0"), PAD + 62, 200);
    ctx.fillStyle = "#1A22D6";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(String(dt.getFullYear()), PAD + 62, 226);
    ctx.textAlign = "left";

    const wHead = `${fmtInt(score)} *activity points.*`;
    drawHeadline(ctx, wHead, PAD + 144, 146, CW - 144, 34, t.fg, "#1B1B18", 5);

    // 3 compact swarm chips
    const sw3 = (CW - 20) / 3;
    [
      { k: "CODEX THREADS", v: fmtInt(w.codex_main ?? day.cx), c: "#FF3707" },
      { k: "CLAUDE PROMPTS", v: fmtInt(w.claude_prompts ?? day.cl), c: "#1A22D6" },
      { k: "GIT COMMITS", v: fmtInt(w.git_commits ?? day.gt), c: "#1B1B18" },
    ].forEach((it, i) => {
      const bx = PAD + i * (sw3 + 10);
      drawCard(ctx, bx, 326, sw3, 98, t, { topBar: it.c });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(it.k, bx + 12, 354);
      ctx.fillStyle = it.c;
      ctx.font = '700 32px "Space Grotesk", sans-serif';
      ctx.fillText(it.v, bx + 12, 400);
    });

    // CENTER BAND: Iconic Red Pixel Lambo zooming past DISK 99%!
    drawPixelBox(ctx, makeVignette("wildest", "gold"), PAD, 454, CW, 298, t, true, 0.72);

    // Chronological Timeline Stack
    let ty = 786;
    w.timeline.forEach((b) => {
      drawCard(ctx, PAD, ty, CW, 128, t);
      ctx.fillStyle = "#FF3707";
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(`${b.time}  ·  ${b.tool.toUpperCase()}`, PAD + 18, ty + 30);
      ctx.fillStyle = "#1B1B18";
      ctx.font = '700 19px "Space Grotesk", sans-serif';
      wrapText(ctx, privacy ? "Private session" : b.title, PAD + 18, ty + 60, CW - 36, 24, 2);
      ctx.fillStyle = t.cardMuted;
      ctx.font = '500 14px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, privacy ? "Recorded activity" : b.detail, CW - 36), PAD + 18, ty + 112);
      ty += 142;
    });

  } else if (slideId === "eras") {
    drawHeadline(ctx, "Loyalty is overrated — *three distinct eras.*", PAD, 150, CW, 48, t.fg, "#E7A92C", 3);

    // Legend
    const leg = [["Claude Code", "#FF3707"], ["Cursor", "#3AAF94"], ["Codex", "#E7A92C"], ["Antigravity", "#F744BD"]];
    let lx = PAD;
    leg.forEach(([nm, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(lx, 314, 12, 12);
      ctx.fillStyle = t.fg;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(nm, lx + 18, 325);
      lx += 132;
    });

    // CENTER: Horizontal 12-Month Stacked Bar Chart (looks INCREDIBLE in tall 600x1600!)
    drawCard(ctx, PAD, 344, CW, 636, t);
    const maxCx = Math.max(...d.eras.map((m) => m.codex_main), 1);
    const maxCl = Math.max(...d.eras.map((m) => m.claude_cli + m.claude_sessions * 4), 1);
    const maxCu = Math.max(...d.eras.map((m) => Math.min(m.cursor_commits, 500)), 1);
    const maxAg = Math.max(...d.eras.map((m) => m.antigravity), 1);

    d.eras.forEach((m, i) => {
      const ry = 374 + i * 49;
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(m.label.toUpperCase(), PAD + 18, ry + 18);

      const barX = PAD + 68;
      const barMaxW = CW - 90;
      const sCl = Math.round(((m.claude_cli + m.claude_sessions * 4) / maxCl) * (barMaxW * 0.30));
      const sCu = Math.round((Math.min(m.cursor_commits, 500) / maxCu) * (barMaxW * 0.22));
      const sCx = Math.round((m.codex_main / maxCx) * (barMaxW * 0.32));
      const sAg = Math.round((m.antigravity / maxAg) * (barMaxW * 0.16));

      ctx.fillStyle = "#181815";
      ctx.fillRect(barX, ry + 4, barMaxW, 22);
      let bx = barX;
      [[sCl, "#FF3707"], [sCu, "#3AAF94"], [sCx, "#E7A92C"], [sAg, "#F744BD"]].forEach(([wSeg, col]) => {
        if (wSeg > 0) {
          ctx.fillStyle = col;
          ctx.fillRect(bx, ry + 4, Math.max(4, wSeg), 22);
          bx += Math.max(4, wSeg) + 2;
        }
      });
    });

    // Bottom 3 Era Cards
    drawStatStack(ctx, [
      { label: "Q1 · Jan – Mar", val: "Early activity", note: `${fmtInt(d.eras.slice(0,3).reduce((sum,m) => sum + (m.codex_main || 0),0))} Codex threads` },
      { label: "Q2–Q3 · Apr – Sep", val: "Midyear activity", note: `${fmtInt(d.eras.slice(3,9).reduce((sum,m) => sum + (m.codex_main || 0),0))} Codex threads` },
      { label: "Q4 · Oct – Dec", val: "Late-year activity", note: `${fmtInt(d.eras.slice(9,12).reduce((sum,m) => sum + (m.codex_main || 0),0))} Codex threads` },
    ], PAD, 1010, CW, 152, 18, t);

  } else if (slideId === "models") {
    const list = [...(d.unified_models || [])].sort((a, b) => (b.score || 0) - (a.score || 0));
    const m1 = list[0]?.model || "Top Model";
    const m2 = list[1]?.model || "Runner-Up";
    drawHeadline(ctx, `Leaderboard: *${m1}* vs. *${m2}.*`, PAD, 150, CW, 46, t.fg, "#FF3707", 3);

    const maxS = Math.max(...list.map((x) => x.score || 0), 1);
    let ry = 350;
    list.slice(0, 7).forEach((m, i) => {
      const col = m.provider === "Anthropic" ? "#FF3707" : m.provider === "OpenAI" ? "#1B1B18" : "#1A22D6";
      const bk = providerToBrandKey(m.provider);
      drawCard(ctx, PAD, ry, CW, 140, t, { topBar: col });
      if (bk) drawBrandTile(ctx, logos, bk, PAD + 18, ry + 18, 42, { border: "#1B1B18", borderWidth: 2 });
      ctx.fillStyle = col;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(`#0${i + 1}`, PAD + 70, ry + 45);

      ctx.fillStyle = "#1B1B18";
      ctx.font = '700 26px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, m.model, 270), PAD + 116, ry + 45);

      drawPill(ctx, m.tool.toUpperCase(), W - PAD - 126, ry + 20, { bg: "#F1EEE5", fg: "#1B1B18", font: '700 11px "JetBrains Mono", monospace', h: 24 });

      ctx.fillStyle = "rgba(27,27,24,0.12)";
      ctx.fillRect(PAD + 18, ry + 72, CW - 36, 12);
      ctx.fillStyle = col;
      ctx.fillRect(PAD + 18, ry + 72, Math.max(24, Math.round(((CW - 36) * m.score) / maxS)), 12);

      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText(m.metric, PAD + 18, ry + 114);
      ry += 160;
    });

  } else if (slideId === "effort") {
    const list = d.codex.reasoning_effort_detail || [];
    const total = list.reduce((a, b) => a + b.tokens, 0) || 1;
    const highTok = list.filter((x) => ["ultra", "persistent", "xhigh", "high"].includes(x.effort)).reduce((a, b) => a + b.tokens, 0);
    const pct = ((100 * highTok) / total).toFixed(1);

    drawHeadline(ctx, "You never told a model to *keep it quick.*", PAD, 150, CW, 48, t.fg, "#E7A92C", 3);

    drawCard(ctx, PAD, 336, CW, 210, t, { fill: "#1B1B18", border: "#FAFAF8", topBar: "#E7A92C" });
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 112px "Space Grotesk", sans-serif';
    ctx.fillText(`${pct}%`, PAD + 22, 462);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '600 17px "Space Grotesk", sans-serif';
    ctx.fillText("Ran on High, XHigh, Persistent, or Ultra by recorded token share", PAD + 22, 514);

    const pal = { ultra: "#FF3707", persistent: "#F744BD", xhigh: "#E7A92C", high: "#ABCFD2", medium: "#CFD0A2", low: "#6B7280" };
    const lbl = { ultra: "Ultra (Max Autonomy)", persistent: "Persistent (Long-Horizon)", xhigh: "XHigh (Deep Reasoning)", high: "High", medium: "Medium", low: "Low (Fast)" };
    const maxT = Math.max(...list.map((x) => x.tokens), 1);

    let ry = 582;
    list.slice(0, 6).forEach((item, i) => {
      const col = pal[item.effort] || "#E7A92C";
      drawCard(ctx, PAD, ry, CW, 134, t, { fill: "#1B1B18", topBar: col });
      ctx.fillStyle = col;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(`0${i + 1}`, PAD + 18, ry + 42);
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 24px "Space Grotesk", sans-serif';
      ctx.fillText(lbl[item.effort] || item.effort, PAD + 56, ry + 42);

      ctx.fillStyle = "rgba(250,250,248,0.14)";
      ctx.fillRect(PAD + 18, ry + 66, CW - 36, 12);
      ctx.fillStyle = col;
      ctx.fillRect(PAD + 18, ry + 66, Math.max(16, Math.round(((CW - 36) * item.tokens) / maxT)), 12);

      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 13.5px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtTokens(item.tokens)}  ·  ${fmtInt(item.threads)} threads (${fmtTokens(item.avg_tokens)}/ea)`, PAD + 18, ry + 108);
      ry += 152;
    });

  } else if (slideId === "delegation") {
    const cx = d.codex;
    drawHeadline(ctx, "Middle management *for robots.*", PAD, 152, CW, 54, t.fg, "#CFD0A2", 2);

    drawCard(ctx, PAD, 310, CW, 240, t, { topBar: "#FF3707" });
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 116px "Space Grotesk", sans-serif';
    ctx.fillText(`${h.delegation_token_pct}%`, PAD + 22, 442);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '500 19px "Space Grotesk", sans-serif';
    wrapText(ctx, "Of your Codex compute ran inside subagents & automated Guardian reviewers.", PAD + 22, 486, CW - 44, 26, 2);

    drawPixelBox(ctx, makeVignette("delegation", "ink"), PAD, 584, CW, 298, t, true, 0.72);

    drawStatStack(ctx, [
      { label: "Direct Sessions", val: fmtInt(h.total_sessions_direct), note: "Conversations initiated directly across all agents" },
      { label: "Subagents Spawned", val: fmtInt(cx.subagent_threads + d.claude.subagent_sessions), note: `${fmtInt(cx.subagent_threads)} Codex workers + ${fmtInt(d.claude.subagent_sessions)} Claude subagents` },
      { label: "Guardian Auto-Reviews", val: fmtInt(cx.guardian_threads), note: `${(h.total_subagents_and_reviews / Math.max(h.total_sessions_direct, 1)).toFixed(1)}× background agents per direct session` },
    ], PAD, 920, CW, 172, 20, t);

  } else if (slideId === "crew") {
    const cx = d.codex;
    const topRuns = cx.subagent_cast || [];
    const topSpend = cx.subagent_top_spenders || [];
    const topLead = topSpend[0] || topRuns[0] || { name: "Turing", tokens: 0, count: 0 };
    const podium = [
      { badge: "🏆 EMPLOYEE OF THE YEAR", item: topRuns[0] || topLead },
      { badge: "🧠 HEAVIEST THINKER", item: topSpend[0] || topLead },
      { badge: "⚡ MOST RELIABLE CO-PILOT", item: topRuns[1] || topRuns[0] || topLead },
    ];
    drawHeadline(ctx, `*${topLead.name}* burned ${fmtTokens(topLead.tokens)} tokens overthinking things.`, PAD, 146, CW, 44, t.fg, "#FF3707", 3);

    // 3 Podium Cards with BIG deterministic pixel-invader bots!
    let py = 330;
    podium.forEach(({ badge, item }) => {
      drawCard(ctx, PAD, py, CW, 134, t, { fill: "#1B1B18", border: "#1B1B18", shadow: "#FF3707", off: 6 });
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(badge, PAD + 20, py + 32);
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 40px "Space Grotesk", sans-serif';
      ctx.fillText(item.name, PAD + 20, py + 82);
      ctx.fillStyle = "rgba(250,250,248,0.75)";
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillText(`${item.count} missions  ·  ${fmtTokens(item.tokens)} tokens`, PAD + 20, py + 112);
      drawInvader(ctx, item.name, W - PAD - 88, py + 34, 8, true);
      py += 154;
    });

    // 2-col x 6-row Roster Grid (12 crisp invader cards!)
    ctx.fillStyle = t.muted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`TOP ROSTER (OUT OF ${cx.subagent_unique_names} NAMED AGENTS)`, PAD, 818);
    const rw = (CW - 14) / 2;
    topRuns.slice(0, 12).forEach((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const rx = PAD + col * (rw + 14);
      const ry = 836 + row * 110;
      drawCard(ctx, rx, ry, rw, 94, t, { off: 4 });
      drawInvader(ctx, c.name, rx + 14, ry + 25, 5, false);
      ctx.fillStyle = "#1B1B18";
      ctx.font = '700 22px "Space Grotesk", sans-serif';
      ctx.fillText(c.name, rx + 68, ry + 46);
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`${c.count}× · ${fmtTokens(c.tokens)}`, rx + 68, ry + 72);
    });

  } else if (slideId === "workstreams") {
    drawHeadline(ctx, "Where your brain *actually lived.*", PAD, 150, CW, 50, t.fg, "#E7A92C", 2);

    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("TOP WORKSTREAMS", PAD, 294);
    const ws = d.workstreams.slice(0, 5);
    const maxW = Math.max(...ws.map((x) => x.git_commits), 1);
    let wy = 312;
    ws.forEach((w, i) => {
      drawCard(ctx, PAD, wy, CW, 92, t, { fill: "#1B1B18" });
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(`0${i + 1}`, PAD + 16, wy + 38);
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 22px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, privacy ? `Repository ${i + 1}` : w.name, 290), PAD + 52, wy + 38);
      ctx.textAlign = "right";
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtInt(w.git_commits)} commits`, W - PAD - 16, wy + 38);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(250,250,248,0.14)";
      ctx.fillRect(PAD + 16, wy + 58, CW - 32, 10);
      ctx.fillStyle = i % 2 === 0 ? "#E7A92C" : "#FF3707";
      ctx.fillRect(PAD + 16, wy + 58, Math.max(20, Math.round(((CW - 32) * w.git_commits) / maxW)), 10);
      wy += 108;
    });

    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("HEAVIEST MARATHON THREADS", PAD, 890);
    let my = 910;
    (d.codex?.marathons || []).slice(0, 5).forEach((m, i) => {
      drawCard(ctx, PAD, my, CW, 102, t, { fill: "#1B1B18" });
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 19px "Space Grotesk", sans-serif';
      const mTitle = privacy ? `Deep Marathon Thread #${i + 1}` : (m.title || `Marathon #${i + 1}`);
      ctx.fillText(fitText(ctx, mTitle, CW - 130), PAD + 18, my + 42);
      ctx.textAlign = "right";
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(fmtTokens(m.tokens), W - PAD - 18, my + 42);
      ctx.textAlign = "left";
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtDateShort(m.date)}  ·  ${m.model}`, PAD + 18, my + 76);
      my += 118;
    });

  } else if (slideId === "linguistics") {
    const l = d.linguistics;
    drawHeadline(ctx, `“Please” in *${l.please_pct}%.* “Thanks” in *${l.thanks_pct}%.*`, PAD, 150, CW, 48, t.fg, "#1B1B18", 3);

    drawCard(ctx, PAD, 344, CW, 240, t, { fill: "#1B1B18", border: "#1B1B18", topBar: "#FF3707" });
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 116px "Space Grotesk", sans-serif';
    ctx.fillText(`${l.slop_callouts}×`, PAD + 22, 470);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '600 21px "Space Grotesk", sans-serif';
    wrapText(ctx, `Direct “slop” callouts across ${fmtInt(l.prompts_analyzed)} analyzed prompts.`, PAD + 22, 514, CW - 44, 28, 2);

    drawStatStack(ctx, [
      { label: "Median Prompt Length", val: `${l.median_words} words`, note: `${l.short_punchy_pct}% crisp ≤15-word directives · ${l.deep_brief_pct}% deep specs` },
      { label: "ALL-CAPS Interventions", val: `${l.caps_yells} yells`, note: "When polite iteration stopped working" },
      { label: "Triple-!!! Hype Bursts", val: `${l.exclaim_bursts} bursts`, note: `Plus ${l.trust_moments} “i trust you” & ${l.sleep_handoffs} overnight handoffs` },
    ], PAD, 622, CW, 166, 18, t);

    // Action Verbs & Slash Commands
    drawCard(ctx, PAD, 1180, CW, 314, t);
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText("SIGNATURE ACTION VERBS & SLASH COMMANDS", PAD + 18, 1212);
    const chips = [
      ...l.top_verbs.slice(0, 6).map((v) => `${v.verb} · ${v.count}`),
      ...(privacy ? [] : d.claude.slash_commands).slice(0, 6).map((c) => `${c.cmd} ×${c.count}`),
    ];
    let cx = PAD + 18, cy = 1236;
    chips.forEach((txt) => {
      ctx.font = '700 14px "JetBrains Mono", monospace';
      const tw = Math.ceil(ctx.measureText(txt).width) + 22;
      if (cx + tw > W - PAD - 18) { cx = PAD + 18; cy += 44; }
      if (cy + 34 <= 1476) {
        ctx.fillStyle = "#F1EEE5";
        ctx.fillRect(cx, cy, tw, 34);
        ctx.strokeStyle = "#1B1B18";
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, cy, tw, 34);
        ctx.fillStyle = "#1B1B18";
        ctx.fillText(txt, cx + 11, cy + 22);
      }
      cx += tw + 10;
    });

  } else if (slideId.startsWith("moments-")) {
    const kind = slideId.replace("moments-", "");
    const list = d.moments[kind] || [];
    const cfg = {
      spicy: { head: "When the agents *pushed your buttons.*", badge: "SPICY RECEIPT 🌶️", vig: "spicy", th: "ink" },
      happy: { head: "When the models *actually nailed it.*", badge: "PURE JOY ✨", vig: "joy", th: "indigo" },
      funny: { head: "Your funniest *2026 side quests.*", badge: "UNHINGED GOLD 😂", vig: null, th: "paper" },
    }[kind];

    drawHeadline(ctx, cfg.head, PAD, 146, CW, 46, t.fg, italicCol, 3);

    // CENTER BAND HERO QUOTE (right in X preview window!)
    const hero = list[0] || { quote: "No matching prompts recorded", date: "", tool: "Local logs", tag: "No receipts" };
    drawCard(ctx, PAD, 316, CW, 300, t, {
      fill: kind === "funny" ? "#1B1B18" : "#141412",
      border: "#FF3707",
      shadow: "#FF3707",
      off: 8,
    });
    drawPill(ctx, `${cfg.badge} · ${hero.tag.toUpperCase()}`, PAD + 22, 340, { bg: "#FF3707", fg: "#FAFAF8" });
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    wrapText(ctx, `“${privacy ? (hero.public_quote || "Private prompt") : hero.quote}”`, PAD + 22, 412, CW - 44, 42, 4);
    ctx.fillStyle = "rgba(250,250,248,0.68)";
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(`${fmtDateShort(hero.date).toUpperCase()}  ·  ${hero.tool.toUpperCase()}`, PAD + 22, 588);

    let qy = 650;
    if (cfg.vig) {
      drawPixelBox(ctx, makeVignette(cfg.vig, cfg.th), PAD, 646, CW, 240, t, true, 0.72);
      qy = 914;
    }

    const qh = cfg.vig ? 132 : 196;
    list.slice(1, 5).forEach((q) => {
      drawCard(ctx, PAD, qy, CW, qh, t);
      ctx.fillStyle = t.cardFg;
      ctx.font = `600 ${cfg.vig ? 17 : 20}px "Space Grotesk", sans-serif`;
      wrapText(ctx, `“${privacy ? (q.public_quote || "Private prompt") : q.quote}”`, PAD + 18, qy + 34, CW - 36, cfg.vig ? 23 : 27, cfg.vig ? 3 : 4);
      drawPill(ctx, q.tag.toUpperCase(), PAD + 18, qy + qh - 38, { bg: "#FF3707", fg: "#FAFAF8", font: '700 11px "JetBrains Mono", monospace', h: 24 });
      ctx.textAlign = "right";
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtDateShort(q.date)} · ${q.tool}`, W - PAD - 18, qy + qh - 22);
      ctx.textAlign = "left";
      qy += qh + 16;
    });

  } else if (slideId === "os") {
    const lanes = ecosystemLanes(d, privacy);
    const count = lanes.reduce((sum, lane) => sum + lane.tools.length, 0);
    drawHeadline(ctx, count ? `${count} ${count === 1 ? "tool" : "tools"} in your *AI ecosystem.*` : "No local tools identified yet.", PAD, 146, CW, 46, t.fg, "#E7A92C", 3);

    let ly = 320;
    lanes.forEach((lane) => {
      const cardH = lane.tools.length >= 10 ? 276 : 206;
      drawCard(ctx, PAD, ly, CW, cardH, t, { topBar: lane.color || "#FF3707" });
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(lane.category.toUpperCase(), PAD + 18, ly + 30);

      let px = PAD + 18, py = ly + 46;
      lane.tools.forEach((tool) => {
        const bk = matchToolKey(tool.name);
        ctx.font = '600 13px "Space Grotesk", sans-serif';
        const tw = Math.ceil(ctx.measureText(tool.name).width) + (bk ? 44 : 20);
        if (px + tw > W - PAD - 18) { px = PAD + 18; py += 38; }
        if (py + 30 <= ly + cardH - 10) {
          ctx.fillStyle = "#171714";
          ctx.fillRect(px, py, tw, 30);
          ctx.strokeStyle = "#42423A";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px, py, tw, 30);
          if (bk) drawBrandTile(ctx, logos, bk, px + 4, py + 4, 22, { border: null, borderWidth: 0 });
          ctx.fillStyle = "#FAFAF8";
          ctx.fillText(tool.name, px + (bk ? 32 : 10), py + 20);
        }
        px += tw + 8;
      });
      ly += cardH + 14;
    });

  } else if (slideId === "skills") {
    const eco = d.ecosystem;
    drawHeadline(ctx, `${eco.skills_total} installed skills in your *personal AI OS.*`, PAD, 146, CW, 46, t.fg, "#E7A92C", 3);

    const seen = new Set();
    const list = [];
    for (const s of [...(eco.top_skills || []), ...(eco.featured_skills || [])]) {
      if (s?.name && !seen.has(s.name) && list.length < 6) {
        seen.add(s.name);
        list.push(s);
      }
    }

    let sy = 336;
    list.forEach((s, i) => {
      drawCard(ctx, PAD, sy, CW, 174, t, { fill: "#1B1B18", topBar: i % 2 === 0 ? "#E7A92C" : "#FF3707" });
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`/${s.name}`, PAD + 18, sy + 42);
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '500 16px "Space Grotesk", sans-serif';
      wrapText(ctx, s.desc || "Custom local workflow skill", PAD + 18, sy + 76, CW - 36, 23, 3);
      ctx.fillStyle = "#CFD0A2";
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(s.uses > 0 ? `${fmtInt(s.uses)} ATTRIBUTED TURNS` : "SIGNATURE CUSTOM SKILL", PAD + 18, sy + 154);
      sy += 192;
    });

  } else if (slideId === "receipts") {
    const g = d.git;
    drawHeadline(ctx, `*${fmtInt(g.total_commits)} commits* across ${g.repos_shipped} repos.`, PAD, 150, CW, 48, t.fg, "#FF3707", 3);

    ctx.fillStyle = t.muted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText("TOP SHIPPED REPOSITORIES", PAD, 316);
    const repos = g.top_repos.slice(0, 6);
    const maxC = Math.max(...repos.map((r) => r.commits), 1);
    let ry = 332;
    repos.forEach((r, i) => {
      drawCard(ctx, PAD, ry, CW, 92, t);
      ctx.fillStyle = "#FF3707";
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(`0${i + 1}`, PAD + 16, ry + 38);
      ctx.fillStyle = "#1B1B18";
      ctx.font = '700 21px "Space Grotesk", sans-serif';
      ctx.fillText(privacy ? `Repository ${i + 1}` : r.repo, PAD + 52, ry + 38);
      ctx.textAlign = "right";
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtInt(r.commits)} commits`, W - PAD - 16, ry + 38);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(27,27,24,0.12)";
      ctx.fillRect(PAD + 16, ry + 58, CW - 32, 10);
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(PAD + 16, ry + 58, Math.max(16, Math.round(((CW - 32) * r.commits) / maxC)), 10);
      ry += 108;
    });

    ctx.fillStyle = t.muted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText("TOP AI CO-AUTHORS IN GIT HISTORY", PAD, 1006);
    const co = g.coauthors.slice(0, 4);
    const maxP = Math.max(...co.map((p) => p.commits), 1);
    let cy = 1024;
    co.forEach((p, i) => {
      drawCard(ctx, PAD, cy, CW, 106, t);
      ctx.fillStyle = "#1A22D6";
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(`0${i + 1}`, PAD + 16, cy + 40);
      ctx.fillStyle = "#1B1B18";
      ctx.font = '700 22px "Space Grotesk", sans-serif';
      ctx.fillText(p.partner, PAD + 52, cy + 40);
      ctx.textAlign = "right";
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtInt(p.commits)} co-authored`, W - PAD - 16, cy + 40);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(27,27,24,0.12)";
      ctx.fillRect(PAD + 16, cy + 66, CW - 32, 10);
      ctx.fillStyle = "#1A22D6";
      ctx.fillRect(PAD + 16, cy + 66, Math.max(16, Math.round(((CW - 32) * p.commits) / maxP)), 10);
      cy += 122;
    });

  } else if (slideId === "poster") {
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 50px "Space Grotesk", sans-serif';
    ctx.fillText(fitText(ctx, userName, CW), PAD, 146);
    drawPill(ctx, `👑 ${d.archetype.title}`, PAD, 166, { bg: "#FF3707", fg: "#FAFAF8", font: '700 16px "JetBrains Mono", monospace', h: 34 });

    // Giant 16-bit Mission Control Hero
    drawPixelBox(ctx, makeScene("command", sceneOpts), PAD, 224, CW, 300, t, true, 0.72);

    // 3 hero stats
    const sw = (CW - 20) / 3;
    [
      { k: "TOKENS", v: fmtTokens(h.total_tokens), s: "Codex+Claude", c: "#FF3707" },
      { k: "API VALUE", v: fmtUsdCompact(h.api_market_value_usd), s: `${d.market_cost.roi_multiplier}× ROI`, c: "#E7A92C" },
      { k: "ACTIVE", v: `${h.active_days}d`, s: `${h.longest_streak}d streak`, c: "#FAFAF8" },
    ].forEach((st, i) => {
      const bx = PAD + i * (sw + 10);
      drawCard(ctx, bx, 550, sw, 118, t, { topBar: st.c });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(st.k, bx + 12, 576);
      ctx.fillStyle = st.c;
      ctx.font = '700 32px "Space Grotesk", sans-serif';
      ctx.fillText(st.v, bx + 12, 622);
      ctx.fillStyle = t.cardMuted;
      ctx.font = '500 12px "Space Grotesk", sans-serif';
      ctx.fillText(st.s, bx + 12, 650);
    });

    // Top Models Card
    drawCard(ctx, PAD, 692, CW, 280, t);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("TOP MODELS", PAD + 18, 724);
    const ms = (d.unified_models || []).slice(0, 5);
    const mMax = Math.max(...ms.map((x) => x.score), 1);
    ms.forEach((m, i) => {
      const my = 762 + i * 44;
      const bk = providerToBrandKey(m.provider);
      if (bk) drawBrandTile(ctx, logos, bk, PAD + 18, my - 18, 26, { border: "#FAFAF8", borderWidth: 1.5 });
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 18px "Space Grotesk", sans-serif';
      ctx.fillText(m.model, PAD + 54, my);
      ctx.fillStyle = "rgba(250,250,248,0.12)";
      ctx.fillRect(PAD + 54, my + 8, CW - 76, 6);
      ctx.fillStyle = i % 2 === 0 ? "#FF3707" : "#E7A92C";
      ctx.fillRect(PAD + 54, my + 8, Math.max(18, Math.round(((CW - 76) * m.score) / mMax)), 6);
    });

    // Top Workstreams Card
    drawCard(ctx, PAD, 994, CW, 270, t);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("TOP WORKSTREAMS", PAD + 18, 1026);
    const ws = d.workstreams.slice(0, 5);
    const wMax = Math.max(...ws.map((x) => x.git_commits), 1);
    ws.forEach((w, i) => {
      const wy = 1064 + i * 42;
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(`0${i + 1}`, PAD + 18, wy);
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 18px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, privacy ? `Repository ${i + 1}` : w.name, 330), PAD + 52, wy);
      ctx.textAlign = "right";
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(fmtInt(w.git_commits), W - PAD - 18, wy);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(250,250,248,0.12)";
      ctx.fillRect(PAD + 52, wy + 8, CW - 74, 6);
      ctx.fillStyle = i % 2 === 0 ? "#E7A92C" : "#FF3707";
      ctx.fillRect(PAD + 52, wy + 8, Math.max(18, Math.round(((CW - 74) * w.git_commits) / wMax)), 6);
    });

    // Signature Quote Pullout at bottom
    const sigQ = privacy
      ? (d.moments?.spicy?.[0]?.public_quote || d.archetype?.public_tagline || "Ship fast, audit swarms, roast slop on sight.")
      : (d.moments?.spicy?.[0]?.quote || d.archetype?.tagline || "Ship fast, audit swarms, roast slop on sight.");
    drawCard(ctx, PAD, 1288, CW, 210, t, { fill: "#141412", border: "#FF3707", shadow: "#FF3707" });
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`SIGNATURE ${d.meta?.year || 2026} RECEIPT 🌶️`, PAD + 20, 1322);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 26px "Space Grotesk", sans-serif';
    wrapText(ctx, `“${sigQ}”`, PAD + 20, 1368, CW - 40, 34, 3);

  } else {
    // CTA Finale
    drawHeadline(ctx, "Your turn. *Drop the receipts.*", PAD, 152, CW, 52, t.fg, "#E7A92C", 2);

    // Sunlit 16-bit Victory Parade
    drawPixelBox(ctx, makeScene("parade"), PAD, 316, CW, 300, t, true, 0.78);

    // Center Billboard CTA
    drawCard(ctx, PAD, 650, CW, 310, t, { fill: "#1B1B18", border: "#FAFAF8", shadow: "#0A0A08", off: 8, topBar: "#FF3707" });
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText("RUN YOURS 100% LOCALLY · ZERO UPLOADS", PAD + 24, 700);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText("cxo.dev/wrapped", PAD + 24, 782);
    ctx.fillStyle = "#FF3707";
    ctx.fillRect(PAD + 24, 800, CW - 48, 5);
    ctx.fillStyle = "rgba(250,250,248,0.85)";
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText("$ npx skills add cxo-dot-dev/ai-wrapped", PAD + 24, 852);
    ["claude", "codex", "cursor", "antigravity", "github", "figma", "linear", "vercel"].forEach((k, i) => {
      drawBrandTile(ctx, logos, k, PAD + 24 + i * 58, 886, 44, { border: "#FAFAF8", borderWidth: 2 });
    });

    // Bottom 2 Promo Cards
    drawCard(ctx, PAD, 1004, CW, 224, t, { fill: "#1B1B18", topBar: "#FF3707" });
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText("CXO.DEV", PAD + 22, 1046);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '600 22px "Space Grotesk", sans-serif';
    wrapText(ctx, "Helping engineering & product teams actually build with AI — no slideware, zero slop.", PAD + 22, 1090, CW - 44, 30, 3);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText("cxo.dev ↗", PAD + 22, 1200);

    drawCard(ctx, PAD, 1254, CW, 224, t, { fill: "#1B1B18", topBar: "#E7A92C" });
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText("▶ HOW I AI ON YOUTUBE", PAD + 22, 1296);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '600 22px "Space Grotesk", sans-serif';
    wrapText(ctx, "Weekly live AI workflows, model benchmarks & real builder chaos — hosted by Claire Vo.", PAD + 22, 1340, CW - 44, 30, 3);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText("youtube.com/@howiaipodcast ↗", PAD + 22, 1450);
  }

  drawFooter(ctx, t, logo);
}
