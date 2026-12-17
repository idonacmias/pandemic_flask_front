import { hints, cureCost, moveCard, distances } from "./hints.js";
import fixture from "./__fixtures__/patches.json";

const card = (name, color) => ({ name, color, type: "city" });
// The fixture's starting game, with p0 in Atlanta on an actions turn.
function game(edit = () => {}) {
  const state = structuredClone(fixture.game.start);
  state.status = "playing"; state.phase = "actions"; state.pending_request = null;
  state.current_player = 0; state.actions_left = 4;
  for (const c of Object.values(state.cities)) { c.disease = { Blue: 0, Yellow: 0, Black: 0, Red: 0 }; c.isResearchStation = false; }
  state.cities.Atlanta.isResearchStation = true;
  for (const p of state.players) { p.city = "Atlanta"; p.hand = []; p.role = "Medic"; }
  state.players[1].role = "Dispatcher";
  edit(state);
  const me = state.players[0];
  return { state, me, myTurn: true };
}
const ids = (ctx) => hints(ctx).map((h) => h.id);

test("distances: driving, and shuttles between stations", () => {
  const { state } = game((s) => { s.cities.Tokyo.isResearchStation = true; });
  const d = distances(state, "Atlanta");
  expect(d.Chicago).toBe(1);
  expect(d.Tokyo).toBe(1);          // station to station
  expect(d.Osaka).toBe(2);
});

test("a cure here, or the way to a station", () => {
  const blue = ["Paris", "London", "Essen", "Milan", "Madrid"].map((n) => card(n, "Blue"));
  let ctx = game((s) => { s.players[0].hand = blue; });
  expect(hints(ctx)[0]).toMatchObject({ id: "cure", vars: { color: "Blue", n: 5 } });
  ctx = game((s) => { s.players[0].hand = blue; s.players[0].city = "Chicago"; });
  expect(hints(ctx)[0]).toMatchObject({ id: "cure_go", vars: { city: "Atlanta", d: 1 } });
});

test("cubes: treat here, and cities about to break out nearby", () => {
  const ctx = game((s) => { s.cities.Atlanta.disease.Blue = 1; s.cities.Chicago.disease.Blue = 3; s.cities.Kolkata.disease.Black = 3; });
  expect(ids(ctx)).toEqual(["danger", "treat"]);      // Kolkata is too far this turn
  expect(hints(ctx)[0].vars).toMatchObject({ city: "Chicago", d: 1 });
});

test("share: give the card to whoever collects its colour", () => {
  const ctx = game((s) => {
    s.players[0].hand = [card("Atlanta", "Blue")];
    s.players[1].hand = ["Paris", "London", "Essen"].map((n) => card(n, "Blue"));
  });
  expect(hints(ctx)).toEqual([expect.objectContaining({ id: "give", vars: expect.objectContaining({ card: "Atlanta", n: 3 }) })]);
});

test("discard: the colour furthest from a cure", () => {
  const ctx = game((s) => {
    s.phase = "discard"; s.pending_discard = s.players[0].id;
    s.players[0].hand = [card("Paris", "Blue"), card("London", "Blue"), card("Lima", "Yellow")];
  });
  expect(hints(ctx)).toEqual([expect.objectContaining({ id: "discard", vars: { card: "Lima", color: "Yellow" } })]);
});

test("not my turn: no hints; nothing to do: where the cubes are", () => {
  expect(hints({ ...game(), myTurn: false })).toEqual([]);
  const ctx = game((s) => { s.cities.Miami.disease.Yellow = 2; });
  expect(hints(ctx)).toEqual([expect.objectContaining({ id: "move", vars: { city: "Miami", n: 2, d: 1 } })]);
});

test("cureCost and moveCard: the warnings", () => {
  const { state, me } = game((s) => { s.players[0].hand = ["Paris", "London", "Essen"].map((n) => card(n, "Blue")).concat(card("Lima", "Yellow")); });
  expect(cureCost(state, me, "Paris")).toEqual({ color: "Blue", n: 3, need: 5 });
  expect(cureCost(state, me, "Lima")).toBeNull();
  state.cures.Blue = "cured";
  expect(cureCost(state, me, "Paris")).toBeNull();
  const ways = [{ type: "direct_flight", card: "Paris" }, { type: "charter_flight", card: "Atlanta" }];
  expect(moveCard(ways, { moveType: "" })).toBe("Paris");
  expect(moveCard(ways, { moveType: "charter_flight" })).toBe("Atlanta");
  expect(moveCard([{ type: "operations_flight", card: null }], { moveType: "operations_flight", card: "Lima" })).toBe("Lima");
});

test("the Dispatcher: bring a teammate to a station to cure, the Medic to a crowded city", () => {
  const ctx = game((s) => {
    s.players[0].role = "Dispatcher"; s.players[1].role = "Medic";
    s.players[1].city = "Chicago";
    s.players[1].hand = ["Paris", "London", "Essen", "Milan", "Madrid"].map((n) => card(n, "Blue"));
    s.cities.Atlanta.isResearchStation = false; s.cities.Miami.isResearchStation = true;
    s.cities.Kolkata.disease.Black = 3;
  });
  const list = hints(ctx);
  expect(list[0]).toMatchObject({ id: "dispatch_cure", vars: { name: "P1", city: "Miami", d: 2, color: "Blue" } });
  expect(list.find((h) => h.id === "dispatch_medic").vars).toMatchObject({ city: "Kolkata", d: 4 });   // all 4 actions
  ctx.state.actions_left = 3;
  expect(hints(ctx).find((h) => h.id === "dispatch_medic")).toBeUndefined();                       // too far now
  ctx.state.cities.Bogota.disease.Yellow = 3;                              // Chicago -> Mexico City -> Bogota: nearer
  expect(hints(ctx).find((h) => h.id === "dispatch_medic").vars).toMatchObject({ city: "Bogota", d: 2, color: "Yellow" });
});
