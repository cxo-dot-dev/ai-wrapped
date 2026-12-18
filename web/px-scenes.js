// Agent-Ready / CXO.DEV 16-Bit Pixel Diorama Engine + Slide Spot Vignettes
// Strict compliance with CXO pixel-world-16bit.md:
// - Unified 320x180 native 16-bit pixel buffer, nearest-neighbor upscaled (zero distortion)
// - Direction A pure flat iconic CXO 11x9 bots (ZERO bevels, shading, outlines, or cartoon mouths)
// - Rich Bayer 2x2 ordered dithering, architectural depth, storytelling props & crisp 1px motion ticks
// - ZERO hollow highlight boxes, ZERO giant block confetti, ZERO overlay badges on canvas

const SCENE_PALETTES = {
  command: {
    sky: "#1B1B18",
    haze: "#22221D",
    cloud: "#2E2E28",
    cloudHi: "#3A3A33",
    farBack: "#1F1F1B",
    far: "#272722",
    farEdge: "#383830",
    near: "#2E2E28",
    win: "#3A3A32",
    winLit: "#E7A92C",
    winAlt: "#FF3707",
    gantry: "#383830",
    gantryHi: "#4E4E44",
    floor: "#121210",
    floorDeep: "#0D0D0B",
    floorTrim: "#FAFAF8",
    floorJoint: "#2A2A24",
    bridge: "#FF3707",
    bridgeHi: "#FF7854",
    rackBody: "#242420",
    rackRim: "#FAFAF8",
    podiumBody: "#161613",
    podiumRim: "#FAFAF8",
    podiumBar: "#E7A92C",
    tick: "#FAFAF8",
    isLight: false,
  },
  "poster-paper": {
    sky: "#FAFAF8",
    haze: "#F1EEE5",
    cloud: "#E7E2D4",
    cloudHi: "#FAFAF8",
    farBack: "#ECE7DA",
    far: "#E2DCCB",
    farEdge: "#CFC8B4",
    near: "#D8D1BE",
    win: "#C7BFA9",
    winLit: "#FF3707",
    winAlt: "#1A22D6",
    gantry: "#C7BFA9",
    gantryHi: "#A8A08B",
    floor: "#1B1B18",
    floorDeep: "#121210",
    floorTrim: "#1B1B18",
    floorJoint: "#32322B",
    bridge: "#FF3707",
    bridgeHi: "#FF7854",
    rackBody: "#242420",
    rackRim: "#1B1B18",
    podiumBody: "#1B1B18",
    podiumRim: "#1B1B18",
    podiumBar: "#E7A92C",
    tick: "#1B1B18",
    isLight: true,
  },
  "poster-indigo": {
    sky: "#1217BA",
    haze: "#1920D4",
    cloud: "#2830E0",
    cloudHi: "#3E47F0",
    farBack: "#0D1199",
    far: "#0A0D7A",
    farEdge: "#2830E0",
    near: "#080A63",
    win: "#151BB8",
    winLit: "#E7A92C",
    winAlt: "#FAFAF8",
    gantry: "#2830E0",
    gantryHi: "#5270ED",
    floor: "#070954",
    floorDeep: "#05063D",
    floorTrim: "#FAFAF8",
    floorJoint: "#1B22BA",
    bridge: "#FF3707",
    bridgeHi: "#FF7854",
    rackBody: "#151512",
    rackRim: "#FAFAF8",
    podiumBody: "#151512",
    podiumRim: "#FAFAF8",
    podiumBar: "#E7A92C",
    tick: "#FAFAF8",
    isLight: false,
  },
  "poster-gold": {
    sky: "#E7A92C",
    haze: "#DDA022",
    cloud: "#F3C762",
    cloudHi: "#FAE09E",
    farBack: "#D4961B",
    far: "#BE8114",
    farEdge: "#F3C762",
    near: "#9E690C",
    win: "#825407",
    winLit: "#FAFAF8",
    winAlt: "#1B1B18",
    gantry: "#9E690C",
    gantryHi: "#7A5008",
    floor: "#1B1B18",
    floorDeep: "#121210",
    floorTrim: "#1B1B18",
    floorJoint: "#35352E",
    bridge: "#FF3707",
    bridgeHi: "#FF7854",
    rackBody: "#1E1E1A",
    rackRim: "#1B1B18",
    podiumBody: "#1B1B18",
    podiumRim: "#FAFAF8",
    podiumBar: "#E7A92C",
    tick: "#1B1B18",
    isLight: true,
  },
};

function resolveCast(opts = {}) {
  const seed = Number.isFinite(opts.seed) ? Math.abs(opts.seed) : 0;
  const bots = ["terminal", "ai-brain", "rocket"];
  const allColors = ["orange", "pink", "gold", "lightblue", "green"];
  const heroBot = opts.heroBot || "terminal";
  const heroColor = opts.heroColor || "orange";
  const heroHat = opts.heroHat || "crown";
  const others = allColors.filter((c) => c !== heroColor);
  const crew = [0, 1, 2, 3].map((i) => ({
    bot: bots[(seed + i) % bots.length],
    color: others[(seed + i) % others.length],
  }));
  return { seed, heroBot, heroColor, heroHat, crew };
}

