import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Colors } from "./Colors.jsx";
import { groupHand } from "../lib/hand.js";
import { ROLE_HELP } from "../lib/roles.js";
import { hints, cureCost } from "../lib/hints.js";
import { ROLE_COLORS } from "./Players.jsx";
import "../styles/ActionPanel.css";
import { t, tn, tLog } from "../lib/i18n.js";

const DISEASES = ["Blue", "Yellow", "Black", "Red"];
const HAND_LIMIT = 7;

const MOVE_TYPES = [
  { value: "",                  label: "Auto (free moves first)" },
  { value: "driving",           label: "Drive / Ferry" },
  { value: "shuttle_flight",    label: "Shuttle flight" },
  { value: "direct_flight",     label: "Direct flight" },
  { value: "charter_flight",    label: "Charter flight" },
];


// Forecast was just played (the card is gone, there is no cancelling): its
// player puts the top 6 infection cards in the order they want. The server
// sends the cards to them alone, when asked; also after a page refresh.
function ForecastDialog({ cards, clear, send }) {
  const [order, setOrder] = useState(null);       // null: not moved yet
  const ask = useRef({ clear, send });
  useEffect(() => {
    const { clear: forget, send: emit } = ask.current;
    forget();
    emit("forecast_peek");
    return forget;
  }, []);
  const names = order ?? cards?.map((c) => c.name);
  const swap = (i, j) => {
    const next = [...names];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };
  return (
    <div className="ap-section ap-dialog ap-forecast">
      <div className="ap-title">{tn("Forecast")}</div>
      <p className="ap-muted">{names ? t("Top of the infection deck first (only you see these):") : t("Looking at the infection deck…")}</p>
      {(names ?? []).map((name, i) => (
        <div key={name} className="ap-row">
          <span className="ap-grow">{i + 1}. {tn(name)}</span>
          <button className="ap-btn small" disabled={i === 0} aria-label={t("Move {city} up", { city: tn(name) })} onClick={() => swap(i, i - 1)}>↑</button>
          <button className="ap-btn small" disabled={i === names.length - 1} aria-label={t("Move {city} down", { city: tn(name) })} onClick={() => swap(i, i + 1)}>↓</button>
        </div>
      ))}
      <button className="ap-btn primary" disabled={!names} onClick={() => send("arrange_forecast", { order: names })}>{t("Confirm")}</button>
    </div>
  );
}

