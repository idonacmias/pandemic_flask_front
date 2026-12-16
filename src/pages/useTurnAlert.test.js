import { needsMe } from "./useTurnAlert.js";

const state = (over = {}) => ({
  status: "playing", phase: "actions", current_player: 0, pending_discard: null, pending_request: null,
  turn_number: 3, players: [{ id: "ann" }, { id: "bob" }], ...over,
});

test("what each player has to do", () => {
  expect(needsMe(state(), "ann")).toBe("It's your turn");
  expect(needsMe(state(), "bob")).toBeNull();
  expect(needsMe(state({ phase: "infect" }), "ann")).toBe("Infect cities to end your turn");
  expect(needsMe(state({ phase: "discard", pending_discard: "bob" }), "bob")).toBe("You must discard a card");
  expect(needsMe(state({ pending_request: { pawn_id: "bob" } }), "bob")).toBe("The Dispatcher asks to move your pawn");
  expect(needsMe(state({ status: "won" }), "ann")).toBeNull();
});