function drawArchitecturalSkyline(cv, t, pal, FL = 148, blueprint = false, opts = {}) {
  const W = 320;
  const seed = Number.isFinite(opts.seed) ? Math.abs(opts.seed) : 0;
  const skyMood = opts.skyMood || "dusk";
  cv.fill(pal.sky);

  // Subtle architectural blueprint grid on Cobalt, Paper, or Blueprint mood
  if (blueprint || skyMood === "blueprint") {
    const gridCol = pal.haze;
    for (let gx = 0; gx < W; gx += 16) cv.rect(gx, 0, 1, FL, gridCol);
    for (let gy = 0; gy < FL; gy += 16) cv.rect(0, gy, W, 1, gridCol);
  }

  // Unique sky celestials per user mood
  if (skyMood === "midnight" && !pal.isLight) {
    // Twinkling pixel starfield + crescent pixel moon
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 53 + seed * 13) % 300) + 10;
      const sy = ((i * 29 + seed * 7) % 58) + 6;
      cv.rect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, i % 3 === 0 ? "#E7A92C" : "#FAFAF8");
    }
    const mx = 266 - (seed % 40);
    cv.circle(mx, 24, 9, "#E7A92C");
    cv.circle(mx + 4, 21, 8, pal.sky);
  } else if (skyMood === "sunrise") {
    const sx = 160 + ((seed % 5) - 2) * 24;
    cv.circle(sx, 78, 22, "#E7A92C");
    cv.circle(sx, 78, 16, "#F7C558");
  }

  // Ordered Bayer 2x2 horizon haze band
  cv.ditherRect(0, 72, W, 44, pal.haze, 0.5);
  cv.ditherRect(0, 110, W, 38, pal.haze, 0.75);

  // Crisp sunlight / twilight diagonal beam on Gold & Paper
  if (pal.isLight) {
    cv.ditherPoly([[18, 0], [82, 0], [42, FL], [-16, FL]], pal.cloudHi, 0.25);
    cv.ditherPoly([[224, 0], [288, 0], [248, FL], [190, FL]], pal.cloudHi, 0.25);
  }

  // Drifting layered pixel clouds in upper sky
  const drift = Math.floor(t * 2.2) + (seed % 40);
  [
    [18, 22, 36],
    [122, 16, 46],
    [238, 24, 38],
  ].forEach(([bx, by, bw]) => {
    const cx = ((bx + drift) % (W + 56)) - 28;
    cv.rect(cx, by, bw, 5, pal.cloud);
    cv.rect(cx + 6, by - 3, bw - 12, 3, pal.cloud);
    cv.rect(cx + 8, by - 3, bw - 18, 1, pal.cloudHi);
  });

  // Back-plane distant skyline silhouettes (depth layer 1, seeded heights)
  [
    [12, 68, 26],
    [54, 58, 30],
    [102, 74, 24],
    [182, 66, 28],
    [244, 54, 34],
    [286, 70, 26],
  ].forEach(([bx, by, bw], idx) => {
    const dy = ((seed + idx * 17) % 15) - 7;
    cv.rect(bx, Math.max(38, by + dy), bw, FL - Math.max(38, by + dy), pal.farBack);
  });

  // Mid-plane skyline towers with crisp lit windows & rooftop beacons (depth layer 2)
  [
    [0, 62, 30, false],
    [28, 44, 36, true],
    [62, 72, 26, false],
    [86, 52, 32, false],
    [202, 56, 30, false],
    [230, 38, 38, true],
    [266, 54, 28, false],
    [292, 46, 30, false],
  ].forEach(([bx, by, bw, hasSpire], idx) => {
    cv.rect(bx, by, bw, FL - by, pal.far);
    cv.rect(bx, by, 2, FL - by, pal.farEdge);
    cv.rect(bx, by, bw, 2, pal.farEdge);
    // Rooftop antenna / blinking beacon
    if (hasSpire) {
      const sx = bx + Math.floor(bw / 2);
      cv.rect(sx, by - 10, 2, 10, pal.farEdge);
      const blink = Math.floor(t * 2 + idx) % 2 === 0;
      cv.rect(sx, by - 12, 2, 2, blink ? "#FF3707" : pal.winLit);
    }
    // Crisp window matrix
    for (let wy = by + 6; wy < FL - 14; wy += 7) {
      for (let wx = bx + 5; wx < bx + bw - 5; wx += 6) {
        const h = (wx * 17 + wy * 11 + idx * 5) % 9;
        const col = h === 0 ? pal.winLit : h === 4 ? pal.winAlt : pal.win;
        cv.rect(wx, wy, 3, 4, col);
      }
    }
  });

  // On Gold mood, add a crisp dark architectural command bay backdrop behind the center commander
  // so the Orange Commander and his Gold Crown pop with razor-sharp contrast!
  if (pal.sky === "#E7A92C") {
    cv.rect(112, 42, 96, FL - 42, "#1B1B18");
    cv.strokeRect(112, 42, 96, FL - 42, "#0E0E0C");
    for (let gx = 124; gx < 204; gx += 16) cv.rect(gx, 44, 1, FL - 46, "#262621");
    for (let gy = 54; gy < FL - 6; gy += 16) cv.rect(114, gy, 92, 1, "#262621");
    cv.rect(116, 46, 88, 3, "#FF3707");
  }

  // Overhead architectural studio steel gantry truss spanning top-mid
  const gy = 30;
  cv.rect(68, gy, 184, 3, pal.gantry);
  cv.rect(68, gy + 1, 184, 1, pal.gantryHi);
  for (let gx = 74; gx < 248; gx += 16) {
    cv.line(gx, gy + 3, gx + 8, gy + 9, pal.gantry, 1);
    cv.line(gx + 16, gy + 3, gx + 8, gy + 9, pal.gantry, 1);
  }
  cv.rect(68, gy + 9, 184, 2, pal.gantry);
  // Gantry hanger cables down to console wings
  cv.rect(86, gy + 11, 2, 34, pal.gantry);
  cv.rect(232, gy + 11, 2, 38, pal.gantry);
  // Subtle status LEDs along gantry
  [92, 126, 160, 194, 228].forEach((lx, i) => {
    const active = Math.floor(t * 3 + i) % 3 === 0;
    cv.rect(lx, gy + 1, 3, 2, active ? "#FF3707" : "#E7A92C");
  });

  // Grounded architectural terrace floor (exact CXO podcast pipeline grammar)
  cv.rect(0, FL, W, 180 - FL, pal.floor);
  cv.rect(0, FL, W, 2, pal.floorTrim);
  cv.ditherRect(0, FL + 18, W, 14, pal.floorDeep, 0.5);
  for (let fx = 16; fx < W; fx += 28) {
    cv.rect(fx, FL + 2, 1, 30, pal.floorJoint);
  }
}

