import { chatColors, CHAT_COLORS, NOT_PAWN_COLORS } from "./chatColors.js";

test("members never share a colour, whatever their ids", () => {
  for (let n = 1; n <= CHAT_COLORS; n++) {
    const ids = Array.from({ length: n }, (_, i) => `player-${i * 7}`);
    const slots = chatColors(ids);
    expect(new Set(Object.values(slots)).size).toBe(n);
  }
});

test("the same people get the same colours in any order; spectators don't move them", () => {
  const a = chatColors(["x1", "y2", "z3"]);
  expect(chatColors(["z3", "x1", "y2"])).toEqual(a);
  const withWatcher = chatColors(["x1", "y2", "z3"], ["w9"]);
  expect(withWatcher).toMatchObject(a);
  expect(Object.values(a)).not.toContain(withWatcher.w9);
});

test("spectators in the game chat: only colours no pawn has", () => {
  const slots = chatColors([], ["a", "b", "c", "d", "e"], NOT_PAWN_COLORS);
  expect(Object.values(slots).every((n) => NOT_PAWN_COLORS.includes(n))).toBe(true);
  expect(new Set(Object.values(slots).slice(0, 4)).size).toBe(4);
});
