// "What can I do?": useful moves for the player now, most urgent first, and
// the check behind the warnings before a costly move. Plain functions of the
// game state (from the server), no React.
//
// A hint: { id, text, vars }: text is English with {placeholders}; vars
// city / color / card / role are names to translate, the rest are shown as they are.

const COLORS = ["Blue", "Yellow", "Black", "Red"];

export const needForCure = (player) => (player.role === "Scientist" ? 4 : 5);

const cityCards = (player) => player.hand.filter((c) => c.type === "city");
const countColor = (player, color) => cityCards(player).filter((c) => c.color === color).length;

// Moves (drive along a line, or a shuttle flight between stations) from a city
// to every other: {city: n}. Card flights aren't counted: they cost a card.
// jumps: cities reachable in one move from anywhere (the Dispatcher moving a
// pawn to a city with another pawn).
export function distances(state, from, jumps = []) {
  const dist = { [from]: 0 };
  const stations = Object.keys(state.cities).filter((c) => state.cities[c].isResearchStation);
  let ring = [from];
  for (let d = 1; ring.length; d++) {
    const next = [];
    for (const city of ring) {
      const hops = [...state.cities[city].routes, ...(state.cities[city].isResearchStation ? stations : []), ...jumps];
      for (const n of hops) {
        if (n in dist || !(n in state.cities)) continue;
        dist[n] = d;
        next.push(n);
      }
    }
    ring = next;
  }
  return dist;
}

// Would giving up this card hurt a cure? Its colour isn't cured and the
// player holds at least (needed - 2) of it, counting this card: then
// {color, n, need}, else null.
export function cureCost(state, player, cardName) {
  const card = player.hand.find((c) => c.name === cardName);
  if (!card || card.type !== "city" || state.cures[card.color] !== "none") return null;
  const n = countColor(player, card.color), need = needForCure(player);
  return n >= need - 2 ? { color: card.color, n, need } : null;
}

// The card a move to this city would discard: the way chosen in the panel
// (move.moveType), else the first the server would use (free ones first).
export function moveCard(ways, move) {
  const way = (move.moveType ? ways.filter((w) => w.type === move.moveType) : ways)[0];
  if (!way) return null;
  return way.type === "operations_flight" ? move.card || null : way.card;
}

const byPriority = (a, b) => a[0] - b[0];