function drawMissionControlDiorama(cv, t, FL, C, pal, opts = {}) {
  const PX = window.PX;
  const cx = 160;

  // Wide elevated CXO Orange Command Bridge Deck
  cv.rect(48, FL - 6, 224, 6, pal.bridge);
  cv.rect(48, FL - 6, 224, 1, pal.bridgeHi);
  cv.rect(48, FL, 224, 2, C.ink0);
  // Deck support pillars
  [58, 126, 194, 260].forEach((px) => {
    cv.rect(px, FL, 6, 8, C.ink0);
    cv.rect(px + 1, FL, 4, 6, C.ink3);
  });

  // ---- LEFT WING: Token Vault & Gold Meter Tower ----
  const mx = 66, my = FL - 70;
  cv.rect(mx + 3, my + 3, 52, 64, C.ink0);
  cv.rect(mx, my, 52, 64, pal.rackBody);
  cv.strokeRect(mx, my, 52, 64, pal.rackRim);
  // Top glowing marquee header
  cv.rect(mx + 4, my + 4, 44, 11, C.org);
  cv.rect(mx + 4, my + 4, 44, 1, C.orgH);
  const tokLbl = String(opts.tokensLabel || "AI 26").toUpperCase().slice(0, 6);
  const tw146 = PX.textW(tokLbl, 1);
  PX.drawPixText(cv, tokLbl, mx + Math.round((52 - tw146) / 2), my + 7, C.paper, 1);

  // Glass token chamber with animated surging gold/orange bars
  cv.rect(mx + 6, my + 18, 40, 38, C.ink0);
  cv.strokeRect(mx + 6, my + 18, 40, 38, C.ink5);
  const bars = Math.round(Math.sin(t * 4) > -0.2 ? 8 : 7);
  for (let i = 0; i < bars; i++) {
    const ly = my + 54 - (i + 1) * 4;
    const isPeak = i >= 6;
    cv.rect(mx + 8, ly, 36, 3, isPeak ? C.org : C.gld);
    cv.rect(mx + 8, ly, 36, 1, isPeak ? C.orgH : C.gldH);
  }
  // Tiny indicator dots below chamber
  for (let d = 0; d < 4; d++) {
    cv.rect(mx + 8 + d * 10, my + 58, 4, 3, d < 3 ? C.grnH : C.org);
  }

  // Coins surging/bobbing out of the overflowing vault
  const b1 = Math.round(Math.sin(t * 3.8) * 3);
  const b2 = Math.round(Math.cos(t * 4.4) * 2);
  PX.drawCoin(cv, mx + 14, my - 9 + b1, t * 0.7);
  PX.drawCoin(cv, mx + 40, my - 13 + b2, t * 0.7 + 0.35);

  // ---- RIGHT WING: Multi-Monitor AI Fleet Server Rack & Telemetry Wall ----
  const rx = 200, ry = FL - 66;
  cv.rect(rx + 3, ry + 3, 56, 60, C.ink0);
  cv.rect(rx, ry, 56, 60, pal.rackBody);
  cv.strokeRect(rx, ry, 56, 60, pal.rackRim);

  // Monitor 1: Live Terminal Code Stream
  cv.rect(rx + 5, ry + 5, 46, 20, C.ink0);
  cv.strokeRect(rx + 5, ry + 5, 46, 20, C.ink5);
  cv.rect(rx + 8, ry + 8, 12, 2, C.org);
  cv.rect(rx + 23, ry + 8, 18, 2, C.gld);
  cv.rect(rx + 8, ry + 13, 28, 2, C.grnH);
  const cursorW = 14 + (Math.floor(t * 5) % 14);
  cv.rect(rx + 8, ry + 18, cursorW, 2, C.paper);
  cv.rect(rx + 8 + cursorW + 2, ry + 18, 3, 2, C.org);

  // Monitor 2: Cobalt Fleet Swarm Radar
  cv.rect(rx + 5, ry + 29, 46, 20, C.bluD);
  cv.strokeRect(rx + 5, ry + 29, 46, 20, C.lbl);
  // Subtle radar crosshair
  cv.rect(rx + 27, ry + 30, 1, 18, C.blu);
  cv.rect(rx + 6, ry + 39, 44, 1, C.blu);
  // Active agent blips
  cv.rect(rx + 10, ry + 33, 4, 4, C.gld);
  cv.rect(rx + 20, ry + 41, 4, 4, C.pnk);
  cv.rect(rx + 32, ry + 32, 4, 4, C.org);
  cv.rect(rx + 41, ry + 40, 4, 4, C.grnH);

  // Rack server bay LEDs along bottom
  for (let s = 0; s < 5; s++) {
    const on = (Math.floor(t * 4) + s) % 2 === 0;
    cv.rect(rx + 7 + s * 9, ry + 53, 5, 3, on ? C.grnH : C.ink4);
  }

  // Data cable conduits linking both towers to center command podium
  cv.rect(mx + 52, FL - 18, 16, 3, C.ink0);
  cv.rect(mx + 52, FL - 17, 16, 1, C.gld);
  cv.rect(cx + 26, FL - 18, 14, 3, C.ink0);
  cv.rect(cx + 26, FL - 17, 14, 1, C.lbl);

  // ---- SOLID GROUNDED COIN STACKS & SHIPPED PR CARDS ON TERRACE FLANKS ----
  PX.drawCoinStack(cv, 32, FL, 7, 26, 4);
  PX.drawCoinStack(cv, 50, FL - 6, 4, 18, 4);
  PX.drawCoinStack(cv, 286, FL, 6, 26, 4);
  // Shipped PR card stack on far right terrace
  PX.drawPRCard(cv, 260, FL - 22, 22, 14);
  PX.drawPRCard(cv, 265, FL - 28, 22, 14);

  // ---- HERO CENTRAL COMMAND PODIUM ----
  cv.rect(cx - 28, FL - 17, 56, 11, pal.podiumBody);
  cv.strokeRect(cx - 28, FL - 17, 56, 11, pal.podiumRim);
  cv.rect(cx - 24, FL - 14, 48, 3, pal.podiumBar);
  // Tiny console control lights on podium front
  cv.rect(cx - 20, FL - 9, 4, 2, C.org);
  cv.rect(cx - 12, FL - 9, 4, 2, C.grnH);
  cv.rect(cx + 8, FL - 9, 4, 2, C.lbl);
  cv.rect(cx + 16, FL - 9, 4, 2, C.gld);
}

