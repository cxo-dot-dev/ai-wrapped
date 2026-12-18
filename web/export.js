import { ecosystemLanes } from "./ecosystem.js";
// Gallery-Grade Collectible Poster & Per-Slide PNG Studio Renderer
// CXO.DEV Swiss Editorial × 16-Bit Pixel Craft (Zero Gradients, Zero Full-Red Grounds)
import { renderFleetScene, renderSlideVignette } from "./px-scenes.js";
import { invaderCells, invaderInk } from "./invader.js";
import { renderGraphic4x5 } from "./graphic-4x5-export.js";
import { renderTallSlide } from "./tall-export.js";
import { getSlideCopy, getSceneOpts } from "./copy-variants.js";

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
  const suffix = hr >= 12 ? "PM" : "AM";
  const twelve = hr % 12 === 0 ? 12 : hr % 12;
  return `${twelve}:00 ${suffix}`;
}

export const FORMAT_DIMS = {
  "4:5": { w: 1080, h: 1350, label: "4:5 Graphic (1080×1350)" },
  "x-tall": { w: 600, h: 1600, label: "X Tall Strip (600×1600)" },
  "16:9": { w: 1600, h: 900, label: "16:9 X Card (1600×900)" },
  "9:16": { w: 1080, h: 1920, label: "9:16 Story (1080×1920)" },
};

export const POSTER_THEMES = {
  ink: {
    key: "ink",
    name: "CXO Ink",
    swatch: "#1B1B18",
    bg: "#1B1B18",
    fg: "#FAFAF8",
    muted: "rgba(250,250,248,0.72)",
    accent: "#FF3707",
    accentOnBg: "#FF3707",
    accent2: "#E7A92C",
    accent3: "#CFD0A2",
    card: "#242420",
    cardFg: "#FAFAF8",
    cardMuted: "rgba(250,250,248,0.72)",
    border: "#44443C",
    borderStrong: "#FAFAF8",
    shadow: "#080807",
    barTrack: "#35352E",
    grid: "rgba(250,250,248,0.05)",
    badgeBg: "#FF3707",
    badgeFg: "#FAFAF8",
    logoVariant: "white",
    isLight: false,
  },
  paper: {
    key: "paper",
    name: "Paper",
    swatch: "#FAFAF8",
    bg: "#FAFAF8",
    fg: "#1B1B18",
    muted: "rgba(27,27,24,0.66)",
    accent: "#FF3707",
    accentOnBg: "#FF3707",
    accent2: "#1A22D6",
    accent3: "#1B1B18",
    card: "#FFFFFF",
    cardFg: "#1B1B18",
    cardMuted: "rgba(27,27,24,0.68)",
    border: "#1B1B18",
    borderStrong: "#1B1B18",
    shadow: "#1B1B18",
    barTrack: "#E5E0D2",
    grid: "rgba(27,27,24,0.055)",
    badgeBg: "#FF3707",
    badgeFg: "#FAFAF8",
    logoVariant: "black",
    isLight: true,
  },
  indigo: {
    key: "indigo",
    name: "Cobalt",
    swatch: "#1A22D6",
    bg: "#1A22D6",
    fg: "#FAFAF8",
    muted: "rgba(250,250,248,0.82)",
    accent: "#E7A92C",
    accentOnBg: "#E7A92C",
    accent2: "#FF3707",
    accent3: "#CFD0A2",
    card: "#1B1B18",
    cardFg: "#FAFAF8",
    cardMuted: "rgba(250,250,248,0.74)",
    border: "#1B1B18",
    borderStrong: "#FAFAF8",
    shadow: "#090B5C",
    barTrack: "#35352E",
    grid: "rgba(250,250,248,0.08)",
    badgeBg: "#E7A92C",
    badgeFg: "#1B1B18",
    logoVariant: "white",
    isLight: false,
  },
  gold: {
    key: "gold",
    name: "Gold",
    swatch: "#E7A92C",
    bg: "#E7A92C",
    fg: "#1B1B18",
    muted: "rgba(27,27,24,0.76)",
    accent: "#FF3707",
    accentOnBg: "#1B1B18",
    accent2: "#1A22D6",
    accent3: "#1B1B18",
    card: "#FAFAF8",
    cardFg: "#1B1B18",
    cardMuted: "rgba(27,27,24,0.72)",
    border: "#1B1B18",
    borderStrong: "#1B1B18",
    shadow: "#1B1B18",
    barTrack: "#E5E0D2",
    grid: "rgba(27,27,24,0.08)",
    badgeBg: "#1B1B18",
    badgeFg: "#FAFAF8",
    logoVariant: "black",
    isLight: true,
  },
};

export const SLIDE_DEFAULT_THEME = {
  cover: "ink",
  compute: "indigo",
  cost: "gold",
  rhythm: "ink",
  wildest: "gold",
  eras: "ink",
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

const SLIDE_META = {
  cover: { num: "00", tag: "YEAR IN REVIEW" },
  compute: { num: "01", tag: "YEAR IN COMPUTE" },
  cost: { num: "02", tag: "MARKET API VALUE" },
  rhythm: { num: "03", tag: "ALWAYS ON CADENCE" },
  wildest: { num: "04", tag: "WILDEST SINGLE DAY" },
  eras: { num: "05", tag: "2026 AI ERAS" },
  models: { num: "06", tag: "FAVORITE MODELS" },
  effort: { num: "07", tag: "REASONING EFFORT" },
  delegation: { num: "08", tag: "THE DELEGATION FLIP" },
  crew: { num: "09", tag: "MEET YOUR 2026 CREW" },
  workstreams: { num: "10", tag: "WORKSTREAMS & MARATHONS" },
  linguistics: { num: "11", tag: "PROMPTING FINGERPRINT" },
  "moments-spicy": { num: "12", tag: "SPICY RECEIPTS" },
  "moments-happy": { num: "13", tag: "PURE JOY RECEIPTS" },
  "moments-funny": { num: "14", tag: "UNHINGED SIDE QUESTS" },
  os: { num: "15", tag: "AI STUDIO STACK" },
  skills: { num: "16", tag: "PERSONAL SKILL OS" },
  receipts: { num: "17", tag: "GIT SHIPPING RECEIPTS" },
  poster: { num: "18", tag: "COLLECTIBLE ARCHETYPE" },
  cta: { num: "19", tag: "DROP THE RECEIPTS" },
};

/* ---------- Preload Real CXO.DEV SVG Logos & Fonts ---------- */
const logoPromises = {};
function loadLogo(variant = "white") {
  if (!logoPromises[variant]) {
    logoPromises[variant] = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = variant === "black" ? "./assets/brand/logo-cxo-dev-black.svg" : "./assets/brand/logo-cxo-dev-white.svg";
    });
  }
  return logoPromises[variant];
}

async function ensureBrandAssets(t) {
  const [logo] = await Promise.all([
    loadLogo(t.logoVariant),
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
  ]);
  return { logo };
}

/* ---------- Swiss Canvas Primitives ---------- */
function drawSwissCard(ctx, x, y, w, h, {
  fill,
  border,
  shadow,
  shadowOff = 7,
  borderW = 3,
  radius = 3,
} = {}) {
  if (shadow && shadowOff > 0) {
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.roundRect(x + shadowOff, y + shadowOff, w, h, radius);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  if (border && borderW > 0) {
    ctx.strokeStyle = border;
    ctx.lineWidth = borderW;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
  }
}

function drawSwissBadge(ctx, text, x, y, {
  bg = "#FF3707",
  fg = "#FAFAF8",
  border = "#1B1B18",
  shadow = null,
  font = '700 18px "JetBrains Mono", ui-monospace, monospace',
  padX = 14,
  height = 34,
  align = "left",
} = {}) {
  ctx.save();
  ctx.font = font;
  const tw = Math.ceil(ctx.measureText(text).width);
  const bw = tw + padX * 2;
  const bx = align === "right" ? x - bw : x;
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillRect(bx + 4, y + 4, bw, height);
  }
  ctx.fillStyle = bg;
  ctx.fillRect(bx, y, bw, height);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, y, bw, height);
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, bx + padX, y + height / 2 + 1);
  ctx.restore();
  return { x: bx, w: bw, h: height };
}

function fitText(ctx, text, maxWidth) {
  const s = String(text || "");
  if (ctx.measureText(s).width <= maxWidth) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(s.slice(0, mid) + "…").width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, Math.max(1, lo)).trimEnd() + "…";
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  const lines = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  const joined = lines.join(" ");
  if (lines.length === maxLines && words.join(" ").length > joined.length + 2) {
    lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1].replace(/\s+\S*$/, "") + "…", maxWidth);
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

// Draws crisp editorial headline supporting italic Instrument Serif spans via *word* syntax
function drawEditorialHeadline(ctx, text, x, y, maxWidth, size, baseColor, accentColor, maxLines = 2) {
  const lineH = Math.round(size * 1.08);
  const tokens = [];
  const regex = /(\*[^*]+\*|\S+)/g;
  let m;
  while ((m = regex.exec(text)) !== null) {
    const raw = m[0];
    if (raw.startsWith("*") && raw.endsWith("*")) {
      const inner = raw.slice(1, -1).split(/\s+/);
      inner.forEach((w, idx) => tokens.push({ word: w, italic: true, spaceAfter: idx < inner.length - 1 }));
      tokens[tokens.length - 1].spaceAfter = true;
    } else {
      tokens.push({ word: raw, italic: false, spaceAfter: true });
    }
  }

  const fontFor = (italic) =>
    italic
      ? `italic 400 ${Math.round(size * 1.1)}px "Instrument Serif", Georgia, serif`
      : `700 ${size}px "Space Grotesk", -apple-system, sans-serif`;

  const lines = [];
  let cur = [];
  let curW = 0;

  for (const tok of tokens) {
    ctx.font = fontFor(tok.italic);
    const w = ctx.measureText(tok.word).width;
    const sp = ctx.measureText(" ").width * 0.85;
    if (cur.length > 0 && curW + sp + w > maxWidth) {
      lines.push(cur);
      if (lines.length >= maxLines) {
        cur = [];
        break;
      }
      cur = [{ ...tok, w, sp }];
      curW = w;
    } else {
      if (cur.length > 0) curW += sp;
      cur.push({ ...tok, w, sp });
      curW += w;
    }
  }
  if (cur.length > 0 && lines.length < maxLines) lines.push(cur);

  lines.forEach((line, li) => {
    let cx = x;
    const ly = y + li * lineH;
    line.forEach((tok, ti) => {
      ctx.font = fontFor(tok.italic);
      ctx.fillStyle = tok.italic ? accentColor : baseColor;
      ctx.fillText(tok.word, cx, ly);
      cx += tok.w + (ti < line.length - 1 ? tok.sp : 0);
    });
  });

  return y + lines.length * lineH;
}

function drawCxoBackground(ctx, W, H, t) {
  // Pure flat Pantone CXO ground — ZERO gradients!
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid
  const step = 36;
  ctx.strokeStyle = t.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < W; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = step; y < H; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();

  // Crisp Swiss outer hairline frame + corner registration ticks
  const m = 24;
  ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.22)" : "rgba(250,250,248,0.16)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(m, m, W - m * 2, H - m * 2);

  ctx.strokeStyle = t.isLight ? "#1B1B18" : t.accentOnBg;
  ctx.lineWidth = 3;
  const s = 18;
  [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, H - m, 1, -1],
    [W - m, H - m, -1, -1],
  ].forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * s);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * s, y);
    ctx.stroke();
  });
}

function drawMasthead(ctx, W, pad, topY, t, rightTag, kickerText = null) {
  // Top masthead is purely about the user's AI WRAPPED 2026 (zero CXO.DEV branding at top!)
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  const baseLabel = "AI WRAPPED 2026";
  ctx.fillStyle = t.fg;
  ctx.fillText(baseLabel, pad, topY + 20);

  if (kickerText && kickerText !== "AI WRAPPED 2026") {
    const bw = ctx.measureText(baseLabel).width;
    ctx.fillStyle = t.accentOnBg;
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("//", pad + bw + 14, topY + 20);
    ctx.fillStyle = t.muted;
    ctx.fillText(kickerText, pad + bw + 44, topY + 20);
  }

  // Right-side mono stamp
  ctx.fillStyle = t.muted;
  ctx.textAlign = "right";
  ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(rightTag, W - pad, topY + 20);
  ctx.textAlign = "left";

  // Crisp Swiss divider rule
  const ruleY = topY + 38;
  ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.26)" : "rgba(250,250,248,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, ruleY);
  ctx.lineTo(W - pad, ruleY);
  ctx.stroke();

  return ruleY;
}

function drawFooterBar(ctx, W, H, pad, t, logo) {
  const ruleY = H - 74;
  ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.22)" : "rgba(250,250,248,0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, ruleY);
  ctx.lineTo(W - pad, ruleY);
  ctx.stroke();

  const textY = H - 42;
  // Quiet, understated CXO.DEV mark strictly at the bottom footer
  if (logo && logo.naturalWidth > 0) {
    const lh = 14;
    const lw = Math.round((logo.naturalWidth / logo.naturalHeight) * lh);
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(logo, pad, textY - 12, lw, lh);
    ctx.restore();
  } else {
    ctx.fillStyle = t.muted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("cxo.dev", pad, textY);
  }

  ctx.fillStyle = t.muted;
  ctx.textAlign = "right";
  ctx.font = '600 15.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("by Claire Vo · cxo.dev · How I AI", W - pad, textY);
  ctx.textAlign = "left";
}

let _activeSceneOpts = {};

function make16BitSceneCanvas(themeKey = "ink", variant = null, opts = null) {
  const off = document.createElement("canvas");
  const mode =
    variant ||
    (themeKey === "paper"
      ? "poster-paper"
      : themeKey === "gold"
        ? "poster-gold"
        : themeKey === "indigo"
          ? "poster-indigo"
          : "command");
  renderFleetScene(off, 1.35, mode, opts || _activeSceneOpts);
  return off;
}

function makeSpotVignetteCanvas(kind, themeKey = "ink", opts = null) {
  const off = document.createElement("canvas");
  renderSlideVignette(off, kind, themeKey, opts || _activeSceneOpts);
  return off;
}

