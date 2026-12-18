/* Agent-Ready Production 16-Bit Pixel Tileset Engine + Direction A Pure Flat CXO Bot Kit
 * Unified 320x180 native 16-bit pixel canvas scaled 6x nearest-neighbor to 1920x1080.
 * Bots: 100% pure flat, sharp, un-shaded iconic CXO 11x9 silhouettes (ZERO kiddish bevels/shading).
 * Worlds: Rich 16-bit architectural pixel tilesets with Bayer 2x2 ordered dithering (ZERO CSS gradients).
 * 100% deterministic & seek-safe: pure function of timeline time t.
 */
(function (root) {
  "use strict";

  var W = 320, H = 180;

  var C = {
    ink0: "#0E0E0C", ink1: "#151512", ink: "#1B1B18", ink2: "#262621",
    ink3: "#35352E", ink4: "#4B4B42", ink5: "#6A6A5E", ink6: "#8F8F80",
    paper: "#FAFAF8", pap1: "#F1EEE5", pap2: "#E5E0D2", pap3: "#D4CEBC",
    pap4: "#BEB7A2", pap5: "#A49C87", pap6: "#89816D",
    org: "#FF3707", orgH: "#FF7854", orgS: "#C92600", orgD: "#8C1800",
    pnk: "#F744BD", pnkH: "#FF8CD9", pnkS: "#C2238E",
    gld: "#E7A92C", gldH: "#F7D37A", gldS: "#B87D14", gldD: "#7A5008",
    lbl: "#5270ED", lblH: "#8CA2FF",
    blu: "#1217BA", bluH: "#2830D8", bluS: "#0B0E87", bluD: "#070954",
    grn: "#3AAF94", grnH: "#7DE0C8", grnD: "#1F6E5B",
    brk: "#8C3B2B", brkH: "#A84E3C", brkD: "#5C2217",
  };

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  var RGB = {};
  Object.keys(C).forEach(function (k) { RGB[k] = hexToRgb(C[k]); RGB[C[k]] = RGB[k]; });
  function colOf(c) { return typeof c === "string" ? (RGB[c] || hexToRgb(c)) : c; }

  // ---- Ultra-fast 320x180 ImageData Pixel Buffer ----
  function PxCanvas(canvasEl) {
    this.el = canvasEl;
    canvasEl.width = W; canvasEl.height = H;
    this.ctx = canvasEl.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.img = this.ctx.createImageData(W, H);
    this.buf = this.img.data;
    this.w = W; this.h = H;
  }
  PxCanvas.prototype.commit = function () { this.ctx.putImageData(this.img, 0, 0); };
  PxCanvas.prototype.px = function (x, y, hex) {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    var rgb = colOf(hex), i = (y * W + x) * 4;
    this.buf[i] = rgb[0]; this.buf[i + 1] = rgb[1]; this.buf[i + 2] = rgb[2]; this.buf[i + 3] = 255;
  };
  PxCanvas.prototype.fill = function (hex) { this.rect(0, 0, W, H, hex); };
  PxCanvas.prototype.rect = function (x, y, w, h, hex) {
    var rgb = colOf(hex), r = rgb[0], g = rgb[1], b = rgb[2];
    var x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0);
    var x1 = Math.min(W, (x + w) | 0), y1 = Math.min(H, (y + h) | 0);
    var buf = this.buf;
    for (var yy = y0; yy < y1; yy++) {
      var row = yy * W;
      for (var xx = x0; xx < x1; xx++) {
        var i = (row + xx) * 4;
        buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
      }
    }
  };
  PxCanvas.prototype.strokeRect = function (x, y, w, h, hex) {
    this.rect(x, y, w, 1, hex); this.rect(x, y + h - 1, w, 1, hex);
    this.rect(x, y, 1, h, hex); this.rect(x + w - 1, y, 1, h, hex);
  };
  PxCanvas.prototype.circle = function (cx, cy, r, hex, strokeOnly) {
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        var d2 = dx * dx + dy * dy;
        if (strokeOnly ? (d2 <= r * r && d2 >= (r - 1.5) * (r - 1.5)) : (d2 <= r * r)) {
          this.px(cx + dx, cy + dy, hex);
        }
      }
    }
  };
  PxCanvas.prototype.ditherRect = function (x, y, w, h, hex, mode) {
    var rgb = colOf(hex), r = rgb[0], g = rgb[1], b = rgb[2];
    var x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0);
    var x1 = Math.min(W, (x + w) | 0), y1 = Math.min(H, (y + h) | 0);
    var buf = this.buf;
    mode = mode == null ? 0.5 : mode;
    for (var yy = y0; yy < y1; yy++) {
      var row = yy * W;
      for (var xx = x0; xx < x1; xx++) {
        var m = (xx & 1) + ((yy & 1) << 1);
        var ok = mode >= 0.75 ? (m !== 3) : mode >= 0.5 ? (((xx + yy) & 1) === 0) : (m === 0);
        if (!ok) continue;
        var i = (row + xx) * 4;
        buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
      }
    }
  };
  PxCanvas.prototype.ditherPoly = function (pts, hex, mode) {
    var rgb = colOf(hex), r = rgb[0], g = rgb[1], b = rgb[2], buf = this.buf;
    mode = mode == null ? 0.5 : mode;
    var minY = H, maxY = 0;
    for (var k = 0; k < pts.length; k++) {
      if (pts[k][1] < minY) minY = pts[k][1];
      if (pts[k][1] > maxY) maxY = pts[k][1];
    }
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(H - 1, Math.ceil(maxY));
    for (var y = minY; y <= maxY; y++) {
      var xs = [];
      for (var i = 0; i < pts.length; i++) {
        var p1 = pts[i], p2 = pts[(i + 1) % pts.length];
        if ((p1[1] <= y && p2[1] > y) || (p2[1] <= y && p1[1] > y)) {
          xs.push(p1[0] + ((y - p1[1]) / (p2[1] - p1[1])) * (p2[0] - p1[0]));
        }
      }
      xs.sort(function (a, b) { return a - b; });
      for (var j = 0; j < xs.length; j += 2) {
        var x0 = Math.max(0, Math.ceil(xs[j])), x1 = Math.min(W - 1, Math.floor(xs[j + 1]));
        var row = y * W;
        for (var x = x0; x <= x1; x++) {
          var m = (x & 1) + ((y & 1) << 1);
          var ok = mode >= 0.5 ? (((x + y) & 1) === 0) : (m === 0);
          if (!ok) continue;
          var idx = (row + x) * 4;
          buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = 255;
        }
      }
    }
  };
  PxCanvas.prototype.line = function (x0, y0, x1, y1, hex, thick) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    var t = thick || 1;
    while (true) {
      if (t === 1) this.px(x0, y0, hex); else this.rect(x0 - (t >> 1), y0 - (t >> 1), t, t, hex);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };
  PxCanvas.prototype.grid = function (rows, x, y, map, s, flipX) {
    s = s || 1; x = Math.round(x); y = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r], len = row.length;
      for (var c = 0; c < len; c++) {
        var col = map[row[flipX ? len - 1 - c : c]];
        if (!col) continue;
        if (s === 1) this.px(x + c, y + r, col);
        else this.rect(x + c * s, y + r * s, s, s, col);
      }
    }
  };

  // ---- Crisp Pixel Font (3x5 / 4x5) for counters, mechanical displays, badges ----
  var FONT = {
    A:[".##.","#..#","####","#..#","#..#"], B:["###.","#..#","###.","#..#","###."],
    C:[".###","#...","#...","#...",".###"], D:["###.","#..#","#..#","#..#","###."],
    E:["####","#...","###.","#...","####"], F:["####","#...","###.","#...","#..."],
    G:[".###","#...","#.##","#..#",".###"], H:["#..#","#..#","####","#..#","#..#"],
    I:["###.",".#..",".#..",".#..","###."], J:["..##","...#","...#","#..#",".##."],
    K:["#..#","#.#.","##..","#.#.","#..#"], L:["#...","#...","#...","#...","####"],
    M:["#...#","##.##","#.#.#","#...#","#...#"], N:["#..#","##.#","#.##","#..#","#..#"],
    O:[".##.","#..#","#..#","#..#",".##."], P:["###.","#..#","###.","#...","#..."],
    Q:[".##.","#..#","#..#","#.##",".###"], R:["###.","#..#","###.","#.#.","#..#"],
    S:[".###","#...",".##.","...#","###."], T:["###.",".#..",".#..",".#..",".#.."],
    U:["#..#","#..#","#..#","#..#",".##."], V:["#..#","#..#","#..#",".##.",".##."],
    W:["#...#","#...#","#.#.#","##.##","#...#"], X:["#..#",".##.",".##.","#..#","#..#"],
    Y:["#..#","#..#",".##.",".#..",".#.."], Z:["####","..#.",".#..","#...","####"],
    0:[".##.","#.##","##.#","#..#",".##."], 1:[".#..","##..",".#..",".#..","###."],
    2:["###.","...#",".##.","#...","####"], 3:["###.","...#",".##.","...#","###."],
    4:["#..#","#..#","####","...#","...#"], 5:["####","#...","###.","...#","###."],
    6:[".###","#...","###.","#..#",".##."], 7:["####","...#","..#.",".#..",".#.."],
    8:[".##.","#..#",".##.","#..#",".##."], 9:[".##.","#..#",".###","...#","###."],
    x:["....","#..#",".##.","#..#","...."], "+": ["....",".#..","###.",".#..","...."],
    "-":["....","....","###.","....","...."], "!": [".#..",".#..",".#..","....",".#.."],
    "?":["###.","...#",".##.","....",".#.."], "%": ["#..#","..#.",".#..","#..#","...."],
    "#":[".#.#","####",".#.#","####",".#.#"], ":": ["....",".#..","....",".#..","...."],
    ".":["....","....","....","....",".#.."], "/": ["...#","..#.",".#..","#...","...."],
    ">":["#...",".#..","..#.",".#..","#..."], " ": ["...","...","...","...","..."]
  };
  function textW(txt, s) {
    s = s || 1; var w = 0;
    for (var i = 0; i < txt.length; i++) { var g = FONT[txt[i]] || FONT[txt[i].toUpperCase()] || FONT[" "]; w += (g[0].length + 1) * s; }
    return Math.max(0, w - s);
  }
  function drawPixText(cv, txt, x, y, col, s) {
    s = s || 1; var cx = Math.round(x);
    for (var i = 0; i < txt.length; i++) {
      var g = FONT[txt[i]] || FONT[txt[i].toUpperCase()] || FONT[" "];
      for (var r = 0; r < g.length; r++)
        for (var c = 0; c < g[r].length; c++)
          if (g[r][c] === "#") cv.rect(cx + c * s, Math.round(y) + r * s, s, s, col);
      cx += (g[0].length + 1) * s;
    }
  }

  // =========================================================================
  // DIRECTION A: PURE FLAT ICONIC CXO 11x9 PIXEL BOTS (ZERO KIDDISH SHADING!)
  // =========================================================================
  var BOTS = {
    terminal: {
      idle:     ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BB..B..BB.",".BB..B..BB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      blink:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BBBBBBBBB.",".BBBBBBBBB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      talk:     ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BB..B..BB.",".BBBBBBBBB.",".BBB...BBB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      up:       ["..BBBBBBB..",".BB..B..BB.",".BB..B..BB.",".BBBBBBBBB.",".BBBBBBBBB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      down:     ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BBBBBBBBB.",".BB..B..BB.",".BB..B..BB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      wow:      ["..BBBBBBB..",".BBBBBBBBB.",".BB..B..BB.",".BB..B..BB.",".BB..B..BB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      cheer:    ["B.BBBBBBB.B","BBBBBBBBBBB",".BBBBBBBBB.",".BB..B..BB.",".BB.....BB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..","..........."],
      jump:     ["B.BBBBBBB.B","BBBBBBBBBBB",".BBBBBBBBB.",".BB..B..BB.",".BBBBBBBBB.",".BBBBBBBBB.",".BB.....BB.","...........","..........."],
      left:     ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".B..BBBBBB.",".B..BBBBBB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..",".BBB..BBB.."],
      walk0:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".B..BBBBBB.",".B..BBBBBB.",".BBBBBBBBB.","..BB..BB...",".BB....BB..","BB......BB."],
      walk1:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".B..BBBBBB.",".B..BBBBBB.",".BBBBBBBBB.","...BBBB....","...BB.BB...","..BB...BB.."],
      walk2:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".B..BBBBBB.",".B..BBBBBB.",".BBBBBBBBB.","....BB.....","...BB.BB...","..BBB..B..."],
      walk3:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".B..BBBBBB.",".B..BBBBBB.",".BBBBBBBBB.","...BBBB....","..BB..BB...",".BB....BB.."],
      pull:     ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.","BB.BBBBBBB.","BB.BBBBBBB.",".BBBBBBBBB.","..BB...BB..","...BB...BB.","....BB...BB"],
      push:     ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".B..BBBBBB.",".B..BBBBBB.","BBBBBBBBBB.","...BB...BB.","..BB...BB..",".BB...BB..."],
      scratch:  ["B.BBBBBBB..","BBBBBBBBBB.",".BBBBBBBBB.",".BB..B..BB.",".BB..B..BB.",".BBBBBBBBB.","..BB...BB..","..BB...BB..","..BB...BB.."],
      type0:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BB..B..BB.",".BB..B..BB.","BBBBBBBBBBB","B.BB...BB.B","..BB...BB..","..BB...BB.."],
      type1:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BB..B..BB.",".BB..B..BB.",".BBBBBBBBB.","B.BB...BB..","..BB...BB.B","..BB...BB.."],
      wrenchUp: ["........WW.","..BBBBBBW.W",".BBBBBBBBW.",".BB..B..BW.",".BB..B..BBW",".BBBBBBBBBW","..BB...BB..","..BB...BB..","..BB...BB.."],
      wrenchHit:["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBBW",".BB..B..BBW",".BB..B..BBW",".BBBBBBBBWW","..BB...BBW.","..BB...BB..","..BB...BB.."],
    },
    rocket: {
      idle:     [".....B.....","....BBB....","...BBBBB...","..BB.B.BB..",".BBB.B.BBB.",".B.BBBBB.B.",".B..BBB..B.","....B.B....","....B.B...."],
      blink:    [".....B.....","....BBB....","...BBBBB...","..BBBBBBB..",".BBBBBBBBB.",".B.BBBBB.B.",".B..BBB..B.","....B.B....","....B.B...."],
      up:       [".....B.....","....B.B....","...BB.BB...","..BBBBBBB..",".BBBBBBBBB.",".B.BBBBB.B.",".B..BBB..B.","....B.B....","....B.B...."],
      wow:      [".....B.....","....BBB....","...BB.BB...","..BB.B.BB..",".BBB.B.BBB.",".B.BBBBB.B.",".B..BBB..B.","....B.B....","....B.B...."],
      cheer:    [".....B.....","B...BBB...B","B..BBBBB..B","BB.B.B.B.BB",".BBBB.BBBB.","..BBBBBBB..","...BBBBB...","....B.B....","....B.B...."],
      jump:     [".....B.....","B...BBB...B","B..BBBBB..B","BB.B.B.B.BB",".BBBBBBBBB.","..BBBBBBB..","...B...B...","...........","..........."],
      tumble:   ["B....B....B","BB..BBB..BB",".B.BB.BB.B.","..BB.B.BB..","..BBBBBBB..","...BBBBB...","..B.....B..","...........","..........."],
      walk0:    [".....B.....","....BBB....","...BBBBB...","..B..BBBB..",".BB..BBBBB.",".B.BBBBB.B.",".B..BBB..B.","...B...B...","..B.....B.."],
      walk1:    [".....B.....","....BBB....","...BBBBB...","..B..BBBB..",".BB..BBBBB.",".B.BBBBB.B.",".B..BBB..B.","....BBB....","....B.B...."],
    },
    "ai-brain": {
      idle:     ["..BBBBBBB..",".BBBBBBBBB.",".B.B.B.B.B.",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.","..BBBBBBB..","...BB.BB...","...BB.BB..."],
      blink:    ["..BBBBBBB..",".BBBBBBBBB.",".BBBBBBBBB.",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.","..BBBBBBB..","...BB.BB...","...BB.BB..."],
      up:       ["..B.B.B.B..",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.",".BBBBBBBBB.",".BBBBBBBBB.","..BBBBBBB..","...BB.BB...","...BB.BB..."],
      wow:      ["..BBBBBBB..",".BB..B..BB.",".BB..B..BB.",".BBBB.BBBB.",".B.B.B.B.B.",".BBBBBBBBB.","..BBBBBBB..","...BB.BB...","...BB.BB..."],
      cheer:    ["B.BBBBBBB.B","BBBBBBBBBBB",".B.B.B.B.B.",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.","..BBBBBBB..","...BB.BB...","..........."],
      jump:     ["B.BBBBBBB.B","BBBBBBBBBBB",".B.B.B.B.B.",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.","..B.....B..","...........","..........."],
      walk0:    ["..BBBBBBB..",".BBBBBBBBB.",".B.B.B.B.B.",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.","..BBBBBBB..","..BB...BB..",".BB.....BB."],
      walk1:    ["..BBBBBBB..",".BBBBBBBBB.",".B.B.B.B.B.",".BB.B.B.BB.",".B.B.B.B.B.",".BBBBBBBBB.","..BBBBBBB..","....BBB....","...BB.BB..."],
    }
  };

  var HATS = {
    crown:    ["G..G..G","GGGGGGG"],
    hardhat:  [".GGGGG.","GGGGGGG"],
    bowtie:   ["O.O","OOO"],
    lamp:     ["..GGG..",".GWWWG."],
    wizard:   ["...I...","..III..",".IIIII.","GGGGGGG"],
    cap:      [".OOOOO.","OOOOOOO","..OOOOO"],
    halo:     [".GGGGG.","G.....G"],
    antennae: ["W.....W",".O...O."],
  };

  var BOT_COLORS = {
    orange: C.org, pink: C.pnk, gold: C.gld, lightblue: C.lbl, blue: C.blu, paper: C.paper, ink: C.ink, green: C.grn
  };

  function drawBot(cv, kind, pose, color, cx, floorY, opts) {
    opts = opts || {};
    var s = opts.scale || 2;
    var sp = BOTS[kind] || BOTS.terminal;
    var grid = sp[pose] || sp.idle;
    var col = BOT_COLORS[color] || color;
    var w = 11 * s, h = 9 * s;
    var x = Math.round(cx - w / 2), y = Math.round(floorY - h);
    cv.grid(grid, x, y, { B: col, W: opts.wrenchCol || C.paper }, s, !!opts.flipX);
    if (opts.hat && HATS[opts.hat]) {
      var hg = HATS[opts.hat];
      var hx = Math.round(cx - (hg[0].length * s) / 2);
      var hy = opts.hat === "bowtie" ? (y + 6 * s) : (y - hg.length * s + (kind === "rocket" ? 2 : 1));
      cv.grid(hg, hx, hy, { G: C.gld, O: C.org, W: C.paper, I: C.blu }, s);
    }
  }

  // ---- Shared Pixel Props & VFX ----
  function drawPRCard(cv, x, y, w, h) {
    w = w || 22; h = h || 14; x = Math.round(x); y = Math.round(y);
    cv.rect(x + 1, y + 1, w, h, C.ink1);
    cv.rect(x, y, w, h, C.paper); cv.strokeRect(x, y, w, h, C.ink);
    cv.rect(x + 1, y + 1, w - 2, 2, C.pap2); cv.rect(x + 1, y + 3, w - 2, 1, C.ink);
    if (h >= 10) {
      cv.rect(x + 2, y + 5, 2, 2, C.grn); cv.rect(x + 5, y + 5, Math.max(4, w - 12), 1, C.ink3);
      cv.rect(x + 2, y + 8, 2, 2, C.org); cv.rect(x + 5, y + 8, Math.max(4, w - 13), 1, C.ink4);
      cv.rect(x + w - 5, y + h - 5, 3, 3, C.org);
    }
  }

  function drawSkillCard(cv, x, y, w, h) {
    w = w || 18; h = h || 22; x = Math.round(x); y = Math.round(y);
    cv.rect(x + 1, y + 1, w, h, C.ink0);
    cv.rect(x, y, w, h, C.paper); cv.strokeRect(x, y, w, h, C.ink);
    // Folded top-right corner
    cv.rect(x + w - 5, y, 5, 5, C.pap3);
    cv.line(x + w - 5, y, x + w - 1, y + 4, C.ink, 1);
    cv.rect(x + w - 5, y + 4, 5, 1, C.ink); cv.rect(x + w - 5, y, 1, 5, C.ink);
    // Orange first line + crisp ink doc lines
    cv.rect(x + 3, y + 5, Math.max(4, w - 10), 2, C.org);
    cv.rect(x + 3, y + 9, Math.max(4, w - 7), 1, C.ink3);
    cv.rect(x + 3, y + 12, Math.max(4, w - 9), 1, C.ink4);
    cv.rect(x + 3, y + 15, Math.max(4, w - 6), 1, C.ink4);
    if (h >= 20) cv.rect(x + 3, y + 18, 4, 2, C.grn);
  }

  function drawEmote(cv, kind, cx, y) {
    var bg = kind === "!" ? C.org : (kind === "?" ? C.gld : C.paper);
    var fg = kind === "!" ? C.paper : C.ink;
    var w = 11, h = 11, x = Math.round(cx - w / 2), yy = Math.round(y);
    cv.rect(x + 1, yy + 1, w, h, C.ink0);
    cv.rect(x, yy, w, h, bg); cv.strokeRect(x, yy, w, h, C.ink);
    cv.rect(x + 4, yy + h, 3, 1, bg); cv.px(x + 5, yy + h + 1, C.ink);
    drawPixText(cv, kind, x + 4, yy + 3, fg, 1);
  }

  function drawGear(cv, cx, cy, r, col, hi, sh, angRad) {
    cx = Math.round(cx); cy = Math.round(cy); angRad = angRad || 0;
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        var d = Math.hypot(dx, dy);
        var a = Math.atan2(dy, dx) - angRad;
        var tooth = Math.cos(a * 8) > 0.2 ? 1.8 : 0;
        if (d <= r - 1.5 + tooth && d >= r * 0.36) {
          var cc = (dx + dy < -r * 0.4) ? hi : (dx + dy > r * 0.5) ? sh : col;
          cv.px(cx + dx, cy + dy, cc);
        }
      }
    }
    cv.rect(cx - 1, cy - 1, 2, 2, C.ink0);
  }

  function drawDust(cv, cx, floorY, age, dark) {
    if (age < 0 || age > 0.36) return;
    var p = age / 0.36, col = dark ? C.ink5 : C.pap4;
    var sz = Math.max(1, Math.round(3 * (1 - p * 0.6)));
    [-1, 1].forEach(function (dir) {
      for (var k = 0; k < 3; k++) {
        var dx = dir * (4 + k * 3 + p * (10 + k * 4));
        var dy = -(p * (5 + k * 2));
        cv.rect(cx + dx - sz / 2, floorY + dy - sz, sz, sz, col);
      }
    });
  }

  function drawBurst(cv, cx, cy, age, maxR) {
    // Restrained 16-bit micro-spark pop (8 tiny 1-2px crisp pixels, zero giant exploding confetti blocks!)
    if (age < 0 || age > 0.24) return;
    var p = 1 - Math.pow(1 - age / 0.24, 3);
    var capR = Math.min(24, (maxR || 28) * 0.52);
    var cols = [C.paper, C.gldH, C.org, C.gld];
    for (var k = 0; k < 8; k++) {
      var a = (k / 8) * Math.PI * 2 + 0.25;
      var rad = capR * (k % 2 ? 1 : 0.65) * p;
      var sz = age > 0.14 ? 1 : 2;
      cv.rect(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad * 0.8), sz, sz, cols[k % 4]);
    }
  }

  function drawShockRect() {
    // Disabled: hollow expanding bounding boxes looked like weird UI highlight boxes.
  }

  function drawSteam(cv, x, y, t, col) {
    for (var k = 0; k < 5; k++) {
      var phase = ((t * 1.4 + k * 0.21) % 1);
      var sy = Math.round(y - phase * 22);
      var sx = Math.round(x + Math.sin(phase * 5 + k) * 4);
      var sz = phase < 0.7 ? 3 : 2;
      cv.rect(sx, sy, sz, sz, col || C.ink5);
    }
  }

  function drawCoin(cv, cx, cy, spinT) {
    var phase = Math.floor(spinT * 10) % 4;
    var w = phase === 1 || phase === 3 ? 3 : (phase === 2 ? 2 : 5);
    var x = Math.round(cx - w / 2), y = Math.round(cy - 3);
    cv.rect(x, y, w, 6, C.gld); cv.rect(x, y, w, 1, C.gldH); cv.rect(x, y + 5, w, 1, C.gldS);
    if (w >= 5) cv.rect(x + 2, y + 2, 1, 2, C.gldD);
  }

  function drawCoinStack(cv, cx, floorY, count, w, h) {
    w = w || 34; h = h || 6;
    for (var j = 0; j < count; j++) {
      var sy = Math.round(floorY - (j + 1) * h);
      cv.rect(cx - w / 2, sy, w, h, C.gld);
      cv.rect(cx - w / 2, sy, w, 1, C.gldH);
      cv.rect(cx - w / 2, sy + h - 1, w, 1, C.gldS);
      cv.strokeRect(cx - w / 2, sy, w, h, C.gldD);
    }
  }

  function drawYardstick(cv, x, y, len, vertical, bendAmt) {
    bendAmt = bendAmt || 0;
    var split = Math.round(len * 0.62);
    if (vertical) {
      for (var i = 0; i < len; i++) {
        var ox = i > split ? Math.round((i - split) * bendAmt) : 0;
        var py = Math.round(y - i);
        cv.px(x + ox, py, C.ink); cv.px(x + ox + 1, py, C.gldH);
        cv.rect(x + ox + 2, py, 5, 1, C.gld); cv.px(x + ox + 7, py, C.gldS); cv.px(x + ox + 8, py, C.ink);
        if (i % 4 === 0) cv.rect(x + ox + 1, py, (i % 8 === 0) ? 4 : 2, 1, C.ink);
      }
      cv.rect(x, Math.round(y - split), 9, 1, C.ink);
    } else {
      for (var j = 0; j < len; j++) {
        var oy = j > split ? -Math.round((j - split) * bendAmt) : 0;
        var px = Math.round(x + j);
        cv.px(px, y + oy, C.ink); cv.px(px, y + oy + 1, C.gldH);
        cv.rect(px, y + oy + 2, 1, 5, C.gld); cv.px(px, y + oy + 7, C.gldS); cv.px(px, y + oy + 8, C.ink);
        if (j % 4 === 0) cv.rect(px, y + oy + 1, 1, (j % 8 === 0) ? 4 : 2, C.ink);
      }
      cv.rect(Math.round(x + split), y, 1, 9, C.ink);
    }
  }

  function drawPumpkinPie(cv, cx, floorY, scale) {
    // Iconic CXO pixel pumpkin pie wedge: golden crust rim + vibrant orange filling + white cream dollop!
    var s = scale || 1;
    var w = Math.round(32 * s), h = Math.round(14 * s);
    var x = Math.round(cx - w / 2), y = Math.round(floorY - h);
    // Plate
    cv.rect(x - 4 * s, floorY - 2 * s, w + 8 * s, 2 * s, C.paper);
    cv.rect(x - 2 * s, floorY, w + 4 * s, 1 * s, C.pap4);
    // Pie wedge body (orange filling + gold crust rim on right + bottom!)
    for (var row = 0; row < h - 2 * s; row++) {
      var frac = row / Math.max(1, h - 2 * s);
      var rw = Math.round(w * (0.25 + 0.75 * frac));
      cv.rect(x + w - rw, y + row, rw - 3 * s, 1, C.org);
      cv.rect(x + w - 3 * s, y + row, 3 * s, 1, C.gld);
      cv.px(x + w - 1, y + row, C.gldS);
    }
    cv.rect(x, floorY - 4 * s, w, 2 * s, C.gld);
    cv.rect(x, floorY - 3 * s, w, 1 * s, C.gldS);
    // Crisp whipped cream pixel puff on top!
    cv.rect(cx - 2 * s, y - 2 * s, 6 * s, 3 * s, C.paper);
    cv.rect(cx - 1 * s, y - 4 * s, 4 * s, 2 * s, C.paper);
  }

  function drawLightbulb(cv, cx, cy, lit) {
    cx = Math.round(cx); cy = Math.round(cy);
    cv.rect(cx - 4, cy - 6, 8, 7, lit ? C.gld : C.ink4);
    cv.rect(cx - 3, cy - 7, 6, 1, lit ? C.gldH : C.ink5);
    cv.rect(cx - 3, cy + 1, 6, 2, C.ink5);
    cv.rect(cx - 2, cy + 3, 4, 2, C.ink3);
    if (lit) {
      cv.rect(cx - 2, cy - 4, 2, 2, C.paper);
      // Crisp pixel light rays
      [[-8, -3], [7, -3], [-6, -9], [5, -9], [0, -11]].forEach(function (r) { cv.rect(cx + r[0], cy + r[1], 2, 2, C.gldH); });
    }
  }

  function drawClock(cv, cx, cy, r, angMin, angHr, dark) {
    cv.circle(cx, cy, r + 1, dark ? C.paper : C.ink);
    cv.circle(cx, cy, r, dark ? C.ink2 : C.paper);
    cv.line(cx, cy, cx + Math.cos(angHr) * (r * 0.55), cy + Math.sin(angHr) * (r * 0.55), dark ? C.paper : C.ink, 2);
    cv.line(cx, cy, cx + Math.cos(angMin) * (r * 0.8), cy + Math.sin(angMin) * (r * 0.8), C.org, 1);
    cv.rect(cx - 1, cy - 1, 2, 2, C.org);
  }

  function drawCheckShield(cv, cx, cy, lit) {
    cx = Math.round(cx); cy = Math.round(cy);
    cv.rect(cx - 8, cy - 9, 16, 12, lit ? C.grn : C.ink3);
    cv.rect(cx - 6, cy + 3, 12, 3, lit ? C.grn : C.ink3);
    cv.rect(cx - 3, cy + 6, 6, 2, lit ? C.grn : C.ink3);
    cv.strokeRect(cx - 8, cy - 9, 16, 12, lit ? C.paper : C.ink5);
    // Pixel checkmark
    cv.line(cx - 4, cy - 2, cx - 1, cy + 1, C.paper, 2);
    cv.line(cx - 1, cy + 1, cx + 5, cy - 5, C.paper, 2);
  }

  // ---- 16-BIT TILESET ENVIRONMENTS ----
  function drawBlueprintBg(cv, mode) {
    // mode: "dark" | "paper" | "blue" (or boolean true=dark, false=paper)
    var m = mode === true ? "dark" : (mode === false ? "paper" : (mode || "dark"));
    var bg = m === "dark" ? C.ink : (m === "blue" ? C.blu : C.paper);
    var lc = m === "dark" ? C.ink2 : (m === "blue" ? C.bluS : C.pap1);
    cv.fill(bg);
    for (var gx = 0; gx < W; gx += 16) cv.rect(gx, 0, 1, H, lc);
    for (var gy = 0; gy < H; gy += 16) cv.rect(0, gy, W, 1, lc);
    if (m === "dark") {
      for (var px = 32; px < W; px += 64) {
        cv.rect(px, 0, 1, 142, C.ink3);
        for (var py = 16; py < 140; py += 32) { cv.px(px - 2, py, C.ink4); cv.px(px + 2, py, C.ink4); }
      }
    }
  }

  function drawOfficeBg(cv, t, lampSway) {
    cv.fill(C.pap1);
    cv.rect(0, 26, W, 92, C.paper);
    cv.ditherRect(0, 26, W, 24, C.pap1, 0.5);
    var drift = Math.floor(t * 3.5);
    [[32, 36, 22], [116, 32, 28], [238, 38, 26]].forEach(function (cl) {
      var cx = ((cl[0] + drift) % (W + 40)) - 20, cy = cl[1], cw = cl[2];
      cv.rect(cx, cy, cw, 5, C.paper); cv.rect(cx + 4, cy - 3, cw - 8, 3, C.paper); cv.rect(cx + 1, cy + 5, cw - 2, 1, C.pap2);
    });
    [[8, 60, 22], [36, 48, 28], [72, 66, 24], [108, 52, 30], [186, 56, 26], [220, 44, 32], [262, 62, 24], [292, 50, 26]].forEach(function (b) {
      var bx = b[0], by = b[1], bw = b[2];
      cv.rect(bx, by, bw, 118 - by, C.pap2); cv.rect(bx, by, 2, 118 - by, C.pap1);
      for (var wy = by + 4; wy < 114; wy += 6)
        for (var wx = bx + 4; wx < bx + bw - 4; wx += 5) cv.rect(wx, wy, 2, 3, C.paper);
    });
    cv.ditherPoly([[38, 26], [88, 26], [56, 118], [6, 118]], C.paper, 0.25);
    cv.ditherPoly([[198, 26], [254, 26], [220, 118], [164, 118]], C.paper, 0.25);
    cv.rect(0, 0, W, 26, C.pap2); cv.rect(0, 25, W, 2, C.pap4);
    [0, 64, 128, 192, 256, 316].forEach(function (wx) {
      cv.rect(wx, 26, 4, 92, C.pap3); cv.rect(wx, 26, 1, 92, C.pap1); cv.rect(wx + 3, 26, 1, 92, C.pap5);
    });
    cv.rect(0, 72, W, 2, C.pap3); cv.rect(0, 116, W, 4, C.pap4); cv.rect(0, 116, W, 1, C.pap2);
    cv.rect(0, 120, W, 28, C.pap3); cv.ditherRect(0, 144, W, 4, C.pap4, 0.5);
    cv.rect(0, 146, W, 3, C.pap5); cv.rect(0, 148, W, 1, C.ink3);
    cv.rect(0, 149, W, 31, C.pap4);
    [149, 155, 162, 170, 178].forEach(function (fy, idx) {
      cv.rect(0, fy, W, 1, C.pap5); cv.rect(0, fy + 1, W, 1, C.pap3);
      for (var px = (idx * 23) % 42; px < W; px += 42) cv.rect(px, fy, 1, 7, C.pap5);
    });
    cv.rect(18, 150, 284, 2, C.ink);
    // Overhead pendant lamps
    cv.rect(54, 8, 212, 4, C.ink);
    var sw = Math.round(lampSway || 0);
    [82, 238].forEach(function (lx) {
      cv.line(lx, 12, lx + sw, 28, C.ink, 2);
      cv.rect(lx + sw - 6, 28, 14, 3, C.ink); cv.rect(lx + sw - 8, 31, 18, 3, C.ink2);
      cv.rect(lx + sw - 4, 34, 10, 2, C.gldH);
      cv.ditherPoly([[lx + sw - 6, 36], [lx + sw + 8, 36], [lx + sw * 2 + 24, 96], [lx + sw * 2 - 22, 96]], C.gldH, 0.25);
    });
  }

  function drawBrickWall(cv, x, y, w, h, base, hi, mortar) {
    cv.rect(x, y, w, h, mortar || C.ink1);
    for (var by = y + 1; by < y + h - 2; by += 6) {
      var off = (((by - y) / 6) & 1) * 7;
      for (var bx = x + off; bx < x + w - 2; bx += 14) {
        var bw = Math.min(12, x + w - bx - 1);
        if (bw > 2) { cv.rect(bx, by, bw, 4, base || C.ink2); cv.px(bx, by, hi || C.ink3); }
      }
    }
  }

  function drawCurtain(cv, x, y, w, h) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    cv.rect(x, y, w, h, C.org);
    for (var cx = x; cx < x + w; cx += 8) {
      cv.rect(cx, y, 2, h, C.orgH); cv.rect(cx + 5, y, 2, h, C.orgS); cv.rect(cx + 7, y, 1, h, C.orgD);
    }
    cv.rect(x, y + h - 4, w, 3, C.gld); cv.rect(x, y + h - 4, w, 1, C.gldH);
    for (var fx = x; fx < x + w; fx += 2) cv.px(fx, y + h - 1, C.gldS);
  }

  function drawPipelineStations(cv, t, stuckIdx, dark, xs, icons) {
    var TRACK_Y = 128;
    icons = icons || ["issue", "term", "eye", "gear"];
    cv.rect(0, 142, W, 38, dark ? C.ink1 : C.pap2);
    cv.rect(0, 142, W, 2, dark ? C.ink4 : C.pap5);
    for (var hx = 0; hx < W; hx += 12) {
      cv.rect(hx, 144, 6, 3, dark ? C.gldS : C.gld);
      cv.rect(hx + 6, 144, 6, 3, dark ? C.ink2 : C.ink);
    }
    cv.rect(12, TRACK_Y, 258, 7, dark ? C.ink2 : C.ink);
    cv.strokeRect(12, TRACK_Y, 258, 7, dark ? C.ink5 : C.ink);
    var beltOff = Math.floor(t * 28) % 10;
    for (var tx = 14 + beltOff; tx < 266; tx += 10) cv.rect(tx, TRACK_Y + 2, 4, 3, C.ink4);

    xs.forEach(function (sx, idx) {
      var stuck = stuckIdx === idx;
      var bx = sx - 16, by = TRACK_Y - 24;
      cv.rect(bx + 2, by + 2, 32, 30, dark ? C.ink0 : C.pap4);
      cv.rect(bx, by, 32, 30, C.ink2); cv.rect(bx + 1, by + 1, 30, 2, C.ink3);
      cv.strokeRect(bx, by, 32, 30, stuck ? C.org : (dark ? C.pap3 : C.ink));
      if (stuck) cv.strokeRect(bx + 1, by + 1, 30, 28, C.orgS);
      [[bx + 3, by + 3], [bx + 28, by + 3], [bx + 3, by + 26], [bx + 28, by + 26]].forEach(function (rv) { cv.px(rv[0], rv[1], C.ink5); });
      cv.rect(sx - 5, by - 5, 10, 5, stuck ? C.org : C.ink4);
      cv.rect(sx - 4, by - 4, 8, 2, stuck ? C.orgH : C.ink5);
      cv.strokeRect(sx - 5, by - 5, 10, 5, C.ink0);
      cv.rect(bx + 26, by + 7, 3, 16, C.ink0);
      if (stuck) { cv.rect(bx + 27, by + 8, 1, 14, C.org); cv.px(bx + 27, by + 8, C.orgH); }
      else { cv.rect(bx + 27, by + 17, 1, 5, C.grn); cv.px(bx + 27, by + 17, C.grnH); }
      var ic = icons[idx % icons.length];
      if (ic === "issue") {
        cv.strokeRect(bx + 8, by + 9, 12, 11, C.paper);
        cv.rect(bx + 10, by + 12, 8, 2, C.paper); cv.rect(bx + 10, by + 16, 5, 2, C.paper);
      } else if (ic === "term") {
        cv.px(bx + 9, by + 11, C.paper); cv.px(bx + 10, by + 12, C.paper);
        cv.px(bx + 11, by + 13, C.paper); cv.px(bx + 10, by + 14, C.paper); cv.px(bx + 9, by + 15, C.paper);
        cv.rect(bx + 13, by + 16, 7, 2, C.grnH);
      } else if (ic === "eye") {
        cv.rect(bx + 10, by + 10, 8, 1, C.paper); cv.rect(bx + 10, by + 18, 8, 1, C.paper);
        cv.rect(bx + 8, by + 12, 2, 5, C.paper); cv.rect(bx + 18, by + 12, 2, 5, C.paper);
        cv.rect(bx + 12, by + 13, 4, 3, stuck ? C.org : C.paper);
      } else if (ic === "rocket") {
        cv.rect(bx + 13, by + 9, 2, 10, C.paper); cv.rect(bx + 11, by + 12, 6, 5, C.paper);
        cv.rect(bx + 12, by + 19, 4, 2, C.org);
      } else {
        drawGear(cv, bx + 14, by + 14, 5, C.paper, C.paper, C.pap3, stuck ? 0 : t * 2.5);
      }
    });
  }

  function drawPixelWipe(cv, progress, col) {
    if (progress <= 0) return;
    var tile = 16;
    for (var ty = 0; ty < H; ty += tile) {
      for (var tx = 0; tx < W; tx += tile) {
        var idx = (tx / tile) * 0.04 + (ty / tile) * 0.03;
        var p = Math.max(0, Math.min(1, (progress * 1.6 - idx) * 2.2));
        if (p <= 0) continue;
        var sz = Math.ceil(tile * p), ox = Math.floor((tile - sz) / 2);
        cv.rect(tx + ox, ty + ox, sz, sz, col || C.ink);
      }
    }
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function easeOutCubic(v) { v = clamp01(v); return 1 - Math.pow(1 - v, 3); }
  function easeInOutQuad(v) { v = clamp01(v); return v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2; }
  function easeOutBack(v) { v = clamp01(v); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function prog(t, t0, t1) { return clamp01((t - t0) / Math.max(0.0001, t1 - t0)); }

  root.PX = {
    W: W, H: H, C: C, PxCanvas: PxCanvas,
    drawBot: drawBot, drawPRCard: drawPRCard, drawSkillCard: drawSkillCard,
    drawEmote: drawEmote, drawGear: drawGear, drawDust: drawDust, drawBurst: drawBurst,
    drawShockRect: drawShockRect, drawSteam: drawSteam, drawCoin: drawCoin, drawCoinStack: drawCoinStack,
    drawYardstick: drawYardstick, drawPumpkinPie: drawPumpkinPie, drawLightbulb: drawLightbulb,
    drawClock: drawClock, drawCheckShield: drawCheckShield, drawPixText: drawPixText, textW: textW,
    drawBlueprintBg: drawBlueprintBg, drawOfficeBg: drawOfficeBg, drawBrickWall: drawBrickWall,
    drawCurtain: drawCurtain, drawPipelineStations: drawPipelineStations, drawPixelWipe: drawPixelWipe,
    clamp01: clamp01, easeOutCubic: easeOutCubic, easeInOutQuad: easeInOutQuad,
    easeOutBack: easeOutBack, lerp: lerp, prog: prog
  };
})(window);