export function renderFleetScene(canvasEl, t = 0, variant = "command", opts = {}) {
  const PX = window.PX;
  if (!PX || !canvasEl) return;
  const cv = new PX.PxCanvas(canvasEl);
  const C = PX.C;
  const FL = 148;

  const cast = resolveCast(opts);

  if (variant === "parade") {
    // Sunlit 16-bit CXO Studio Victory Parade
    PX.drawOfficeBg(cv, t, Math.sin(t * 1.4) * 3);

    // Architectural celebration banner rail hanging cleanly under lamps
    const banner = String(opts.yearLabel || "2026 SHIPPED").toUpperCase().slice(0, 14);
    cv.rect(86, 42, 148, 16, C.ink);
    cv.strokeRect(86, 42, 148, 16, C.org);
    const tw = PX.textW(banner, 1);
    PX.drawPixText(cv, banner, 160 - Math.round(tw / 2), 48, C.paper, 1);

    // Clean solid ink floor with bold orange trim (strict CXO clearance!)
    cv.rect(0, FL, 320, 32, C.ink);
    cv.rect(0, FL, 320, 2, C.org);
    for (let fx = 20; fx < 320; fx += 32) {
      cv.rect(fx, FL + 2, 1, 30, C.ink2);
    }

    // Grounded coin stacks & shipped PR cards flanking the parade
    PX.drawCoinStack(cv, 28, FL, 6, 26, 4);
    PX.drawCoinStack(cv, 290, FL, 7, 26, 4);
    PX.drawPRCard(cv, 44, FL - 18, 22, 14);
    PX.drawSkillCard(cv, 254, FL - 24, 18, 22);

    // Central raised trophy step for the user's unique Hero Mascot
    cv.rect(142, FL - 10, 44, 10, C.ink2);
    cv.strokeRect(142, FL - 10, 44, 10, C.paper);
    cv.rect(146, FL - 7, 36, 3, C.gld);

    const j1 = Math.max(0, Math.round(Math.sin(t * 4.6) * 6));
    const j2 = Math.max(0, Math.round(Math.sin(t * 4.6 + 1.3) * 6));
    const j3 = Math.max(0, Math.round(Math.sin(t * 4.6 + 2.6) * 5));

    PX.drawBot(cv, cast.crew[0].bot, j2 > 2 ? "jump" : "cheer", cast.crew[0].color, 82, FL - j2, { scale: 3 });
    PX.drawBot(cv, cast.crew[1].bot, j3 > 2 ? "jump" : "cheer", cast.crew[1].color, 120, FL - j3, { scale: 3 });
    PX.drawBot(cv, cast.heroBot, j1 > 2 ? "jump" : "cheer", cast.heroColor, 164, FL - 10 - j1, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[2].bot, j2 > 2 ? "jump" : "cheer", cast.crew[2].color, 208, FL - j2, { scale: 3 });
    PX.drawBot(cv, cast.crew[3].bot, j3 > 2 ? "jump" : "cheer", cast.crew[3].color, 242, FL - j3, { scale: 2 });

    // Crisp 1px motion ticks under jumping bots
    if (j1 > 2) {
      [[152, FL - 13, 3], [164, FL - 12, 3], [176, FL - 13, 3]].forEach(([x, y, h]) => cv.rect(x, y, 1, h, C.ink));
    }
    if (j2 > 3) {
      [[74, FL - 4, 3], [82, FL - 3, 3], [90, FL - 4, 3]].forEach(([x, y, h]) => cv.rect(x, y, 1, h, C.ink));
    }

    const sp = (t * 0.9) % 1;
    if (sp < 0.24) {
      PX.drawBurst(cv, 164, FL - 58, sp, 18);
    }

    cv.commit();
    return;
  }

  const pal = SCENE_PALETTES[variant] || SCENE_PALETTES.command;
  const useBlueprint = variant === "poster-indigo" || variant === "poster-paper";

  drawArchitecturalSkyline(cv, t, pal, FL, useBlueprint, opts);
  drawMissionControlDiorama(cv, t, FL, C, pal, opts);

  const hop = Math.max(0, Math.round(Math.sin(t * 4.2) * 5));
  const cmdHop = Math.max(0, Math.round(Math.sin(t * 3.4) * 3));
  const cmdPose = Math.sin(t * 1.8) > 0.5 ? "cheer" : Math.sin(t * 4.4) > 0.9 ? "blink" : "talk";

  PX.drawBot(cv, cast.crew[0].bot, hop > 2 ? "jump" : "cheer", cast.crew[0].color, 92, FL - 70 - (hop > 2 ? 4 : 0), { scale: 2 });
  PX.drawBot(cv, cast.crew[1].bot, Math.floor(t * 3.5) % 2 ? "idle" : "up", cast.crew[1].color, 228, FL - 66, { scale: 2 });
  PX.drawBot(cv, cast.crew[2].bot, Math.floor(t * 5) % 2 ? "type0" : "type1", cast.crew[2].color, 268, FL - 6, { scale: 2 });
  PX.drawBot(cv, cast.crew[3].bot, Math.floor(t * 2.5) % 2 ? "idle" : "cheer", cast.crew[3].color, 54, FL - 6, { scale: 2 });

  // HERO: User's unique flat CXO mascot standing tall on central podium
  PX.drawBot(cv, cast.heroBot, cmdPose, cast.heroColor, 160, FL - 17 - cmdHop, { scale: 5, hat: cast.heroHat });

  // Crisp 1px motion ticks under hero commander & hopping rocket bot
  if (cmdHop > 1) {
    [[142, FL - 20, 3], [160, FL - 19, 3], [178, FL - 20, 3]].forEach(([x, y, h]) => cv.rect(x, y, 1, h, pal.tick));
  }
  if (hop > 2) {
    [[86, FL - 73, 3], [98, FL - 73, 3]].forEach(([x, y, h]) => cv.rect(x, y, 1, h, pal.tick));
  }

  cv.commit();
}