// The hints for this player now (at most `limit`), or [] if it isn't the
// time for them. ctx = { state, me, myTurn }.
export function hints({ state, me, myTurn }, limit = 5) {
  if (!me || state.status !== "playing") return [];
  const out = [];
  const add = (priority, id, text, vars = {}) => out.push([priority, { id, text, vars }]);

  // Over the hand limit: which card to let go.
  if (state.phase === "discard" && state.pending_discard === me.id) {
    const cards = cityCards(me);
    if (cards.length) {
      const worst = [...cards].sort((a, b) =>
        (state.cures[a.color] === "none") - (state.cures[b.color] === "none") ||
        countColor(me, a.color) - countColor(me, b.color))[0];
      add(0, "discard", state.cures[worst.color] === "none"
        ? "Discard {card}: you hold the fewest {color} cards, the colour furthest from a cure."
        : "Discard {card}: {color} is already cured, its cards only pay for flights.",
      { card: worst.name, color: worst.color });
    }
    return out.map(([, h]) => h);
  }
  if (!myTurn || state.phase !== "actions" || state.pending_request) return [];

  const here = state.cities[me.city];
  const dist = distances(state, me.city);
  const left = state.actions_left;
  const need = needForCure(me);
  const others = state.players.filter((p) => p.id !== me.id);

  for (const color of COLORS) {
    if (state.cures[color] !== "none") continue;
    const n = countColor(me, color);
    if (n >= need) {
      if (here.isResearchStation) {
        add(0, "cure", "Discover a cure for {color} here: you hold {n} {color} cards.", { color, n });
      } else {
        const [station, d] = Object.entries(dist).filter(([c]) => state.cities[c].isResearchStation)
          .sort((a, b) => a[1] - b[1])[0] ?? [];
        if (station) {
          add(d < left ? 1 : 4, "cure_go", d < left
            ? "Go to {city} ({d} moves) and discover a cure for {color} this turn: you hold {n} {color} cards."
            : "You hold {n} {color} cards: head for the research station in {city} ({d} moves) to cure {color}.",
          { city: station, d, color, n });
        }
      }
    } else if (n === need - 1) {
      const holders = others.filter((p) => countColor(p, color) > 0).map((p) => p.name);
      add(6, "cure_close", holders.length
        ? "One {color} card short of a cure. {names} hold {color} cards: meet in the city of one of them to share it."
        : "One {color} card short of a cure: keep your {color} cards.",
      { color, names: holders.join(", ") });
    }
  }

  // Cubes here.
  const cubesHere = COLORS.filter((c) => here.disease[c] > 0);
  for (const color of cubesHere) {
    const n = here.disease[color];
    add(n >= 3 ? 1 : 5, "treat", n >= 3
      ? "Treat {color} in {city}: it has 3 cubes, the next infection there is an outbreak."
      : "Treat {color} in {city} ({n} cubes here).", { color, city: me.city, n });
  }

  // Cities about to break out that the pawn can reach this turn.
  const danger = Object.entries(state.cities)
    .flatMap(([city, c]) => COLORS.filter((col) => c.disease[col] >= 3).map((col) => [city, col]))
    .filter(([city]) => city !== me.city && dist[city] !== undefined && dist[city] < left)
    .sort((a, b) => dist[a[0]] - dist[b[0]]);
  for (const [city, color] of danger.slice(0, 2)) {
    add(2, "danger", "{city} has 3 {color} cubes, {d} moves away: go and treat it before it breaks out.",
      { city, color, d: dist[city] });
  }

  // Share knowledge with someone in this city.
  for (const p of others.filter((o) => o.city === me.city)) {
    const tradable = (giver) => giver.hand.filter((c) => c.type === "city" && state.cures[c.color] === "none" &&
      (c.name === me.city || giver.role === "Researcher"));
    for (const card of tradable(me)) {
      if (countColor(p, card.color) > countColor(me, card.color) - 1) {
        add(3, "give", "Give {card} to {name}: they collect {color} ({n} cards).",
          { card: card.name, name: p.name, color: card.color, n: countColor(p, card.color) });
      }
    }
    for (const card of tradable(p)) {
      if (countColor(me, card.color) >= countColor(p, card.color) - 1) {
        add(3, "take", "Take {card} from {name}: you collect {color} ({n} cards).",
          { card: card.name, name: p.name, color: card.color, n: countColor(me, card.color) });
      }
    }
  }

  // A research station here, if the nearest is far.
  if (!here.isResearchStation && state.research_stations_left > 0 &&
      (me.role === "Operations Expert" || me.hand.some((c) => c.name === me.city))) {
    const near = Math.min(...Object.entries(dist).filter(([c]) => state.cities[c].isResearchStation).map(([, d]) => d));
    if (near >= 3) {
      add(5, "build", me.role === "Operations Expert"
        ? "Build a research station in {city} (no card needed for you): the nearest one is {d} moves away."
        : "Build a research station in {city}: the nearest one is {d} moves away.", { city: me.city, d: near });
    }
  }

  // The Dispatcher moves the others too: for free along the lines, between
  // stations, or to any city with another pawn (they must agree).
  if (me.role === "Dispatcher") {
    for (const p of others) {
      const jumps = state.players.filter((o) => o.id !== p.id).map((o) => o.city);
      const reach = distances(state, p.city, jumps);
      const nearest = (cities) => cities.filter((c) => reach[c] !== undefined && reach[c] > 0 && reach[c] <= left)
        .sort((a, b) => reach[a] - reach[b])[0];
      const cureColor = COLORS.find((c) => state.cures[c] === "none" && countColor(p, c) >= needForCure(p));
      if (cureColor && !state.cities[p.city].isResearchStation) {
        const station = nearest(Object.keys(state.cities).filter((c) => state.cities[c].isResearchStation));
        if (station) {
          add(1, "dispatch_cure", "Move {name} to {city} ({d} moves): they hold {n} {color} cards and can discover a cure there on their turn.",
            { name: p.name, city: station, d: reach[station], n: countColor(p, cureColor), color: cureColor });
        }
      }
      if (p.role === "Medic") {
        const crowded = Object.keys(state.cities).filter((c) => COLORS.some((col) => state.cities[c].disease[col] >= 3));
        const city = nearest(crowded);
        if (city) {
          add(2, "dispatch_medic", "Move the Medic {name} to {city} ({d} moves): the Medic removes all the {color} cubes there with one action.",
            { name: p.name, city, d: reach[city], color: COLORS.find((col) => state.cities[city].disease[col] >= 3) });
        }
      }
    }
  }

  // Event cards.
  for (const card of me.hand.filter((c) => c.type === "event")) {
    add(7, "event", "{card} costs no action: play it whenever it helps most.", { card: card.name });
  }

  if (!out.length) {
    const crowded = Object.entries(state.cities)
      .map(([city, c]) => [city, COLORS.reduce((s, col) => s + c.disease[col], 0)])
      .filter(([city, n]) => n > 0 && dist[city] !== undefined && city !== me.city)
      .sort((a, b) => b[1] - a[1] || dist[a[0]] - dist[b[0]])[0];
    if (crowded) add(9, "move", "Move toward {city} ({n} cubes, {d} moves away), or toward a teammate to share cards.",
      { city: crowded[0], n: crowded[1], d: dist[crowded[0]] });
  }
  return out.sort(byPriority).slice(0, limit).map(([, h]) => h);
}