// Draws a crisp pixel art canvas with ZERO aspect distortion (uses clean anchored crop if target aspect differs)
function drawPixelArtFramed(ctx, srcCanvas, x, y, w, h, t, { shadowOff = 8, borderW = 3, accentBorder = false, cropAnchor = 0.72 } = {}) {
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const targetRatio = w / h;
  const srcRatio = sw / sh;

  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (targetRatio > srcRatio) {
    // Target is wider than 16:9 -> crop vertically using cropAnchor (0.72-0.92 keeps floor & action centered!)
    ch = Math.round(sw / targetRatio);
    sy = Math.max(0, Math.min(sh - ch, Math.round((sh - ch) * cropAnchor)));
  } else if (targetRatio < srcRatio) {
    cw = Math.round(sh * targetRatio);
    sx = Math.round((sw - cw) / 2);
  }

  // Hard Swiss offset shadow
  ctx.fillStyle = t.shadow;
  ctx.fillRect(x + shadowOff, y + shadowOff, w, h);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcCanvas, sx, sy, cw, ch, x, y, w, h);
  ctx.restore();

  ctx.strokeStyle = accentBorder ? (t.isLight ? "#1B1B18" : "#FF3707") : t.borderStrong;
  ctx.lineWidth = borderW;
  ctx.strokeRect(x, y, w, h);
}

// Draws deterministic CXO pixel invader avatar onto canvas
const INVADER_COLORS_LIGHT = { red: "#FF3707", indigo: "#1A22D6", gold: "#C88A16", ink: "#1B1B18" };
const INVADER_COLORS_DARK = { red: "#FF3707", indigo: "#7B86FF", gold: "#E7A92C", ink: "#FAFAF8" };

function drawInvaderAvatar(ctx, seed, x, y, cellPx, onDark = true) {
  const cells = invaderCells(seed);
  const inkKey = invaderInk(seed);
  const palette = onDark ? INVADER_COLORS_DARK : INVADER_COLORS_LIGHT;
  ctx.fillStyle = palette[inkKey] || (onDark ? "#FAFAF8" : "#1B1B18");
  for (let row = 0; row < cells.length; row++) {
    for (let col = 0; col < cells[row].length; col++) {
      if (cells[row][col]) {
        ctx.fillRect(Math.round(x + col * cellPx), Math.round(y + row * cellPx), cellPx, cellPx);
      }
    }
  }
}

/* =========================================================================
   COLLECTIBLE ARCHETYPE POSTER (SLIDE 19 — 4:5 Feed, 9:16 Story, 16:9 X Card)
   ========================================================================= */
export async function drawCollectiblePoster(canvas, d, { format = "4:5", themeKey = "ink", privacy = false } = {}) {
  if (!canvas || !d) return;
  _activeSceneOpts = getSceneOpts(d);
  const h = d.headline;
  const t = POSTER_THEMES[themeKey] || POSTER_THEMES.ink;
  const { logo } = await ensureBrandAssets(t);

  const dims = FORMAT_DIMS[format] || FORMAT_DIMS["4:5"];
  const W = dims.w;
  const H = dims.h;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const isWide = format === "16:9";
  const isTall = format === "9:16";
  const pad = isWide ? 56 : 56;

  drawCxoBackground(ctx, W, H, t);

  const pxCanvas = make16BitSceneCanvas(themeKey);

  // ---- 16:9 WIDESCREEN COLLECTIBLE X CARD ----
  if (isWide) {
    const ruleY = drawMasthead(ctx, W, pad, 44, t, privacy ? "PUBLIC COLLECTIBLE" : "ARCHETYPE EDITION 01", "COLLECTIBLE CARD");

    // Left Column (760px): Massive crisp 16-bit Mission Control Hero + Bottom 4-stat receipt strip
    const leftW = 760;
    const artY = ruleY + 26;
    const artH = Math.round(leftW * (9 / 16)); // 428px exact 16:9!
    drawPixelArtFramed(ctx, pxCanvas, pad, artY, leftW, artH, t, { shadowOff: 8, borderW: 3, accentBorder: true });

    // Bottom 4-stat receipt bar under art
    const stripY = artY + artH + 26;
    const stripH = H - 98 - stripY; // ~212px
    drawSwissCard(ctx, pad, stripY, leftW, stripH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });

    const stripItems = [
      { k: "COMMITS", v: fmtInt(h.git_commits), s: `${h.repos_shipped} repos` },
      { k: "DELEGATED", v: `${h.delegation_token_pct}%`, s: `${d.codex.subagent_unique_names || 0} crew` },
      { k: "STACK", v: `${h.connected_tools}`, s: `+ ${h.skills_installed} skills` },
      { k: "SLOP CAUGHT", v: `${d.linguistics.slop_callouts}×`, s: `${d.linguistics.please_pct}% please` },
    ];
    const sw = leftW / 4;
    stripItems.forEach((it, idx) => {
      const sx = pad + idx * sw;
      if (idx > 0) {
        ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.16)" : "rgba(250,250,248,0.14)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, stripY + 22);
        ctx.lineTo(sx, stripY + stripH - 22);
        ctx.stroke();
      }
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(it.k, sx + 18, stripY + 42);
      ctx.fillStyle = idx === 0 ? t.accent : t.cardFg;
      ctx.font = '700 40px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(it.v, sx + 18, stripY + 102);
      ctx.fillStyle = t.cardMuted;
      ctx.font = '500 17px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(it.s, sx + 18, stripY + 136);
    });

    // Right Column (696px): Identity + 3 Stat Strip + Top Models with proportional bars
    const rx = pad + leftW + 32;
    const rw = W - pad - rx;

    drawSwissBadge(ctx, "THE FLEET COMMANDER", rx, artY, {
      bg: t.badgeBg,
      fg: t.badgeFg,
      border: "#1B1B18",
      shadow: t.shadow,
      font: '700 18px "JetBrains Mono", ui-monospace, monospace',
      padX: 14,
      height: 36,
    });

    ctx.fillStyle = t.fg;
    ctx.font = '700 62px "Space Grotesk", -apple-system, sans-serif';
    ctx.fillText(privacy ? "Builder" : d.meta.user, rx, artY + 102);

    ctx.fillStyle = t.muted;
    ctx.font = 'italic 400 28px "Instrument Serif", Georgia, serif';
    wrapText(ctx, d.archetype.tagline, rx, artY + 138, rw, 33, 2);

    // 3 Hero Stats Row
    const stY = artY + 216;
    const stGap = 14;
    const stW = (rw - stGap * 2) / 3;
    const stH = 128;
    [
      { label: "TOKENS", val: fmtTokens(h.total_tokens), sub: "Codex + Claude", col: t.accent },
      { label: "API VALUE", val: fmtUsdCompact(h.api_market_value_usd), sub: `${d.market_cost.roi_multiplier}× sub ROI`, col: t.accent2 },
      { label: "ACTIVE", val: `${h.active_days}d`, sub: `${h.longest_streak}d streak`, col: t.cardFg },
    ].forEach((s, i) => {
      const bx = rx + i * (stW + stGap);
      drawSwissCard(ctx, bx, stY, stW, stH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(s.label, bx + 16, stY + 30);
      ctx.fillStyle = s.col;
      ctx.font = '700 42px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(s.val, bx + 16, stY + 80);
      ctx.fillStyle = t.cardMuted;
      ctx.font = '500 15px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(s.sub, bx + 16, stY + 109);
    });

    // Top Models Scoreboard with proportional bars
    const mY = stY + stH + 22;
    const mH = H - 98 - mY;
    drawSwissCard(ctx, rx, mY, rw, mH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
    ctx.fillStyle = t.accent;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("TOP MODELS // COMPUTE FOOTPRINT", rx + 20, mY + 34);

    const models = (d.unified_models || []).slice(0, 5);
    const maxS = Math.max(...models.map((m) => m.score), 1);
    const rowH = Math.floor((mH - 54) / 5);
    models.forEach((m, i) => {
      const rowY = mY + 60 + i * rowH;
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`0${i + 1}`, rx + 20, rowY);

      ctx.fillStyle = t.cardFg;
      ctx.font = '700 20px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(fitText(ctx, m.model, 240), rx + 56, rowY);

      // Proportional bar
      const barX = rx + 308;
      const barW = rw - 332;
      ctx.fillStyle = t.barTrack;
      ctx.fillRect(barX, rowY - 12, barW, 12);
      ctx.fillStyle = i % 2 === 0 ? t.accent : t.accent2;
      ctx.fillRect(barX, rowY - 12, Math.max(16, Math.round((m.score / maxS) * barW)), 12);
    });

    drawFooterBar(ctx, W, H, pad, t, logo);
    return;
  }

  // ---- PORTRAIT 4:5 (1080×1350) & 9:16 STORY (1080×1920) COLLECTIBLE POSTER ----
  const topY = isTall ? 56 : 46;
  const ruleY = drawMasthead(
    ctx,
    W,
    pad,
    topY,
    t,
    privacy ? "PUBLIC EDITION" : "EDITION 01 // COLLECTIBLE"
  );

  // Identity Masthead Block
  const idY = ruleY + (isTall ? 28 : 20);
  ctx.fillStyle = t.fg;
  ctx.font = `700 ${isTall ? 68 : 60}px "Space Grotesk", -apple-system, sans-serif`;
  ctx.fillText(privacy ? "Builder" : d.meta.user, pad, idY + (isTall ? 56 : 48));

  drawSwissBadge(ctx, "THE FLEET COMMANDER", W - pad, idY + (isTall ? 16 : 12), {
    bg: t.badgeBg,
    fg: t.badgeFg,
    border: "#1B1B18",
    shadow: t.shadow,
    font: `700 ${isTall ? 22 : 20}px "JetBrains Mono", ui-monospace, monospace`,
    padX: 16,
    height: isTall ? 44 : 40,
    align: "right",
  });

  if (isTall) {
    ctx.fillStyle = t.muted;
    ctx.font = 'italic 400 30px "Instrument Serif", Georgia, serif';
    wrapText(ctx, d.archetype.tagline, pad, idY + 98, W - pad * 2, 34, 2);
  }

  // HUGE GALLERY-MAT 16-BIT MISSION CONTROL HERO (exact 3x nearest-neighbor width = 960px!)
  const stageW = 960;
  const stageX = Math.round((W - stageW) / 2);
  const stageY = isTall ? idY + 154 : idY + 68;
  const stageH = isTall ? 540 : 408; // 9:16 gets full 320x180 at 3x; 4:5 gets panoramic 320x136 at exact 3x (zero stretch!)

  drawPixelArtFramed(ctx, pxCanvas, stageX, stageY, stageW, stageH, t, {
    shadowOff: 9,
    borderW: 4,
    accentBorder: true,
    cropAnchor: 0.44,
  });

  // 3 Asymmetric Swiss Hero Stat Cards
  const statsY = stageY + stageH + (isTall ? 36 : 26);
  const gap = 18;
  const boxW = (W - pad * 2 - gap * 2) / 3;
  const boxH = isTall ? 166 : 136;
  const stats = [
    { label: "TOKENS PROCESSED", val: fmtTokens(h.total_tokens), sub: "Codex + Claude Code", col: t.accent },
    { label: "API MARKET VALUE", val: fmtUsdCompact(h.api_market_value_usd), sub: `${d.market_cost.roi_multiplier}× sub ROI`, col: t.accent2 },
    { label: "ACTIVE IN 2026", val: `${h.active_days}d`, sub: `${h.longest_streak}-day streak`, col: t.cardFg },
  ];

  stats.forEach((s, idx) => {
    const bx = pad + idx * (boxW + gap);
    drawSwissCard(ctx, bx, statsY, boxW, boxH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });

    // Top accent bar stripe
    ctx.fillStyle = idx === 0 ? t.accent : idx === 1 ? t.accent2 : t.borderStrong;
    ctx.fillRect(bx + 2, statsY + 2, boxW - 4, 5);

    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(s.label, bx + 20, statsY + 36);

    ctx.fillStyle = s.col;
    ctx.font = `700 ${isTall ? 56 : 50}px "Space Grotesk", -apple-system, sans-serif`;
    ctx.fillText(s.val, bx + 20, statsY + (isTall ? 104 : 90));

    ctx.fillStyle = t.cardMuted;
    ctx.font = '500 17px "Space Grotesk", -apple-system, sans-serif';
    ctx.fillText(s.sub, bx + 20, statsY + (isTall ? 140 : 120));
  });

  // Two-Column Visual Scoreboards: TOP MODELS & TOP WORKSTREAMS (with proportional horizontal bars!)
  const colsY = statsY + boxH + (isTall ? 30 : 22);
  const colGap = 20;
  const colW = (W - pad * 2 - colGap) / 2;
  const colH = isTall ? 334 : 262;

  // Left: Top Models
  drawSwissCard(ctx, pad, colsY, colW, colH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
  ctx.fillStyle = t.accent;
  ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("TOP MODELS", pad + 22, colsY + 34);

  const models = (d.unified_models || []).slice(0, 5);
  const maxScore = Math.max(...models.map((m) => m.score), 1);
  const rowStep = isTall ? 56 : 42;

  models.forEach((m, i) => {
    const ry = colsY + (isTall ? 72 : 64) + i * rowStep;
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`0${i + 1}`, pad + 22, ry);

    ctx.fillStyle = t.cardFg;
    ctx.font = '700 20px "Space Grotesk", -apple-system, sans-serif';
    ctx.fillText(fitText(ctx, m.model, colW - 140), pad + 56, ry);

    // Proportional bar below title
    const barW = colW - 78;
    const barY = ry + 8;
    ctx.fillStyle = t.barTrack;
    ctx.fillRect(pad + 56, barY, barW, 7);
    ctx.fillStyle = i === 0 ? t.accent : i === 1 ? t.accent2 : t.accent3;
    ctx.fillRect(pad + 56, barY, Math.max(14, Math.round((m.score / maxScore) * barW)), 7);
  });

  // Right: Top Workstreams
  const rx = pad + colW + colGap;
  drawSwissCard(ctx, rx, colsY, colW, colH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
  ctx.fillStyle = t.accent2;
  ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("TOP WORKSTREAMS", rx + 22, colsY + 34);

  const wsList = (d.workstreams || []).slice(0, 5);
  const maxWs = Math.max(...wsList.map((w) => w.git_commits), 1);
  wsList.forEach((w, i) => {
    const ry = colsY + (isTall ? 72 : 64) + i * rowStep;
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`0${i + 1}`, rx + 22, ry);

    ctx.fillStyle = t.cardFg;
    ctx.font = '700 20px "Space Grotesk", -apple-system, sans-serif';
    ctx.fillText(fitText(ctx, privacy ? `Repository ${i + 1}` : w.name, colW - 150), rx + 56, ry);

    ctx.fillStyle = t.cardMuted;
    ctx.textAlign = "right";
    ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`${fmtInt(w.git_commits)} commits`, rx + colW - 22, ry);
    ctx.textAlign = "left";

    const barW = colW - 78;
    const barY = ry + 8;
    ctx.fillStyle = t.barTrack;
    ctx.fillRect(rx + 56, barY, barW, 7);
    ctx.fillStyle = i % 2 === 0 ? t.accent2 : t.accent;
    ctx.fillRect(rx + 56, barY, Math.max(14, Math.round((w.git_commits / maxWs) * barW)), 7);
  });

  // Bottom 4-Stat Receipt Ribbon
  const stripY = colsY + colH + (isTall ? 30 : 22);
  const stripH = isTall ? 142 : 114;
  drawSwissCard(ctx, pad, stripY, W - pad * 2, stripH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });

  const stripItems = [
    { k: "COMMITS", v: fmtInt(h.git_commits), s: `${h.repos_shipped} repos` },
    { k: "DELEGATED", v: `${h.delegation_token_pct}%`, s: `${d.codex.subagent_unique_names || 0} crew` },
    { k: "STACK", v: `${h.connected_tools}+${h.skills_installed}`, s: "tools & skills" },
    { k: "SLOP CAUGHT", v: `${d.linguistics.slop_callouts}×`, s: `${d.linguistics.please_pct}% please` },
  ];
  const sw = (W - pad * 2) / 4;
  stripItems.forEach((it, idx) => {
    const sx = pad + idx * sw;
    if (idx > 0) {
      ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.16)" : "rgba(250,250,248,0.14)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, stripY + 18);
      ctx.lineTo(sx, stripY + stripH - 18);
      ctx.stroke();
    }
    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(it.k, sx + 20, stripY + 32);
    ctx.fillStyle = t.cardFg;
    ctx.font = `700 ${isTall ? 40 : 34}px "Space Grotesk", -apple-system, sans-serif`;
    ctx.fillText(it.v, sx + 20, stripY + (isTall ? 86 : 74));
    ctx.fillStyle = t.cardMuted;
    ctx.font = '500 16px "Space Grotesk", -apple-system, sans-serif';
    ctx.fillText(it.s, sx + 20, stripY + (isTall ? 118 : 99));
  });

  // Extra Signature Quote Pullout on 9:16 Story
  if (isTall) {
    const qY = stripY + stripH + 30;
    const qH = 186;
    drawSwissCard(ctx, pad, qY, W - pad * 2, qH, {
      fill: t.card,
      border: t.accent,
      shadow: t.isLight ? "#1B1B18" : t.accent,
      shadowOff: 7,
      borderW: 3,
    });
    drawSwissBadge(ctx, "SIGNATURE 2026 RECEIPT", pad + 26, qY + 22, {
      bg: t.badgeBg,
      fg: t.badgeFg,
      border: null,
      font: '700 15px "JetBrains Mono", ui-monospace, monospace',
      padX: 12,
      height: 28,
    });
    const sigItem = d.moments?.spicy?.[0];
    const sigQ = privacy ? (sigItem?.public_quote || d.archetype?.public_tagline || "Ship fast, audit swarms, roast slop on sight.") : (sigItem?.quote || d.archetype?.tagline || "Ship fast, audit swarms, roast slop on sight.");
    const sigMeta = privacy ? `${d.meta?.year || 2026} AI WRAPPED` : `${fmtDateShort(sigItem?.date || "")} · ${(sigItem?.tool || "AI").toUpperCase()}  //  ${(sigItem?.tag || "VERBATIM RECEIPT").toUpperCase()}`;
    ctx.fillStyle = t.cardFg;
    ctx.font = '700 32px "Space Grotesk", -apple-system, sans-serif';
    wrapText(ctx, `“${sigQ}”`, pad + 26, qY + 92, W - pad * 2 - 52, 42, 2);

    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(sigMeta, pad + 26, qY + qH - 20);
  }

  drawFooterBar(ctx, W, H, pad, t, logo);
}