// =========================================================================
// MODULAR 16-BIT SPOT VIGNETTES FOR INDIVIDUAL SHAREABLE SLIDE PNGs
// Native 320x180 pixel art cropped or framed with exact integer nearest-neighbor scaling
// =========================================================================
export function renderSlideVignette(canvasEl, kind = "compute", themeKey = "ink", opts = {}) {
  const PX = window.PX;
  if (!PX || !canvasEl) return;
  const cv = new PX.PxCanvas(canvasEl);
  const C = PX.C;
  const t = 1.25;

  const isPaper = themeKey === "paper";
  const isGold = themeKey === "gold";
  const isIndigo = themeKey === "indigo";
  // Coins vault always uses dramatic dark Ink interior so gold coin stacks & 11.6X meter pop!
  const forceDarkVault = kind === "coins" || kind === "spicy";
  const bgMode = forceDarkVault ? "dark" : isPaper ? "paper" : isIndigo ? "blue" : "dark";
  const FL = 148;

  if (isGold && !forceDarkVault) {
    cv.fill(C.gld);
    for (let gx = 0; gx < 320; gx += 16) cv.rect(gx, 0, 1, FL, "#DDA022");
    for (let gy = 0; gy < FL; gy += 16) cv.rect(0, gy, 320, 1, "#DDA022");
  } else {
    PX.drawBlueprintBg(cv, bgMode);
  }

  // Grounded studio floor strip
  const floorBg = !forceDarkVault && isIndigo ? C.bluD : C.ink;
  const floorTrim = !forceDarkVault && (isPaper || isGold) ? C.ink : C.paper;
  cv.rect(0, FL, 320, 32, floorBg);
  cv.rect(0, FL, 320, 2, floorTrim);
  for (let fx = 20; fx < 320; fx += 28) cv.rect(fx, FL + 2, 1, 30, isIndigo ? C.bluS : C.ink2);

  const cast = resolveCast(opts);

  if (kind === "coins") {
    // Overflowing API Market Value Vault + 11.6X Meter + Cheering Bots
    PX.drawCoinStack(cv, 44, FL, 9, 34, 5);
    PX.drawCoinStack(cv, 84, FL, 13, 34, 5);
    PX.drawCoinStack(cv, 240, FL, 11, 34, 5);
    PX.drawCoinStack(cv, 280, FL, 7, 34, 5);

    // Central Coin Meter Tower
    const mx = 128, my = FL - 92;
    cv.rect(mx + 4, my + 4, 64, 92, C.ink0);
    cv.rect(mx, my, 64, 92, C.ink2);
    cv.strokeRect(mx, my, 64, 92, isPaper || isGold ? C.ink : C.paper);
    cv.rect(mx + 5, my + 5, 54, 15, C.org);
    const roiLbl = String(opts.roiLabel || "ROI MAX").toUpperCase().slice(0, 8);
    const tw = PX.textW(roiLbl, 1);
    PX.drawPixText(cv, roiLbl, mx + Math.round((64 - tw) / 2), my + 10, C.paper, 1);

    cv.rect(mx + 8, my + 26, 48, 56, C.ink0);
    cv.strokeRect(mx + 8, my + 26, 48, 56, C.ink5);
    for (let i = 0; i < 10; i++) {
      const ly = my + 78 - (i + 1) * 5;
      cv.rect(mx + 11, ly, 42, 4, i >= 8 ? C.org : C.gld);
      cv.rect(mx + 11, ly, 42, 1, i >= 8 ? C.orgH : C.gldH);
    }

    // Spinning coins flying out the top
    [[138, my - 14, 0.0], [160, my - 24, 0.15], [182, my - 12, 0.3], [116, my - 6, 0.5]].forEach(([x, y, s]) => {
      PX.drawCoin(cv, x, y, s);
    });

    // User's unique bots celebrating
    PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 84, FL - 65, { scale: 3, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[0].bot, "jump", cast.crew[0].color, 240, FL - 61, { scale: 3 });
    PX.drawBot(cv, cast.crew[1].bot, "cheer", cast.crew[1].color, 160, my, { scale: 2 });
  } else if (kind === "compute") {
    // Datacenter rack + spinning gears + steam + token display
    PX.drawGear(cv, 72, 74, 20, C.ink4, C.ink6, C.ink1, 0.4);
    PX.drawGear(cv, 102, 54, 13, C.gld, C.gldH, C.gldS, 1.1);
    PX.drawSteam(cv, 182, 46, t, isPaper ? C.pap4 : C.ink5);
    PX.drawSteam(cv, 208, 42, t + 0.4, isPaper ? C.pap4 : C.ink5);

    // Tall compute tower
    const tx = 132, ty = FL - 94;
    cv.rect(tx + 4, ty + 4, 92, 94, C.ink0);
    cv.rect(tx, ty, 92, 94, C.ink2);
    cv.strokeRect(tx, ty, 92, 94, C.paper);
    cv.rect(tx + 6, ty + 6, 80, 20, C.org);
    const tokLbl = String(opts.tokensLabel || "COMPUTE").toUpperCase().slice(0, 6);
    const tw = PX.textW(tokLbl, 2);
    PX.drawPixText(cv, tokLbl, tx + Math.round((92 - tw) / 2), ty + 11, C.paper, 2);

    // Blade rows with glowing status bars
    for (let r = 0; r < 5; r++) {
      const by = ty + 32 + r * 11;
      cv.rect(tx + 8, by, 76, 8, C.ink0);
      cv.rect(tx + 10, by + 2, 18 + (r * 11) % 44, 4, r % 2 === 0 ? C.gld : C.grnH);
      cv.rect(tx + 76, by + 2, 5, 4, r === 0 ? C.org : C.lbl);
    }

    PX.drawBot(cv, cast.heroBot, "type0", cast.heroColor, 72, FL, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[0].bot, "cheer", cast.crew[0].color, 262, FL, { scale: 3 });
    PX.drawBot(cv, cast.crew[1].bot, "up", cast.crew[1].color, 292, FL, { scale: 2 });
  } else if (kind === "wildest") {
    const wScene = opts.wildestScene || "rocket-launch";
    const peakLbl = String(opts.wildestLabel || "PEAK DAY").toUpperCase().slice(0, 8);
    if (wScene === "lambo") {
      // Optional opt-in Supercar + Disk 99% scene
      const dx = 36, dy = FL - 64;
      cv.rect(dx + 3, dy + 3, 58, 64, C.ink0);
      cv.rect(dx, dy, 58, 64, C.ink2);
      cv.strokeRect(dx, dy, 58, 64, C.ink0);
      cv.rect(dx + 4, dy + 4, 50, 12, C.org);
      const tw = PX.textW("DISK 99%", 1);
      PX.drawPixText(cv, "DISK 99%", dx + Math.round((58 - tw) / 2), dy + 8, C.paper, 1);
      cv.rect(dx + 8, dy + 22, 42, 34, C.ink0);
      for (let i = 0; i < 6; i++) cv.rect(dx + 10, dy + 24 + i * 5, 38, 3, i < 5 ? C.org : C.gld);
      PX.drawSteam(cv, dx + 28, dy - 4, t, C.ink4);
      PX.drawEmote(cv, "!", dx + 29, dy - 22);

      const cx = 148, cy = FL - 26;
      [[106, cy + 6, 30], [114, cy + 12, 24], [102, cy + 18, 34]].forEach(([sx, sy, sw]) => {
        cv.rect(sx, sy, sw, 2, isGold || isPaper ? C.ink : C.paper);
      });
      cv.rect(cx + 8, cy + 8, 86, 12, C.org);
      cv.rect(cx + 22, cy, 44, 9, C.org);
      cv.rect(cx + 26, cy + 2, 24, 6, C.ink0);
      cv.rect(cx + 28, cy + 3, 8, 2, C.lblH);
      cv.rect(cx + 8, cy + 8, 86, 2, C.orgH);
      cv.rect(cx + 4, cy - 4, 14, 3, C.ink);
      cv.rect(cx + 8, cy - 1, 3, 9, C.ink);
      cv.rect(cx + 86, cy + 10, 8, 4, C.gldH);
      cv.rect(cx + 20, cy + 15, 62, 2, C.ink);
      cv.circle(cx + 26, cy + 21, 7, C.ink0);
      cv.circle(cx + 26, cy + 21, 3, C.pap3);
      cv.circle(cx + 76, cy + 21, 7, C.ink0);
      cv.circle(cx + 76, cy + 21, 3, C.pap3);
      PX.drawBot(cv, cast.crew[0].bot, "cheer", cast.crew[0].color, 278, FL, { scale: 3 });
      PX.drawBot(cv, cast.crew[1].bot, "wow", cast.crew[1].color, 114, FL, { scale: 2 });
    } else if (wScene === "overdrive-rack") {
      // Overclocked Turbo Server Stack firing lightning sparks & peaking meters
      const rx = 114, ry = FL - 92;
      cv.rect(rx + 4, ry + 4, 92, 92, C.ink0);
      cv.rect(rx, ry, 92, 92, C.ink2);
      cv.strokeRect(rx, ry, 92, 92, C.org);
      cv.rect(rx + 6, ry + 6, 80, 18, C.org);
      const tw = PX.textW(peakLbl, 2);
      PX.drawPixText(cv, peakLbl, rx + Math.round((92 - tw) / 2), ry + 10, C.paper, 2);
      for (let i = 0; i < 6; i++) {
        const by = ry + 30 + i * 10;
        cv.rect(rx + 8, by, 76, 6, C.ink0);
        cv.rect(rx + 10, by + 1, 66 - (i % 2) * 14, 4, i < 2 ? C.org : C.gld);
      }
      // Crisp pixel lightning bolts on both flanks
      [[94, ry + 26, 76, ry + 14], [96, ry + 46, 74, ry + 52], [226, ry + 26, 244, ry + 14], [224, ry + 46, 246, ry + 52]].forEach(([x0, y0, x1, y1]) => {
        cv.line(x0, y0, x1, y1, C.org, 2);
      });
      PX.drawEmote(cv, "!", 160, ry - 18);
      PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 60, FL, { scale: 4, hat: cast.heroHat });
      PX.drawBot(cv, cast.crew[0].bot, "jump", cast.crew[0].color, 260, FL - 4, { scale: 3 });
    } else if (wScene === "ship-sprint") {
      // High-speed 16-bit Freight Rocket Train carrying shipped PR crates!
      const tx = 76, ty = FL - 38;
      [[34, ty + 10, 34], [24, ty + 20, 44], [40, ty + 30, 28]].forEach(([sx, sy, sw]) => {
        cv.rect(sx, sy, sw, 2, isGold || isPaper ? C.ink : C.paper);
      });
      // Locomotive body
      cv.rect(tx + 4, ty + 4, 152, 30, C.ink0);
      cv.rect(tx, ty, 152, 30, C.ink2);
      cv.strokeRect(tx, ty, 152, 30, C.org);
      cv.rect(tx + 122, ty + 4, 24, 14, C.org);
      cv.rect(tx + 128, ty + 7, 12, 8, C.lblH);
      cv.rect(tx + 8, ty + 6, 106, 16, C.org);
      const tw = PX.textW(peakLbl, 2);
      PX.drawPixText(cv, peakLbl, tx + 8 + Math.round((106 - tw) / 2), ty + 9, C.paper, 2);
      // Stacked PR crates atop the train
      PX.drawPRCard(cv, tx + 16, ty - 16, 28, 16);
      PX.drawPRCard(cv, tx + 52, ty - 16, 28, 16);
      PX.drawPRCard(cv, tx + 88, ty - 16, 28, 16);
      [tx + 24, tx + 64, tx + 104, tx + 136].forEach((wx) => {
        cv.circle(wx, FL - 6, 6, C.ink0);
        cv.circle(wx, FL - 6, 2, C.gld);
      });
      PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 268, FL, { scale: 4, hat: cast.heroHat });
      PX.drawBot(cv, cast.crew[0].bot, "jump", cast.crew[0].color, 134, ty - 16, { scale: 2 });
    } else if (wScene === "orbital-beacon") {
      // Giant Pixel Dish & Signal Tower beaming peak-day telemetry into orbit
      const bx = 132, by = FL - 82;
      cv.rect(bx + 20, by + 26, 16, 56, C.ink2);
      cv.strokeRect(bx + 20, by + 26, 16, 56, C.ink0);
      // Telemetry badge at base
      cv.rect(bx - 4, FL - 24, 64, 24, C.ink2);
      cv.strokeRect(bx - 4, FL - 24, 64, 24, C.org);
      const tw = PX.textW(peakLbl, 1);
      PX.drawPixText(cv, peakLbl, bx - 4 + Math.round((64 - tw) / 2), FL - 15, C.paper, 1);
      // Glowing dish + signal arcs
      cv.rect(bx + 8, by + 12, 40, 14, C.org);
      cv.rect(bx + 14, by + 6, 28, 6, C.gld);
      cv.rect(bx + 26, by - 4, 4, 12, C.paper);
      [18, 30, 42].forEach((r, i) => {
        cv.strokeRect(bx + 28 - r, by - 6 - Math.round(r * 0.4), r * 2, 4, i % 2 === 0 ? C.org : C.gld);
      });
      PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 68, FL, { scale: 4, hat: cast.heroHat });
      PX.drawBot(cv, cast.crew[0].bot, "up", cast.crew[0].color, 250, FL, { scale: 3 });
      PX.drawBot(cv, cast.crew[1].bot, "jump", cast.crew[1].color, 284, FL - 6, { scale: 2 });
    } else {
      // Default "rocket-launch": Giant 16-bit Rocket blasting off a Launchpad with Peak Telemetry Board!
      const lx = 44, ly = FL - 66;
      cv.rect(lx + 3, ly + 3, 70, 66, C.ink0);
      cv.rect(lx, ly, 70, 66, C.ink2);
      cv.strokeRect(lx, ly, 70, 66, C.ink0);
      cv.rect(lx + 5, ly + 5, 60, 14, C.org);
      const tw = PX.textW(peakLbl, 1);
      PX.drawPixText(cv, peakLbl, lx + Math.round((70 - tw) / 2), ly + 10, C.paper, 1);
      for (let i = 0; i < 6; i++) cv.rect(lx + 8, ly + 25 + i * 6, 54 - (i % 2) * 12, 4, i < 2 ? C.org : C.gld);

      // Giant Rocket Ship lifting off center-right
      const rx = 186, ry = 34;
      cv.rect(rx - 14, ry + 20, 28, 46, C.paper);
      cv.strokeRect(rx - 14, ry + 20, 28, 46, C.ink0);
      cv.rect(rx - 10, ry + 10, 20, 10, C.org);
      cv.rect(rx - 5, ry + 2, 10, 8, C.org);
      cv.rect(rx - 6, ry + 32, 12, 12, C.blu);
      cv.rect(rx - 4, ry + 34, 4, 4, C.lblH);
      // Fins
      cv.rect(rx - 22, ry + 50, 8, 16, C.org);
      cv.rect(rx + 14, ry + 50, 8, 16, C.org);
      // Thruster flame plume
      cv.rect(rx - 10, ry + 66, 20, 16, C.org);
      cv.rect(rx - 6, ry + 70, 12, 22, C.gld);
      cv.rect(rx - 3, ry + 78, 6, 22, C.paper);
      PX.drawSteam(cv, rx - 18, FL - 8, t, C.pap3);
      PX.drawSteam(cv, rx + 18, FL - 8, t + 0.3, C.pap3);

      PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 268, FL, { scale: 4, hat: cast.heroHat });
      PX.drawBot(cv, cast.crew[0].bot, "wow", cast.crew[0].color, 132, FL, { scale: 2 });
    }
  } else if (kind === "delegation") {
    PX.drawPipelineStations(cv, t, -1, !isPaper && !isGold, [60, 126, 192, 258], ["issue", "term", "eye", "rocket"]);
    cv.rect(120, 62, 80, 6, C.org);
    cv.rect(120, 68, 80, 2, C.ink0);
    PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 160, 62, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[0].bot, "walk0", cast.crew[0].color, 60, 128, { scale: 2 });
    PX.drawBot(cv, cast.crew[1].bot, "up", cast.crew[1].color, 126, 128, { scale: 2 });
    PX.drawBot(cv, cast.crew[2].bot, "type0", cast.crew[2].color, 192, 128, { scale: 2 });
    PX.drawBot(cv, cast.crew[3].bot, "cheer", cast.crew[3].color, 258, 128, { scale: 2 });
  } else if (kind === "spicy") {
    const bx = 110, by = FL - 54;
    cv.rect(bx + 3, by + 3, 100, 54, C.ink0);
    cv.rect(bx, by, 100, 54, C.ink2);
    cv.strokeRect(bx, by, 100, 54, C.org);
    cv.rect(bx + 6, by + 6, 88, 16, C.org);
    const tw = PX.textW("NO SLOP", 2);
    PX.drawPixText(cv, "NO SLOP", bx + Math.round((100 - tw) / 2), by + 9, C.paper, 2);
    cv.rect(bx + 10, by + 27, 80, 20, C.ink0);
    [10, 22, 34, 46, 58, 70].forEach((ox, idx) => {
      const bh = 6 + ((idx * 5) % 10);
      cv.rect(bx + 14 + ox - 8, by + 44 - bh, 6, bh, idx % 2 === 0 ? C.org : C.gld);
    });
    [[96, by + 12, 84, by + 6], [96, by + 24, 82, by + 24], [224, by + 12, 236, by + 6], [224, by + 24, 238, by + 24]].forEach(([x0, y0, x1, y1]) => {
      cv.line(x0, y0, x1, y1, C.org, 2);
    });
    PX.drawEmote(cv, "!", 160, by - 16);
    PX.drawBot(cv, cast.heroBot, "wrenchUp", cast.heroColor, 66, FL, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[0].bot, "wow", cast.crew[0].color, 254, FL - 8, { scale: 3 });
    [[246, FL - 4, 4], [254, FL - 3, 3], [262, FL - 4, 4]].forEach(([x, y, h]) => cv.rect(x, y, 1, h, C.paper));
  } else if (kind === "joy") {
    cv.line(160, 0, 160, 38, C.paper, 2);
    PX.drawLightbulb(cv, 160, 48, true);
    PX.drawCheckShield(cv, 72, 72, true);
    PX.drawCheckShield(cv, 248, 72, true);
    PX.drawBot(cv, cast.crew[0].bot, "jump", cast.crew[0].color, 112, FL - 6, { scale: 3 });
    PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 160, FL, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[1].bot, "jump", cast.crew[1].color, 208, FL - 6, { scale: 3 });
    PX.drawBurst(cv, 160, 48, 0.1, 22);
  } else if (kind === "skills") {
    cv.rect(36, 86, 248, 4, isPaper ? C.ink : C.paper);
    [52, 92, 132, 172, 212, 252].forEach((sx, i) => {
      PX.drawSkillCard(cv, sx, 56 - (i % 2) * 8, 22, 26);
    });
    PX.drawBot(cv, cast.crew[0].bot, "up", cast.crew[0].color, 92, FL, { scale: 3 });
    PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 160, FL, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[1].bot, "cheer", cast.crew[1].color, 228, FL, { scale: 3 });
  } else {
    PX.drawCheckShield(cv, 160, 46, true);
    for (let i = 0; i < 4; i++) {
      PX.drawPRCard(cv, 46 + i * 58, 78 + (i % 2) * 8, 42, 26);
    }
    PX.drawBot(cv, cast.heroBot, "cheer", cast.heroColor, 112, FL, { scale: 4, hat: cast.heroHat });
    PX.drawBot(cv, cast.crew[0].bot, "jump", cast.crew[0].color, 174, FL - 6, { scale: 3 });
    PX.drawBot(cv, cast.crew[1].bot, "cheer", cast.crew[1].color, 226, FL, { scale: 3 });
  }

  cv.commit();
}

