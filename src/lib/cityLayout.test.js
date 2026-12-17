import { PAWN_SIDES, pawnSides } from "./cityLayout.js";

test("pawn sides: each city's order uses all four sides once", () => {
  for (const order of Object.values(PAWN_SIDES)) {
    expect([...order].sort()).toEqual(["bottom", "left", "right", "top"]);
  }
  expect(pawnSides("Nowhere")).toEqual(["top", "right", "bottom", "left"]);
});
