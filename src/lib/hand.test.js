import { groupHand } from "./hand.js";

const city = (name, color) => ({ name, color, type: "city" });

test("grouped by colour in board order, events last, sorted by name", () => {
  const hand = [city("Tokyo", "Red"), { name: "Airlift", type: "event" }, city("Paris", "Blue"),
                city("Beijing", "Red"), city("Atlanta", "Blue")];
  const groups = groupHand(hand, { Blue: "none", Red: "cured" }, 4);
  expect(groups.map((g) => g.key)).toEqual(["Blue", "Red", "events"]);
  expect(groups[0].cards.map((c) => c.name)).toEqual(["Atlanta", "Paris"]);
  expect(groups[0]).toMatchObject({ have: 2, need: 4, cure: "none" });
  expect(groups[1]).toMatchObject({ cure: "cured" });
  expect(groups[2].cards.map((c) => c.name)).toEqual(["Airlift"]);
});

test("an empty hand has no groups", () => {
  expect(groupHand([])).toEqual([]);
});