/* =========================================================================
   INDIVIDUAL SLIDE SHAREABLE PNG ENGINE (4:5 · 16:9 · 9:16)
   ========================================================================= */
export async function renderSlideCardCanvas(
  canvas,
  slideId,
  d,
  { format = "4:5", themeKey = "auto", privacy = false } = {}
) {
  if (!canvas || !d) return;

  if (format === "4:5") {
    await renderGraphic4x5(canvas, slideId, d, { themeKey, privacy });
    return;
  }
  if (format === "x-tall") {
    await renderTallSlide(canvas, slideId, d, { themeKey, privacy });
    return;
  }

  const resolvedThemeKey = themeKey === "auto" ? SLIDE_DEFAULT_THEME[slideId] || "ink" : themeKey;
  _activeSceneOpts = getSceneOpts(d);
  const copy = getSlideCopy(d);

  if (slideId === "poster") {
    await drawCollectiblePoster(canvas, d, { format, themeKey: resolvedThemeKey, privacy });
    return;
  }

  const t = POSTER_THEMES[resolvedThemeKey] || POSTER_THEMES.ink;
  const { logo } = await ensureBrandAssets(t);

  const dims = FORMAT_DIMS[format] || FORMAT_DIMS["4:5"];
  const W = dims.w;
  const H = dims.h;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const isWide = format === "16:9";
  const isTall = format === "9:16";
  const pad = isWide ? 60 : 60;
  const contentW = W - pad * 2;
  const h = d.headline;
  const meta = SLIDE_META[slideId] || { num: "2026", tag: slideId.toUpperCase() };

  drawCxoBackground(ctx, W, H, t);
  const ruleY = drawMasthead(ctx, W, pad, isWide ? 40 : 48, t, `${(privacy ? "Builder" : d.meta.user).toUpperCase()}`, `${meta.num} · ${meta.tag}`);

  const topStart = ruleY + (isWide ? 30 : isTall ? 44 : 32);
  const footerTop = H - 84;
  const availH = footerTop - topStart;

  // Shared helpers bound to current layout
  const drawStatRow = (items, x, y, width, height) => {
    const gap = 18;
    const cw = (width - gap * (items.length - 1)) / items.length;
    items.forEach((it, i) => {
      const bx = x + i * (cw + gap);
      drawSwissCard(ctx, bx, y, cw, height, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = i === 0 ? t.accent : i === 1 ? t.accent2 : t.borderStrong;
      ctx.fillRect(bx + 2, y + 2, cw - 4, 5);

      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(it.label.toUpperCase(), bx + 20, y + 36);

      ctx.fillStyle = i === 0 ? t.accent : i === 1 ? t.accent2 : t.cardFg;
      ctx.font = `700 ${height >= 180 ? 52 : 42}px "Space Grotesk", -apple-system, sans-serif`;
      ctx.fillText(fitText(ctx, it.val, cw - 36), bx + 20, y + (height >= 180 ? 100 : 86));

      ctx.fillStyle = t.cardMuted;
      ctx.font = '500 18px "Space Grotesk", -apple-system, sans-serif';
      wrapText(ctx, it.note || "", bx + 20, y + (height >= 180 ? 138 : 118), cw - 38, 23, 2);
    });
  };

  const drawBarScoreboard = (rows, x, y, width, maxH, { accentOverride = null } = {}) => {
    const count = rows.length;
    const gap = 12;
    const rowH = Math.min(96, Math.floor((maxH - gap * (count - 1)) / Math.max(count, 1)));
    const maxV = Math.max(...rows.map((r) => r.pct || 1), 1);

    rows.forEach((r, i) => {
      const ry = y + i * (rowH + gap);
      drawSwissCard(ctx, x, ry, width, rowH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });

      // Rank badge
      ctx.fillStyle = r.color || accentOverride || (i === 0 ? t.accent : t.cardMuted);
      ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`0${i + 1}`, x + 20, ry + Math.round(rowH * 0.56));

      // Title + optional tag
      const titleX = x + 68;
      ctx.fillStyle = t.cardFg;
      ctx.font = `700 ${rowH >= 80 ? 25 : 21}px "Space Grotesk", -apple-system, sans-serif`;
      const maxTitleW = width - 320;
      const tStr = fitText(ctx, r.title, maxTitleW);
      ctx.fillText(tStr, titleX, ry + Math.round(rowH * 0.44));

      if (r.tag) {
        const tw = ctx.measureText(tStr).width;
        drawSwissBadge(ctx, r.tag, titleX + tw + 12, ry + Math.round(rowH * 0.44) - 20, {
          bg: t.isLight ? "#F1EEE5" : "#35352E",
          fg: t.cardFg,
          border: t.isLight ? "#1B1B18" : "#55554A",
          font: '700 13px "JetBrains Mono", ui-monospace, monospace',
          padX: 8,
          height: 24,
        });
      }

      // Proportional bar
      const barY = ry + Math.round(rowH * 0.64);
      const barW = width - 310;
      ctx.fillStyle = t.barTrack;
      ctx.fillRect(titleX, barY, barW, 10);
      ctx.fillStyle = r.color || accentOverride || (i % 2 === 0 ? t.accent : t.accent2);
      ctx.fillRect(titleX, barY, Math.max(14, Math.round((barW * (r.pct || 1)) / maxV)), 10);

      // Right metric value
      ctx.fillStyle = t.cardMuted;
      ctx.textAlign = "right";
      ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(r.val, x + width - 22, ry + Math.round(rowH * 0.55));
      ctx.textAlign = "left";
    });
  };

  /* -------------------- PER-SLIDE BESPOKE ART DIRECTION -------------------- */

  if (slideId === "cover" || slideId === "cta") {
    const isCta = slideId === "cta";
    const headline = isCta ? "Your turn. *Drop the receipts.*" : `${privacy ? "Builder" : d.meta.user}’s *AI Wrapped 2026*`;
    const pxC = make16BitSceneCanvas(resolvedThemeKey, isCta ? "parade" : null);

    if (isWide) {
      const leftW = 660;
      const ny = drawEditorialHeadline(ctx, headline, pad, topStart + 58, leftW, 66, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.muted;
      ctx.font = '500 23px "Space Grotesk", -apple-system, sans-serif';
      wrapText(
        ctx,
        isCta
          ? `${fmtTokens(h.total_tokens)} tokens, ${fmtUsdCompact(h.api_market_value_usd)} in estimated API value, ${fmtInt(h.git_commits)} git commits, and ${d.codex.subagent_unique_names || 0} named subagents.`
          : "One year of building, delegating, roasting AI slop, and quietly breaking two frontier labs’ unit economics.",
        pad,
        ny + 28,
        leftW,
        34,
        3
      );
      drawStatRow(
        [
          { label: "Tokens", val: fmtTokens(h.total_tokens), note: "Codex + Claude" },
          { label: "API Value", val: fmtUsdCompact(h.api_market_value_usd), note: `${d.market_cost.roi_multiplier}× sub ROI` },
          { label: "Active", val: `${h.active_days}d`, note: `${h.longest_streak}d streak` },
        ],
        pad,
        footerTop - 178,
        leftW,
        158
      );
      const artX = pad + leftW + 36;
      const artW = W - pad - artX;
      const artH = Math.round(artW * (9 / 16));
      drawPixelArtFramed(ctx, pxC, artX, topStart + Math.round((availH - artH) / 2), artW, artH, t, { accentBorder: true });
    } else {
      const ny = drawEditorialHeadline(ctx, headline, pad, topStart + 54, contentW, isTall ? 74 : 62, t.fg, t.accentOnBg, 2);
      const artY = ny + (isTall ? 46 : 26);
      const artH = Math.round(contentW * (9 / 16));
      drawPixelArtFramed(ctx, pxC, pad, artY, contentW, artH, t, { accentBorder: true });

      const subY = artY + artH + (isTall ? 56 : 44);
      ctx.fillStyle = t.muted;
      ctx.font = '500 25px "Space Grotesk", -apple-system, sans-serif';
      const subEnd = wrapText(
        ctx,
        isCta
          ? `${h.active_days} active days, ${d.codex.subagent_unique_names || 0} named subagents, ${h.skills_installed} installed skills, and ${fmtInt(h.git_commits)} commits across ${h.repos_shipped} repos.`
          : "Stitched together from real local Codex, Claude Code, Cursor, Antigravity, OpenClaw & git logs.",
        pad,
        subY,
        contentW,
        36,
        2
      );

      // Compact Swiss callout ribbon bridging art and stat cards cleanly
      const ribY = subEnd + (isTall ? 38 : 26);
      const ribH = 60;
      drawSwissCard(ctx, pad, ribY, contentW, ribH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });
      ctx.fillStyle = t.accent;
      ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(isCta ? `${h.active_days} ACTIVE DAYS  ·  ${d.codex.subagent_unique_names || 0} SUBAGENTS  ·  ${h.skills_installed} SKILLS` : `LOCAL TELEMETRY  ·  JAN 1 – ${fmtDateShort(d.rhythm.daily.at(-1)?.d).toUpperCase()}, ${d.meta.year}`, pad + 22, ribY + 36);
      ctx.fillStyle = t.cardMuted;
      ctx.textAlign = "right";
      ctx.fillText(isCta ? `${fmtInt(h.git_commits)} COMMITS` : `${h.connected_tools} DETECTED TOOLS`, pad + contentW - 22, ribY + 36);
      ctx.textAlign = "left";

      drawStatRow(
        [
          { label: "Tokens", val: fmtTokens(h.total_tokens), note: "Codex + Claude" },
          { label: "API Value", val: fmtUsdCompact(h.api_market_value_usd), note: `${d.market_cost.roi_multiplier}× sub ROI` },
          { label: "Active Days", val: `${h.active_days}d`, note: `${h.longest_streak}-day streak` },
        ],
        pad,
        footerTop - (isTall ? 228 : 196),
        contentW,
        isTall ? 204 : 176
      );
    }
  } else if (slideId === "compute") {
    const cxPct = Math.round((h.codex_tokens / Math.max(h.total_tokens, 1)) * 100);
    const clPct = h.total_tokens ? 100 - cxPct : 0;
    const vig = makeSpotVignetteCanvas("compute", resolvedThemeKey);

    if (isWide) {
      const leftW = 840;
      drawEditorialHeadline(ctx, copy.compute_headline, pad, topStart + 50, leftW, 52, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.accentOnBg;
      ctx.font = '700 132px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(fmtTokens(h.total_tokens), pad, topStart + 258);
      ctx.fillStyle = t.muted;
      ctx.font = '500 22px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(`Codex ${fmtTokens(h.codex_tokens)} (${cxPct}%)  ·  Claude Code ${fmtTokens(h.claude_tokens)} (${clPct}%)`, pad, topStart + 300);

      // Split bar
      const barY = topStart + 324;
      drawSwissCard(ctx, pad, barY, leftW, 28, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 4, borderW: 2 });
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(pad + 3, barY + 3, Math.round((leftW - 6) * (cxPct / 100)), 22);
      ctx.fillStyle = "#E7A92C";
      ctx.fillRect(pad + 3 + Math.round((leftW - 6) * (cxPct / 100)), barY + 3, Math.round((leftW - 6) * (clPct / 100)), 22);

      drawStatRow(
        [
          { label: "Agent Runtime", val: `${fmtInt(h.agent_runtime_hours)}h`, note: `${h.agent_runtime_days} full days` },
          { label: "Claude Output", val: fmtTokens(h.claude_output_tokens), note: `~${fmtInt(h.novels_written_equiv)} novels` },
          { label: "Sessions + Spawns", val: fmtInt(h.total_sessions_direct + h.total_subagents_and_reviews), note: `${fmtInt(h.total_subagents_and_reviews)} subagents` },
        ],
        pad,
        footerTop - 178,
        leftW,
        158
      );

      const vx = pad + leftW + 34;
      const vw = W - pad - vx;
      const vh = Math.round(vw * (9 / 16));
      drawPixelArtFramed(ctx, vig, vx, topStart + Math.round((availH - vh) / 2), vw, vh, t, { accentBorder: true });
    } else {
      const ny = drawEditorialHeadline(ctx, copy.compute_headline, pad, topStart + 52, contentW, isTall ? 60 : 52, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.accentOnBg;
      ctx.font = `700 ${isTall ? 156 : 138}px "Space Grotesk", -apple-system, sans-serif`;
      ctx.fillText(fmtTokens(h.total_tokens), pad, ny + (isTall ? 150 : 128));

      // Split bar card
      const barY = ny + (isTall ? 182 : 154);
      drawSwissCard(ctx, pad, barY, contentW, 86, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = t.cardFg;
      ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`CODEX: ${fmtTokens(h.codex_tokens)} (${cxPct}%)`, pad + 20, barY + 32);
      ctx.textAlign = "right";
      ctx.fillText(`CLAUDE CODE: ${fmtTokens(h.claude_tokens)} (${clPct}%)`, pad + contentW - 20, barY + 32);
      ctx.textAlign = "left";
      const innerW = contentW - 40;
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(pad + 20, barY + 48, Math.round(innerW * (cxPct / 100)), 18);
      ctx.fillStyle = "#E7A92C";
      ctx.fillRect(pad + 20 + Math.round(innerW * (cxPct / 100)), barY + 48, Math.round(innerW * (clPct / 100)), 18);

      // Embedded 16-bit Compute Diorama
      const vigY = barY + 108;
      const statH = isTall ? 196 : 172;
      const statY = footerTop - statH - 18;
      const vigH = statY - vigY - 26;
      drawPixelArtFramed(ctx, vig, pad, vigY, contentW, vigH, t, { accentBorder: true, cropAnchor: 0.78 });

      drawStatRow(
        [
          { label: "Agent Runtime", val: `${fmtInt(h.agent_runtime_hours)}h`, note: `${h.agent_runtime_days} full days` },
          { label: "Output", val: fmtTokens(h.claude_output_tokens), note: `~${fmtInt(h.novels_written_equiv)} novels` },
          { label: "Sessions", val: fmtInt(h.total_sessions_direct + h.total_subagents_and_reviews), note: `${fmtInt(h.total_subagents_and_reviews)} subagents` },
        ],
        pad,
        statY,
        contentW,
        statH
      );
    }
  } else if (slideId === "cost") {
    const c = d.market_cost;
    const cxPct = Math.round((c.codex_usd / Math.max(c.total_usd, 1)) * 100);
    const clPct = c.total_usd ? 100 - cxPct : 0;
    const vig = makeSpotVignetteCanvas("coins", resolvedThemeKey);

    if (isWide) {
      const leftW = 860;
      drawEditorialHeadline(ctx, copy.cost_headline, pad, topStart + 46, leftW, 48, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.fg;
      ctx.font = '700 124px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(fmtUsd(c.total_usd), pad, topStart + 244);

      drawSwissBadge(ctx, `${c.roi_multiplier}× SUBSCRIPTION ROI`, pad + 510, topStart + 190, {
        bg: "#FF3707",
        fg: "#FAFAF8",
        border: "#1B1B18",
        shadow: t.shadow,
        font: '700 20px "JetBrains Mono", ui-monospace, monospace',
        padX: 16,
        height: 44,
      });

      const barY = topStart + 278;
      drawSwissCard(ctx, pad, barY, leftW, 82, { fill: "#1B1B18", border: "#1B1B18", shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = "#FF7854";
      ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`CODEX API: ${fmtUsd(c.codex_usd)} (${cxPct}%)`, pad + 20, barY + 30);
      ctx.fillStyle = "#E7A92C";
      ctx.textAlign = "right";
      ctx.fillText(`CLAUDE CODE: ${fmtUsd(c.claude_usd)} (${clPct}%)`, pad + leftW - 20, barY + 30);
      ctx.textAlign = "left";
      const bw = leftW - 40;
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(pad + 20, barY + 46, Math.round(bw * (cxPct / 100)), 18);
      ctx.fillStyle = "#E7A92C";
      ctx.fillRect(pad + 20 + Math.round(bw * (cxPct / 100)), barY + 46, Math.round(bw * (clPct / 100)), 18);

      drawStatRow(
        [
          { label: "Cache Saved", val: fmtUsdCompact(c.cache_saved_usd), note: `${fmtUsdCompact(c.no_cache_usd)} uncached` },
          { label: "Sub Arbitrage", val: `${c.roi_multiplier}×`, note: `vs ~${fmtUsd(c.est_subscription_usd)}/yr` },
          { label: "Real World", val: `${c.macbooks_equiv} Macs`, note: `or ${fmtInt(c.lattes_equiv)} lattes` },
        ],
        pad,
        footerTop - 172,
        leftW,
        154
      );

      const vx = pad + leftW + 32;
      const vw = W - pad - vx;
      const vh = Math.round(vw * (9 / 16));
      drawPixelArtFramed(ctx, vig, vx, topStart + Math.round((availH - vh) / 2), vw, vh, t, { accentBorder: true });
    } else {
      const ny = drawEditorialHeadline(ctx, copy.cost_headline, pad, topStart + 50, contentW, isTall ? 58 : 50, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.fg;
      ctx.font = `700 ${isTall ? 142 : 124}px "Space Grotesk", -apple-system, sans-serif`;
      ctx.fillText(fmtUsd(c.total_usd), pad, ny + (isTall ? 138 : 118));

      drawSwissBadge(ctx, `${c.roi_multiplier}× SUB ROI`, W - pad, ny + (isTall ? 72 : 58), {
        bg: "#FF3707",
        fg: "#FAFAF8",
        border: "#1B1B18",
        shadow: t.shadow,
        font: '700 22px "JetBrains Mono", ui-monospace, monospace',
        padX: 16,
        height: 44,
        align: "right",
      });

      const barY = ny + (isTall ? 168 : 144);
      drawSwissCard(ctx, pad, barY, contentW, 88, { fill: "#1B1B18", border: "#1B1B18", shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = "#FF7854";
      ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`CODEX: ${fmtUsd(c.codex_usd)} (${cxPct}%)`, pad + 20, barY + 32);
      ctx.fillStyle = "#E7A92C";
      ctx.textAlign = "right";
      ctx.fillText(`CLAUDE: ${fmtUsd(c.claude_usd)} (${clPct}%)`, pad + contentW - 20, barY + 32);
      ctx.textAlign = "left";
      const bw = contentW - 40;
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(pad + 20, barY + 50, Math.round(bw * (cxPct / 100)), 18);
      ctx.fillStyle = "#E7A92C";
      ctx.fillRect(pad + 20 + Math.round(bw * (cxPct / 100)), barY + 50, Math.round(bw * (clPct / 100)), 18);

      const vigY = barY + 108;
      const statH = isTall ? 196 : 172;
      const statY = footerTop - statH - 18;
      const vigH = statY - vigY - 26;
      drawPixelArtFramed(ctx, vig, pad, vigY, contentW, vigH, t, { accentBorder: true, cropAnchor: 0.72 });

      drawStatRow(
        [
          { label: "Cache Saved", val: fmtUsdCompact(c.cache_saved_usd), note: `${fmtUsdCompact(c.no_cache_usd)} uncached` },
          { label: "Sub ROI", val: `${c.roi_multiplier}×`, note: `vs ~${fmtUsd(c.est_subscription_usd)}/yr` },
          { label: "In Lattes", val: fmtInt(c.lattes_equiv), note: `or ${c.macbooks_equiv} MacBooks` },
        ],
        pad,
        statY,
        contentW,
        statH
      );
    }
  } else if (slideId === "rhythm") {
    // REAL 52-WEEK DAILY HEATMAP GRID + REAL 24-HOUR BAR SPARKLINE!
    const r = d.rhythm;
    const ny = drawEditorialHeadline(
      ctx,
      `Active ${h.active_days} of ${d.meta.days_elapsed} days. Only *${d.meta.days_elapsed - h.active_days} days off.*`,
      pad,
      topStart + (isWide ? 46 : 52),
      contentW,
      isWide ? 54 : isTall ? 64 : 54,
      t.fg,
      t.accentOnBg,
      2
    );

    // 52-week Heatmap Card
    const hmY = ny + (isWide ? 18 : 26);
    const hmH = isWide ? 248 : isTall ? 380 : 284;
    drawSwissCard(ctx, pad, hmY, contentW, hmH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });

    ctx.fillStyle = t.cardMuted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`${d.meta.year} DAILY AI ACTIVITY HEATMAP (JAN 1 → ${fmtDateShort(r.daily.at(-1)?.d).toUpperCase()})`, pad + 24, hmY + 34);

    // Legend swatches on right (generous spacing before MORE!)
    const lvColors = t.isLight
      ? ["#E5E0D2", "#DFC384", "#D9A13B", "#E7A92C", "#FF3707"]
      : ["#2F2F29", "#6B4E16", "#B87E14", "#E7A92C", "#FF3707"];
    ctx.fillStyle = t.cardMuted;
    ctx.textAlign = "right";
    ctx.fillText("LESS", pad + contentW - 182, hmY + 34);
    lvColors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(pad + contentW - 170 + i * 17, hmY + 22, 13, 13);
    });
    ctx.fillStyle = t.cardMuted;
    ctx.fillText("MORE", pad + contentW - 22, hmY + 34);
    ctx.textAlign = "left";

    // Draw actual 52-week × 7-day cells
    const daily = r.daily || [];
    const cols = Math.ceil(daily.length / 7);
    const gridPadX = 24;
    const gridW = contentW - gridPadX * 2;
    const gridTop = hmY + 58;
    const gridAvailH = hmH - 94;
    const cellGap = isWide ? 4 : 3;
    const cellSize = Math.min(
      Math.floor((gridW - cellGap * (cols - 1)) / Math.max(cols, 1)),
      Math.floor((gridAvailH - cellGap * 6) / 7)
    );
    const actualGridW = cols * (cellSize + cellGap) - cellGap;
    const gridStartX = pad + Math.round((contentW - actualGridW) / 2);

    daily.forEach((day, idx) => {
      const col = Math.floor(idx / 7);
      const row = idx % 7;
      let lv = 0;
      if (day.s > 0) lv = 1;
      if (day.s >= 12) lv = 2;
      if (day.s >= 35) lv = 3;
      if (day.s >= 80) lv = 4;
      ctx.fillStyle = lvColors[lv];
      ctx.fillRect(gridStartX + col * (cellSize + cellGap), gridTop + row * (cellSize + cellGap), cellSize, cellSize);
    });

    // Month labels across bottom of heatmap
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    ctx.fillStyle = t.cardMuted;
    ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
    months.forEach((m, i) => {
      const mx = gridStartX + Math.round((i / 12) * actualGridW);
      ctx.fillText(m, mx, hmY + hmH - 16);
    });

    // 24-Hour Peak Clock Sparkline + Streak Cards below
    const midY = hmY + hmH + (isWide ? 22 : 26);
    const botH = footerTop - midY - 18;

    if (isWide) {
      // Side by side: Left 3 stats, Right 24-hour chart
      const leftW = 860;
      drawStatRow(
        [
          { label: "Longest Streak", val: `${h.longest_streak}d`, note: h.longest_streak ? `${fmtDateShort(h.streak_start)} → ${fmtDateShort(h.streak_end)}` : "No activity recorded" },
          { label: "Year Active", val: `${h.active_days_pct}%`, note: `${r.weekend_active_days} weekend days` },
          { label: "Peak Hour", val: fmtHour(r.peak_hour), note: `${r.codex_late_night_threads} late-night ${r.codex_late_night_threads === 1 ? "run" : "runs"}` },
        ],
        pad,
        midY,
        leftW,
        botH
      );

      const hx = pad + leftW + 24;
      const hw = W - pad - hx;
      drawSwissCard(ctx, hx, midY, hw, botH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("24-HOUR BUILD CLOCK", hx + 18, midY + 32);

      const maxHr = Math.max(...r.hourly.map((x) => x.count), 1);
      const barsW = hw - 36;
      const bw = Math.floor((barsW - 23 * 4) / 24);
      const barsBot = midY + botH - 36;
      const barsMaxH = botH - 86;
      r.hourly.forEach((item, idx) => {
        const bh = Math.max(6, Math.round((item.count / maxHr) * barsMaxH));
        ctx.fillStyle = item.hour === r.peak_hour ? "#FF3707" : item.hour <= 4 ? "#E7A92C" : t.barTrack;
        ctx.fillRect(hx + 18 + idx * (bw + 4), barsBot - bh, bw, bh);
      });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("12AM", hx + 18, midY + botH - 14);
      ctx.fillText("12PM", hx + 18 + Math.round(barsW * 0.48), midY + botH - 14);
      ctx.textAlign = "right";
      ctx.fillText("11PM", hx + hw - 18, midY + botH - 14);
      ctx.textAlign = "left";
    } else {
      // Portrait: 24-hour Sparkline Card + 3 Stat Cards at bottom (fills cleanly to footer)
      const statH = isTall ? 230 : 212;
      const statY = footerTop - statH - 18;
      const spH = statY - midY - 26;
      drawSwissCard(ctx, pad, midY, contentW, spH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`24-HOUR BUILD CADENCE · PEAK AT ${fmtHour(r.peak_hour)}`, pad + 24, midY + 34);

      const maxHr = Math.max(...r.hourly.map((x) => x.count), 1);
      const barsW = contentW - 48;
      const bw = Math.floor((barsW - 23 * 6) / 24);
      const barsBot = midY + spH - 42;
      const barsMaxH = spH - 96;
      r.hourly.forEach((item, idx) => {
        const bh = Math.max(8, Math.round((item.count / maxHr) * barsMaxH));
        ctx.fillStyle = item.hour === r.peak_hour ? "#FF3707" : item.hour <= 4 ? "#E7A92C" : t.barTrack;
        ctx.fillRect(pad + 24 + idx * (bw + 6), barsBot - bh, bw, bh);
      });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("12 AM", pad + 24, midY + spH - 16);
      ctx.fillText("6 AM", pad + 24 + Math.round(barsW * 0.25), midY + spH - 16);
      ctx.fillText("12 PM", pad + 24 + Math.round(barsW * 0.5), midY + spH - 16);
      ctx.fillText("6 PM", pad + 24 + Math.round(barsW * 0.75), midY + spH - 16);
      ctx.textAlign = "right";
      ctx.fillText("11 PM", pad + contentW - 24, midY + spH - 16);
      ctx.textAlign = "left";

      drawStatRow(
        [
          { label: "Longest Streak", val: `${h.longest_streak} days`, note: h.longest_streak ? `${fmtDateShort(h.streak_start)} → ${fmtDateShort(h.streak_end)}` : "No activity recorded" },
          { label: "Year Active", val: `${h.active_days_pct}%`, note: `${h.active_days}/${d.meta.days_elapsed} days` },
          { label: "Weekends", val: `${r.weekend_active_days}d`, note: `${r.codex_late_night_threads} midnight ${r.codex_late_night_threads === 1 ? "run" : "runs"}` },
        ],
        pad,
        statY,
        contentW,
        statH
      );
    }
  } else if (slideId === "wildest") {
    const w = d.wildest_day;
    const vig = make16BitSceneCanvas(resolvedThemeKey);
    const [year, month, date] = w.date.split("-").map(Number);
    const stamp = new Date(year, month - 1, date);
    const day = d.rhythm.daily.find((item) => item.d === w.date) || {};
    const score = w.activity_score ?? day.s ?? 0;
    if (score === 0) {
      drawEditorialHeadline(ctx, "No activity recorded yet", pad, topStart + 52, contentW, 58, t.fg, t.accentOnBg, 2);
      drawFooterBar(ctx, W, H, pad, t, logo);
      return;
    }
    const commits = w.git_commits ?? day.gt ?? 0;
    const claudePrompts = w.claude_prompts ?? day.cl ?? 0;
    const wildestHeadline = score === 0 ? "No activity recorded yet" : `${fmtDateShort(w.date)}: ${fmtInt(score)} activity points — your peak day.`;

    // Iconic red-top calendar stamp
    const drawCalendarStamp = (sx, sy, sz) => {
      drawSwissCard(ctx, sx, sy, sz, sz, { fill: "#FAFAF8", border: "#1B1B18", shadow: t.shadow, shadowOff: 6, borderW: 3 });
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(sx + 2, sy + 2, sz - 4, Math.round(sz * 0.3));
      ctx.fillStyle = "#FAFAF8";
      ctx.textAlign = "center";
      ctx.font = `700 ${Math.round(sz * 0.14)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(`${stamp.toLocaleDateString("en-US", {weekday: "short"}).toUpperCase()} · ${stamp.toLocaleDateString("en-US", {month: "short"}).toUpperCase()}`, sx + sz / 2, sy + Math.round(sz * 0.21));
      ctx.fillStyle = "#1B1B18";
      ctx.font = `700 ${Math.round(sz * 0.44)}px "Space Grotesk", -apple-system, sans-serif`;
      ctx.fillText(score === 0 ? "—" : String(date).padStart(2, "0"), sx + sz / 2, sy + Math.round(sz * 0.73));
      ctx.fillStyle = "#1A22D6";
      ctx.font = `700 ${Math.round(sz * 0.12)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(String(year), sx + sz / 2, sy + Math.round(sz * 0.9));
      ctx.textAlign = "left";
    };

    if (isWide) {
      drawCalendarStamp(pad, topStart + 4, 134);
      drawEditorialHeadline(
        ctx,
        wildestHeadline,
        pad + 158,
        topStart + 52,
        740,
        46,
        t.fg,
        t.accentOnBg,
        2
      );

      // Left timeline beats
      const tlY = topStart + 162;
      const leftW = 890;
      const beatH = Math.floor((footerTop - tlY - 18 - 4 * 10) / 5);
      w.timeline.forEach((b, i) => {
        const by = tlY + i * (beatH + 10);
        drawSwissCard(ctx, pad, by, leftW, beatH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 4 });
        ctx.fillStyle = "#FF3707";
        ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(b.time, pad + 18, by + 30);
        ctx.fillStyle = t.cardMuted;
        ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(b.tool.toUpperCase(), pad + 18, by + 52);

        ctx.fillStyle = t.cardFg;
        ctx.font = '700 20px "Space Grotesk", -apple-system, sans-serif';
        ctx.fillText(fitText(ctx, privacy && b.tool === "Codex" ? "Private session" : b.title, leftW - 245), pad + 224, by + 34);
        ctx.fillStyle = t.cardMuted;
        ctx.font = '500 15px "Space Grotesk", -apple-system, sans-serif';
        ctx.fillText(fitText(ctx, b.detail, leftW - 245), pad + 224, by + 60);
      });

      // Right: 16-bit Lambo vignette + 3 stacked swarm counters
      const rx = pad + leftW + 30;
      const rw = W - pad - rx;
      const vh = Math.round(rw * (9 / 16));
      drawPixelArtFramed(ctx, vig, rx, topStart + 4, rw, vh, t, { accentBorder: true });

      const cY = topStart + vh + 26;
      const cH = Math.floor((footerTop - cY - 18 - 20) / 3);
      [
        { k: "CODEX SWARM", v: `${w.codex_main} threads · ${w.codex_subagents} agents`, col: "#FF3707" },
        { k: "CLAUDE SPRINT", v: `${fmtInt(claudePrompts)} prompts · ${fmtInt(w.claude_tools)} tools`, col: "#1A22D6" },
        { k: "GIT SHIPPING", v: `${fmtInt(commits)} commits`, col: t.cardFg },
      ].forEach((s, i) => {
        const sy = cY + i * (cH + 10);
        drawSwissCard(ctx, rx, sy, rw, cH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });
        ctx.fillStyle = t.cardMuted;
        ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(s.k, rx + 18, sy + 28);
        ctx.fillStyle = s.col;
        ctx.font = '700 28px "Space Grotesk", -apple-system, sans-serif';
        ctx.fillText(s.v, rx + 18, sy + 64);
      });
    } else {
      drawCalendarStamp(pad, topStart + 4, 146);
      drawEditorialHeadline(
        ctx,
        wildestHeadline,
        pad + 174,
        topStart + 48,
        contentW - 174,
        isTall ? 48 : 42,
        t.fg,
        t.accentOnBg,
        3
      );

      // 3 Swarm Counters
      const stY = topStart + 178;
      drawStatRow(
        [
          { label: "Codex Threads", val: `${w.codex_main}`, note: `${w.codex_subagents} agents · ${w.codex_guardian} reviews` },
          { label: "Claude Prompts", val: `${fmtInt(claudePrompts)}`, note: `${fmtInt(w.claude_tools)} tool calls` },
          { label: "Git Shipping", val: `${fmtInt(commits)}`, note: "commits" },
        ],
        pad,
        stY,
        contentW,
        134
      );

      // 16-Bit Lambo + Disk Vignette (anchored cleanly to the floor action!)
      const vigY = stY + 152;
      const vigH = isTall ? 430 : 284;
      drawPixelArtFramed(ctx, vig, pad, vigY, contentW, vigH, t, { accentBorder: true, cropAnchor: 0.94 });

      // Timeline beats below
      const tlY = vigY + vigH + 20;
      const beatCount = w.timeline.length;
      const beatH = Math.floor((footerTop - tlY - 14 - (beatCount - 1) * 9) / beatCount);
      w.timeline.forEach((b, i) => {
        const by = tlY + i * (beatH + 9);
        drawSwissCard(ctx, pad, by, contentW, beatH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 4 });
        ctx.fillStyle = "#FF3707";
        ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(b.time, pad + 16, by + Math.round(beatH * 0.42));
        ctx.fillStyle = t.cardMuted;
        ctx.font = '600 12.5px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(b.tool.toUpperCase(), pad + 16, by + Math.round(beatH * 0.74));

        ctx.fillStyle = t.cardFg;
        ctx.font = `700 ${isTall ? 22 : 18.5}px "Space Grotesk", -apple-system, sans-serif`;
        ctx.fillText(fitText(ctx, privacy && b.tool === "Codex" ? "Private session" : b.title, contentW - 220), pad + 204, by + Math.round(beatH * 0.45));
        if (beatH >= 68) {
          ctx.fillStyle = t.cardMuted;
          ctx.font = '500 15px "Space Grotesk", -apple-system, sans-serif';
          ctx.fillText(fitText(ctx, b.detail, contentW - 220), pad + 204, by + Math.round(beatH * 0.78));
        }
      });
    }
  } else if (slideId === "eras") {
    // ACTUAL 12-MONTH STACKED BAR CHART + 3 ERA CARDS
    const ny = drawEditorialHeadline(
      ctx,
      copy.eras_headline,
      pad,
      topStart + (isWide ? 46 : 52),
      contentW,
      isWide ? 54 : isTall ? 64 : 54,
      t.fg,
      t.accentOnBg,
      2
    );

    const chartY = ny + (isWide ? 22 : 30);
    const chartH = isWide ? 360 : isTall ? 680 : 480;
    drawSwissCard(ctx, pad, chartY, contentW, chartH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 7 });

    // Legend row
    const legend = [
      { label: "Claude Code", col: "#FF3707" },
      { label: "Cursor", col: "#3AAF94" },
      { label: "Codex", col: "#E7A92C" },
      { label: "Antigravity CLI", col: "#F744BD" },
    ];
    let lx = pad + 24;
    legend.forEach((lg) => {
      ctx.fillStyle = lg.col;
      ctx.fillRect(lx, chartY + 24, 14, 14);
      ctx.fillStyle = t.cardFg;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(lg.label, lx + 22, chartY + 36);
      lx += ctx.measureText(lg.label).width + 52;
    });

    // Stacked bars Jan–Dec
    const maxCodex = Math.max(...d.eras.map((m) => m.codex_main), 1);
    const maxClaude = Math.max(...d.eras.map((m) => m.claude_cli + m.claude_sessions * 4), 1);
    const maxCursor = Math.max(...d.eras.map((m) => Math.min(m.cursor_commits, 500)), 1);
    const maxAg = Math.max(...d.eras.map((m) => m.antigravity), 1);

    const plotTop = chartY + 64;
    const plotBot = chartY + chartH - 48;
    const plotH = plotBot - plotTop;
    const colGap = 14;
    const colW = Math.floor((contentW - 48 - colGap * 11) / 12);

    // Horizontal subtle guide lines
    ctx.strokeStyle = t.isLight ? "rgba(27,27,24,0.1)" : "rgba(250,250,248,0.1)";
    ctx.lineWidth = 1;
    for (let g = 0; g <= 3; g++) {
      const gy = plotTop + Math.round((plotH / 3) * g);
      ctx.beginPath();
      ctx.moveTo(pad + 24, gy);
      ctx.lineTo(pad + contentW - 24, gy);
      ctx.stroke();
    }

    d.eras.forEach((m, i) => {
      const cx = pad + 24 + i * (colW + colGap);
      const scale = plotH / 215;
      const segs = [
        { h: Math.round(((m.claude_cli + m.claude_sessions * 4) / maxClaude) * 58 * scale), col: "#FF3707" },
        { h: Math.round((Math.min(m.cursor_commits, 500) / maxCursor) * 42 * scale), col: "#3AAF94" },
        { h: Math.round((m.codex_main / maxCodex) * 65 * scale), col: "#E7A92C" },
        { h: Math.round((m.antigravity / maxAg) * 45 * scale), col: "#F744BD" },
      ].filter((s) => s.h > 0);

      let curY = plotBot;
      segs.forEach((s) => {
        const sh = Math.max(6, s.h);
        curY -= sh;
        ctx.fillStyle = s.col;
        ctx.fillRect(cx, curY, colW, sh);
        curY -= 3;
      });

      ctx.fillStyle = t.cardMuted;
      ctx.textAlign = "center";
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(m.label.toUpperCase(), cx + colW / 2, chartY + chartH - 18);
      ctx.textAlign = "left";
    });

    const eraY = chartY + chartH + (isWide ? 24 : 30);
    drawStatRow(
      [["Q1 · Jan–Mar", 0, 3], ["Q2–Q3 · Apr–Sep", 3, 9], ["Q4 · Oct–Dec", 9, 12]].map(([label, start, end]) => {
        const months = d.eras.slice(start, end);
        const total = (key) => months.reduce((sum, month) => sum + (month[key] || 0), 0);
        return { label, val: `${fmtInt(total("codex_main"))} Codex`, note: `${fmtInt(total("claude_cli"))} Claude prompts` };
      }),
      pad,
      eraY,
      contentW,
      Math.min(isTall ? 240 : 185, footerTop - eraY - 16)
    );
  } else if (slideId === "models") {
    const ny = drawEditorialHeadline(
      ctx,
      `Your most-used model: *${d.unified_models?.[0]?.model || "No recorded model"}.*`,
      pad,
      topStart + (isWide ? 46 : 52),
      contentW,
      isWide ? 54 : isTall ? 64 : 54,
      t.fg,
      t.accentOnBg,
      2
    );
    const list = d.unified_models || [];
    const maxS = Math.max(...list.map((m) => m.score), 1);
    const provCol = (p) => (p === "Anthropic" ? "#FF3707" : p === "OpenAI" ? (t.isLight ? "#1B1B18" : "#E7A92C") : "#5270ED");
    drawBarScoreboard(
      list.map((m) => ({
        title: m.model,
        tag: m.tool.toUpperCase(),
        val: m.metric,
        pct: Math.round((m.score / maxS) * 100),
        color: provCol(m.provider),
      })),
      pad,
      ny + 26,
      contentW,
      footerTop - (ny + 44)
    );
  } else if (slideId === "effort") {
    const list = d.codex.reasoning_effort_detail || [];
    const totalTok = list.reduce((a, x) => a + x.tokens, 0) || 1;
    const highTok = list.filter((x) => ["ultra", "persistent", "xhigh", "high"].includes(x.effort)).reduce((a, x) => a + x.tokens, 0);
    const pct = ((100 * highTok) / totalTok).toFixed(1);
    const maxT = Math.max(...list.map((x) => x.tokens), 1);
    const colors = { ultra: "#FF3707", persistent: "#F744BD", xhigh: "#E7A92C", high: "#3AAF94", medium: "#CFD0A2", low: "#8F8F80" };
    const labels = {
      ultra: "Ultra (Max Autonomy)",
      persistent: "Persistent (Long-Horizon)",
      xhigh: "XHigh (Deep Reasoning)",
      high: "High",
      medium: "Medium",
      low: "Low (Fast)",
    };

    if (isWide) {
      const leftW = 500;
      drawEditorialHeadline(ctx, "How hard you made them *think.*", pad, topStart + 50, leftW, 56, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.accentOnBg;
      ctx.font = '700 136px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(`${pct}%`, pad, topStart + 292);
      ctx.fillStyle = t.muted;
      ctx.font = '500 22px "Space Grotesk", -apple-system, sans-serif';
      wrapText(ctx, "Share of recorded tokens on High, XHigh, Persistent, or Ultra.", pad, topStart + 344, leftW, 32, 3);

      drawBarScoreboard(
        list.map((x) => ({
          title: labels[x.effort] || x.effort,
          val: `${fmtTokens(x.tokens)} · ${fmtInt(x.threads)} thr`,
          pct: Math.round((x.tokens / maxT) * 100),
          color: colors[x.effort] || t.accent,
        })),
        pad + leftW + 32,
        topStart + 10,
        contentW - leftW - 32,
        availH - 22
      );
    } else {
      const ny = drawEditorialHeadline(ctx, `*${pct}%* ran on High, XHigh, Persistent, or Ultra.`, pad, topStart + 52, contentW, isTall ? 64 : 54, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.muted;
      ctx.font = '500 23px "Space Grotesk", -apple-system, sans-serif';
      const subEnd = wrapText(ctx, `${((100 * list.filter((x) => x.effort === "low").reduce((sum, x) => sum + x.tokens, 0)) / totalTok).toFixed(1)}% of recorded tokens ran on Low.`, pad, ny + 26, contentW, 32, 2);
      drawBarScoreboard(
        list.map((x) => ({
          title: labels[x.effort] || x.effort,
          val: `${fmtTokens(x.tokens)} · ${fmtInt(x.threads)} threads`,
          pct: Math.round((x.tokens / maxT) * 100),
          color: colors[x.effort] || t.accent,
        })),
        pad,
        subEnd + 24,
        contentW,
        footerTop - (subEnd + 44)
      );
    }
  } else if (slideId === "delegation") {
    const cx = d.codex;
    const mult = (h.total_subagents_and_reviews / Math.max(h.total_sessions_direct, 1)).toFixed(1);
    const vig = makeSpotVignetteCanvas("delegation", resolvedThemeKey);
    const directPct = Math.round(100 - h.delegation_token_pct);
    const subPct = Math.round((cx.tokens_subagent / Math.max(h.codex_tokens, 1)) * 100);
    const guardPct = Math.max(1, 100 - directPct - subPct);

    if (isWide) {
      const leftW = 840;
      drawEditorialHeadline(ctx, copy.delegation_headline, pad, topStart + 48, leftW, 50, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.accentOnBg;
      ctx.font = '700 132px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(`${h.delegation_token_pct}%`, pad, topStart + 240);
      drawSwissBadge(ctx, `${mult}× AGENTS PER SESSION`, pad + 410, topStart + 186, {
        bg: "#E7A92C",
        fg: "#1B1B18",
        border: "#1B1B18",
        shadow: t.shadow,
        font: '700 19px "JetBrains Mono", ui-monospace, monospace',
        padX: 16,
        height: 44,
      });

      // Stacked ratio bar
      const barY = topStart + 274;
      drawSwissCard(ctx, pad, barY, leftW, 74, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`DIRECT ${directPct}%   ·   SUBAGENTS ${subPct}%   ·   GUARDIAN ${guardPct}%`, pad + 20, barY + 28);
      const bw = leftW - 40;
      const w1 = Math.round(bw * (directPct / 100));
      const w2 = Math.round(bw * (subPct / 100));
      ctx.fillStyle = "#5270ED";
      ctx.fillRect(pad + 20, barY + 42, w1, 16);
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(pad + 20 + w1, barY + 42, w2, 16);
      ctx.fillStyle = "#E7A92C";
      ctx.fillRect(pad + 20 + w1 + w2, barY + 42, bw - w1 - w2, 16);

      drawStatRow(
        [
          { label: "Direct", val: fmtInt(h.total_sessions_direct), note: "Direct sessions" },
          { label: "Subagents", val: fmtInt(cx.subagent_threads + d.claude.subagent_sessions), note: `${fmtTokens(cx.tokens_subagent)} tok` },
          { label: "Guardian", val: fmtInt(cx.guardian_threads), note: "Auto-reviews" },
        ],
        pad,
        footerTop - 172,
        leftW,
        154
      );

      const vx = pad + leftW + 32;
      const vw = W - pad - vx;
      const vh = Math.round(vw * (9 / 16));
      drawPixelArtFramed(ctx, vig, vx, topStart + Math.round((availH - vh) / 2), vw, vh, t, { accentBorder: true });
    } else {
      const ny = drawEditorialHeadline(ctx, copy.delegation_headline, pad, topStart + 52, contentW, isTall ? 60 : 52, t.fg, t.accentOnBg, 2);
      ctx.fillStyle = t.accentOnBg;
      ctx.font = `700 ${isTall ? 150 : 132}px "Space Grotesk", -apple-system, sans-serif`;
      ctx.fillText(`${h.delegation_token_pct}%`, pad, ny + (isTall ? 142 : 122));

      drawSwissBadge(ctx, `${mult}× MULTIPLIER`, W - pad, ny + (isTall ? 78 : 62), {
        bg: "#E7A92C",
        fg: "#1B1B18",
        border: "#1B1B18",
        shadow: t.shadow,
        font: '700 20px "JetBrains Mono", ui-monospace, monospace',
        padX: 16,
        height: 44,
        align: "right",
      });

      const barY = ny + (isTall ? 174 : 148);
      drawSwissCard(ctx, pad, barY, contentW, 82, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`DIRECT ${directPct}%  ·  SUBAGENTS ${subPct}%  ·  GUARDIAN ${guardPct}%`, pad + 20, barY + 30);
      const bw = contentW - 40;
      const w1 = Math.round(bw * (directPct / 100));
      const w2 = Math.round(bw * (subPct / 100));
      ctx.fillStyle = "#5270ED";
      ctx.fillRect(pad + 20, barY + 46, w1, 18);
      ctx.fillStyle = "#FF3707";
      ctx.fillRect(pad + 20 + w1, barY + 46, w2, 18);
      ctx.fillStyle = "#E7A92C";
      ctx.fillRect(pad + 20 + w1 + w2, barY + 46, bw - w1 - w2, 18);

      const vigY = barY + 104;
      const statH = isTall ? 196 : 172;
      const statY = footerTop - statH - 18;
      const vigH = statY - vigY - 26;
      drawPixelArtFramed(ctx, vig, pad, vigY, contentW, vigH, t, { accentBorder: true, cropAnchor: 0.72 });

      drawStatRow(
        [
          { label: "Direct", val: fmtInt(h.total_sessions_direct), note: "Direct sessions" },
          { label: "Subagents", val: fmtInt(cx.subagent_threads + d.claude.subagent_sessions), note: `${fmtTokens(cx.tokens_subagent)} tok` },
          { label: "Guardian", val: fmtInt(cx.guardian_threads), note: "Auto-reviews" },
        ],
        pad,
        statY,
        contentW,
        statH
      );
    }
  } else if (slideId === "crew") {
    // ACTUAL DETERMINISTIC CXO PIXEL-INVADER AVATARS ON PODIUM + ROSTER GRID!
    const cx = d.codex;
    const topRuns = cx.subagent_cast || [];
    const topSpend = cx.subagent_top_spenders || [];
    const emp = topRuns[0] || { name: "No recorded agent", count: 0, tokens: 0 };
    const brain = topSpend[0] || { name: "No recorded agent", count: 0, tokens: 0 };
    const runner = topRuns[1] || { name: "No second agent", count: 0, tokens: 0 };

    const ny = drawEditorialHeadline(
      ctx,
      `*${brain.name}* used ${fmtTokens(brain.tokens)} tokens.`,
      pad,
      topStart + (isWide ? 44 : 50),
      contentW,
      isWide ? 50 : isTall ? 60 : 50,
      t.fg,
      t.accentOnBg,
      2
    );

    // 3 Dark Podium Award Cards with crisp big pixel invaders!
    const podY = ny + (isWide ? 22 : 28);
    const podH = isWide ? 174 : isTall ? 220 : 184;
    const podGap = 18;
    const podW = (contentW - podGap * 2) / 3;
    const awards = [
      { badge: "EMPLOYEE OF THE YEAR", name: emp.name, meta: `${emp.count} missions · ${fmtTokens(emp.tokens)}` },
      { badge: "HEAVIEST THINKER", name: brain.name, meta: `${fmtTokens(brain.tokens)} · ${brain.count} runs` },
      { badge: "MOST RELIABLE CO-PILOT", name: runner.name, meta: `${runner.count} missions · ${fmtTokens(runner.tokens)}` },
    ];

    awards.forEach((a, i) => {
      const ax = pad + i * (podW + podGap);
      drawSwissCard(ctx, ax, podY, podW, podH, {
        fill: "#1B1B18",
        border: "#1B1B18",
        shadow: "#FF3707",
        shadowOff: 7,
      });
      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(a.badge, ax + 18, podY + 34);

      ctx.fillStyle = "#FAFAF8";
      ctx.font = `700 ${isWide ? 36 : 34}px "Space Grotesk", -apple-system, sans-serif`;
      ctx.fillText(a.name, ax + 18, podY + (isWide ? 94 : 102));

      // Crisp deterministic CXO Pixel Invader (8×7 grid at 7px/cell = 56×49)
      const cellPx = isWide ? 7 : 7;
      drawInvaderAvatar(ctx, a.name, ax + podW - 18 - cellPx * 8, podY + (isWide ? 52 : 56), cellPx, true);

      ctx.fillStyle = "rgba(250,250,248,0.76)";
      ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(a.meta, ax + 18, podY + podH - 22);
    });

    // Mini Crew Roster Grid with pixel invaders!
    const gridLabelY = podY + podH + (isWide ? 32 : 38);
    ctx.fillStyle = t.muted;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`TOP CREW ROSTER (OUT OF ${cx.subagent_unique_names || 0} UNIQUE NAMED AGENTS)`, pad, gridLabelY);

    const gridY = gridLabelY + 18;
    const cols = isWide ? 4 : 3;
    const rows = isWide ? 4 : isTall ? 5 : 4;
    const roster = topRuns.slice(0, cols * rows);
    const cGap = 14;
    const rGap = 14;
    const cardW = (contentW - cGap * (cols - 1)) / cols;
    const cardH = Math.min(isTall ? 156 : 118, Math.floor((footerTop - gridY - 18 - rGap * (rows - 1)) / rows));

    roster.forEach((c, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const rx = pad + col * (cardW + cGap);
      const ry = gridY + row * (cardH + rGap);
      drawSwissCard(ctx, rx, ry, cardW, cardH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 4, borderW: 2 });

      const cPx = isWide ? 5 : 5;
      drawInvaderAvatar(ctx, c.name, rx + 16, ry + Math.round((cardH - cPx * 7) / 2), cPx, !t.isLight);

      ctx.fillStyle = t.cardFg;
      ctx.font = '700 22px "Space Grotesk", -apple-system, sans-serif';
      ctx.fillText(fitText(ctx, c.name, cardW - 76), rx + 68, ry + Math.round(cardH * 0.46));

      ctx.fillStyle = t.cardMuted;
      ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`${c.count}× · ${fmtTokens(c.tokens)}`, rx + 68, ry + Math.round(cardH * 0.76));
    });
  } else if (slideId === "moments-spicy" || slideId === "moments-happy" || slideId === "moments-funny") {
    const cfg = {
      "moments-spicy": {
        kind: "spicy",
        badge: "SPICY RECEIPT",
        heading: "When the agents *pushed your buttons.*",
        vigKind: "spicy",
      },
      "moments-happy": {
        kind: "happy",
        badge: "PURE JOY",
        heading: "When the models *actually nailed it.*",
        vigKind: "joy",
      },
      "moments-funny": {
        kind: "funny",
        badge: "UNHINGED QUEST",
        heading: "Your funniest *2026 side quests.*",
        vigKind: "wildest",
      },
    }[slideId];

    const list = d.moments[cfg.kind] || [];
    const hero = list[0] || { quote: "No matching prompts captured in local logs", public_quote: "No matching prompts captured in local logs", tag: "No receipts", date: "", tool: "Local logs" };
    const hText = privacy ? (hero.public_quote || "Private prompt") : hero.quote;
    const rest = list.slice(1, 5);
    const vig = makeSpotVignetteCanvas(cfg.vigKind, resolvedThemeKey);

    const ny = drawEditorialHeadline(ctx, cfg.heading, pad, topStart + (isWide ? 44 : 50), contentW, isWide ? 52 : isTall ? 62 : 52, t.fg, t.accentOnBg, 2);

    if (isWide) {
      // Left: Hero Quote Card + small 16-bit spot art below; Right: 4 receipts in 2×2
      const leftW = 720;
      const hY = ny + 22;
      const hH = 310;
      drawSwissCard(ctx, pad, hY, leftW, hH, {
        fill: "#141412",
        border: "#FF3707",
        shadow: "#FF3707",
        shadowOff: 8,
        borderW: 3,
      });

      // Clean decorative serif quote watermark tucked inside top-right
      ctx.fillStyle = "rgba(255,55,7,0.28)";
      ctx.textAlign = "right";
      ctx.font = 'italic 400 132px "Instrument Serif", Georgia, serif';
      ctx.fillText("”", pad + leftW - 20, hY + 112);
      ctx.textAlign = "left";

      drawSwissBadge(ctx, `${cfg.badge} · ${hero.tag.toUpperCase()}`, pad + 32, hY + 26, {
        bg: "#FF3707",
        fg: "#FAFAF8",
        border: null,
        font: '700 14px "JetBrains Mono", ui-monospace, monospace',
        padX: 10,
        height: 28,
      });

      ctx.fillStyle = "#FAFAF8";
      ctx.font = '700 36px "Space Grotesk", -apple-system, sans-serif';
      wrapText(ctx, `“${hText}”`, pad + 32, hY + 114, leftW - 64, 46, 3);

      ctx.fillStyle = "rgba(250,250,248,0.72)";
      ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`${fmtDateShort(hero.date).toUpperCase()} · ${hero.tool.toUpperCase()}`, pad + 32, hY + hH - 26);

      // 16-bit spot art tucked cleanly under hero quote
      const vY = hY + hH + 22;
      const vH = footerTop - vY - 18;
      drawPixelArtFramed(ctx, vig, pad, vY, leftW, vH, t, { shadowOff: 6, borderW: 3 });

      // Right 2×2 receipts
      const rx = pad + leftW + 28;
      const rw = W - pad - rx;
      const cw = (rw - 16) / 2;
      const ch = (footerTop - hY - 18 - 16) / 2;
      rest.forEach((q, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const qx = rx + col * (cw + 16);
        const qy = hY + row * (ch + 16);
        drawSwissCard(ctx, qx, qy, cw, ch, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });
        const qt = privacy ? (q.public_quote || "Private prompt") : q.quote;
        ctx.fillStyle = t.cardFg;
        ctx.font = '600 20px "Space Grotesk", -apple-system, sans-serif';
        wrapText(ctx, `“${qt}”`, qx + 20, qy + 42, cw - 40, 28, 5);

        drawSwissBadge(ctx, q.tag.toUpperCase(), qx + 20, qy + ch - 46, {
          bg: "#FF3707",
          fg: "#FAFAF8",
          border: null,
          font: '700 12px "JetBrains Mono", ui-monospace, monospace',
          padX: 8,
          height: 24,
        });
        ctx.fillStyle = t.cardMuted;
        ctx.textAlign = "right";
        ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${fmtDateShort(q.date)} · ${q.tool}`, qx + cw - 18, qy + ch - 28);
        ctx.textAlign = "left";
      });
    } else {
      // Portrait 4:5 / 9:16 Dramatic Editorial Quote Poster
      const hY = ny + 26;
      const hH = isTall ? 350 : 284;
      drawSwissCard(ctx, pad, hY, contentW, hH, {
        fill: "#141412",
        border: "#FF3707",
        shadow: "#FF3707",
        shadowOff: 9,
        borderW: 3,
      });

      // Clean decorative serif quote watermark tucked inside top-right (never colliding with border!)
      ctx.fillStyle = "rgba(255,55,7,0.28)";
      ctx.textAlign = "right";
      ctx.font = 'italic 400 156px "Instrument Serif", Georgia, serif';
      ctx.fillText("”", pad + contentW - 24, hY + 132);
      ctx.textAlign = "left";

      drawSwissBadge(ctx, `${cfg.badge} · ${hero.tag.toUpperCase()}`, pad + 32, hY + 28, {
        bg: "#FF3707",
        fg: "#FAFAF8",
        border: null,
        font: '700 16px "JetBrains Mono", ui-monospace, monospace',
        padX: 12,
        height: 30,
      });

      ctx.fillStyle = "#FAFAF8";
      ctx.font = `700 ${isTall ? 44 : 38}px "Space Grotesk", -apple-system, sans-serif`;
      wrapText(ctx, `“${hText}”`, pad + 32, hY + 114, contentW - 110, isTall ? 56 : 48, 3);

      ctx.fillStyle = "rgba(250,250,248,0.74)";
      ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`${fmtDateShort(hero.date).toUpperCase()} · ${hero.tool.toUpperCase()}`, pad + 32, hY + hH - 26);

      // Embedded 16-bit mood vignette strip (framed cleanly with full headroom!)
      const vigY = hY + hH + 24;
      const vigH = isTall ? 350 : 244;
      drawPixelArtFramed(ctx, vig, pad, vigY, contentW, vigH, t, { shadowOff: 7, borderW: 3, cropAnchor: 0.72 });
      const gridY = vigY + vigH + 22;

      const cw = (contentW - 20) / 2;
      const ch = Math.floor((footerTop - gridY - 18 - 18) / 2);
      rest.forEach((q, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const qx = pad + col * (cw + 20);
        const qy = gridY + row * (ch + 18);
        drawSwissCard(ctx, qx, qy, cw, ch, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
        const qt = privacy ? (q.public_quote || "Private prompt") : q.quote;
        ctx.fillStyle = t.cardFg;
        ctx.font = `600 ${isTall ? 24 : 19.5}px "Space Grotesk", -apple-system, sans-serif`;
        wrapText(ctx, `“${qt}”`, qx + 20, qy + 38, cw - 40, isTall ? 32 : 26, 4);

        drawSwissBadge(ctx, q.tag.toUpperCase(), qx + 20, qy + ch - 42, {
          bg: "#FF3707",
          fg: "#FAFAF8",
          border: null,
          font: '700 12.5px "JetBrains Mono", ui-monospace, monospace',
          padX: 10,
          height: 24,
        });
        ctx.fillStyle = t.cardMuted;
        ctx.textAlign = "right";
        ctx.font = '600 13.5px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${fmtDateShort(q.date)} · ${q.tool}`, qx + cw - 18, qy + ch - 25);
        ctx.textAlign = "left";
      });
    }
  } else if (slideId === "os") {
    const lanes = ecosystemLanes(d, privacy);
    const count = lanes.reduce((sum, lane) => sum + lane.tools.length, 0);
    const ny = drawEditorialHeadline(
      ctx,
      count ? `${count} ${count === 1 ? "tool" : "tools"} in your *AI ecosystem.*` : "No local tools identified yet.",
      pad,
      topStart + (isWide ? 44 : 50),
      contentW,
      isWide ? 52 : isTall ? 62 : 52,
      t.fg,
      t.accentOnBg,
      2
    );
    const startY = ny + 22;

    if (isWide) {
      const gap = 16;
      const cw = (contentW - gap) / 2;
      const rows = Math.max(1, Math.ceil(lanes.length / 2));
      const rowH = Math.min(200, Math.floor((footerTop - startY - 18 - gap * (rows - 1)) / rows));
      const offsetY = startY + Math.max(0, (footerTop - startY - rows * rowH - gap * (rows - 1)) / 2);
      lanes.forEach((lane, idx) => {
        const isLast = idx === lanes.length - 1 && lanes.length % 2 === 1;
        const lx = isLast ? pad : pad + (idx % 2) * (cw + gap);
        const ly = offsetY + Math.floor(idx / 2) * (rowH + gap);
        const lw = isLast ? contentW : cw;
        drawSwissCard(ctx, lx, ly, lw, rowH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 5 });
        ctx.fillStyle = lane.color || t.accent;
        ctx.fillRect(lx + 18, ly + 18, 12, 12);
        ctx.fillStyle = t.cardFg;
        ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${lane.category.toUpperCase()} (${lane.tools.length})`, lx + 38, ly + 29);

        // Crisp pill chips
        let px = lx + 18;
        let py = ly + 46;
        lane.tools.forEach((tool) => {
          ctx.font = '600 16px "Space Grotesk", -apple-system, sans-serif';
          const tw = Math.ceil(ctx.measureText(tool.name).width) + 20;
          if (px + tw > lx + lw - 16) {
            px = lx + 18;
            py += 34;
          }
          if (py + 28 <= ly + rowH - 8) {
            ctx.fillStyle = t.isLight ? "#F1EEE5" : "#30302A";
            ctx.fillRect(px, py, tw, 28);
            ctx.strokeStyle = t.isLight ? "#1B1B18" : "#4E4E44";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px, py, tw, 28);
            ctx.fillStyle = t.cardFg;
            ctx.fillText(tool.name, px + 10, py + 19);
          }
          px += tw + 8;
        });
      });
    } else {
      const gap = 16;
      const laneH = Math.min(220, Math.floor((footerTop - startY - 18 - gap * (lanes.length - 1)) / Math.max(lanes.length, 1)));
      const offsetY = startY + Math.max(0, (footerTop - startY - lanes.length * laneH - gap * Math.max(0, lanes.length - 1)) / 2);
      lanes.forEach((lane, idx) => {
        const ly = offsetY + idx * (laneH + gap);
        drawSwissCard(ctx, pad, ly, contentW, laneH, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
        ctx.fillStyle = lane.color || t.accent;
        ctx.fillRect(pad + 20, ly + 20, 14, 14);
        ctx.fillStyle = t.cardFg;
        ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${lane.category.toUpperCase()} (${lane.tools.length})`, pad + 42, ly + 32);

        let px = pad + 20;
        let py = ly + 52;
        lane.tools.forEach((tool) => {
          ctx.font = `600 ${isTall ? 20 : 18}px "Space Grotesk", -apple-system, sans-serif`;
          const tw = Math.ceil(ctx.measureText(tool.name).width) + 22;
          const ph = isTall ? 36 : 32;
          if (px + tw > pad + contentW - 18) {
            px = pad + 20;
            py += ph + 8;
          }
          if (py + ph <= ly + laneH - 8) {
            ctx.fillStyle = t.isLight ? "#F1EEE5" : "#30302A";
            ctx.fillRect(px, py, tw, ph);
            ctx.strokeStyle = t.isLight ? "#1B1B18" : "#4E4E44";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px, py, tw, ph);
            ctx.fillStyle = t.cardFg;
            ctx.fillText(tool.name, px + 11, py + Math.round(ph * 0.67));
          }
          px += tw + 9;
        });
      });
    }
  } else if (slideId === "skills") {
    const eco = d.ecosystem;
    const vig = makeSpotVignetteCanvas("skills", resolvedThemeKey);
    const seen = new Set();
    const list = [];
    for (const s of [...(eco.top_skills || []), ...(eco.featured_skills || [])]) {
      if (!seen.has(s.name) && list.length < 6) {
        seen.add(s.name);
        list.push(s);
      }
    }

    const ny = drawEditorialHeadline(
      ctx,
      `${eco.skills_total} installed skills in your *AI workflow.*`,
      pad,
      topStart + (isWide ? 44 : 50),
      contentW - 280,
      isWide ? 48 : isTall ? 58 : 48,
      t.fg,
      t.accentOnBg,
      2
    );
    drawSwissBadge(ctx, `${eco.skills_total} SKILLS + ${d.claude.scheduled_tasks.length} CRONS`, W - pad, topStart + 14, {
      bg: "#FF3707",
      fg: "#FAFAF8",
      border: "#1B1B18",
      shadow: t.shadow,
      font: '700 17px "JetBrains Mono", ui-monospace, monospace',
      padX: 14,
      height: 38,
      align: "right",
    });

    const cols = isWide ? 3 : 2;
    const rows = isWide ? 2 : 3;
    const gridY = ny + 26;
    const vigReserve = isTall ? 380 : 0;
    const gap = 18;
    const cw = (contentW - gap * (cols - 1)) / cols;
    const ch = Math.floor((footerTop - gridY - vigReserve - 20 - gap * (rows - 1)) / rows);

    list.forEach((s, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const sx = pad + col * (cw + gap);
      const sy = gridY + row * (ch + gap);
      drawSwissCard(ctx, sx, sy, cw, ch, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });

      ctx.fillStyle = "#E7A92C";
      ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(fitText(ctx, `/${s.name}`, cw - 36), sx + 20, sy + 42);

      ctx.fillStyle = t.cardFg;
      ctx.font = '500 19px "Space Grotesk", -apple-system, sans-serif';
      wrapText(ctx, s.desc || "Custom workflow skill", sx + 20, sy + 78, cw - 40, 27, 3);

      ctx.fillStyle = "#CFD0A2";
      ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(s.uses > 0 ? `${fmtInt(s.uses)} ATTRIBUTED TURNS` : "SIGNATURE SKILL", sx + 20, sy + ch - 22);
    });

    if (isTall) {
      const vy = footerTop - vigReserve + 12;
      drawPixelArtFramed(ctx, vig, pad, vy, contentW, vigReserve - 32, t, { accentBorder: true });
    }
  } else if (slideId === "receipts") {
    const g = d.git;
    const vig = makeSpotVignetteCanvas("receipts", resolvedThemeKey);
    const ny = drawEditorialHeadline(
      ctx,
      `*${fmtInt(g.total_commits)} unique commits* shipped across ${g.repos_shipped} repos.`,
      pad,
      topStart + (isWide ? 44 : 50),
      contentW,
      isWide ? 52 : isTall ? 62 : 52,
      t.fg,
      t.accentOnBg,
      2
    );

    const startY = ny + 24;
    const topRepos = g.top_repos.slice(0, 6);
    const maxR = Math.max(...topRepos.map((r) => r.commits), 1);
    const coauthors = g.coauthors.slice(0, 6);
    const maxP = Math.max(...coauthors.map((c) => c.commits), 1);

    if (isWide) {
      const colW = (contentW - 28) / 2;
      ctx.fillStyle = t.muted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("TOP SHIPPED REPOSITORIES", pad, startY + 12);
      ctx.fillText("TOP AI CO-AUTHORS IN GIT HISTORY", pad + colW + 28, startY + 12);

      drawBarScoreboard(
        topRepos.map((r) => ({
          title: privacy ? `Repository ${g.top_repos.indexOf(r) + 1}` : r.repo,
          val: `${fmtInt(r.commits)}`,
          pct: Math.round((r.commits / maxR) * 100),
          color: "#FF3707",
        })),
        pad,
        startY + 26,
        colW,
        footerTop - (startY + 42)
      );
      drawBarScoreboard(
        coauthors.map((p) => ({
          title: p.partner,
          val: `${fmtInt(p.commits)}`,
          pct: Math.round((p.commits / maxP) * 100),
          color: "#1A22D6",
        })),
        pad + colW + 28,
        startY + 26,
        colW,
        footerTop - (startY + 42)
      );
    } else {
      const halfH = isTall ? 520 : 410;
      ctx.fillStyle = t.muted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("TOP SHIPPED REPOSITORIES", pad, startY + 14);
      drawBarScoreboard(
        topRepos.slice(0, 5).map((r) => ({
          title: privacy ? `Repository ${g.top_repos.indexOf(r) + 1}` : r.repo,
          val: `${fmtInt(r.commits)} commits`,
          pct: Math.round((r.commits / maxR) * 100),
          color: "#FF3707",
        })),
        pad,
        startY + 28,
        contentW,
        halfH
      );

      const pY = startY + halfH + 46;
      ctx.fillStyle = t.muted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("TOP AI CO-AUTHORS IN GIT HISTORY", pad, pY);
      const coH = isTall ? 460 : footerTop - (pY + 24);
      drawBarScoreboard(
        coauthors.slice(0, isTall ? 5 : 4).map((p) => ({
          title: p.partner,
          val: `${fmtInt(p.commits)} co-authored`,
          pct: Math.round((p.commits / maxP) * 100),
          color: "#1A22D6",
        })),
        pad,
        pY + 14,
        contentW,
        coH
      );

      if (isTall) {
        const vY = pY + 14 + coH + 26;
        const vH = footerTop - vY - 16;
        if (vH > 180) drawPixelArtFramed(ctx, vig, pad, vY, contentW, vH, t, { accentBorder: true });
      }
    }
  } else if (slideId === "workstreams") {
    const ny = drawEditorialHeadline(
      ctx,
      "Your most-shipped repositories and deepest *Codex sessions.*",
      pad,
      topStart + (isWide ? 44 : 50),
      contentW,
      isWide ? 50 : isTall ? 60 : 50,
      t.fg,
      t.accentOnBg,
      2
    );
    const startY = ny + 26;
    const ws = d.workstreams.slice(0, 5);
    const maxW = Math.max(...ws.map((w) => w.git_commits), 1);
    const marathons = d.codex.marathons.slice(0, 5);
    const maxM = Math.max(...marathons.map((m) => m.tokens), 1);


    if (isWide) {
      const colW = (contentW - 28) / 2;
      ctx.fillStyle = t.muted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("TOP WORKSTREAMS", pad, startY + 12);
      ctx.fillText("HEAVIEST SINGLE THREADS", pad + colW + 28, startY + 12);
      drawBarScoreboard(
        ws.map((w) => ({
          title: privacy ? `Repository ${d.git.top_repos.findIndex((repo) => repo.repo === w.name) + 1}` : w.name,
          val: `${fmtInt(w.git_commits)} commits`,
          pct: Math.round((w.git_commits / maxW) * 100),
          color: "#E7A92C",
        })),
        pad,
        startY + 26,
        colW,
        footerTop - (startY + 42)
      );
      drawBarScoreboard(
        marathons.map((m, i) => ({
          title: privacy ? `Private session ${i + 1}` : m.title,
          val: fmtTokens(m.tokens),
          pct: Math.round((m.tokens / maxM) * 100),
          color: "#FF3707",
        })),
        pad + colW + 28,
        startY + 26,
        colW,
        footerTop - (startY + 42)
      );
    } else {
      const h1 = isTall ? 560 : 410;
      ctx.fillStyle = t.muted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("TOP WORKSTREAMS", pad, startY + 12);
      drawBarScoreboard(
        ws.map((w) => ({
          title: privacy ? `Repository ${d.git.top_repos.findIndex((repo) => repo.repo === w.name) + 1}` : w.name,
          val: `${fmtInt(w.git_commits)} commits`,
          pct: Math.round((w.git_commits / maxW) * 100),
          color: "#E7A92C",
        })),
        pad,
        startY + 26,
        contentW,
        h1
      );

      const y2 = startY + h1 + 52;
      ctx.fillStyle = t.muted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("HEAVIEST MARATHON THREADS", pad, y2);
      drawBarScoreboard(
        marathons.slice(0, isTall ? 5 : 4).map((m, i) => ({
          title: privacy ? `Private session ${i + 1}` : m.title,
          val: `${fmtTokens(m.tokens)}`,
          pct: Math.round((m.tokens / maxM) * 100),
          color: "#FF3707",
        })),
        pad,
        y2 + 16,
        contentW,
        footerTop - (y2 + 34)
      );
    }
  } else {
    // LINGUISTICS (Prompting Fingerprint)
    const l = d.linguistics;
    const ny = drawEditorialHeadline(
      ctx,
      `“Please” in *${l.please_pct}%.* “Thanks” in *${l.thanks_pct}%.*`,
      pad,
      topStart + (isWide ? 44 : 52),
      contentW,
      isWide ? 56 : isTall ? 64 : 54,
      t.fg,
      t.accentOnBg,
      2
    );

    const heroY = ny + (isWide ? 18 : 26);
    drawSwissCard(ctx, pad, heroY, contentW, isWide ? 156 : 186, { fill: "#1B1B18", border: "#1B1B18", shadow: t.shadow, shadowOff: 7 });
    ctx.fillStyle = "#FF3707";
    ctx.font = `700 ${isWide ? 96 : 112}px "Space Grotesk", -apple-system, sans-serif`;
    ctx.fillText(`${l.slop_callouts}×`, pad + 28, heroY + (isWide ? 112 : 126));

    ctx.fillStyle = "#FAFAF8";
    ctx.font = `700 ${isWide ? 32 : 34}px "Space Grotesk", -apple-system, sans-serif`;
    wrapText(
      ctx,
      `Times you called out AI “slop” directly across ${fmtInt(l.prompts_analyzed)} analyzed prompts.`,
      pad + (isWide ? 240 : 260),
      heroY + (isWide ? 66 : 74),
      contentW - (isWide ? 276 : 294),
      42,
      2
    );

    const stY = heroY + (isWide ? 178 : 212);
    drawStatRow(
      [
        { label: "Median Prompt", val: `${l.median_words}w`, note: `${l.short_punchy_pct}% ≤15 words` },
        { label: "ALL-CAPS", val: `${l.caps_yells}×`, note: "Caps interventions" },
        { label: "Hype Bursts", val: `${l.exclaim_bursts}×`, note: "Triple-!!! excitement" },
      ],
      pad,
      stY,
      contentW,
      isWide ? 168 : 178
    );

    // Verbs & Vocabulary Chip Cards
    const chipY = stY + (isWide ? 190 : 204);
    const chipH = footerTop - chipY - 18;
    const colW = (contentW - 22) / 2;

    const drawChipPanel = (title, items, x, y, w, hPanel) => {
      drawSwissCard(ctx, x, y, w, hPanel, { fill: t.card, border: t.border, shadow: t.shadow, shadowOff: 6 });
      ctx.fillStyle = t.cardMuted;
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(title, x + 20, y + 34);
      let px = x + 20;
      let py = y + 54;
      items.forEach((label) => {
        ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
        const tw = Math.ceil(ctx.measureText(label).width) + 24;
        if (px + tw > x + w - 18) {
          px = x + 20;
          py += 44;
        }
        if (py + 34 <= y + hPanel - 12) {
          ctx.fillStyle = t.isLight ? "#F1EEE5" : "#30302A";
          ctx.fillRect(px, py, tw, 34);
          ctx.strokeStyle = "#1B1B18";
          ctx.lineWidth = 2;
          ctx.strokeRect(px, py, tw, 34);
          ctx.fillStyle = t.cardFg;
          ctx.fillText(label, px + 12, py + 23);
        }
        px += tw + 10;
      });
    };

    drawChipPanel(
      "FAVORITE ACTION VERBS",
      l.top_verbs.slice(0, 8).map((v) => `${v.verb} · ${v.count}`),
      pad,
      chipY,
      colW,
      chipH
    );
    drawChipPanel(
      "SIGNATURE VOCABULARY & COMMANDS",
      privacy ? ["Hidden in Privacy Mode"] : [...d.claude.slash_commands.slice(0, 4).map((c) => `${c.cmd} ×${c.count}`), ...l.top_topics.slice(0, 6).map((x) => x.word)],
      pad + colW + 22,
      chipY,
      colW,
      chipH
    );
  }

  drawFooterBar(ctx, W, H, pad, t, logo);
}

