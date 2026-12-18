// Keep the web deck and all canvas formats consistent with the actual inventory.
export function ecosystemLanes(data, privacy = false) {
  const seen = new Set();
  let privateCount = 0;
  return (data.ecosystem?.tool_stack || []).map((lane) => ({
    ...lane,
    tools: (lane.tools || []).flatMap((entry) => {
      const tool = typeof entry === "string" ? { name: entry } : entry || {};
      const name = String(tool.name || "").trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return [];
      seen.add(key);
      if (privacy && tool.private) {
        privateCount += 1;
        return [{ ...tool, name: tool.public_name || `Private integration ${privateCount}`, detail: "Configured integration" }];
      }
      return [{ ...tool, name }];
    }),
  })).filter((lane) => lane.tools.length);
}

export function ecosystemTools(data, privacy = false) {
  return ecosystemLanes(data, privacy).flatMap((lane) => lane.tools);
}
