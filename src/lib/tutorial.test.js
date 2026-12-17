import { nextTip, TIPS } from "./tutorial.js";
import { HE } from "./i18n_he.js";

const card = (name, color, type = "city") => ({ name, color, type });
function ctx(over = {}, meOver = {}) {
  const me = { id: "a", name: "Ann", role: "Medic", city: "Atlanta", hand: [], ...meOver };
  const bob = { id: "b", name: "Bob", role: "Scientist", city: "Paris", hand: [] };
  const state = {
    status: "playing", phase: "actions", actions_left: 4, current_player: 0, pending_request: null,
    pending_discard: null, epidemics_drawn: 0, outbreaks: 0,
    cures: { Blue: "none", Yellow: "none", Black: "none", Red: "none" },
    players: [me, bob],
    cities: { Atlanta: { isResearchStation: true, disease: {} }, Paris: { isResearchStation: false, disease: { Blue: 2 } } },
    ...over,
  };
  return { state, me, current: state.players[state.current_player], myTurn: state.current_player === 0, moves: {} };
}
const order = (c, seen = []) => {
  const out = [];
  for (let tip = nextTip(c, seen); tip; tip = nextTip(c, [...seen, ...out])) out.push(tip.id);
  return out;
};

test("a first turn: welcome, role, how to move, then the hand", () => {
  expect(order(ctx({}, { hand: [card("Paris", "Blue")] }))).toEqual(["welcome", "role", "move", "hand"]);
});

test("tips follow what happens", () => {
  const seen = ["welcome", "role", "move", "hand"];
  // cubes where I stand, another player here, my city's card without a station
  const here = ctx({ cities: { Paris: { isResearchStation: false, disease: { Blue: 2 } } } },
                   { city: "Paris", hand: [card("Paris", "Blue")] });
  here.state.players[1].city = "Paris";
  expect(order(here, seen)).toEqual(["treat", "build", "share"]);
  // five blue cards at a station
  const blue = ["Atlanta", "Chicago", "Paris", "London", "Madrid"].map((n) => card(n, "Blue"));
  expect(order(ctx({}, { hand: blue }), [...seen, "build"])).toContain("cure_ready");
  // not my turn
  expect(nextTip(ctx({ current_player: 1 }), seen).id).toBe("waiting");
  // epidemic and outbreak come first once they have happened
  expect(order(ctx({ epidemics_drawn: 1, outbreaks: 1 }), seen).slice(0, 2)).toEqual(["epidemic", "outbreak"]);
  // asked to discard
  expect(nextTip(ctx({ phase: "discard", pending_discard: "a" }), seen).id).toBe("discard");
});

test("nothing once the game is over or for a spectator", () => {
  expect(nextTip(ctx({ status: "lost" }), [])).toBeNull();
  expect(nextTip({ ...ctx(), me: undefined }, [])).toBeNull();
});

test("every tip has its Hebrew", () => {
  for (const tip of TIPS) {
    expect([tip.id, tip.title in HE, tip.text in HE]).toEqual([tip.id, true, true]);
  }
});
