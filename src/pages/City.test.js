import { describeCity } from "./City.jsx";

test("what a screen reader says for a city", () => {
  expect(describeCity({ name: "Lima", disease: { Blue: 0, Yellow: 0, Black: 0, Red: 0 } }))
    .toBe("Lima, no cubes");
  expect(describeCity({
    name: "Paris", disease: { Blue: 2, Red: 1 }, isResearchStation: true, pawns: ["Ann (Medic)"],
    reach: [{ type: "direct_flight", card: "Paris" }],
  })).toBe("Paris, 2 blue cubes, 1 red cube, research station, Ann (Medic) here. Move here: direct flight (discard Paris)");
});
