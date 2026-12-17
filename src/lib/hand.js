// A hand of cards grouped for display: one group per disease colour (in the
// order of the board), then the event cards; cards sorted by name in each.
// Colour groups say how close they are to a cure: have / need.

export const DISEASE_ORDER = ["Blue", "Yellow", "Black", "Red"];

export function groupHand(hand, cures = {}, need = 5) {
  const byName = (a, b) => a.name.localeCompare(b.name);
  const groups = [];
  for (const color of DISEASE_ORDER) {
    const cards = hand.filter((c) => c.type === "city" && c.color === color).sort(byName);
    if (!cards.length) continue;
    const cure = cures[color] ?? "none";
    groups.push({ key: color, color, cards, have: cards.length, need, cure });
  }
  const events = hand.filter((c) => c.type !== "city").sort(byName);
  if (events.length) groups.push({ key: "events", color: null, cards: events });
  return groups;
}
