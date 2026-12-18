// Slide copy & 16-bit scene profile helpers
// Custom jokes/headlines are authored freely by the AI agent in wrapped-2026.json under `copy`.
// When a `copy` field is omitted, falls back to clean, neutral, data-driven text (no canned jokes).

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function fmtTokShort(n, compact = false) {
  if (!n) return "0";
  if (n >= 1e9) return `${(n / 1e9).toFixed(compact && n >= 100e9 ? 0 : 1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 100e6 ? 0 : 1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
  return String(n);
}

export function getSlideCopy(d) {
  const h = d?.headline || {};
  const year = d?.meta?.year || 2026;
  const topCrew = (d?.codex?.subagent_top_spenders?.[0] || d?.codex?.subagent_cast?.[0] || {});
  const crewName = topCrew.name || "Your top subagent";
  const crewTok = fmtTokShort(topCrew.tokens || 0);
  const custom = d?.copy || {};

  return {
    compute_headline: custom.compute_headline || `${fmtTokShort(h.total_tokens || 0)} local tokens processed in ${year}.`,
    cost_headline: custom.cost_headline || `Estimated ${year} API market value.`,
    rhythm_headline: custom.rhythm_headline || `${h.active_days_pct || 0}% of ${year} spent building.`,
    eras_headline: custom.eras_headline || `How your ${year} tool stack evolved.`,
    effort_headline: custom.effort_headline || `Reasoning effort across your ${year} sessions.`,
    effort_punchline: custom.effort_punchline || `Token share by reasoning effort tier.`,
    delegation_headline: custom.delegation_headline || `${h.delegation_token_pct || 0}% of compute ran in background agents.`,
    crew_punchline: custom.crew_punchline || `${crewName} led your subagent roster with ${crewTok} tokens.`,
    workstreams_headline: custom.workstreams_headline || `Top projects in ${year}.`,
    linguistics_headline: custom.linguistics_headline || `Your ${year} prompting fingerprint.`,
  };
}

export function getSceneOpts(d) {
  const h = d?.headline || {};
  const v = d?.visuals || {};
  const seed = Number.isFinite(v.seed)
    ? v.seed
    : hashStr(`${d?.meta?.user || ""}|${d?.archetype?.title || ""}|${h.total_tokens || 0}|${h.git_commits || 0}`);
  const pick = (arr, salt = 0) => arr[(seed + salt * 11) % arr.length];

  const bots = ["terminal", "ai-brain", "rocket"];
  const colors = ["orange", "pink", "gold", "lightblue", "green"];
  const hats = ["crown", "hardhat", "wizard", "cap", "halo", "antennae", "lamp"];
  const moods = ["midnight", "sunrise", "dusk", "blueprint"];
  const wildestKinds = ["rocket-launch", "overdrive-rack", "ship-sprint", "orbital-beacon"];

  const peakTok = d?.wildest_day?.tokens_total || 0;
  const wildestLabel = peakTok > 0
    ? `${fmtTokShort(peakTok, true).toUpperCase()}`
    : `${d?.wildest_day?.git_commits || 0} CMT`;

  return {
    seed,
    heroBot: v.hero_bot || pick(bots, 1),
    heroColor: v.hero_color || pick(colors, 2),
    heroHat: v.hero_hat || pick(hats, 3),
    skyMood: v.sky_mood || pick(moods, 4),
    wildestScene: v.wildest_scene || pick(wildestKinds, 5),
    tokensLabel: fmtTokShort(h.total_tokens || 0, true).toUpperCase(),
    roiLabel: `${d?.market_cost?.roi_multiplier ?? 0}X ROI`,
    wildestLabel,
    yearLabel: `${d?.meta?.year || 2026} SHIPPED`,
  };
}
