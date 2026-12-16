import { applyGameMessage } from "./gameSync.js";

const game = { lobby_id: "L", version: 3, game_state: { turn_number: 2, log: ["b", "a"] } };

test("a whole game replaces what we had", () => {
  const update = { lobby_id: "L", version: 9, game_state: {} };
  expect(applyGameMessage(game, "update", update, "L")).toEqual({ game: update, resync: false });
});

test("a patch for our version is applied", () => {
  const patch = { lobby_id: "L", base: 3, version: 4,
                  changes: [{ op: "set", path: ["game_state", "turn_number"], value: 3 },
                            { op: "splice", path: ["game_state", "log"], at: 0, del: 0, ins: ["c"] }] };
  const { game: next, resync } = applyGameMessage(game, "patch", patch, "L");
  expect(resync).toBe(false);
  expect(next).toEqual({ lobby_id: "L", version: 4, game_state: { turn_number: 3, log: ["c", "b", "a"] } });
  expect(game.game_state.turn_number).toBe(2);            // the old one is untouched
});

test("a patch for another version asks for the whole game", () => {
  const patch = { lobby_id: "L", base: 7, version: 8, changes: [] };
  expect(applyGameMessage(game, "patch", patch, "L")).toEqual({ game, resync: true });
  expect(applyGameMessage(undefined, "patch", patch, "L")).toEqual({ game: undefined, resync: true });
});

test("messages of another game are ignored", () => {
  expect(applyGameMessage(game, "update", { lobby_id: "X", version: 1 }, "L")).toEqual({ game, resync: false });
  expect(applyGameMessage(game, "patch", { lobby_id: "X", base: 3 }, "L")).toEqual({ game, resync: false });
});