/* ---------- Download & Clipboard Export Utilities ---------- */
export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas toBlob returned null"));
    }, "image/png");
  });
}

export async function copyCanvasImageToClipboard(canvas) {
  if (!navigator.clipboard || typeof window.ClipboardItem === "undefined") {
    return false;
  }
  const blob = await canvasToBlob(canvas);
  await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
  return true;
}

export async function triggerDownload(canvas, filename) {
  let url = "";
  let isBlob = false;
  try {
    const blob = await canvasToBlob(canvas);
    url = URL.createObjectURL(blob);
    isBlob = true;
  } catch {
    url = canvas.toDataURL("image/png");
  }
  const a = document.createElement("a");
  a.download = filename;
  a.href = url;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 250);
  if (isBlob) {
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return { url, filename };
}

export async function exportSlideToPng(
  slideId,
  d,
  { privacy = false, posterFormat = "4:5", posterTheme = "ink", format = null, themeKey = null } = {}
) {
  const canvas = document.createElement("canvas");
  const fmt = format || (slideId === "poster" ? posterFormat : "4:5");
  const tk = themeKey || (slideId === "poster" ? posterTheme : "auto");
  await renderSlideCardCanvas(canvas, slideId, d, { format: fmt, themeKey: tk, privacy });
  const suffix = fmt.replace(":", "x");
  const dl = await triggerDownload(canvas, `ai-wrapped-2026-${slideId}-${suffix}.png`);
  return { canvas, ...dl };
}