// userId: whose seat the panel shows (normally the user; another player's
// while covering for them). online: ids of the players who have the game
// open (null: not known yet). children: shown at the top (TableSection).
export default function ActionPanel({ state, userId, lobbyId, send, mapMode, setMapMode, move, setMove,
                                     undo, unlimitedUndo = false, forecastCards, clearForecast, online = null,
                                     askFirst = (text, onYes) => onYes(), children }) {
  const navigate = useNavigate();
  const [share, setShare] = useState({ playerId: "", card: "", direction: "give" });
  const [cureCards, setCureCards] = useState([]);
  const [removeCity, setRemoveCity] = useState("");
  const [eventDialog, setEventDialog] = useState(null);   // { card, ... }
  const [showHints, setShowHints] = useState(false);

  // Undo: the server says whose action can be taken back next (lib/undo.py);
  // anyone: the room has unlimited undo, any player may.
  const canUndo = !!undo && (undo.player_id === userId || (!!undo.anyone && state.players.some((p) => p.id === userId)));
  useEffect(() => {
    if (!canUndo) return;
    const onKey = (e) => {
      const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && !typing) {
        e.preventDefault();
        send("undo");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canUndo, send]);

  const me = state.players.find((p) => p.id === userId);
  const current = state.players[state.current_player];
  const myTurn = current?.id === userId;
  const playing = state.status === "playing";
  // Forecast was played: everything waits for its player to arrange the cards.
  const forecaster = playing ? state.players.find((p) => p.id === state.pending_forecast) : undefined;
  const canAct = playing && !forecaster && myTurn && state.phase === "actions";
  const mustDiscard = playing && !forecaster && state.phase === "discard" && state.pending_discard === userId;
  // Events: during the action phase, or between two epidemics drawn in a row - never after drawing.
  const eventsAllowed = playing && !forecaster && (
    state.phase === "actions" || state.phase === "epidemic_pause" ||
    (state.phase === "discard" && state.resume_phase === "actions"));
  const pendingPlayer = state.players.find((p) => p.id === state.pending_discard);
  const stations = Object.entries(state.cities).filter(([, c]) => c.isResearchStation).map(([n]) => n);

  // ── Phase line ─────────────────────────────────────────────────────────────
  const phaseText = () => {
    if (!playing) return state.status === "won" ? t("Game won!") : t("Game lost");
    if (forecaster) return t("{name} is arranging the Forecast cards", { name: forecaster.name });
    if (state.phase === "discard") return t("{name} must discard to {n}", { name: pendingPlayer?.name, n: HAND_LIMIT });
    if (state.phase === "epidemic_pause") return t("{name}: second epidemic coming!", { name: current.name });
    if (state.phase === "infect") return state.one_quiet_night ? t("{name}: infect cities (quiet night)", { name: current.name })
      : t("{name}: infect cities ({n} cards)", { name: current.name, n: state.infection_rate_value });
    return t(state.actions_left === 1 ? "{name}: 1 action left" : "{name}: {n} actions left", { name: current.name, n: state.actions_left });
  };

  const awayTag = (p) => online && !online.includes(p.id) && <span className="ap-away-tag">{t("away")}</span>;

  // Watching (not one of the players): the state of the game, the team, the log.
  if (!me) {
    return (
      <div className="action-panel" id="side-panel">
        {children}
        <div className="ap-section">
          <div className="ap-turn">
            <span className="ap-role-dot" style={{ background: ROLE_COLORS[current.role] }} />
            <b>{t("Turn {n}", { n: state.turn_number })}</b> <span className="ap-muted">{t("· you are watching")}</span>
          </div>
          <div className={`ap-phase ${state.phase}`}>{phaseText()}</div>
        </div>
        <div className="ap-section">
          <div className="ap-title">{t("Players")}</div>
          {state.players.map((p) => (
            <div key={p.id} className="ap-other">
              <span className="ap-role-dot" style={{ background: ROLE_COLORS[p.role] }} />
              <span className="ap-grow"><b>{p.name}</b> {tn(p.role)} · {tn(p.city)}</span>
              {awayTag(p)}
              <span className="ap-muted">{t("{n} cards", { n: p.hand.length })}</span>
            </div>
          ))}
        </div>
        <div className="ap-section">
          <div className="ap-title">{t("Log")}</div>
          <ul className="ap-log">{state.log.slice(0, 25).map((line, i) => <li key={i}>{tLog(line)}</li>)}</ul>
        </div>
      </div>
    );
  }

  const myCity = state.cities[me.city];
  const cityCards = me.hand.filter((c) => c.type === "city");
  const othersHere = state.players.filter((p) => p.id !== me.id && p.city === me.city);
  const neededForCure = me.role === "Scientist" ? 4 : 5;
  const isDispatcher = me.role === "Dispatcher";
  const isOps = me.role === "Operations Expert";

  const moveTypes = [
    ...MOVE_TYPES,
    ...(isOps ? [{ value: "operations_flight", label: "Ops Expert flight (any card)" }] : []),
    ...(isDispatcher ? [{ value: "to_pawn", label: "To a city with another pawn" }] : []),
  ];

  // ── Actions ────────────────────────────────────────────────────────────────
  const buildStation = () => {
    const go = () => send("build_research_station", { remove_city: state.research_stations_left <= 0 ? removeCity : undefined });
    const cost = !isOps && cureCost(state, me, me.city);
    if (cost) askFirst(t("Build here? It discards {why}", { why: costText(me.city, cost) }), go);
    else go();
  };
  const endActions = () => {
    const go = () => send("pass_turn");
    if (state.actions_left > 0) {
      askFirst(t(state.actions_left === 1 ? "You still have 1 action. End your actions anyway?"
                                          : "You still have {n} actions. End your actions anyway?", { n: state.actions_left }), go);
    } else go();
  };

  const toggleCureCard = (name) =>
    setCureCards((prev) => prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]);

  const discoverCure = (color) => {
    const chosen = cureCards.filter((n) => cityCards.find((c) => c.name === n)?.color === color);
    send("discover_cure", { color, cards: chosen.length ? chosen : undefined });
    setCureCards([]);
  };

  // Cards that can change hands: the card of this city, or any city card if the giver is the Researcher.
  const shareWith = othersHere.find((p) => p.id === share.playerId) ?? othersHere[0];
  const giver = share.direction === "give" ? me : shareWith;
  const shareable = (giver?.hand ?? []).filter((c) =>
    c.type === "city" && (c.name === me.city || giver.role === "Researcher"));

  const shareKnowledge = () => {
    const card = shareable.find((c) => c.name === share.card)?.name ?? shareable[0]?.name ?? me.city;
    send("share_knowledge", { player_id: shareWith?.id, card, direction: share.direction });
  };

  // ── Events ─────────────────────────────────────────────────────────────────
  const playEvent = (card) => {
    // Forecast: the card is used up now; then ForecastDialog shows the cards
    if (card === "One Quiet Night" || card === "Forecast") { send("play_event", { card }); return; }
    if (card === "Resilient Population") {
      setEventDialog({ card, choice: state.discard_infection_cards[0]?.name ?? "" });
      return;
    }
    if (card === "Airlift") { setEventDialog({ card, pawnId: me.id }); return; }
    if (card === "Government Grant") {
      setEventDialog(null);
      setMapMode({ type: "grant", removeCity: state.research_stations_left <= 0 ? removeCity || stations[0] : undefined });
    }
  };

  const renderEventDialog = () => {
    if (!eventDialog) return null;
    const close = () => setEventDialog(null);
    const { card } = eventDialog;
    return (
      <div className="ap-section ap-dialog">
        <div className="ap-title">{tn(card)}</div>
        {card === "Resilient Population" && (
          <>
            <select value={eventDialog.choice} onChange={(e) => setEventDialog({ ...eventDialog, choice: e.target.value })}>
              {state.discard_infection_cards.map((c) => <option key={c.name} value={c.name}>{tn(c.name)}</option>)}
            </select>
            <button className="ap-btn primary" onClick={() => { send("play_event", { card, infection_card: eventDialog.choice }); close(); }}>{t("Remove card")}</button>
          </>
        )}
        {card === "Airlift" && (
          <>
            <label className="ap-label">{t("Pawn")}</label>
            <select value={eventDialog.pawnId} onChange={(e) => setEventDialog({ ...eventDialog, pawnId: e.target.value })}>
              {state.players.map((p) => <option key={p.id} value={p.id}>{p.name} ({tn(p.city)})</option>)}
            </select>
            <button className="ap-btn primary" onClick={() => { setMapMode({ type: "airlift", pawnId: eventDialog.pawnId }); close(); }}>{t("Choose city on map")}</button>
          </>
        )}
        <button className="ap-btn" onClick={close}>{t("Cancel")}</button>
      </div>
    );
  };

  // ── Dispatcher permission ──────────────────────────────────────────────────
  const renderRequest = () => {
    const req = state.pending_request;
    if (!req || !playing) return null;
    const from = state.players.find((p) => p.id === req.from_id);
    const pawn = state.players.find((p) => p.id === req.pawn_id);
    const how = t(req.move_type.replace("_", " ")) + (req.card ? ", " + t("discarding {card}", { card: tn(req.card) }) : "");
    return (
      <div className="ap-section ap-dialog">
        {req.pawn_id === me.id ? (
          <>
            <div>{t("{name} (Dispatcher) wants to move you to {city} ({how}).", { name: from?.name, city: tn(req.city), how })}</div>
            <div className="ap-row">
              <button className="ap-btn primary" onClick={() => send("answer_request", { accept: true })}>{t("Accept")}</button>
              <button className="ap-btn danger" onClick={() => send("answer_request", { accept: false })}>{t("Decline")}</button>
            </div>
          </>
        ) : req.from_id === me.id ? (
          <>
            <div>{t("Waiting for {name} to agree to move to {city}…", { name: pawn?.name, city: tn(req.city) })}</div>
            <button className="ap-btn" onClick={() => send("answer_request", { accept: false })}>{t("Withdraw")}</button>
          </>
        ) : (
          <div className="ap-muted">{t("{from} asked {name} to move to {city}.", { from: from?.name, name: pawn?.name, city: tn(req.city) })}</div>
        )}
      </div>
    );
  };

  // ── Hand ───────────────────────────────────────────────────────────────────
  const renderCard = (card, stored = false) => (
    <div key={`${card.name}-${stored}`} className={`ap-card ${card.type} ${cureCards.includes(card.name) ? "selected" : ""}`}
         title={card.description ? tn(card.description) : ""}>
      <span className="ap-card-dot" style={{ background: Colors[card.color] ?? "var(--event)" }} />
      {card.type === "city" ? (
        <button type="button" className="ap-grow ap-card-pick" aria-pressed={cureCards.includes(card.name)}
                title={t("Select for a cure")} onClick={() => toggleCureCard(card.name)}>
          {tn(card.name)}{stored && " " + t("(stored)")}
        </button>
      ) : (
        <span className="ap-grow">{tn(card.name)}{stored && " " + t("(stored)")}</span>
      )}
      {card.type === "event" && eventsAllowed && (
        <button className="ap-btn small" onClick={() => playEvent(card.name)}>{t("Play")}</button>
      )}
      {mustDiscard && !stored && (
        <button className="ap-btn small danger" onClick={() => discard(card.name)}>{t("Discard")}</button>
      )}
    </div>
  );

  // ── Warnings before a costly move ──────────────────────────────────────────
  const costText = (card, cost) => t("{card} is one of your {n} {color} cards toward a cure ({need} needed).",
    { card: tn(card), n: cost.n, color: tn(cost.color), need: cost.need });
  const discard = (name) => {
    const go = () => send("discard_card", { card: name });
    const cost = cureCost(state, me, name);
    // only if another card would do: one that isn't saved for a cure
    const other = me.hand.some((c) => c.name !== name && !cureCost(state, me, c.name));
    if (cost && other) askFirst(t("Discard it? {why}", { why: costText(name, cost) }), go);
    else go();
  };

  // How close each player is to a cure: {color: [cards held, cards needed]}
  const cureProgress = (player) => {
    const need = player.role === "Scientist" ? 4 : 5;
    const out = {};
    for (const color of DISEASES) {
      if (state.cures[color] !== "none") continue;
      const have = player.hand.filter((c) => c.type === "city" && c.color === color).length;
      if (have > 0) out[color] = [have, need];
    }
    return out;
  };
  const myProgress = cureProgress(me);
  // Someone here can give a card: the card of this city, or any city card from the Researcher.
  const givable = (giver) => giver.hand.filter((c) => c.type === "city" && (c.name === me.city || giver.role === "Researcher"));
  const shareHints = [
    ...givable(me).length && othersHere.length
      ? [t("You can give {cards} to {names}", { cards: givable(me).map((c) => tn(c.name)).join(" / "),
                                                 names: othersHere.map((p) => p.name).join(" " + t("or") + " ") })] : [],
    ...othersHere.filter((p) => givable(p).length)
      .map((p) => t("{name} can give you {cards}", { name: p.name, cards: givable(p).map((c) => tn(c.name)).join(" / ") })),
  ];
  const readyColors = Object.keys(myProgress).filter((c) => myProgress[c][0] >= myProgress[c][1]);

  const cureColors = DISEASES.filter((color) =>
    state.cures[color] === "none" && cityCards.filter((c) => c.color === color).length >= neededForCure);
  const cubesHere = DISEASES.filter((color) => myCity.disease[color] > 0);
  const discardEvents = state.discard_player_cards.filter((c) => c.type === "event");

  // Event cards can be played on anyone's turn (during the actions, or
  // between two epidemics): say so when it isn't ours.
  const myEvents = [...me.hand.filter((c) => c.type === "event"), ...(me.stored_event ? [me.stored_event] : [])];
  const eventPrompt = eventsAllowed && !myTurn && myEvents.length > 0;

  return (
    <div className="action-panel" id="side-panel">
      {children}
      {/* ── Status ── */}
      <div className="ap-section">
        <div className="ap-turn">
          <span className="ap-role-dot" style={{ background: ROLE_COLORS[current.role] }} />
          <b>{t("Turn {n}", { n: state.turn_number })}</b>
          {myTurn && playing && <span className="ap-you">{t("your turn")}</span>}
        </div>
        <div className={`ap-phase ${state.phase}`}>{phaseText()}</div>
        <div className="ap-stats">
          <span>{t("Rate {n}", { n: state.infection_rate_value })}</span>
          <span>{t("Outbreaks {n}/8", { n: state.outbreaks })}</span>
          <span>{t("Deck {n}", { n: state.player_cards_count })}</span>
          <span>{t("Stations left {n}", { n: state.research_stations_left })}</span>
        </div>
        <div className="ap-stats">
          {DISEASES.map((c) => (
            <span key={c} title={`${tn(c)}: ${t(state.cures[c])}`}>
              <span className="ap-cube" data-disease={c} style={{ "--c": Colors[c] }} />
              {state.cubes_left[c]}{state.cures[c] === "cured" ? " ✓" : state.cures[c] === "eradicated" ? " ✗" : ""}
            </span>
          ))}
        </div>
      </div>

      {eventPrompt && (
        <div className="ap-section ap-event-prompt" role="status">
          {t("You can play {cards} now, on {name}'s turn: use Play in your hand.",
             { cards: myEvents.map((c) => tn(c.name)).join(" " + t("or") + " "), name: current.name })}
        </div>
      )}

      {/* ── Undo + replay ── */}
      <div className="ap-section ap-undo-row">
        <button className="ap-btn" disabled={!canUndo} onClick={() => send("undo")}
                title={canUndo ? `${t("Undo")}: ${tLog(undo.label)} (Ctrl+Z)`
                  : undo ? t("Only the player who did the last action can undo it")
                  : unlimitedUndo ? t("Nothing to undo")
                  : t("Nothing to undo - only actions since cards were last drawn")}>
          {t("↶ Undo")}
        </button>
        {canUndo && <span className="ap-undo-label">{tLog(undo.label)}</span>}
        <button className="ap-btn ghost" onClick={() => navigate(`/replay/${lobbyId}`)}
                title={t("Watch the game so far, step by step")}>{t("▶ Replay")}</button>
      </div>

      {/* ── Me ── */}
      <div className="ap-section">
        <div className="ap-turn">
          <span className="ap-role-dot" style={{ background: ROLE_COLORS[me.role] }} />
          {t("{role} in {city}", { role: tn(me.role), city: tn(me.city) })}
        </div>
        <div className="ap-muted ap-role-help">{t(ROLE_HELP[me.role])}</div>
      </div>

      {(canAct || mustDiscard) && (() => {
        const list = hints({ state, me, myTurn });
        return (
          <div className="ap-section ap-hints">
            <button className="ap-btn" aria-expanded={showHints} onClick={() => setShowHints(!showHints)}>
              {showHints ? t("Hide the hints") : t("💡 What can I do?")}
            </button>
            {showHints && (
              <ul>
                {list.length === 0 && <li className="ap-muted">{t("Nothing urgent: plan with your team in the chat.")}</li>}
                {list.map((h, i) => (
                  <li key={i} data-hint={h.id}>
                    {t(h.text, Object.fromEntries(Object.entries(h.vars).map(([k, v]) =>
                      [k, ["city", "color", "card", "role"].includes(k) ? tn(v) : v])))}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })()}

      {renderRequest()}

      {mapMode.type !== "move" && (
        <div className="ap-section ap-dialog">
          <b>{t("Click a city on the map")}</b> {t("for {card}", { card: tn(mapMode.type === "airlift" ? "Airlift" : "Government Grant") })}
          <button className="ap-btn" onClick={() => setMapMode({ type: "move" })}>{t("Cancel")}</button>
        </div>
      )}
      {forecaster?.id === me.id && <ForecastDialog cards={forecastCards} clear={clearForecast} send={send} />}
      {renderEventDialog()}

      {/* ── Actions ── */}
      {canAct && (
        <div className="ap-section">
          <div className="ap-title">{t("Move — click a city")}</div>
          <div className="ap-legend">
            <span><i className="ring free" /> {t("free")}</span>
            <span><i className="ring costly" /> {t("costs a card")}</span>
          </div>
          {isDispatcher && (
            <select value={move.pawnId} onChange={(e) => setMove({ ...move, pawnId: e.target.value })}>
              {state.players.map((p) => (
                <option key={p.id} value={p.id === me.id ? "" : p.id}>{p.id === me.id ? t("Move myself") : t("Move {name} ({city})", { name: p.name, city: tn(p.city) })}</option>
              ))}
            </select>
          )}
          <select value={move.moveType} onChange={(e) => setMove({ ...move, moveType: e.target.value })}>
            {moveTypes.map((mt) => <option key={mt.value} value={mt.value}>{t(mt.label)}</option>)}
          </select>
          {move.moveType === "operations_flight" && (
            <select value={move.card} onChange={(e) => setMove({ ...move, card: e.target.value })}>
              <option value="">{t("card to discard…")}</option>
              {cityCards.map((c) => <option key={c.name} value={c.name}>{tn(c.name)}</option>)}
            </select>
          )}

          <div className="ap-title">{t("Treat disease")}</div>
          <div className="ap-row wrap ap-treat">
            {cubesHere.length === 0 && <span className="ap-muted">{t("No cubes here")}</span>}
            {cubesHere.map((color) => (
              <button key={color} className="ap-btn" onClick={() => send("treat_disease", { color })}>
                <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} /> {myCity.disease[color]}
              </button>
            ))}
          </div>

          {!myCity.isResearchStation && (
            <>
              <div className="ap-title">{t("Research station")}</div>
              {state.research_stations_left <= 0 && (
                <select value={removeCity} onChange={(e) => setRemoveCity(e.target.value)}>
                  <option value="">{t("station to move…")}</option>
                  {stations.map((s) => <option key={s} value={s}>{tn(s)}</option>)}
                </select>
              )}
              <button className="ap-btn ap-build" onClick={buildStation}>
                {t(isOps ? "Build in {city}" : "Build in {city} (discard card)", { city: tn(me.city) })}
              </button>
            </>
          )}

          {othersHere.length > 0 && (
            <>
              <div className="ap-title ap-share">{t("Share knowledge")}</div>
              <select value={shareWith?.id} onChange={(e) => setShare({ ...share, playerId: e.target.value })}>
                {othersHere.map((p) => <option key={p.id} value={p.id}>{p.name} ({tn(p.role)})</option>)}
              </select>
              <div className="ap-row">
                <select value={share.direction} onChange={(e) => setShare({ ...share, direction: e.target.value })}>
                  <option value="give">{t("Give")}</option>
                  <option value="take">{t("Take")}</option>
                </select>
                <select value={share.card} onChange={(e) => setShare({ ...share, card: e.target.value })}>
                  {shareable.length === 0 && <option value="">{t("no card to share")}</option>}
                  {shareable.map((c) => <option key={c.name} value={c.name}>{tn(c.name)}</option>)}
                </select>
              </div>
              <button className="ap-btn" onClick={shareKnowledge} disabled={shareable.length === 0}>{t("Share card")}</button>
            </>
          )}

          {myCity.isResearchStation && cureColors.length > 0 && (
            <>
              <div className="ap-title">{t("Discover a cure ({n} cards)", { n: neededForCure })}</div>
              <div className="ap-muted">{t("Click cards in your hand to choose them, or let the server pick.")}</div>
              <div className="ap-row wrap">
                {cureColors.map((color) => (
                  <button key={color} className="ap-btn primary" onClick={() => discoverCure(color)}>
                    <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} /> {t("Cure {color}", { color: tn(color) })}
                  </button>
                ))}
              </div>
            </>
          )}

          {me.role === "Contingency Planner" && !me.stored_event && discardEvents.length > 0 && (
            <>
              <div className="ap-title">{t("Store an event")}</div>
              <div className="ap-row wrap">
                {discardEvents.map((c) => (
                  <button key={c.name} className="ap-btn" onClick={() => send("take_event", { card: c.name })}>{tn(c.name)}</button>
                ))}
              </div>
            </>
          )}

          <button className="ap-btn ghost" onClick={endActions}>{t("End actions")}</button>
        </div>
      )}

      {playing && myTurn && state.phase === "infect" && (
        <div className="ap-section">
          <button className="ap-btn primary big" onClick={() => send("infect_cities")}>
            {state.one_quiet_night ? t("End turn (quiet night)") : t("Infect {n} cities & end turn", { n: state.infection_rate_value })}
          </button>
          <div className="ap-muted">{t("Event cards can't be played until the next turn.")}</div>
        </div>
      )}

      {playing && !forecaster && state.phase === "epidemic_pause" && (
        <div className="ap-section ap-dialog">
          <div className="ap-warning">{t("Two epidemics in a row!")}</div>
          <div className="ap-muted">{t("The first one is resolved. Anyone can play event cards now.")}</div>
          {myTurn
            ? <button className="ap-btn primary big" onClick={() => send("continue_drawing")}>{t("Resolve the second epidemic")}</button>
            : <div className="ap-muted">{t("Waiting for {name} to continue…", { name: current.name })}</div>}
        </div>
      )}

      {/* ── Hand ── */}
      <div className="ap-section ap-hand">
        <div className="ap-title">
          {t("Your hand ({n}/{max})", { n: me.hand.length, max: HAND_LIMIT })}
          <button className="ap-link" onClick={() => navigate(`/hands/${lobbyId}`)}>{t("all hands →")}</button>
        </div>
        {readyColors.length > 0 && !myCity.isResearchStation && (
          <div className="ap-hint">
            {t("Enough cards to cure {colors} — go to a research station", { colors: readyColors.map(tn).join(" " + t("and") + " ") })}
            {stations.length ? ` (${stations.map(tn).join(", ")})` : ""}.
          </div>
        )}
        {canAct && shareHints.length > 0 && (
          <div className="ap-hint">{shareHints.join(". ")} — {t("Share knowledge, above.")}</div>
        )}
        {mustDiscard && <div className="ap-warning">
          {t(eventsAllowed ? "Over the hand limit: discard or play an event." : "Over the hand limit: discard.")}
        </div>}
        {me.hand.length === 0 && <span className="ap-muted">{t("No cards")}</span>}
        {groupHand(me.hand, state.cures, neededForCure).map((g) => (
          <div key={g.key} className="ap-hand-group">
            <div className={`ap-hand-head ${g.color && g.cure === "none" && g.have >= g.need ? "ready" : ""}`}>
              {g.color
                ? <>
                    <span className="ap-cube" data-disease={g.color} style={{ "--c": Colors[g.color] }} />
                    <span className="ap-grow">{tn(g.color)}</span>
                    <span title={g.cure === "none" ? t("Cards of this colour toward a cure") : ""}>
                      {g.cure === "none" ? `${g.have}/${g.need}${g.have >= g.need ? " · " + t("cure ready") : ""}` : t(g.cure)}
                    </span>
                  </>
                : <span className="ap-grow">{t("Events")}</span>}
            </div>
            {g.cards.map((card) => renderCard(card))}
          </div>
        ))}
        {me.stored_event && renderCard(me.stored_event, true)}
      </div>

      {/* ── Others ── */}
      <div className="ap-section">
        <div className="ap-title">{t("Team")}</div>
        {state.players.filter((p) => p.id !== me.id).map((p) => (
          <div key={p.id} className="ap-other">
            <span className="ap-role-dot" style={{ background: ROLE_COLORS[p.role] }} />
            <span className="ap-grow"><b>{p.name}</b> {tn(p.role)} · {tn(p.city)}</span>
            {awayTag(p)}
            <span className="ap-muted">{t("{n} cards", { n: p.hand.length })}</span>
            {Object.entries(cureProgress(p)).filter(([, [h, n]]) => h >= n).map(([color]) => (
              <span key={color} className="ap-ready-badge" title={t("{name} has enough {color} cards for a cure", { name: p.name, color: tn(color) })}>
                <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} /> {t("cure ready")}
              </span>
            ))}
            <div className="ap-other-hand">
              {p.hand.map((c) => (
                <span key={c.name} className="ap-mini" style={{ borderColor: Colors[c.color] ?? "var(--event)" }}>{tn(c.name)}</span>
              ))}
              {p.stored_event && <span className="ap-mini">{tn(p.stored_event.name)} {t("(stored)")}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* ── Log ── */}
      <div className="ap-section">
        <div className="ap-title">{t("Log")}</div>
        <ul className="ap-log">
          {state.log.slice(0, 25).map((line, i) => <li key={i}>{tLog(line)}</li>)}
        </ul>
      </div>
    </div>
  );
}
