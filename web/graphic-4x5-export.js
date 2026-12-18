// Dynamic 20-Slide Graphic Poster 4:5 (1080x1350) Renderer for cxo-dot-dev/ai-wrapped
// - Strict 80px safe margins on ALL 4 sides (x: 80..1000, y: 80..1270)
// - 100% data-driven from wrapped-2026.json for any user + full Privacy Mode support
// - Poster-first graphic art: giant numerals, composed 16-bit scenes, Swiss monolith bars,
//   pop-art pixel invaders, real brand logo tiles & quilts, zero full-red grounds, zero gradients

import { renderFleetScene, renderSlideVignette } from "./px-scenes.js";
import { cursorActivity, cursorEras } from "./cursor.js";
import { invaderCells, invaderInk } from "./invader.js";
import { preloadBrandLogos, drawBrandTile, providerToBrandKey, matchToolKey } from "./logo-canvas.js";

const W = 1080;
const H = 1350;
const M = 80;
const CW = W - M * 2; // 920px
const BOT = H - M;    // 1270px

const PAL = {
  ink:    { bg: "#1B1B18", fg: "#FAFAF8", muted: "rgba(250,250,248,0.68)", grid: "rgba(250,250,248,0.05)", shadow: "#0A0A08", isLight: false, logo: "white" },
  paper:  { bg: "#FAFAF8", fg: "#1B1B18", muted: "rgba(27,27,24,0.64)",  grid: "rgba(27,27,24,0.06)",  shadow: "#1B1B18", isLight: true,  logo: "black" },
  indigo: { bg: "#1A22D6", fg: "#FAFAF8", muted: "rgba(250,250,248,0.78)", grid: "rgba(250,250,248,0.08)", shadow: "#0B0F6B", isLight: false, logo: "white" },
  gold:   { bg: "#E7A92C", fg: "#1B1B18", muted: "rgba(27,27,24,0.74)",  grid: "rgba(27,27,24,0.08)",  shadow: "#1B1B18", isLight: true,  logo: "black" },
};

const DEFAULT_THEME = {
  cover: "ink",
  compute: "indigo",
  cost: "gold",
  rhythm: "ink",
  wildest: "gold",
  eras: "indigo",
  models: "paper",
  effort: "indigo",
  delegation: "ink",
  crew: "paper",
  workstreams: "indigo",
  linguistics: "gold",
  "moments-spicy": "ink",
  "moments-happy": "indigo",
  "moments-funny": "paper",
  os: "ink",
  skills: "indigo",
  receipts: "paper",
  poster: "ink",
  cta: "indigo",
};

const SLIDE_ORDER = [
  "cover", "compute", "cost", "rhythm", "wildest",
  "eras", "models", "effort", "delegation", "crew",
  "workstreams", "linguistics", "moments-spicy", "moments-happy", "moments-funny",
  "os", "skills", "receipts", "poster", "cta",
];

const fmtInt = (n) => Math.round(n || 0).toLocaleString("en-US");
const fmtUsd = (n) => `$${Math.round(n || 0).toLocaleString("en-US")}`;
const fmtUsdShort = (n) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : fmtUsd(n));
function fmtTokens(n, compact = false) {
  if (!n) return "0";
  if (n >= 1e9) return `${(n / 1e9).toFixed(compact && n >= 100e9 ? 0 : n >= 100e9 ? 1 : 1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 100e6 ? 0 : 1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
  return String(n);
}
function fmtDateParts(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return { dow: "TOP", mon: "DAY", day: "01", year: "2026", short: "2026" };
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const dows = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const mons = ["", "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  return {
    dow: dows[dt.getDay()] || "DAY",
    mon: mons[m] || "DEC",
    day: String(d).padStart(2, "0"),
    year: String(y),
    short: `${mons[m] || ""} ${d}`,
  };
}
function fmtHour(hr) {
  const h = ((Math.round(hr || 0) % 24) + 24) % 24;
  return `${h % 12 === 0 ? 12 : h % 12}:00 ${h >= 12 ? "PM" : "AM"}`;
}

const cxoLogoCache = {};
function loadCxoLogo(variant) {
  if (!cxoLogoCache[variant]) {
    cxoLogoCache[variant] = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = variant === "black" ? "./assets/brand/logo-cxo-dev-black.svg" : "./assets/brand/logo-cxo-dev-white.svg";
    });
  }
  return cxoLogoCache[variant];
}

function drawPosterGround(ctx, p) {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 36; x < W; x += 36) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
  for (let y = 36; y < H; y += 36) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
  ctx.stroke();
}

function drawSafeHeader(ctx, p, idx, total, kicker) {
  ctx.fillStyle = p.isLight ? "#1B1B18" : "#FAFAF8";
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(kicker.toUpperCase(), M, M + 22);

  ctx.textAlign = "right";
  ctx.fillStyle = p.muted;
  ctx.fillText(`${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, W - M, M + 22);
  ctx.textAlign = "left";

  ctx.strokeStyle = p.isLight ? "#1B1B18" : "rgba(250,250,248,0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(M, M + 38);
  ctx.lineTo(W - M, M + 38);
  ctx.stroke();
}

function drawSafeFooter(ctx, p, logo) {
  const ruleY = BOT - 44;
  ctx.strokeStyle = p.isLight ? "rgba(27,27,24,0.24)" : "rgba(250,250,248,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(M, ruleY);
  ctx.lineTo(W - M, ruleY);
  ctx.stroke();

  if (logo && logo.naturalWidth > 0) {
    const lh = 16;
    const lw = Math.round((logo.naturalWidth / logo.naturalHeight) * lh);
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(logo, M, BOT - 24, lw, lh);
    ctx.restore();
  }
  ctx.textAlign = "right";
  ctx.fillStyle = p.muted;
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText("cxo.dev/wrapped", W - M, BOT - 10);
  ctx.textAlign = "left";
}

function drawStamp(ctx, text, x, y, { bg = "#FF3707", fg = "#FAFAF8", border = "#1B1B18", angle = 0, font = '700 22px "JetBrains Mono", monospace', padX = 20, h = 48 } = {}) {
  ctx.save();
  ctx.font = font;
  const tw = Math.ceil(ctx.measureText(text).width);
  const bw = tw + padX * 2;
  ctx.translate(x + bw / 2, y + h / 2);
  if (angle) ctx.rotate(angle);
  ctx.fillStyle = "#0A0A08";
  ctx.fillRect(-bw / 2 + 6, -h / 2 + 6, bw, h);
  ctx.fillStyle = bg;
  ctx.fillRect(-bw / 2, -h / 2, bw, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.strokeRect(-bw / 2, -h / 2, bw, h);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 1);
  ctx.restore();
  return bw;
}

function drawPixelFrame(ctx, src, x, y, w, h, p, { borderCol = null, shadowOff = 12, cropAnchor = 0.72 } = {}) {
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
  ctx.fillStyle = p.shadow;
  ctx.fillRect(x + shadowOff, y + shadowOff, w, h);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, sx, sy, cw, ch, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = borderCol || (p.isLight ? "#1B1B18" : "#FF3707");
  ctx.lineWidth = 5;
  ctx.strokeRect(x, y, w, h);
}

function drawBigInvader(ctx, seed, x, y, cellPx, fillOverride = null) {
  const cells = invaderCells(seed);
  const ink = invaderInk(seed);
  const colors = { red: "#FF3707", indigo: "#1A22D6", gold: "#E7A92C", ink: "#1B1B18" };
  ctx.fillStyle = fillOverride || colors[ink] || "#1B1B18";
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      if (cells[r][c]) ctx.fillRect(x + c * cellPx, y + r * cellPx, cellPx, cellPx);
    }
  }
}

function fitText(ctx, text, maxW) {
  let s = String(text || "");
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length > 3 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
  return s + "…";
}

function wrapPosterText(ctx, text, x, y, maxW, lh, maxLines = 4) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  const lines = [];
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else line = test;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length + 2) {
    lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1].replace(/\s+\S*$/, "") + "…", maxW);
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}

function makeScene(variant, opts = {}) {
  const c = document.createElement("canvas");
  renderFleetScene(c, 1.35, variant, opts);
  return c;
}

function makeVig(kind, th, opts = {}) {
  const c = document.createElement("canvas");
  renderSlideVignette(c, kind, th, opts);
  return c;
}

function drawLogoStrip(ctx, logos, keys, x, y, size = 48, gap = 14, opts = {}) {
  let cx = x;
  keys.forEach((k) => {
    drawBrandTile(ctx, logos, k, cx, y, size, opts);
    cx += size + gap;
  });
  return cx - gap;
}

function collectToolList(d) {
  const out = [];
  const seen = new Set();
  for (const lane of d?.ecosystem?.tool_stack || []) {
    for (const t of lane.tools || []) {
      const nm = t?.name || String(t || "");
      if (nm && !seen.has(nm.toLowerCase())) {
        seen.add(nm.toLowerCase());
        out.push(nm);
      }
    }
  }
  if (!out.length) return ["Claude Code", "Codex", "Cursor", "Gemini", "GitHub"];
  return out;
}

function collectCoreLogos(d, max = 6) {
  const tools = collectToolList(d);
  const picked = [];
  const seenKey = new Set();
  for (const t of tools) {
    const k = matchToolKey(t) || t;
    if (!seenKey.has(k)) {
      seenKey.add(k);
      picked.push(k);
    }
    if (picked.length >= max) break;
  }
  for (const fb of ["claude", "codex", "cursor", "antigravity", "github", "figma"]) {
    if (picked.length >= max) break;
    if (!seenKey.has(fb)) {
      seenKey.add(fb);
      picked.push(fb);
    }
  }
  return picked.slice(0, max);
}