/* ---------- Zero-Dependency PKZIP (STORE) Packager for All-20 Carousel Export ---------- */
const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBlob(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, bytes } of files) {
    const nameBytes = encoder.encode(name);
    const crc = crc32(bytes);
    const size = bytes.length;

    const lfh = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(lfh);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true);         // Version needed
    lv.setUint16(6, 0x0800, true);     // UTF-8 filename flag
    lv.setUint16(8, 0, true);          // Method 0 = STORE (PNGs are already compressed)
    lv.setUint16(10, 0, true);         // Mod time
    lv.setUint16(12, 0x5b91, true);    // Mod date (2026-12-17)
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);         // Extra length
    new Uint8Array(lfh, 30).set(nameBytes);

    localParts.push(new Uint8Array(lfh), bytes);

    const cdh = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(cdh);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true);         // Version made by
    cv.setUint16(6, 20, true);         // Version needed
    cv.setUint16(8, 0x0800, true);     // UTF-8 flag
    cv.setUint16(10, 0, true);         // Method 0 = STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5b91, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);    // Relative offset of local header
    new Uint8Array(cdh, 46).set(nameBytes);

    centralParts.push(new Uint8Array(cdh));
    offset += 30 + nameBytes.length + size;
  }

  const cdSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);   // EOCD signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: "application/zip" });
}

export async function exportAllSlidesZip(
  slideIds,
  d,
  { format = "4:5", themeKey = "auto", privacy = false, onProgress = null } = {}
) {
  const canvas = document.createElement("canvas");
  const files = [];
  const suffix = format.replace(":", "x");

  for (let i = 0; i < slideIds.length; i++) {
    const slideId = slideIds[i];
    if (onProgress) onProgress(i + 1, slideIds.length, slideId);
    // Yield a frame so the UI progress label paints smoothly
    await new Promise((r) => setTimeout(r, 0));
    await renderSlideCardCanvas(canvas, slideId, d, { format, themeKey, privacy });
    const blob = await canvasToBlob(canvas);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const idx = String(i + 1).padStart(2, "0");
    files.push({
      name: `ai-wrapped-2026-${suffix}/${idx}-${slideId}.png`,
      bytes,
    });
  }

  const zipBlob = buildZipBlob(files);
  const url = URL.createObjectURL(zipBlob);
  const filename = `ai-wrapped-2026-all-${slideIds.length}-slides-${suffix}.zip`;
  const a = document.createElement("a");
  a.download = filename;
  a.href = url;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 250);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { count: files.length, bytes: zipBlob.size, url, filename };
}