let activeWipeId = 0;

export function playPixelTransition(wipeCanvas, style = "checker", colorHex = "#1B1B18") {
  const PX = window.PX;
  if (!PX || !wipeCanvas) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const myId = ++activeWipeId;
  const cv = new PX.PxCanvas(wipeCanvas);
  wipeCanvas.style.opacity = "1";
  const start = performance.now();
  const dur = 260;

  const r = parseInt(colorHex.slice(1, 3), 16);
  const g = parseInt(colorHex.slice(3, 5), 16);
  const b = parseInt(colorHex.slice(5, 7), 16);

  function fillBlock(buf, x0, y0, w, h) {
    const cx0 = Math.max(0, x0 | 0), cy0 = Math.max(0, y0 | 0);
    const cx1 = Math.min(PX.W, (x0 + w) | 0), cy1 = Math.min(PX.H, (y0 + h) | 0);
    for (let y = cy0; y < cy1; y++) {
      const row = y * PX.W;
      for (let x = cx0; x < cx1; x++) {
        const i = (row + x) * 4;
        buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 248;
      }
    }
  }

  function tick(now) {
    if (myId !== activeWipeId) return;
    const p = Math.min(1, (now - start) / dur);
    const inv = 1 - p;
    cv.img = cv.ctx.createImageData(PX.W, PX.H);
    const buf = cv.img.data;

    if (style === "blinds") {
      const band = 18;
      for (let by = 0; by < PX.H; by += band) {
        const bh = Math.ceil(band * inv);
        if (bh > 0) fillBlock(buf, 0, by, PX.W, bh);
      }
    } else if (style === "curtain") {
      const half = Math.ceil((PX.W / 2) * (1 - Math.pow(p, 1.4)));
      if (half > 0) {
        fillBlock(buf, 0, 0, half, PX.H);
        fillBlock(buf, PX.W - half, 0, half, PX.H);
        for (let py = 0; py < PX.H; py += 12) {
          const j = ((py / 12) & 1) ? 8 : 0;
          fillBlock(buf, half, py, j, 12);
          fillBlock(buf, PX.W - half - j, py, j, 12);
        }
      }
    } else if (style === "iris") {
      const tile = 10;
      const maxDist = PX.W / 2 + PX.H / 2;
      const radius = p * maxDist * 1.25;
      for (let ty = 0; ty < PX.H; ty += tile) {
        for (let tx = 0; tx < PX.W; tx += tile) {
          const dist = Math.abs(tx + tile / 2 - PX.W / 2) + Math.abs(ty + tile / 2 - PX.H / 2);
          if (dist > radius) fillBlock(buf, tx, ty, tile, tile);
        }
      }
    } else if (style === "columns") {
      const colW = 16;
      for (let cx = 0, idx = 0; cx < PX.W; cx += colW, idx++) {
        const stagger = ((idx * 7) % 11) * 0.035;
        const local = Math.max(0, Math.min(1, (p - stagger) / 0.65));
        const yStart = Math.floor(local * PX.H);
        if (yStart < PX.H) fillBlock(buf, cx, yStart, colW, PX.H - yStart);
      }
    } else {
      const tile = 16;
      for (let ty = 0; ty < PX.H; ty += tile) {
        for (let tx = 0; tx < PX.W; tx += tile) {
          const delay = (tx / PX.W) * 0.35 + (ty / PX.H) * 0.25;
          const local = Math.max(0, Math.min(1, (inv * 1.45 - delay) * 2.1));
          if (local <= 0.05) continue;
          const sz = Math.ceil(tile * local);
          const ox = Math.floor((tile - sz) / 2);
          fillBlock(buf, tx + ox, ty + ox, sz, sz);
        }
      }
    }

    cv.commit();
    if (p < 1) {
      requestAnimationFrame(tick);
    } else {
      wipeCanvas.style.opacity = "0";
    }
  }
  requestAnimationFrame(tick);
}