export async function renderGraphic4x5(canvas, slideId, d, { themeKey = "auto", privacy = false } = {}) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const idx = Math.max(0, SLIDE_ORDER.indexOf(slideId));
  const total = SLIDE_ORDER.length;
  const resolvedTheme = themeKey === "auto" ? DEFAULT_THEME[slideId] || "ink" : themeKey;
  const p = PAL[resolvedTheme] || PAL.ink;
  const h = d.headline || {};
  const year = d.meta?.year || 2026;
  const userName = privacy ? "Builder" : (d.meta?.user || "Your");
  const archTitle = (d.archetype?.title || "THE FLEET COMMANDER").toUpperCase();

  const sceneOpts = {
    tokensLabel: fmtTokens(h.total_tokens, true).toUpperCase(),
    roiLabel: `${d.market_cost?.roi_multiplier || 1}X ROI`,
  };

  const [cxoLogo, logos] = await Promise.all([loadCxoLogo(p.logo), preloadBrandLogos()]);
  drawPosterGround(ctx, p);

  // ------------------------------------------------------------------
  // 01 COVER — Giant AI WRAPPED + Big Token Hero + Composed 16-Bit Scene + Real Logos
  // ------------------------------------------------------------------
  if (slideId === "cover") {
    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(`${userName.toUpperCase()}  //  ${year}`, M, M + 22);

    ctx.textAlign = "right";
    ctx.fillStyle = p.muted;
    ctx.fillText(`01 / ${total}`, W - M, M + 22);
    ctx.textAlign = "left";

    ctx.fillStyle = p.fg;
    ctx.font = '700 156px "Space Grotesk", sans-serif';
    ctx.fillText("AI WRAPPED", M - 6, 262);

    const tokStr = fmtTokens(h.total_tokens, true);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 132px "Space Grotesk", sans-serif';
    ctx.fillText(tokStr, M - 6, 408);
    const tokW = Math.ceil(ctx.measureText(tokStr).width);

    ctx.fillStyle = p.isLight ? "#1B1B18" : "#E7A92C";
    ctx.font = 'italic 400 80px "Instrument Serif", Georgia, serif';
    ctx.fillText("tokens burned.", Math.min(M + tokW + 24, W - M - 410), 402);

    drawPixelFrame(ctx, makeScene("command", sceneOpts), M, 466, CW, 574, p, { borderCol: "#FF3707", shadowOff: 16, cropAnchor: 0.72 });

    drawStamp(ctx, `👑 ${archTitle}`, M + 22, 442, {
      bg: "#1B1B18", fg: "#E7A92C", border: "#FF3707", angle: -0.02, font: '700 22px "JetBrains Mono", monospace', padX: 20, h: 48,
    });

    const coreLogos = collectCoreLogos(d, 6);
    drawLogoStrip(ctx, logos, coreLogos, M, 1086, 68, 16, {
      border: p.isLight ? "#1B1B18" : "#FAFAF8", borderWidth: 3, shadow: p.shadow, shadowOff: 6,
    });
    drawStamp(ctx, "SWIPE →", W - M - 196, 1088, {
      bg: "#FF3707", fg: "#FAFAF8", border: p.isLight ? "#1B1B18" : "#FAFAF8", angle: 0.02, font: '700 26px "JetBrains Mono", monospace', padX: 22, h: 64,
    });

  // ------------------------------------------------------------------
  // 02 COMPUTE — Giant Agent Hours + Compute Rack + Codex/Claude Logos
  // ------------------------------------------------------------------
  } else if (slideId === "compute") {
    drawSafeHeader(ctx, p, idx, total, "COMPUTE SCALE // HAZARD PAY");

    const hrs = fmtInt(d.cursor ? d.cursor.active_days : h.agent_runtime_hours);
    ctx.fillStyle = p.isLight ? "#1B1B18" : "#E7A92C";
    ctx.font = '700 194px "Space Grotesk", sans-serif';
    ctx.fillText(hrs, M - 10, 326);
    const hrsW = Math.min(510, Math.ceil(ctx.measureText(hrs).width) + 26);

    ctx.fillStyle = p.fg;
    ctx.font = '700 66px "Space Grotesk", sans-serif';
    ctx.fillText(d.cursor ? "CURSOR DAYS" : "AGENT HRS", M + hrsW, 266);
    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText(d.cursor ? `${fmtInt(d.cursor.usage_events)} USAGE EVENTS` : `= ${h.agent_runtime_days || 0} FULL 24H DAYS`, M + hrsW, 318);

    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 64px "Instrument Serif", Georgia, serif';
    ctx.fillText(d.cursor ? `${fmtTokens(h.total_tokens)} tokens including cache.` : "Your MacBook deserves hazard pay.", M, 404);

    drawPixelFrame(ctx, makeVig("compute", resolvedTheme, sceneOpts), M, 450, CW, 464, p, { borderCol: p.isLight ? "#1B1B18" : "#FAFAF8", shadowOff: 14 });

    const splitY = 964, splitH = 112;
    const tot = Math.max(h.total_tokens || 1, 1);
    const codexShare = Math.round(((h.codex_tokens || 0) / tot) * 100);
    const claudeShare = d.cursor ? Math.round(100 * h.claude_tokens / tot) : Math.max(0, 100 - codexShare);
    const visualRatio = Math.max(0.32, Math.min(0.70, (h.codex_tokens || 0) / tot));
    const leftW = Math.round(CW * (d.cursor ? 1 / 3 : visualRatio));
    const rightW = d.cursor ? leftW : CW - leftW;

    ctx.fillStyle = p.shadow;
    ctx.fillRect(M + 10, splitY + 10, CW, splitH);
    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M, splitY, leftW, splitH);
    ctx.fillStyle = "#FF3707";
    ctx.fillRect(M + leftW, splitY, rightW, splitH);
    if (d.cursor) {
      const x = M + leftW + rightW;
      ctx.fillStyle = "#3AAF94";
      ctx.fillRect(x, splitY, M + CW - x, splitH);
      drawBrandTile(ctx, logos, "cursor", x + 18, splitY + 28, 56, { border: "#1B1B18", borderWidth: 3 });
      ctx.fillStyle = "#1B1B18";
      ctx.font = '700 38px "Space Grotesk", sans-serif';
      ctx.fillText(fmtTokens(h.cursor_tokens), x + 86, splitY + 60);
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(`CURSOR (${Math.round(100 * h.cursor_tokens / tot)}%)`, x + 86, splitY + 88);
    }
    ctx.strokeStyle = p.isLight ? "#1B1B18" : "#FAFAF8";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, splitY, CW, splitH);

    drawBrandTile(ctx, logos, "codex", M + 22, splitY + 26, 60, { border: "#FAFAF8", borderWidth: 3 });
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.fillText(fmtTokens(h.codex_tokens), M + 98, splitY + 62);
    ctx.fillStyle = "rgba(250,250,248,0.82)";
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(`CODEX (${codexShare}%)`, M + 98, splitY + 90);

    drawBrandTile(ctx, logos, "claude", M + leftW + 18, splitY + 28, 56, { border: "#1B1B18", borderWidth: 3 });
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 38px "Space Grotesk", sans-serif';
    ctx.fillText(fmtTokens(h.claude_tokens), M + leftW + 86, splitY + 60);
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`CLAUDE (${claudeShare}%)`, M + leftW + 86, splitY + 88);

    const totalSess = (h.total_sessions_direct || 0) + (h.total_subagents_and_reviews || 0);
    ctx.fillStyle = p.isLight ? "#1B1B18" : "#E7A92C";
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(d.cursor
      ? `${fmtInt(d.cursor.cloud_agents)} CLOUD AGENT IDS  ·  ${fmtTokens(d.cursor.cloud_tokens)} TOKENS WITHIN CURSOR`
      : `CLAUDE OUTPUT: ${fmtInt(h.novels_written_equiv)} FULL NOVELS  ·  ${fmtInt(totalSess)} TOTAL SESSIONS`, M, 1152);

  // ------------------------------------------------------------------
  // 03 COST — Giant API Bill + ROI Stamp + Coin Vault + Brand Chips
  // ------------------------------------------------------------------
  } else if (slideId === "cost") {
    const mc = d.market_cost || {};
    drawSafeHeader(ctx, p, idx, total, d.cursor ? "ESTIMATED API VALUE // LOCAL LOGS ONLY" : "THE TAB YOU DIDN’T PAY");

    ctx.fillStyle = p.fg;
    ctx.font = '700 208px "Space Grotesk", sans-serif';
    ctx.fillText(fmtUsd(mc.total_usd || h.api_market_value_usd), M - 8, 340);

    drawStamp(ctx, `${mc.roi_multiplier || 1}× SUB ROI`, W - M - 246, 352, {
      bg: "#FF3707", fg: "#FAFAF8", border: "#1B1B18", angle: -0.06, font: '700 28px "JetBrains Mono", monospace', h: 58,
    });

    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 62px "Instrument Serif", Georgia, serif';
    ctx.fillText(d.cursor ? "Codex and Claude Code." : "Two AI labs’ CFOs just woke up", M, 420);
    ctx.fillText(d.cursor ? "Cursor usage priced separately." : "in a cold sweat.", M, 482);

    drawPixelFrame(ctx, makeVig("coins", resolvedTheme, sceneOpts), M, 524, CW, 482, p, { borderCol: p.isLight ? "#1B1B18" : "#FAFAF8", shadowOff: 14 });

    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M, 1044, CW, 140);
    drawBrandTile(ctx, logos, "codex", M + 22, 1068, 48, { border: "#FAFAF8", borderWidth: 2 });
    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(`CODEX ${fmtUsdShort(mc.codex_usd)}`, M + 84, 1100);

    drawBrandTile(ctx, logos, "claude", M + 324, 1068, 48, { border: "#FAFAF8", borderWidth: 2 });
    ctx.fillStyle = "#FAFAF8";
    ctx.fillText(`CLAUDE ${fmtUsdShort(mc.claude_usd)}`, M + 386, 1100);

    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(
      fitText(ctx, d.cursor
        ? `CURSOR  ·  ${fmtInt(d.cursor.usage_events)} EVENTS  ·  ${!privacy && d.cursor.cost_usd != null ? fmtUsd(d.cursor.cost_usd) + " REPORTED VALUE" : fmtTokens(d.cursor.tokens_total) + " TOKENS"}`
        : `CACHE SAVED ${fmtUsd(mc.cache_saved_usd)}  ·  ${mc.macbooks_equiv || 0} MACBOOK PROS  ·  ${fmtInt(mc.lattes_equiv)} LATTES`, CW - 44),
      M + 22, 1160
    );

  // ------------------------------------------------------------------
  // 04 RHYTHM — Giant Active Days + Art-Piece Pixel Heatmap + Streak
  // ------------------------------------------------------------------
  } else if (slideId === "rhythm") {
    drawSafeHeader(ctx, p, idx, total, `ALWAYS ON // ${year} CADENCE`);

    const daysEl = d.meta?.days_elapsed || 365;
    const daysOff = Math.max(0, daysEl - (h.active_days || 0));
    const actStr = String(h.active_days || 0);
    ctx.fillStyle = p.fg;
    ctx.font = '700 232px "Space Grotesk", sans-serif';
    ctx.fillText(actStr, M - 10, 346);
    const aw = Math.ceil(ctx.measureText(actStr).width);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 94px "Space Grotesk", sans-serif';
    ctx.fillText(`/ ${daysEl} DAYS`, M + aw + 18, 346);

    ctx.fillStyle = p.isLight ? "#1B1B18" : "#E7A92C";
    ctx.font = 'italic 400 66px "Instrument Serif", Georgia, serif';
    ctx.fillText(daysOff <= 60 ? `Only ${daysOff} days off. Were you in the woods?` : `${h.active_days_pct || 0}% of ${year} spent building.`, M, 434);

    const hmX = M, hmY = 486, hmW = CW, hmH = 526;
    ctx.fillStyle = p.shadow;
    ctx.fillRect(hmX + 12, hmY + 12, hmW, hmH);
    ctx.fillStyle = "#141412";
    ctx.fillRect(hmX, hmY, hmW, hmH);
    ctx.strokeStyle = "#FF3707";
    ctx.lineWidth = 4;
    ctx.strokeRect(hmX, hmY, hmW, hmH);

    const lvCol = ["#262621", "#6B4E16", "#B87E14", "#E7A92C", "#FF3707"];
    const cell = 27, gap = 6.5;
    (d.rhythm?.daily || []).slice(0, 364).forEach((day, i) => {
      let lv = 0;
      if (day.s > 0) lv = 1;
      if (day.s >= 12) lv = 2;
      if (day.s >= 35) lv = 3;
      if (day.s >= 80) lv = 4;
      const half = i < 182 ? 0 : 1;
      const local = i - half * 182;
      const wk = Math.floor(local / 7);
      const dow = local % 7;
      ctx.fillStyle = lvCol[lv];
      ctx.fillRect(hmX + 26 + wk * (cell + gap), hmY + (half === 0 ? 28 : 272) + dow * (cell + gap), cell, cell);
    });

    ctx.fillStyle = "#FF3707";
    ctx.font = '700 84px "Space Grotesk", sans-serif';
    ctx.fillText(`${h.longest_streak || 0}-DAY STREAK`, M, 1126);
    const sStart = fmtDateParts(h.streak_start).short;
    const sEnd = fmtDateParts(h.streak_end).short;
    ctx.fillStyle = p.muted;
    ctx.font = '700 21px "JetBrains Mono", monospace';
    ctx.fillText(`${sStart} → ${sEnd}  ·  PEAK ${fmtHour(d.rhythm?.peak_hour)}  ·  ${d.rhythm?.weekend_active_days || 0} WEEKEND DAYS`, M, 1172);

  // ------------------------------------------------------------------
  // 05 WILDEST DAY — Dynamic Tear-Off Calendar + Logos + 16-Bit Art + 3 Beats
  // ------------------------------------------------------------------
  } else if (slideId === "wildest") {
    const w = d.wildest_day || {};
    const dp = fmtDateParts(w.date);
    drawSafeHeader(ctx, p, idx, total, "YOUR WILDEST SINGLE DAY");

    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M + 10, 152 + 10, 232, 246);
    ctx.fillStyle = "#FAFAF8";
    ctx.fillRect(M, 152, 232, 246);
    ctx.fillStyle = "#FF3707";
    ctx.fillRect(M, 152, 232, 58);
    ctx.strokeStyle = "#1B1B18";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, 152, 232, 246);

    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(`${dp.dow} · ${dp.mon}`, M + 116, 190);
    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 132px "Space Grotesk", sans-serif';
    ctx.fillText(dp.day, M + 116, 336);
    ctx.fillStyle = "#1A22D6";
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(dp.year, M + 116, 378);
    ctx.textAlign = "left";

    ctx.fillStyle = p.fg;
    ctx.font = '700 88px "Space Grotesk", sans-serif';
    ctx.fillText(fmtTokens(w.tokens_total), M + 272, 234);
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText("TOKENS IN 24 HOURS", M + 274, 276);

    const badges = [
      { k: "codex", txt: `${fmtInt(w.codex_subagents)} agents` },
      { k: "claude", txt: `${fmtInt(w.claude_msgs)} msgs` },
      w.cursor_events ? { k: "cursor", txt: `${fmtInt(w.cursor_events)} events` } : { k: "antigravity", txt: `${fmtInt(w.antigravity_runs)} runs` },
    ];
    let bx = M + 274;
    badges.forEach((b) => {
      drawBrandTile(ctx, logos, b.k, bx, 304, 42, { border: "#1B1B18", borderWidth: 3 });
      ctx.fillStyle = p.fg;
      ctx.font = '700 21px "Space Grotesk", sans-serif';
      ctx.fillText(b.txt, bx + 50, 333);
      bx += 210;
    });

    drawPixelFrame(ctx, makeVig("wildest", resolvedTheme), M, 440, CW, 520, p, { borderCol: p.isLight ? "#1B1B18" : "#FAFAF8", shadowOff: 14 });

    const rawBeats = (w.timeline || []).slice(0, 3);
    const beatStyles = [
      { bg: "#FAFAF8", fg: "#1B1B18" },
      { bg: "#FF3707", fg: "#FAFAF8" },
      { bg: "#1B1B18", fg: "#E7A92C" },
    ];
    const beats = rawBeats.length
      ? rawBeats.map((b, i) => ({
          t: (b.time || `BEAT 0${i + 1}`).toUpperCase(),
          l: (privacy ? `${b.tool || "AI"} sprint` : (b.title || "Peak build")).toUpperCase(),
          ...beatStyles[i % 3],
        }))
      : [
          { t: "MORNING", l: `${fmtInt(w.codex_subagents)} SUBAGENTS`, ...beatStyles[0] },
          { t: "AFTERNOON", l: `${fmtInt(w.claude_msgs)} CLAUDE MSGS`, ...beatStyles[1] },
          { t: "ALL DAY", l: `${fmtTokens(w.tokens_total)} TOKENS`, ...beatStyles[2] },
        ];
    const bw = (CW - 28) / 3;
    beats.forEach((b, i) => {
      const x = M + i * (bw + 14);
      ctx.fillStyle = "#1B1B18";
      ctx.fillRect(x + 6, 1004 + 6, bw, 166);
      ctx.fillStyle = b.bg;
      ctx.fillRect(x, 1004, bw, 166);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, 1004, bw, 166);
      ctx.fillStyle = b.bg === "#FF3707" ? "#FAFAF8" : "#FF3707";
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(b.t, x + 18, 1044);
      ctx.fillStyle = b.fg;
      ctx.font = '700 26px "Space Grotesk", sans-serif';
      wrapPosterText(ctx, b.l, x + 18, 1092, bw - 36, 33, 2);
    });

  // ------------------------------------------------------------------
  // 06 ERAS — 12-Month Graphic Bar Chart + Brand Logo Legend
  // ------------------------------------------------------------------
  } else if (slideId === "eras") {
    drawSafeHeader(ctx, p, idx, total, `${year} IN MOTION // TOOL ERAS`);

    ctx.fillStyle = p.fg;
    ctx.font = '700 72px "Space Grotesk", sans-serif';
    ctx.fillText("Loyalty is overrated.", M, 224);
    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = 'italic 400 84px "Instrument Serif", Georgia, serif';
    ctx.fillText("How your stack evolved.", M, 312);

    const leg = [
      { k: "claude", name: "CLAUDE", col: "#FF3707" },
      { k: "cursor", name: "CURSOR", col: "#3AAF94" },
      { k: "codex", name: "CODEX", col: "#E7A92C" },
      { k: "antigravity", name: "GEMINI", col: "#F744BD" },
    ];
    let lx = M;
    leg.forEach((l) => {
      drawBrandTile(ctx, logos, l.k, lx, 344, 38, { border: p.isLight ? "#1B1B18" : "#FAFAF8", borderWidth: 2 });
      ctx.fillStyle = l.col;
      ctx.fillRect(lx + 48, 355, 16, 16);
      ctx.fillStyle = p.fg;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(l.name, lx + 72, 370);
      lx += 232;
    });

    const chartX = M, chartY = 414, chartW = CW, chartH = 540;
    ctx.fillStyle = p.shadow;
    ctx.fillRect(chartX + 12, chartY + 12, chartW, chartH);
    ctx.fillStyle = "#141412";
    ctx.fillRect(chartX, chartY, chartW, chartH);
    ctx.strokeStyle = p.isLight ? "#1B1B18" : "#FAFAF8";
    ctx.lineWidth = 4;
    ctx.strokeRect(chartX, chartY, chartW, chartH);

    const eras = d.eras || [];
    const maxCx = Math.max(...eras.map((m) => m.codex_main || 0), 1);
    const maxCl = Math.max(...eras.map((m) => (m.claude_cli || 0) + (m.claude_sessions || 0) * 4), 1);
    const maxCu = Math.max(...eras.map(cursorActivity), 1);
    const maxAg = Math.max(...eras.map((m) => m.antigravity || 0), 1);

    const colGap = 14;
    const colW = (chartW - 56 - colGap * Math.max(eras.length - 1, 1)) / Math.max(eras.length, 1);
    const baseY = chartY + chartH - 54;
    const maxBarH = chartH - 96;

    eras.forEach((m, i) => {
      const bx = chartX + 28 + i * (colW + colGap);
      const sCl = Math.round((((m.claude_cli || 0) + (m.claude_sessions || 0) * 4) / maxCl) * (maxBarH * 0.30));
      const sCu = Math.round((cursorActivity(m) / maxCu) * (maxBarH * 0.22));
      const sCx = Math.round(((m.codex_main || 0) / maxCx) * (maxBarH * 0.34));
      const sAg = Math.round(((m.antigravity || 0) / maxAg) * (maxBarH * 0.14));
      let curY = baseY;
      [[sCl, "#FF3707"], [sCu, "#3AAF94"], [sCx, "#E7A92C"], [sAg, "#F744BD"]].forEach(([segH, col]) => {
        if (segH > 0) {
          const sh = Math.max(8, segH);
          ctx.fillStyle = col;
          ctx.fillRect(bx, curY - sh, colW, sh);
          curY -= sh + 3;
        }
      });
      ctx.fillStyle = "rgba(250,250,248,0.8)";
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText((m.label || "").toUpperCase(), bx + colW / 2, baseY + 30);
      ctx.textAlign = "left";
    });

    const eras3 = [
      { q: "Q1 · JAN–MAR", t: "EARLY STACK", bg: "#FF3707", fg: "#FAFAF8" },
      { q: "Q2–Q3 · APR–SEP", t: "AGENT RAMP", bg: "#E7A92C", fg: "#1B1B18" },
      { q: "Q4 · OCT–DEC", t: "PARALLEL FLEET", bg: "#FAFAF8", fg: "#1B1B18" },
    ];
    if (d.cursor) {
      cursorEras(eras, fmtTokens).forEach(({ val }, i) => { eras3[i].t = `${val} Cursor tokens`; });
    }
    const ew = (CW - 28) / 3;
    eras3.forEach((e, i) => {
      const ex = M + i * (ew + 14);
      ctx.fillStyle = p.shadow;
      ctx.fillRect(ex + 8, 996 + 8, ew, 174);
      ctx.fillStyle = e.bg;
      ctx.fillRect(ex, 996, ew, 174);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(ex, 996, ew, 174);
      ctx.fillStyle = e.bg === "#FF3707" ? "#FAFAF8" : "#1A22D6";
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(e.q, ex + 18, 1038);
      ctx.fillStyle = e.fg;
      ctx.font = '700 32px "Space Grotesk", sans-serif';
      wrapPosterText(ctx, e.t, ex + 18, 1094, ew - 36, 38, 2);
    });

  // ------------------------------------------------------------------
  // 07 MODELS — Dynamic Color-Blocked Monolith Bars + Real Provider Logos
  // ------------------------------------------------------------------
  } else if (slideId === "models") {
    drawSafeHeader(ctx, p, idx, total, "FAVORITE MODELS // LEADERBOARD");

    const list = [...(d.unified_models || [])].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 6);
    const m1 = list[0]?.model || "Top Model";
    const m2 = list[1]?.model || "Runner-Up";

    ctx.fillStyle = p.fg;
    ctx.font = '700 76px "Space Grotesk", sans-serif';
    ctx.fillText(fitText(ctx, `${m1} vs.`, CW - 210), M, 236);
    ctx.fillStyle = "#FF3707";
    ctx.font = 'italic 400 100px "Instrument Serif", Georgia, serif';
    ctx.fillText(fitText(ctx, `${m2}.`, CW), M, 340);

    if (list[0]?.tokens && list[1]?.tokens) {
      const gapTok = fmtTokens(Math.abs(list[0].tokens - list[1].tokens));
      drawStamp(ctx, `${gapTok} GAP`, W - M - 204, 172, { bg: "#FF3707", fg: "#FAFAF8", angle: 0.05 });
    }

    const barPalette = [
      { bg: "#FF3707", fg: "#FAFAF8" },
      { bg: "#1B1B18", fg: "#FAFAF8" },
      { bg: "#E7A92C", fg: "#1B1B18" },
      { bg: "#1A22D6", fg: "#FAFAF8" },
      { bg: "#1B1B18", fg: "#E7A92C" },
      { bg: "#3AAF94", fg: "#1B1B18" },
    ];
    const maxS = Math.max(...list.map((x) => x.score || 0), 1);
    let by = 406;
    list.forEach((m, i) => {
      const bh = 112;
      const pct = Math.max(0.24, (m.score || 0) / maxS);
      const bw = Math.round(CW * (i === 0 ? 1.0 : Math.min(0.95, pct)));
      const col = barPalette[i % barPalette.length];
      const logoKey = providerToBrandKey(m.provider) || matchToolKey(m.tool) || "codex";
      const valTxt = m.tokens > 0 ? fmtTokens(m.tokens) : (m.metric || "").split(" ")[0] || "USED";

      ctx.fillStyle = "#1B1B18";
      ctx.fillRect(M + 8, by + 8, CW, bh);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(M, by, CW, bh);
      ctx.fillStyle = col.bg;
      ctx.fillRect(M, by, bw, bh);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(M, by, CW, bh);

      drawBrandTile(ctx, logos, logoKey, M + 20, by + 24, 64, {
        border: col.bg === "#1B1B18" ? "#FAFAF8" : "#1B1B18",
        borderWidth: 3,
      });

      const effPct = bw / CW;
      const labelInside = effPct > 0.56;
      const valInside = effPct > 0.80;
      ctx.fillStyle = labelInside ? col.fg : "#1B1B18";
      ctx.font = '700 30px "Space Grotesk", sans-serif';
      const tx = labelInside ? M + 104 : M + bw + 22;
      const maxLabelW = labelInside ? (valInside ? bw - 260 : bw - 124) : (CW - bw - 190);
      ctx.fillText(fitText(ctx, `0${i + 1}  ${(m.model || "").toUpperCase()}`, maxLabelW), tx, by + 68);

      ctx.textAlign = "right";
      ctx.fillStyle = valInside ? col.fg : "#1B1B18";
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(valTxt, valInside ? M + bw - 24 : W - M - 24, by + 68);
      ctx.textAlign = "left";
      by += 130;
    });

  // ------------------------------------------------------------------
  // 08 EFFORT — Dynamic Reasoning Effort Equalizer Columns
  // ------------------------------------------------------------------
  } else if (slideId === "effort") {
    drawSafeHeader(ctx, p, idx, total, "REASONING EFFORT // ZERO CHILL");

    const raw = d.codex?.reasoning_effort_detail || [];
    const tot = raw.reduce((a, b) => a + (b.tokens || 0), 0) || 1;
    const highTok = raw.filter((x) => ["ultra", "persistent", "xhigh", "high"].includes(x.effort)).reduce((a, b) => a + (b.tokens || 0), 0);
    const highPct = raw.length ? ((100 * highTok) / tot).toFixed(1) : "0.0";

    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = '700 248px "Space Grotesk", sans-serif';
    ctx.fillText(`${highPct}%`, M - 12, 384);

    ctx.fillStyle = p.fg;
    ctx.font = '700 52px "Space Grotesk", sans-serif';
    ctx.fillText("High · XHigh · Persistent · Ultra", M, 466);

    const pal = {
      ultra:      { bg: "#FF3707", fg: "#FAFAF8", lbl: "ULTRA" },
      persistent: { bg: "#F744BD", fg: "#1B1B18", lbl: "PERSIST" },
      xhigh:      { bg: "#E7A92C", fg: "#1B1B18", lbl: "XHIGH" },
      high:       { bg: "#FAFAF8", fg: "#1B1B18", lbl: "HIGH" },
      medium:     { bg: "#CFD0A2", fg: "#1B1B18", lbl: "MED" },
      low:        { bg: "#1B1B18", fg: "#FAFAF8", lbl: "LOW" },
    };
    const items = raw.slice(0, 5);
    const maxT = Math.max(...items.map((x) => x.tokens || 0), 1);
    const colGap = 18;
    const colW = (CW - colGap * Math.max(items.length - 1, 1)) / Math.max(items.length, 1);
    const baseY = 1044;
    const maxH = 490;

    items.forEach((item, i) => {
      const c = pal[item.effort] || { bg: "#E7A92C", fg: "#1B1B18", lbl: (item.effort || "").toUpperCase().slice(0, 6) };
      const pct = (item.tokens || 0) / maxT;
      const share = Math.round(((item.tokens || 0) / tot) * 100);
      const val = share === 0 ? "<1%" : `${share}%`;
      const cx = M + i * (colW + colGap);
      const ch = Math.max(76, Math.round(maxH * pct));
      const cy = baseY - ch;

      ctx.fillStyle = p.shadow;
      ctx.fillRect(cx + 8, cy + 8, colW, ch);
      ctx.fillStyle = c.bg;
      ctx.fillRect(cx, cy, colW, ch);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(cx, cy, colW, ch);

      ctx.fillStyle = c.fg;
      ctx.font = '700 34px "Space Grotesk", sans-serif';
      ctx.fillText(val, cx + 16, cy + 48);

      ctx.fillStyle = p.fg;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(c.lbl, cx + 14, baseY + 36);
    });

    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 46px "Instrument Serif", Georgia, serif';
    ctx.fillText("You made them write a PhD thesis for every button.", M, 1168);

  // ------------------------------------------------------------------
  // 09 DELEGATION — Dynamic Delegation % + 16-Bit Robot Dispatch Tower
  // ------------------------------------------------------------------
  } else if (slideId === "delegation") {
    drawSafeHeader(ctx, p, idx, total, "SUBAGENT SWARMS // DELEGATION");

    ctx.fillStyle = "#FF3707";
    ctx.font = '700 232px "Space Grotesk", sans-serif';
    ctx.fillText(`${h.delegation_token_pct || 0}%`, M - 12, 356);

    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 72px "Instrument Serif", Georgia, serif';
    ctx.fillText("Middle management for robots.", M, 434);

    drawPixelFrame(ctx, makeVig("delegation", resolvedTheme), M, 480, CW, 464, p, { borderCol: p.isLight ? "#1B1B18" : "#E7A92C", shadowOff: 14 });

    const bY = 988, bH = 186;
    const w1 = 310, w2 = CW - w1 - 18;
    const ratio = ((h.total_subagents_and_reviews || 0) / Math.max(h.total_sessions_direct || 1, 1)).toFixed(1);

    ctx.fillStyle = p.shadow;
    ctx.fillRect(M + 8, bY + 8, w1, bH);
    ctx.fillStyle = "#FAFAF8";
    ctx.fillRect(M, bY, w1, bH);
    ctx.strokeStyle = "#1B1B18";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, bY, w1, bH);
    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText("DIRECT SESSIONS", M + 22, bY + 42);
    ctx.font = '700 76px "Space Grotesk", sans-serif';
    ctx.fillText(fmtInt(h.total_sessions_direct), M + 20, bY + 130);
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText("YOU TALKING", M + 22, bY + 164);

    const x2 = M + w1 + 18;
    ctx.fillStyle = p.shadow;
    ctx.fillRect(x2 + 8, bY + 8, w2, bH);
    ctx.fillStyle = "#E7A92C";
    ctx.fillRect(x2, bY, w2, bH);
    ctx.strokeStyle = "#1B1B18";
    ctx.strokeRect(x2, bY, w2, bH);
    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText("SUBAGENTS & AUTO-GUARDIANS", x2 + 24, bY + 42);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 90px "Space Grotesk", sans-serif';
    ctx.fillText(fmtInt(h.total_subagents_and_reviews), x2 + 22, bY + 134);
    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(`${ratio}× BACKGROUND ROBOTS PER SESSION`, x2 + 24, bY + 168);

  // ------------------------------------------------------------------
  // 10 CREW — Dynamic Named Subagents Pop-Art Pixel Invader Triptych
  // ------------------------------------------------------------------
  } else if (slideId === "crew") {
    drawSafeHeader(ctx, p, idx, total, "MIDDLE MANAGEMENT FOR ROBOTS");

    const cx = d.codex || {};
    const uniq = cx.subagent_unique_names || (cx.subagent_cast || []).length || 0;
    const uniqStr = String(uniq);
    ctx.fillStyle = p.fg;
    ctx.font = '700 180px "Space Grotesk", sans-serif';
    ctx.fillText(uniqStr, M - 8, 316);
    const uw = Math.min(340, Math.ceil(ctx.measureText(uniqStr).width) + 28);

    ctx.fillStyle = "#FF3707";
    ctx.font = '700 56px "Space Grotesk", sans-serif';
    ctx.fillText("NAMED SUBAGENTS", M + uw, 244);
    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 50px "Instrument Serif", Georgia, serif';
    ctx.fillText(`${h.delegation_token_pct || 0}% delegated · ${fmtInt(h.total_subagents_and_reviews)} spawns`, M + uw, 312);

    const cast = cx.subagent_cast || [];
    const spenders = cx.subagent_top_spenders || cast;
    const top1 = spenders[0] || cast[0] || { name: "Turing", tokens: 0, count: 0 };
    const top2 = cast.find((x) => x.name !== top1.name) || spenders[1] || { name: "Lovelace", tokens: 0, count: 0 };
    const top3 = cast.find((x) => x.name !== top1.name && x.name !== top2.name) || { name: "Herschel", tokens: 0, count: 0 };

    const winners = [
      { name: top1.name, stat: `${fmtTokens(top1.tokens)} TOKENS`, role: "HEAVIEST THINKER", bg: "#1B1B18", fg: "#FAFAF8", inv: "#E7A92C" },
      { name: top2.name, stat: `${fmtTokens(top2.tokens)} · ${top2.count}×`, role: "CO-PILOT", bg: "#1A22D6", fg: "#FAFAF8", inv: "#FAFAF8" },
      { name: top3.name, stat: `${top3.count} MISSIONS`, role: "EMP. OF YEAR", bg: "#E7A92C", fg: "#1B1B18", inv: "#1B1B18" },
    ];
    const cw3 = (CW - 32) / 3;
    winners.forEach((w, i) => {
      const x = M + i * (cw3 + 16);
      const y = 380, ch = 466;
      ctx.fillStyle = "#1B1B18";
      ctx.fillRect(x + 10, y + 10, cw3, ch);
      ctx.fillStyle = w.bg;
      ctx.fillRect(x, y, cw3, ch);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, cw3, ch);

      drawBigInvader(ctx, w.name, x + Math.round((cw3 - 192) / 2), y + 56, 24, w.inv);

      ctx.fillStyle = w.bg === "#E7A92C" ? "#FF3707" : "#E7A92C";
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(w.role, x + 22, y + 296);

      ctx.fillStyle = w.fg;
      ctx.font = '700 40px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, w.name, cw3 - 44), x + 22, y + 354);

      ctx.fillStyle = w.fg;
      ctx.font = '700 19px "JetBrains Mono", monospace';
      ctx.fillText(w.stat, x + 22, y + 412);
    });

    const paradeNames = cast.map((x) => x.name).filter((n) => n !== top1.name && n !== top2.name && n !== top3.name).slice(0, 8);
    const extras = paradeNames.length ? paradeNames : [top1.name, top2.name, top3.name];
    const stepX = CW / Math.max(extras.length, 1);
    extras.forEach((nm, i) => {
      const ex = M + i * stepX + Math.max(10, Math.round((stepX - 80) / 2));
      drawBigInvader(ctx, nm, ex, 926, 10, p.isLight ? null : "#E7A92C");
      ctx.fillStyle = p.fg;
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(fitText(ctx, nm, stepX - 10), ex, 1036);
    });

    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 40px "Instrument Serif", Georgia, serif';
    ctx.fillText(fitText(ctx, `${top1.name} burned ${fmtTokens(top1.tokens)} tokens overthinking things. Classic ${top1.name}.`, CW), M, 1146);

  // ------------------------------------------------------------------
  // 11 WORKSTREAMS — Dynamic Brand-Badged Project Monoliths
  // ------------------------------------------------------------------
  } else if (slideId === "workstreams") {
    drawSafeHeader(ctx, p, idx, total, "TOP WORKSTREAMS // WHERE YOU LIVED");

    ctx.fillStyle = p.fg;
    ctx.font = '700 76px "Space Grotesk", sans-serif';
    ctx.fillText("Where your brain", M, 232);
    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = 'italic 400 96px "Instrument Serif", Georgia, serif';
    ctx.fillText("actually lived.", M, 326);

    const wsList = (d.workstreams || []).slice(0, 5);
    const maxW = Math.max(...wsList.map((w) => w.codex_tokens || w.git_commits || 1), 1);
    const pal5 = [
      { bg: "#E7A92C", fg: "#1B1B18" },
      { bg: "#FF3707", fg: "#FAFAF8" },
      { bg: "#FAFAF8", fg: "#1B1B18" },
      { bg: "#3AAF94", fg: "#1B1B18" },
      { bg: "#CFD0A2", fg: "#1B1B18" },
    ];
    let wy = 382;
    wsList.forEach((w, i) => {
      const bh = 122;
      const metric = w.codex_tokens || w.git_commits || 0;
      const pct = Math.max(0.18, metric / maxW);
      const bw = Math.round(CW * (i === 0 ? 1.0 : Math.min(0.88, pct)));
      const col = pal5[i % pal5.length];
      const label = privacy ? `PROJECT #${i + 1}` : (w.name || `Project ${i + 1}`).toUpperCase();
      const logoKey = privacy ? "github" : (matchToolKey(w.name) || w.name);

      ctx.fillStyle = p.shadow;
      ctx.fillRect(M + 10, wy + 10, CW, bh);
      ctx.fillStyle = "#141412";
      ctx.fillRect(M, wy, CW, bh);
      ctx.fillStyle = col.bg;
      ctx.fillRect(M, wy, bw, bh);
      ctx.strokeStyle = p.isLight ? "#1B1B18" : "#FAFAF8";
      ctx.lineWidth = 4;
      ctx.strokeRect(M, wy, CW, bh);

      drawBrandTile(ctx, logos, logoKey, M + 20, wy + 29, 64, { border: "#1B1B18", borderWidth: 3 });

      const inside = bw / CW > 0.56;
      const tx = inside ? M + 104 : M + bw + 22;
      ctx.fillStyle = inside ? col.fg : "#FAFAF8";
      ctx.font = '700 30px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, label, (inside ? bw - 260 : CW - bw - 190)), tx, wy + 58);
      ctx.fillStyle = inside ? "rgba(27,27,24,0.72)" : "rgba(250,250,248,0.68)";
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(`0${i + 1} · ${w.git_commits > 0 ? `${fmtInt(w.git_commits)} COMMITS` : "AI WORKSTREAM"}`, tx, wy + 92);

      ctx.textAlign = "right";
      ctx.fillStyle = inside ? col.fg : "#E7A92C";
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillText(w.codex_tokens > 0 ? fmtTokens(w.codex_tokens) : `${fmtInt(w.git_commits)}c`, W - M - 24, wy + 74);
      ctx.textAlign = "left";
      wy += 144;
    });

    const m0 = d.codex?.marathons?.[0];
    if (m0?.tokens) {
      ctx.fillStyle = p.fg;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`LONGEST SINGLE MARATHON: ${fmtTokens(m0.tokens)} TOKENS IN ONE THREAD`, M, 1152);
    }

  // ------------------------------------------------------------------
  // 12 LINGUISTICS — Dynamic Please % vs Slop Callouts + Verb Stamps
  // ------------------------------------------------------------------
  } else if (slideId === "linguistics") {
    const l = d.linguistics || {};
    drawSafeHeader(ctx, p, idx, total, "PROMPT LINGUISTICS // YOUR VOICE");

    const halfW = (CW - 22) / 2;
    const boxY = 166, boxH = 440;

    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M + 10, boxY + 10, halfW, boxH);
    ctx.fillStyle = "#FAFAF8";
    ctx.fillRect(M, boxY, halfW, boxH);
    ctx.strokeStyle = "#1B1B18";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, boxY, halfW, boxH);

    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText("SAID “PLEASE”", M + 28, boxY + 56);
    ctx.fillStyle = "#1A22D6";
    ctx.font = '700 148px "Space Grotesk", sans-serif';
    ctx.fillText(`${l.please_pct ?? 0}%`, M + 24, boxY + 258);
    ctx.fillStyle = "#1B1B18";
    ctx.font = 'italic 400 42px "Instrument Serif", Georgia, serif';
    ctx.fillText(`“Thanks” in ${l.thanks_pct ?? 0}%.`, M + 28, boxY + 340);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(`MEDIAN: ${l.median_words || 0} WORDS/PROMPT`, M + 28, boxY + 398);

    const rx = M + halfW + 22;
    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(rx + 10, boxY + 10, halfW, boxH);
    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(rx, boxY, halfW, boxH);
    ctx.strokeStyle = "#1B1B18";
    ctx.strokeRect(rx, boxY, halfW, boxH);

    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText("CALLED OUT “SLOP”", rx + 28, boxY + 56);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 172px "Space Grotesk", sans-serif';
    ctx.fillText(`${l.slop_callouts || 0}×`, rx + 24, boxY + 266);
    ctx.fillStyle = "#FAFAF8";
    ctx.font = 'italic 400 42px "Instrument Serif", Georgia, serif';
    ctx.fillText("Zero tolerance policy.", rx + 28, boxY + 340);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(`${l.caps_yells || 0} ALL-CAPS  ·  ${l.exclaim_bursts || 0} HYPE !!!`, rx + 28, boxY + 398);

    ctx.fillStyle = p.fg;
    ctx.font = '700 58px "Space Grotesk", sans-serif';
    ctx.fillText("Direct. Crisp. Zero fluff.", M, 706);

    const rawVerbs = (l.top_verbs || []).slice(0, 5).map((v) => `${(v.verb || "").toUpperCase()} · ${v.count}`);
    const rawCmds = (d.claude?.slash_commands || []).slice(0, 3).map((c) => (c.cmd || "").toUpperCase());
    const chipTexts = [...rawVerbs, ...rawCmds].slice(0, 8);
    const stampCols = [
      { bg: "#1B1B18", fg: "#FAFAF8", a: -0.02 },
      { bg: "#FF3707", fg: "#FAFAF8", a: 0.02 },
      { bg: "#1A22D6", fg: "#FAFAF8", a: -0.015 },
      { bg: "#FAFAF8", fg: "#1B1B18", a: 0.025 },
    ];
    let sx = M, sy = 768;
    chipTexts.forEach((txt, i) => {
      const st = stampCols[i % stampCols.length];
      ctx.font = '700 26px "JetBrains Mono", monospace';
      const estW = Math.ceil(ctx.measureText(txt).width) + 48;
      if (sx + estW > W - M) { sx = M; sy += 94; }
      if (sy + 68 <= 1120) {
        const bw = drawStamp(ctx, txt, sx, sy, { bg: st.bg, fg: st.fg, angle: st.a, font: '700 26px "JetBrains Mono", monospace', padX: 22, h: 66 });
        sx += bw + 18;
      }
    });

    ctx.fillStyle = p.fg;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(`ANALYZED ACROSS ${fmtInt(l.prompts_analyzed)} VERBATIM ${year} PROMPTS`, M, 1168);

  // ------------------------------------------------------------------
  // 13 / 14 / 15 MOMENTS — Spicy, Pure Joy, Funny Side Quests
  // ------------------------------------------------------------------
  } else if (slideId === "moments-spicy" || slideId === "moments-happy") {
    const isSpicy = slideId === "moments-spicy";
    const list = d.moments?.[isSpicy ? "spicy" : "happy"] || [];
    drawSafeHeader(ctx, p, idx, total, `VERBATIM ${year} RECEIPTS // ${isSpicy ? "SPICY" : "PURE JOY"}`);

    const hero = list[0] || {
      quote: isSpicy ? "STOP ADDING GRADIENTS TO EVERYTHING" : "10/10 SHIPPED ON THE FIRST TRY",
      date: `${year}-11-01`,
      tool: "Claude Code",
    };
    const heroQ = privacy ? (isSpicy ? "[REDACTION: HIGH-VOLUME AGENT FEEDBACK]" : "[REDACTION: PURE SHIPPING JOY]") : hero.quote;
    const heroTool = matchToolKey(hero.tool) || "claude";

    ctx.fillStyle = isSpicy ? "#FF3707" : p.shadow;
    ctx.fillRect(M + 14, 162 + 14, CW, 404);
    ctx.fillStyle = isSpicy ? "#FAFAF8" : "#E7A92C";
    ctx.fillRect(M, 162, CW, 404);
    ctx.strokeStyle = isSpicy ? "#FF3707" : "#1B1B18";
    ctx.lineWidth = isSpicy ? 6 : 5;
    ctx.strokeRect(M, 162, CW, 404);

    drawBrandTile(ctx, logos, heroTool, M + 32, 192, 46, { border: "#1B1B18", borderWidth: 3 });
    drawStamp(ctx, `${fmtDateParts(hero.date).short} · ${(hero.tool || "AI").toUpperCase()}`, M + 92, 194, {
      bg: isSpicy ? "#FF3707" : "#1B1B18",
      fg: isSpicy ? "#FAFAF8" : "#E7A92C",
      border: "#1B1B18",
      font: '700 18px "JetBrains Mono", monospace',
      h: 42,
    });

    ctx.fillStyle = "#1B1B18";
    const qSize = heroQ.length > 70 ? 52 : 62;
    ctx.font = `700 ${qSize}px "Space Grotesk", sans-serif`;
    wrapPosterText(ctx, `“${heroQ}”`, M + 32, 304, CW - 64, Math.round(qSize * 1.18), 4);

    drawPixelFrame(ctx, makeVig(isSpicy ? "spicy" : "joy", resolvedTheme), M, 608, CW, 344, p, {
      borderCol: isSpicy ? "#FF3707" : "#FAFAF8",
      shadowOff: 12,
    });

    let ry = 990;
    list.slice(1, 3).forEach((item) => {
      const qTxt = privacy ? `[${(item.tag || "Receipt").toUpperCase()} — MASKED IN PRIVACY MODE]` : `“${item.quote}”`;
      ctx.fillStyle = "#141412";
      ctx.fillRect(M, ry, CW, 82);
      ctx.strokeStyle = isSpicy ? "#E7A92C" : "#FAFAF8";
      ctx.lineWidth = 3;
      ctx.strokeRect(M, ry, CW, 82);
      drawBrandTile(ctx, logos, matchToolKey(item.tool) || "claude", M + 18, ry + 19, 44, { border: "#FAFAF8", borderWidth: 2 });
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 21px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, qTxt, CW - 200), M + 78, ry + 50);
      ctx.textAlign = "right";
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(fmtDateParts(item.date).short, W - M - 20, ry + 48);
      ctx.textAlign = "left";
      ry += 98;
    });

  } else if (slideId === "moments-funny") {
    const list = d.moments?.funny || [];
    drawSafeHeader(ctx, p, idx, total, `UNHINGED GOLD // ${year} SIDE QUESTS`);

    const hero = list[0] || { quote: "remind me why I started this at 2 AM lol", date: `${year}-11-18`, tool: "Claude Code", tag: "Side Quest" };
    const heroQ = privacy ? "[UNHINGED SIDE QUEST — MASKED]" : hero.quote;

    ctx.fillStyle = "#FF3707";
    ctx.fillRect(M + 12, 162 + 12, CW, 340);
    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M, 162, CW, 340);
    ctx.strokeStyle = "#1B1B18";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, 162, CW, 340);

    drawBrandTile(ctx, logos, matchToolKey(hero.tool) || "claude", M + 32, 192, 46, { border: "#FAFAF8", borderWidth: 2 });
    drawStamp(ctx, `${fmtDateParts(hero.date).short} · ${(hero.tag || "SIDE QUEST").toUpperCase()}`, M + 92, 194, {
      bg: "#FF3707", fg: "#FAFAF8", border: "#FAFAF8", font: '700 17px "JetBrains Mono", monospace', h: 42,
    });

    ctx.fillStyle = "#FAFAF8";
    ctx.font = 'italic 400 70px "Instrument Serif", Georgia, serif';
    wrapPosterText(ctx, `“${heroQ}”`, M + 32, 320, CW - 64, 78, 3);

    const cardCols = [
      { bg: "#E7A92C", fg: "#1B1B18" },
      { bg: "#1A22D6", fg: "#FAFAF8" },
      { bg: "#1B1B18", fg: "#FAFAF8" },
    ];
    let qy = 546;
    list.slice(1, 4).forEach((item, i) => {
      const c = cardCols[i % 3];
      const qh = 192;
      const qTxt = privacy ? `[${(item.tag || "Side Quest").toUpperCase()} — MASKED]` : `“${item.quote}”`;
      ctx.fillStyle = "#1B1B18";
      ctx.fillRect(M + 10, qy + 10, CW, qh);
      ctx.fillStyle = c.bg;
      ctx.fillRect(M, qy, CW, qh);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(M, qy, CW, qh);

      drawBrandTile(ctx, logos, matchToolKey(item.tool) || "codex", M + 24, qy + 24, 48, { border: c.bg === "#1B1B18" ? "#FAFAF8" : "#1B1B18", borderWidth: 3 });
      ctx.fillStyle = c.bg === "#E7A92C" ? "#FF3707" : "#E7A92C";
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(`${(item.tag || "SIDE QUEST").toUpperCase()} · ${fmtDateParts(item.date).short}`, M + 88, qy + 54);

      ctx.fillStyle = c.fg;
      ctx.font = '700 30px "Space Grotesk", sans-serif';
      wrapPosterText(ctx, qTxt, M + 24, qy + 110, CW - 48, 38, 2);
      qy += qh + 24;
    });

  // ------------------------------------------------------------------
  // 16 OS — Dynamic Brand Logo Quilt Poster!
  // ------------------------------------------------------------------
  } else if (slideId === "os") {
    const tools = collectToolList(d);
    const totalTools = d.ecosystem?.connected_tools_total || h.connected_tools || tools.length;
    drawSafeHeader(ctx, p, idx, total, `YOUR AI STUDIO STACK // ${totalTools} TOOLS`);

    const numStr = String(totalTools);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 168px "Space Grotesk", sans-serif';
    ctx.fillText(numStr, M - 8, 294);
    const nw = Math.min(250, Math.ceil(ctx.measureText(numStr).width) + 26);

    ctx.fillStyle = p.fg;
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText("SEPARATE TOOLS", M + nw, 224);
    ctx.fillStyle = p.isLight ? "#1A22D6" : "#E7A92C";
    ctx.font = 'italic 400 66px "Instrument Serif", Georgia, serif';
    ctx.fillText("wired into one machine.", M + nw, 292);

    // Adaptive quilt grid: 3x2 for <=6 tools, 4x3 for <=12, 6x4 for 13+!
    const count = Math.min(tools.length, 24);
    const cols = count <= 6 ? 3 : count <= 12 ? 4 : 6;
    const rows = Math.ceil(count / cols);
    const gap = cols <= 4 ? 22 : 18;
    const cardW = (CW - gap * (cols - 1)) / cols;
    const availH = 770;
    const cardH = Math.min(280, Math.floor((availH - gap * (rows - 1)) / rows));
    const tileSize = Math.min(126, Math.round(Math.min(cardW, cardH) * 0.56));
    const startY = 342;

    tools.slice(0, 24).forEach((name, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = M + col * (cardW + gap);
      const y = startY + row * (cardH + gap);

      ctx.fillStyle = p.shadow;
      ctx.fillRect(x + 6, y + 6, cardW, cardH);
      ctx.fillStyle = "#141412";
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = "rgba(250,250,248,0.24)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, cardW, cardH);

      drawBrandTile(ctx, logos, name, Math.round(x + (cardW - tileSize) / 2), y + Math.round((cardH - tileSize - 38) / 2), tileSize, {
        border: "#FAFAF8",
        borderWidth: 3,
      });

      ctx.fillStyle = "#FAFAF8";
      ctx.font = `700 ${cols <= 4 ? 19 : 14}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.fillText(fitText(ctx, name.toUpperCase(), cardW - 14), x + cardW / 2, y + cardH - 20);
      ctx.textAlign = "left";
    });

    const extra = Math.max(0, totalTools - count);
    ctx.fillStyle = p.isLight ? "#1B1B18" : "#E7A92C";
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText(
      extra > 0
        ? fitText(ctx, `+ ${extra} MORE WIRED VIA MCP, CLI & LOCAL WORKFLOWS`, CW)
        : "ALL DETECTED LOCALLY ACROSS AGENTS, EDITORS, MCP & GIT",
      M, 1172
    );

  // ------------------------------------------------------------------
  // 17 SKILLS — Dynamic Custom Skills Cartridge Poster
  // ------------------------------------------------------------------
  } else if (slideId === "skills") {
    const skillsTotal = d.ecosystem?.skills_total || h.skills_installed || 0;
    drawSafeHeader(ctx, p, idx, total, "PERSONAL AI OS // CUSTOM SKILLS");

    const numStr = String(skillsTotal);
    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = '700 172px "Space Grotesk", sans-serif';
    ctx.fillText(numStr, M - 8, 300);
    const nw = Math.min(260, Math.ceil(ctx.measureText(numStr).width) + 28);

    ctx.fillStyle = p.fg;
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText("CUSTOM SKILLS", M + nw, 232);
    ctx.fillStyle = p.fg;
    ctx.font = 'italic 400 47px "Instrument Serif", Georgia, serif';
    ctx.fillText("reusable workflows in your AI OS.", M + nw, 296);

    const seen = new Set();
    const picked = [];
    for (const s of [...(d.ecosystem?.top_skills || []), ...(d.ecosystem?.featured_skills || [])]) {
      if (s?.name && !seen.has(s.name) && picked.length < 6) {
        seen.add(s.name);
        picked.push(s);
      }
    }

    if (picked.length) {
      const cw2 = (CW - 22) / 2;
      const ch2 = 246;
      picked.forEach((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = M + col * (cw2 + 22);
        const sy = 354 + row * (ch2 + 22);
        const barCol = i % 3 === 0 ? "#FF3707" : i % 3 === 1 ? "#E7A92C" : "#3AAF94";
        const lk = matchToolKey(s.name) || "codex";

        ctx.fillStyle = p.shadow;
        ctx.fillRect(sx + 10, sy + 10, cw2, ch2);
        ctx.fillStyle = "#141412";
        ctx.fillRect(sx, sy, cw2, ch2);
        ctx.fillStyle = barCol;
        ctx.fillRect(sx, sy, cw2, 12);
        ctx.strokeStyle = "#FAFAF8";
        ctx.lineWidth = 4;
        ctx.strokeRect(sx, sy, cw2, ch2);

        drawBrandTile(ctx, logos, lk, sx + 22, sy + 32, 48, { border: "#FAFAF8", borderWidth: 2 });
        ctx.fillStyle = barCol;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.textAlign = "right";
        ctx.fillText(s.uses > 0 ? `${fmtInt(s.uses)} TURNS` : "INSTALLED", sx + cw2 - 22, sy + 64);
        ctx.textAlign = "left";

        ctx.fillStyle = "#FAFAF8";
        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillText(fitText(ctx, `/${s.name}`, cw2 - 44), sx + 22, sy + 124);

        ctx.fillStyle = "rgba(250,250,248,0.78)";
        ctx.font = '500 20px "Space Grotesk", sans-serif';
        wrapPosterText(ctx, s.desc || "Reusable local AI agent workflow skill.", sx + 22, sy + 162, cw2 - 44, 27, 3);
      });
    } else {
      drawPixelFrame(ctx, makeScene("command"), M, 380, CW, 520, p, { borderCol: "#E7A92C", shadowOff: 14 });
      ctx.fillStyle = p.fg;
      ctx.font = '700 32px "Space Grotesk", sans-serif';
      ctx.fillText("Install reusable skills with $ npx skills add ...", M, 980);
    }

  // ------------------------------------------------------------------
  // 18 RECEIPTS — Dynamic Git Commits + GitHub Logo + Top Repos + Co-Authors
  // ------------------------------------------------------------------
  } else if (slideId === "receipts") {
    const g = d.git || {};
    drawSafeHeader(ctx, p, idx, total, "NOT JUST TOKEN THEATER // GIT RECEIPTS");

    drawBrandTile(ctx, logos, "github", M, 166, 112, { border: "#1B1B18", borderWidth: 4, shadow: "#1B1B18", shadowOff: 8 });
    ctx.fillStyle = p.fg;
    ctx.font = '700 158px "Space Grotesk", sans-serif';
    ctx.fillText(fmtInt(g.total_commits || h.git_commits), M + 142, 282);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(`UNIQUE GIT COMMITS ACROSS ${g.repos_shipped || h.repos_shipped || 0} REPOS`, M, 344);

    const repos = (g.top_repos || []).slice(0, 5);
    const maxC = Math.max(...repos.map((r) => r.commits || 0), 1);
    const rPal = [
      { bg: "#1B1B18", fg: "#FAFAF8" },
      { bg: "#E7A92C", fg: "#1B1B18" },
      { bg: "#1A22D6", fg: "#FAFAF8" },
      { bg: "#FF3707", fg: "#FAFAF8" },
      { bg: "#3AAF94", fg: "#1B1B18" },
    ];
    let ry = 384;
    repos.forEach((r, i) => {
      const bh = 96;
      const pct = Math.max(0.22, (r.commits || 0) / maxC);
      const bw = Math.round(CW * (i === 0 ? 1.0 : Math.min(0.88, pct)));
      const col = rPal[i % rPal.length];
      const rName = privacy ? `repo-0${i + 1}` : (r.repo || `repo-${i + 1}`);
      const lk = privacy ? "github" : (matchToolKey(r.repo) || "github");

      ctx.fillStyle = "#1B1B18";
      ctx.fillRect(M + 8, ry + 8, CW, bh);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(M, ry, CW, bh);
      ctx.fillStyle = col.bg;
      ctx.fillRect(M, ry, bw, bh);
      ctx.strokeStyle = "#1B1B18";
      ctx.lineWidth = 4;
      ctx.strokeRect(M, ry, CW, bh);

      drawBrandTile(ctx, logos, lk, M + 16, ry + 18, 60, { border: col.bg === "#1B1B18" ? "#FAFAF8" : "#1B1B18", borderWidth: 3 });

      const inside = bw / CW > 0.56;
      ctx.fillStyle = inside ? col.fg : "#1B1B18";
      ctx.font = '700 28px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, rName, (inside ? bw - 230 : CW - bw - 150)), inside ? M + 96 : M + bw + 20, ry + 59);

      ctx.textAlign = "right";
      ctx.fillStyle = bw / CW > 0.85 ? col.fg : "#1B1B18";
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(fmtInt(r.commits), W - M - 22, ry + 59);
      ctx.textAlign = "left";
      ry += 116;
    });

    const coY = 988;
    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M + 10, coY + 10, CW, 178);
    ctx.fillStyle = "#1B1B18";
    ctx.fillRect(M, coY, CW, 178);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText("TOP AI CO-AUTHORS IN GIT HISTORY", M + 28, coY + 42);

    const coList = (g.coauthors || []).slice(0, 3);
    let cx = M + 28;
    coList.forEach((item) => {
      const k = matchToolKey(item.partner) || "claude";
      drawBrandTile(ctx, logos, k, cx, coY + 68, 56, { border: "#FAFAF8", borderWidth: 2 });
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 21px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, item.partner, 210), cx + 68, coY + 94);
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(`${fmtInt(item.commits)} commits`, cx + 68, coY + 122);
      cx += 294;
    });

  // ------------------------------------------------------------------
  // 19 COLLECTIBLE POSTER — Dynamic Trading Card + Top Models w/ Logos
  // ------------------------------------------------------------------
  } else if (slideId === "poster") {
    drawSafeHeader(ctx, p, idx, total, `${year} ARCHETYPE // COLLECTIBLE CARD`);

    ctx.fillStyle = p.fg;
    ctx.font = '700 62px "Space Grotesk", sans-serif';
    ctx.fillText(fitText(ctx, userName, 490), M, 210);
    drawStamp(ctx, `👑 ${archTitle}`, W - M - 380, 160, {
      bg: "#FF3707", fg: "#FAFAF8", border: "#FAFAF8", font: '700 18px "JetBrains Mono", monospace', h: 48,
    });

    drawPixelFrame(ctx, makeScene("command", sceneOpts), M, 240, CW, 396, p, { borderCol: "#FF3707", shadowOff: 12 });

    const sw = (CW - 28) / 3;
    [
      { k: "TOKENS",    v: fmtTokens(h.total_tokens),           s: d.cursor ? "Incl. Cursor" : "Codex + Claude", c: "#FF3707", bg: "#141412", fg: "#FAFAF8" },
      { k: "API VALUE", v: fmtUsdShort(h.api_market_value_usd), s: d.cursor ? "Local logs" : `${d.market_cost?.roi_multiplier || 1}× Sub ROI`, c: "#E7A92C", bg: "#141412", fg: "#FAFAF8" },
      { k: "ACTIVE",    v: `${h.active_days || 0}d`,            s: `${h.longest_streak || 0}-day streak`, c: "#1B1B18", bg: "#E7A92C", fg: "#1B1B18" },
    ].forEach((st, i) => {
      const bx = M + i * (sw + 14);
      ctx.fillStyle = p.shadow;
      ctx.fillRect(bx + 8, 672 + 8, sw, 152);
      ctx.fillStyle = st.bg;
      ctx.fillRect(bx, 672, sw, 152);
      ctx.strokeStyle = "#FAFAF8";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, 672, sw, 152);
      ctx.fillStyle = st.bg === "#E7A92C" ? "#1B1B18" : "rgba(250,250,248,0.65)";
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(st.k, bx + 20, 706);
      ctx.fillStyle = st.c;
      ctx.font = '700 58px "Space Grotesk", sans-serif';
      ctx.fillText(st.v, bx + 18, 774);
      ctx.fillStyle = st.bg === "#E7A92C" ? "#1B1B18" : "rgba(250,250,248,0.75)";
      ctx.font = '600 18px "Space Grotesk", sans-serif';
      ctx.fillText(st.s, bx + 20, 808);
    });

    ctx.fillStyle = "#141412";
    ctx.fillRect(M, 856, CW, 146);
    ctx.strokeStyle = "rgba(250,250,248,0.28)";
    ctx.lineWidth = 3;
    ctx.strokeRect(M, 856, CW, 146);
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText("TOP MODELS & CORE STACK", M + 22, 888);

    const top3 = [...(d.unified_models || [])].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3);
    let mx = M + 22;
    top3.forEach((m) => {
      const k = providerToBrandKey(m.provider) || matchToolKey(m.tool) || "codex";
      drawBrandTile(ctx, logos, k, mx, 912, 58, { border: "#FAFAF8", borderWidth: 2 });
      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 22px "Space Grotesk", sans-serif';
      ctx.fillText(fitText(ctx, m.model, 210), mx + 72, 938);
      ctx.fillStyle = "#FF3707";
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(m.tokens > 0 ? fmtTokens(m.tokens) : (m.metric || "").split(" ")[0] || "TOP", mx + 72, 966);
      mx += 296;
    });

    const sigQuote = privacy
      ? (d.archetype?.tagline || "Ship fast, audit swarms, roast slop on sight.")
      : (d.moments?.spicy?.[0]?.quote || d.archetype?.tagline || "Ship fast, audit swarms, roast slop on sight.");
    ctx.fillStyle = "#FF3707";
    ctx.fillRect(M + 8, 1030 + 8, CW, 146);
    ctx.fillStyle = "#FAFAF8";
    ctx.fillRect(M, 1030, CW, 146);
    ctx.strokeStyle = "#FF3707";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, 1030, CW, 146);
    ctx.fillStyle = "#FF3707";
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`SIGNATURE ${year} RECEIPT 🌶️`, M + 24, 1066);
    ctx.fillStyle = "#1B1B18";
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    wrapPosterText(ctx, `“${sigQuote}”`, M + 24, 1112, CW - 48, 40, 2);

  // ------------------------------------------------------------------
  // 20 CTA FINALE — Sunlit Parade + Billboard CTA + Brand Logos
  // ------------------------------------------------------------------
  } else {
    drawSafeHeader(ctx, p, idx, total, "YOUR TURN // DROP THE RECEIPTS");

    ctx.fillStyle = p.fg;
    ctx.font = '700 84px "Space Grotesk", sans-serif';
    ctx.fillText("Your turn.", M, 232);
    ctx.fillStyle = p.isLight ? "#FF3707" : "#E7A92C";
    ctx.font = 'italic 400 102px "Instrument Serif", Georgia, serif';
    ctx.fillText("Drop the receipts.", M, 330);

    drawPixelFrame(ctx, makeScene("parade"), M, 376, CW, 420, p, { borderCol: p.isLight ? "#1B1B18" : "#FAFAF8", shadowOff: 14, cropAnchor: 0.78 });

    ctx.fillStyle = p.shadow;
    ctx.fillRect(M + 12, 838 + 12, CW, 344);
    ctx.fillStyle = "#141412";
    ctx.fillRect(M, 838, CW, 344);
    ctx.strokeStyle = "#FAFAF8";
    ctx.lineWidth = 4;
    ctx.strokeRect(M, 838, CW, 344);

    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText("GENERATE YOURS 100% LOCALLY · ZERO UPLOADS", M + 34, 888);

    ctx.fillStyle = "#FAFAF8";
    ctx.font = '700 86px "Space Grotesk", sans-serif';
    ctx.fillText("cxo.dev/wrapped", M + 32, 984);

    ctx.fillStyle = "#FF3707";
    ctx.fillRect(M + 34, 1004, CW - 68, 6);

    ctx.fillStyle = "rgba(250,250,248,0.88)";
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText("$ npx skills add cxo-dot-dev/ai-wrapped", M + 34, 1054);

    drawLogoStrip(ctx, logos, ["claude", "codex", "cursor", "antigravity", "github"], M + 34, 1090, 56, 16, {
      border: "#FAFAF8",
      borderWidth: 2,
    });
    ctx.textAlign = "right";
    ctx.fillStyle = "#E7A92C";
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText("BY CLAIRE VO · CXO.DEV", W - M - 34, 1114);
    ctx.fillStyle = "rgba(250,250,248,0.72)";
    ctx.fillText("HOST OF HOW I AI", W - M - 34, 1140);
    ctx.textAlign = "left";
  }

  drawSafeFooter(ctx, p, cxoLogo);
}
