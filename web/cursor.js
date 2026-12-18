// Older decks only have a local scored-commit count. Never add it to usage events.
export const cursorActivity = (month) => month.cursor_events ?? Math.min(month.cursor_commits || 0, 500);

export function cursorEras(eras, fmtTokens) {
  return [[0, 3, "Jan–Mar"], [3, 9, "Apr–Sep"], [9, 12, "Oct–Dec"]].map(([start, end, label]) => {
    const months = eras.slice(start, end);
    const tokens = months.reduce((sum, month) => sum + month.cursor_tokens, 0);
    const events = months.reduce((sum, month) => sum + month.cursor_events, 0);
    return { label, val: fmtTokens(tokens), note: `${events.toLocaleString("en-US")} Cursor events` };
  });
}
