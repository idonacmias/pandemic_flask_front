// Tips for tutorial games (a room option). The first tip whose moment has
// come and that this player hasn't dismissed is shown; each is shown once.
//
//   id      remembered when dismissed (lib/tutorial.js seen list)
//   when    (ctx) => is this its moment?
//   title, text   English (translated with t(); {placeholders} from vars)
//   vars    (ctx) => values for the placeholders
//   target  CSS selector of the thing it talks about: it gets highlighted
//
// ctx = { state, me, myTurn, current, moves }: moves = where my pawn can go
// now ({city: [ways]}), from the server.
import { ROLE_HELP } from "./roles.js";

const myCity = ({ state, me }) => state.cities[me.city];
const actionsTurn = ({ state, myTurn }) => myTurn && state.phase === "actions" && !state.pending_request;
const cityCards = (me) => me.hand.filter((c) => c.type === "city");
const needForCure = (me) => (me.role === "Scientist" ? 4 : 5);
const cureColor = ({ state, me }) => ["Blue", "Yellow", "Black", "Red"].find((color) =>
  state.cures[color] === "none" && cityCards(me).filter((c) => c.color === color).length >= needForCure(me));

export const TIPS = [
  {
    id: "welcome",
    when: () => true,
    title: "Welcome to Pandemic",
    text: "You and your team play together against four diseases. You win by discovering a cure for all four. You lose if there are 8 outbreaks, if a disease runs out of cubes, or if the player deck runs out.",
  },
  {
    id: "role",
    when: () => true,
    title: "Your role: {role}",
    text: "{help} Each player has a different role: use your strengths together.",
    vars: ({ me }) => ({ role: me.role, help: ROLE_HELP[me.role] ?? "" }),
    target: ".ap-role-help",
  },
  {
    id: "request",
    when: ({ state, me }) => state.pending_request?.pawn_id === me.id,
    title: "The Dispatcher asks",
    text: "The Dispatcher can move other players' pawns, but only if they agree. Accept or decline in the side panel.",
    target: ".ap-dialog",
  },
  {
    id: "discard",
    when: ({ state, me }) => state.phase === "discard" && state.pending_discard === me.id,
    title: "Too many cards",
    text: "You may hold at most 7 cards. Discard one from your hand (or play an event card). Keep the colours you are collecting for a cure.",
    target: ".ap-hand",
  },
  {
    id: "epidemic_pause",
    when: ({ state }) => state.phase === "epidemic_pause",
    title: "Two epidemics in a row",
    text: "The first epidemic is resolved. Before the second one, anyone may play an event card to help.",
  },
  {
    id: "epidemic",
    when: ({ state }) => state.epidemics_drawn > 0,
    title: "An epidemic!",
    text: "An epidemic puts 3 cubes on a new city and raises the infection rate. Then the infection discard pile is shuffled and put back on top: the cities that were just infected will be infected again soon. Treat them first.",
    target: ".infection-tracker",
  },
  {
    id: "outbreak",
    when: ({ state }) => state.outbreaks > 0,
    title: "An outbreak",
    text: "A city that would get a 4th cube of a colour has an outbreak instead: every neighbouring city gets a cube, which can set off more outbreaks. The 8th outbreak loses the game. Keep cities at 3 cubes low.",
    target: ".outbreak-tracker",
  },
  {
    id: "cured",
    when: ({ state }) => Object.values(state.cures).some((c) => c !== "none"),
    title: "A cure!",
    text: "Treating a cured disease removes all its cubes in the city at once. When no cubes of it are left on the board it is eradicated: no new cubes of that colour.",
    target: ".cure-tracker",
  },
  {
    id: "waiting",
    when: ({ state, myTurn }) => !myTurn && state.phase === "actions",
    title: "{name}'s turn",
    text: "Each player has a turn of 4 actions. While you wait, follow their moves on the map and plan together in the chat (bottom right).",
    vars: ({ current }) => ({ name: current.name }),
  },
  {
    id: "move",
    when: (ctx) => actionsTurn(ctx) && ctx.state.actions_left === 4,
    title: "Your turn: 4 actions",
    text: "Moving is an action. Cities with a solid ring are free to reach: drive along a line, or fly between research stations. A dashed ring costs a card: a direct flight discards the card of the city you fly to, a charter flight discards the card of the city you are in and goes anywhere. Click a city to move there.",
    target: ".stage",
  },
  {
    id: "treat",
    when: (ctx) => actionsTurn(ctx) && Object.values(myCity(ctx).disease ?? {}).some((n) => n > 0),
    title: "Treat the disease",
    text: "There are cubes in your city. Treat disease (one action) removes a cube, or all cubes of that colour once it is cured.",
    target: ".ap-treat",
  },
  {
    id: "cure_ready",
    when: (ctx) => actionsTurn(ctx) && !!cureColor(ctx),
    title: "You can discover a cure",
    text: "You hold {n} {color} cards. At a research station, Discover a cure (one action) discards them and cures {color}.",
    vars: (ctx) => ({ n: needForCure(ctx.me), color: cureColor(ctx) }),
    target: ".ap-hand",
  },
  {
    id: "build",
    when: (ctx) => actionsTurn(ctx) && !myCity(ctx).isResearchStation &&
      (ctx.me.role === "Operations Expert" || ctx.me.hand.some((c) => c.name === ctx.me.city)),
    title: "Build a research station",
    text: "You hold the card of the city you are in: build a research station here (one action, discards that card). Cures are discovered at stations, and you can fly between them for free.",
    target: ".ap-build",
  },
  {
    id: "share",
    when: (ctx) => actionsTurn(ctx) && ctx.state.players.some((p) => p.id !== ctx.me.id && p.city === ctx.me.city),
    title: "Share knowledge",
    text: "Another player is in your city. You can give or take the card of this city (one action), to gather the cards for a cure in one hand.",
    target: ".ap-share",
  },
  {
    id: "hand",
    when: ({ me }) => me.hand.length > 0,
    title: "Your cards",
    text: "Your hand is grouped by colour, with how many cards of each you hold toward a cure ({n} of one colour). City cards also pay for flights: spend them carefully.",
    vars: ({ me }) => ({ n: needForCure(me) }),
    target: ".ap-hand",
  },
  {
    id: "event",
    when: ({ me }) => me.hand.some((c) => c.type === "event"),
    title: "Event cards",
    text: "Event cards are free: they cost no action and can be played at almost any time, even on another player's turn. Use Play on the card in your hand.",
    target: ".ap-hand",
  },
  {
    id: "infect",
    when: ({ state, myTurn }) => myTurn && state.phase === "infect",
    title: "Infect the cities",
    text: "After your actions you drew 2 cards. Now the infection deck puts a cube on as many cities as the infection rate. That ends your turn.",
    target: ".infection-tracker",
  },
];

// The tip to show now, or null.
export function nextTip(ctx, seen) {
  if (!ctx.me || ctx.state.status !== "playing") return null;
  return TIPS.find((tip) => !seen.includes(tip.id) && tip.when(ctx)) ?? null;
}

// What has been dismissed, per game, in this browser.
const key = (lobbyId) => `pandemic-tutorial-${lobbyId}`;
export function loadSeen(lobbyId) {
  try { return JSON.parse(localStorage.getItem(key(lobbyId))) ?? []; } catch { return []; }
}
export function saveSeen(lobbyId, seen) {
  try { localStorage.setItem(key(lobbyId), JSON.stringify(seen)); } catch { /* private mode */ }
}