export function spawnEmojiEffect(containerEl, emojis = ["🔥", "👾"], mode = "float", count = 9) {
  if (!containerEl) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = `emoji-particle mode-${mode}`;
    el.textContent = emojis[i % emojis.length];
    el.style.fontSize = `${46 + Math.round(Math.random() * 28)}px`;
    el.style.animationDelay = `${(Math.random() * 0.36).toFixed(2)}s`;

    if (mode === "rain") {
      el.style.left = `${5 + Math.random() * 86}%`;
      el.style.top = `-72px`;
      el.style.animationDuration = `${(1.15 + Math.random() * 0.55).toFixed(2)}s`;
    } else if (mode === "zoom") {
      el.style.left = `-80px`;
      el.style.top = `${12 + Math.random() * 68}%`;
      el.style.animationDuration = `${(0.95 + Math.random() * 0.4).toFixed(2)}s`;
    } else if (mode === "burst") {
      el.style.left = `${10 + Math.random() * 76}%`;
      el.style.top = `${14 + Math.random() * 62}%`;
      el.style.animationDuration = `${(1.15 + Math.random() * 0.35).toFixed(2)}s`;
    } else {
      el.style.left = `${6 + Math.random() * 84}%`;
      el.style.bottom = `-56px`;
      el.style.animationDuration = `${(1.2 + Math.random() * 0.55).toFixed(2)}s`;
    }
    containerEl.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }
}
