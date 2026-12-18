// Dynamic user-seeded copy & 16-bit scene profile helpers
// Ensures every user gets fresh, varied jokes/headlines AND a unique 16-bit mascot/scene
// while honoring any custom copy or visuals written by the agent in wrapped-2026.json.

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
  const ling = d?.linguistics || {};
  const year = d?.meta?.year || 2026;
  const daysEl = d?.meta?.days_elapsed || 365;
  const daysOff = Math.max(0, daysEl - (h.active_days || 0));
  const topCrew = (d?.codex?.subagent_top_spenders?.[0] || d?.codex?.subagent_cast?.[0] || {});
  const crewName = topCrew.name || "Your lead agent";
  const crewTok = fmtTokShort(topCrew.tokens || 0);

  const seed = hashStr(`${d?.meta?.user || ""}|${d?.archetype?.title || ""}|${h.total_tokens || 0}|${h.git_commits || 0}`);
  const pick = (arr, salt = 0) => arr[(seed + salt * 7) % arr.length];
  const custom = d?.copy || {};

  return {
    compute_headline: custom.compute_headline || pick([
      "Your fans never once spun down.",
      "Laptop on life support since spring.",
      "Half a datacenter in a backpack.",
      "Certified thermal-throttling legend.",
      "Silicon pushed well past its warranty.",
      "That battery health number is classified.",
      "Your CPU earned a sabbatical.",
    ], 1),
    cost_headline: custom.cost_headline || pick([
      "Flat-rate pricing was a mistake (for them).",
      "You turned a subscription into a compute heist.",
      "Somewhere a billing alert just tripped.",
      "The best arbitrage trade of the year.",
      "Enterprise token burn. Indie invoice.",
      "You definitely voided the unit economics.",
    ], 2),
    rhythm_headline: custom.rhythm_headline || pick([
      daysOff <= 60 ? `Only ${daysOff} days off. Touch grass? Never heard of it.` : `${h.active_days_pct || 0}% of ${year} spent shipping.`,
      daysOff <= 60 ? `Only ${daysOff} quiet days all year.` : `Showed up ${h.active_days || 0} days in ${year}.`,
      "Consistent enough to set a cron job by.",
      `Your keyboard barely cooled down all ${year}.`,
    ], 3),
    eras_headline: custom.eras_headline || pick([
      "Zero nostalgia. Whatever ships wins.",
      "New model drops, old habit dies.",
      "Your tool stack never sat still.",
      "Built across distinct model eras.",
    ], 4),
    effort_headline: custom.effort_headline || pick([
      "You never asked a model to keep it brief.",
      "Max reasoning, zero chill.",
      "Fast mode collected dust all year.",
      "Deep thought on every single diff.",
    ], 5),
    effort_punchline: custom.effort_punchline || pick([
      "You paid for the whole context window, you’re using it.",
      "Even the one-line tweaks got a dissertation.",
      "No shortcuts, no shallow answers.",
      "Every button earned maximum thinking tokens.",
    ], 6),
    delegation_headline: custom.delegation_headline || pick([
      "Why code solo when you can dispatch a platoon?",
      "More background agents than human coworkers.",
      "You turned prompts into a staffed org chart.",
      "Delegation at industrial scale.",
      "Hands off the keyboard, fleet on the clock.",
    ], 7),
    crew_punchline: custom.crew_punchline || pick([
      `${crewName} carried ${crewTok} tokens and never asked for equity.`,
      `${crewName} clocked ${crewTok} tokens without a single coffee break.`,
      `Put ${crewName} on the cap table already (${crewTok} tokens).`,
      `${crewName} did the heavy lifting (${crewTok} tokens) while you shipped.`,
    ], 8),
    workstreams_headline: custom.workstreams_headline || pick([
      "Your real org chart.",
      "The repos that ate your year.",
      "Where the tokens actually went.",
      "What you obsessed over all year.",
    ], 9),
    linguistics_headline: custom.linguistics_headline || (
      (ling.please_pct || 0) >= 18
        ? pick(["Polite enough to survive the singularity.", "Manners intact, diffs merged."], 10)
        : pick(["Short prompts. Fast diffs. Zero fluff.", "Direct. Surgical. No filler.", "High standards, sharper prompts."], 10)
    ),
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
    roiLabel: `${d?.market_cost?.roi_multiplier || 1}X ROI`,
    wildestLabel,
    yearLabel: `${d?.meta?.year || 2026} SHIPPED`,
  };
}
