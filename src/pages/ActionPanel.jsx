import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Colors } from "./Colors.jsx";
import { groupHand } from "../lib/hand.js";
import { ROLE_COLORS } from "./Players.jsx";
import "../styles/ActionPanel.css";

const DISEASES = ["Blue", "Yellow", "Black", "Red"];
const HAND_LIMIT = 7;

const MOVE_TYPES = [
  { value: "",                  label: "Auto (free moves first)" },
  { value: "driving",           label: "Drive / Ferry" },
  { value: "shuttle_flight",    label: "Shuttle flight" },
  { value: "direct_flight",     label: "Direct flight" },
  { value: "charter_flight",    label: "Charter flight" },
];

const ROLE_HELP = {
  "Dispatcher": "Move other pawns as your own (they must agree); move any pawn to a city with another pawn.",
  "Medic": "Treat removes all cubes of a color; cured diseases are cleared where you stand.",
  "Scientist": "Needs only 4 cards of a color to discover a cure.",
  "Researcher": "May give any city card when sharing knowledge.",
  "Operations Expert": "Build stations without a card; once a turn fly from a station anywhere by discarding any city card.",
  "Contingency Planner": "Action: take an event from the discard pile and store it (played later, then removed).",
  "Quarantine Specialist": "Stops cubes being placed in your city and its neighbours.",
};

// userId: whose seat the panel shows (normally the user; another player's
// while covering for them). online: ids of the players who have the game
// open (null: not known yet). children: shown at the top (TableSection).
export default function ActionPanel({ state, userId, lobbyId, send, mapMode, setMapMode, move, setMove,
                                     undo, forecastCards, clearForecast, online = null, children }) {
  const navigate = useNavigate();
  const [share, setShare] = useState({ playerId: "", card: "", direction: "give" });
  const [cureCards, setCureCards] = useState([]);
  const [removeCity, setRemoveCity] = useState("");
  const [eventDialog, setEventDialog] = useState(null);   // { card, ... }

  // Forecast: the server sends the top 6 infection cards to us alone; put them in the dialog.
  useEffect(() => {
    if (eventDialog?.card === "Forecast" && !eventDialog.order && forecastCards) {
      setEventDialog((d) => ({ ...d, order: forecastCards.map((c) => c.name) }));
    }
  }, [forecastCards, eventDialog]);

  // Undo: the server says whose action can be taken back next (lib/undo.py).
  const canUndo = undo?.player_id === userId;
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
  const canAct = playing && myTurn && state.phase === "actions";
  const mustDiscard = playing && state.phase === "discard" && state.pending_discard === userId;
  // Events: during the action phase, or between two epidemics drawn in a row - never after drawing.
  const eventsAllowed = playing && (
    state.phase === "actions" || state.phase === "epidemic_pause" ||
    (state.phase === "discard" && state.resume_phase === "actions"));
  const pendingPlayer = state.players.find((p) => p.id === state.pending_discard);
  const stations = Object.entries(state.cities).filter(([, c]) => c.isResearchStation).map(([n]) => n);

  // ── Phase line ─────────────────────────────────────────────────────────────
  const phaseText = () => {
    if (!playing) return state.status === "won" ? "Game won!" : "Game lost";
    if (state.phase === "discard") return `${pendingPlayer?.name} must discard to ${HAND_LIMIT}`;
    if (state.phase === "epidemic_pause") return `${current.name}: second epidemic coming!`;
    if (state.phase === "infect") return `${current.name}: infect cities (${state.one_quiet_night ? "quiet night" : state.infection_rate_value + " cards"})`;
    return `${current.name}: ${state.actions_left} action${state.actions_left === 1 ? "" : "s"} left`;
  };

  const awayTag = (p) => online && !online.includes(p.id) && <span className="ap-away-tag">away</span>;

  // Watching (not one of the players): the state of the game, the team, the log.
  if (!me) {
    return (
      <div className="action-panel" id="side-panel">
        {children}
        <div className="ap-section">
          <div className="ap-turn">
            <span className="ap-role-dot" style={{ background: ROLE_COLORS[current.role] }} />
            <b>Turn {state.turn_number}</b> <span className="ap-muted">· you are watching</span>
          </div>
          <div className={`ap-phase ${state.phase}`}>{phaseText()}</div>
        </div>
        <div className="ap-section">
          <div className="ap-title">Players</div>
          {state.players.map((p) => (
            <div key={p.id} className="ap-other">
              <span className="ap-role-dot" style={{ background: ROLE_COLORS[p.role] }} />
              <span className="ap-grow"><b>{p.name}</b> {p.role} · {p.city}</span>
              {awayTag(p)}
              <span className="ap-muted">{p.hand.length} cards</span>
            </div>
          ))}
        </div>
        <div className="ap-section">
          <div className="ap-title">Log</div>
          <ul className="ap-log">{state.log.slice(0, 25).map((line, i) => <li key={i}>{line}</li>)}</ul>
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
  const buildStation = () =>
    send("build_research_station", { remove_city: state.research_stations_left <= 0 ? removeCity : undefined });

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
    if (card === "One Quiet Night") { send("play_event", { card }); return; }
    if (card === "Forecast") {
      clearForecast();
      send("forecast_peek");        // the deck is secret: ask for our private look
      setEventDialog({ card, order: null });
      return;
    }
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

  const moveForecast = (i, delta) => {
    const order = [...eventDialog.order];
    const j = i + delta;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setEventDialog({ ...eventDialog, order });
  };

  const renderEventDialog = () => {
    if (!eventDialog) return null;
    const close = () => setEventDialog(null);
    const { card } = eventDialog;
    return (
      <div className="ap-section ap-dialog">
        <div className="ap-title">{card}</div>
        {card === "Forecast" && (
          <>
            <p className="ap-muted">{eventDialog.order ? "Top of the infection deck first (only you see these):" : "Looking at the infection deck…"}</p>
            {(eventDialog.order ?? []).map((name, i) => (
              <div key={name} className="ap-row">
                <span className="ap-grow">{i + 1}. {name}</span>
                <button className="ap-btn small" onClick={() => moveForecast(i, -1)}>↑</button>
                <button className="ap-btn small" onClick={() => moveForecast(i, 1)}>↓</button>
              </div>
            ))}
            <button className="ap-btn primary" disabled={!eventDialog.order}
                    onClick={() => { send("play_event", { card, order: eventDialog.order }); close(); }}>Confirm</button>
          </>
        )}
        {card === "Resilient Population" && (
          <>
            <select value={eventDialog.choice} onChange={(e) => setEventDialog({ ...eventDialog, choice: e.target.value })}>
              {state.discard_infection_cards.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
            <button className="ap-btn primary" onClick={() => { send("play_event", { card, infection_card: eventDialog.choice }); close(); }}>Remove card</button>
          </>
        )}
        {card === "Airlift" && (
          <>
            <label className="ap-label">Pawn</label>
            <select value={eventDialog.pawnId} onChange={(e) => setEventDialog({ ...eventDialog, pawnId: e.target.value })}>
              {state.players.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.city})</option>)}
            </select>
            <button className="ap-btn primary" onClick={() => { setMapMode({ type: "airlift", pawnId: eventDialog.pawnId }); close(); }}>Choose city on map</button>
          </>
        )}
        <button className="ap-btn" onClick={close}>Cancel</button>
      </div>
    );
  };

  // ── Dispatcher permission ──────────────────────────────────────────────────
  const renderRequest = () => {
    const req = state.pending_request;
    if (!req || !playing) return null;
    const from = state.players.find((p) => p.id === req.from_id);
    const pawn = state.players.find((p) => p.id === req.pawn_id);
    const how = req.move_type.replace("_", " ") + (req.card ? `, discarding ${req.card}` : "");
    return (
      <div className="ap-section ap-dialog">
        {req.pawn_id === me.id ? (
          <>
            <div><b>{from?.name}</b> (Dispatcher) wants to move you to <b>{req.city}</b> ({how}).</div>
            <div className="ap-row">
              <button className="ap-btn primary" onClick={() => send("answer_request", { accept: true })}>Accept</button>
              <button className="ap-btn danger" onClick={() => send("answer_request", { accept: false })}>Decline</button>
            </div>
          </>
        ) : req.from_id === me.id ? (
          <>
            <div>Waiting for <b>{pawn?.name}</b> to agree to move to {req.city}…</div>
            <button className="ap-btn" onClick={() => send("answer_request", { accept: false })}>Withdraw</button>
          </>
        ) : (
          <div className="ap-muted">{from?.name} asked {pawn?.name} to move to {req.city}.</div>
        )}
      </div>
    );
  };

  // ── Hand ───────────────────────────────────────────────────────────────────
  const renderCard = (card, stored = false) => (
    <div key={`${card.name}-${stored}`} className={`ap-card ${card.type} ${cureCards.includes(card.name) ? "selected" : ""}`}
         title={card.description ?? ""}>
      <span className="ap-card-dot" style={{ background: Colors[card.color] ?? "var(--event)" }} />
      {card.type === "city" ? (
        <button type="button" className="ap-grow ap-card-pick" aria-pressed={cureCards.includes(card.name)}
                title="Select for a cure" onClick={() => toggleCureCard(card.name)}>
          {card.name}{stored && " (stored)"}
        </button>
      ) : (
        <span className="ap-grow">{card.name}{stored && " (stored)"}</span>
      )}
      {card.type === "event" && eventsAllowed && (
        <button className="ap-btn small" onClick={() => playEvent(card.name)}>Play</button>
      )}
      {mustDiscard && !stored && (
        <button className="ap-btn small danger" onClick={() => send("discard_card", { card: card.name })}>Discard</button>
      )}
    </div>
  );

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
      ? [`You can give ${givable(me).map((c) => c.name).join(" / ")} to ${othersHere.map((p) => p.name).join(" or ")}`] : [],
    ...othersHere.filter((p) => givable(p).length).map((p) => `${p.name} can give you ${givable(p).map((c) => c.name).join(" / ")}`),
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
          <b>Turn {state.turn_number}</b>
          {myTurn && playing && <span className="ap-you">your turn</span>}
        </div>
        <div className={`ap-phase ${state.phase}`}>{phaseText()}</div>
        <div className="ap-stats">
          <span>Rate {state.infection_rate_value}</span>
          <span>Outbreaks {state.outbreaks}/8</span>
          <span>Deck {state.player_cards_count}</span>
          <span>Stations left {state.research_stations_left}</span>
        </div>
        <div className="ap-stats">
          {DISEASES.map((c) => (
            <span key={c} title={`${c}: ${state.cures[c]}`}>
              <span className="ap-cube" data-disease={c} style={{ "--c": Colors[c] }} />
              {state.cubes_left[c]}{state.cures[c] === "cured" ? " ✓" : state.cures[c] === "eradicated" ? " ✗" : ""}
            </span>
          ))}
        </div>
      </div>

      {eventPrompt && (
        <div className="ap-section ap-event-prompt" role="status">
          You can play {myEvents.map((c) => c.name).join(" or ")} now, on {current.name}'s turn: use Play in your hand.
        </div>
      )}

      {/* ── Undo + replay ── */}
      <div className="ap-section ap-undo-row">
        <button className="ap-btn" disabled={!canUndo} onClick={() => send("undo")}
                title={canUndo ? `Undo: ${undo.label} (Ctrl+Z)`
                  : undo ? "Only the player who did the last action can undo it"
                  : "Nothing to undo - only actions since cards were last drawn"}>
          ↶ Undo
        </button>
        {canUndo && <span className="ap-undo-label">{undo.label}</span>}
        <button className="ap-btn ghost" onClick={() => navigate(`/replay/${lobbyId}`)}
                title="Watch the game so far, step by step">▶ Replay</button>
      </div>

      {/* ── Me ── */}
      <div className="ap-section">
        <div className="ap-turn">
          <span className="ap-role-dot" style={{ background: ROLE_COLORS[me.role] }} />
          <b>{me.role}</b> in {me.city}
        </div>
        <div className="ap-muted">{ROLE_HELP[me.role]}</div>
      </div>

      {renderRequest()}

      {mapMode.type !== "move" && (
        <div className="ap-section ap-dialog">
          <b>Click a city on the map</b> for {mapMode.type === "airlift" ? "Airlift" : "Government Grant"}
          <button className="ap-btn" onClick={() => setMapMode({ type: "move" })}>Cancel</button>
        </div>
      )}
      {renderEventDialog()}

      {/* ── Actions ── */}
      {canAct && (
        <div className="ap-section">
          <div className="ap-title">Move — click a city</div>
          <div className="ap-legend">
            <span><i className="ring free" /> free</span>
            <span><i className="ring costly" /> costs a card</span>
          </div>
          {isDispatcher && (
            <select value={move.pawnId} onChange={(e) => setMove({ ...move, pawnId: e.target.value })}>
              {state.players.map((p) => (
                <option key={p.id} value={p.id === me.id ? "" : p.id}>{p.id === me.id ? "Move myself" : `Move ${p.name} (${p.city})`}</option>
              ))}
            </select>
          )}
          <select value={move.moveType} onChange={(e) => setMove({ ...move, moveType: e.target.value })}>
            {moveTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          {move.moveType === "operations_flight" && (
            <select value={move.card} onChange={(e) => setMove({ ...move, card: e.target.value })}>
              <option value="">card to discard…</option>
              {cityCards.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          )}

          <div className="ap-title">Treat disease</div>
          <div className="ap-row wrap">
            {cubesHere.length === 0 && <span className="ap-muted">No cubes here</span>}
            {cubesHere.map((color) => (
              <button key={color} className="ap-btn" onClick={() => send("treat_disease", { color })}>
                <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} /> {myCity.disease[color]}
              </button>
            ))}
          </div>

          {!myCity.isResearchStation && (
            <>
              <div className="ap-title">Research station</div>
              {state.research_stations_left <= 0 && (
                <select value={removeCity} onChange={(e) => setRemoveCity(e.target.value)}>
                  <option value="">station to move…</option>
                  {stations.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
              <button className="ap-btn" onClick={buildStation}>
                Build in {me.city}{isOps ? "" : " (discard card)"}
              </button>
            </>
          )}

          {othersHere.length > 0 && (
            <>
              <div className="ap-title">Share knowledge</div>
              <select value={shareWith?.id} onChange={(e) => setShare({ ...share, playerId: e.target.value })}>
                {othersHere.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}
              </select>
              <div className="ap-row">
                <select value={share.direction} onChange={(e) => setShare({ ...share, direction: e.target.value })}>
                  <option value="give">Give</option>
                  <option value="take">Take</option>
                </select>
                <select value={share.card} onChange={(e) => setShare({ ...share, card: e.target.value })}>
                  {shareable.length === 0 && <option value="">no card to share</option>}
                  {shareable.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <button className="ap-btn" onClick={shareKnowledge} disabled={shareable.length === 0}>Share card</button>
            </>
          )}

          {myCity.isResearchStation && cureColors.length > 0 && (
            <>
              <div className="ap-title">Discover a cure ({neededForCure} cards)</div>
              <div className="ap-muted">Click cards in your hand to choose them, or let the server pick.</div>
              <div className="ap-row wrap">
                {cureColors.map((color) => (
                  <button key={color} className="ap-btn primary" onClick={() => discoverCure(color)}>
                    <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} /> Cure {color}
                  </button>
                ))}
              </div>
            </>
          )}

          {me.role === "Contingency Planner" && !me.stored_event && discardEvents.length > 0 && (
            <>
              <div className="ap-title">Store an event</div>
              <div className="ap-row wrap">
                {discardEvents.map((c) => (
                  <button key={c.name} className="ap-btn" onClick={() => send("take_event", { card: c.name })}>{c.name}</button>
                ))}
              </div>
            </>
          )}

          <button className="ap-btn ghost" onClick={() => send("pass_turn")}>End actions</button>
        </div>
      )}

      {playing && myTurn && state.phase === "infect" && (
        <div className="ap-section">
          <button className="ap-btn primary big" onClick={() => send("infect_cities")}>
            {state.one_quiet_night ? "End turn (quiet night)" : `Infect ${state.infection_rate_value} cities & end turn`}
          </button>
          <div className="ap-muted">Event cards can't be played until the next turn.</div>
        </div>
      )}

      {playing && state.phase === "epidemic_pause" && (
        <div className="ap-section ap-dialog">
          <div className="ap-warning">Two epidemics in a row!</div>
          <div className="ap-muted">The first one is resolved. Anyone can play event cards now.</div>
          {myTurn
            ? <button className="ap-btn primary big" onClick={() => send("continue_drawing")}>Resolve the second epidemic</button>
            : <div className="ap-muted">Waiting for {current.name} to continue…</div>}
        </div>
      )}

      {/* ── Hand ── */}
      <div className="ap-section">
        <div className="ap-title">
          Your hand ({me.hand.length}/{HAND_LIMIT})
          <button className="ap-link" onClick={() => navigate(`/hands/${lobbyId}`)}>all hands →</button>
        </div>
        {readyColors.length > 0 && !myCity.isResearchStation && (
          <div className="ap-hint">
            Enough cards to cure {readyColors.join(" and ")} — go to a research station
            {stations.length ? ` (${stations.join(", ")})` : ""}.
          </div>
        )}
        {canAct && shareHints.length > 0 && (
          <div className="ap-hint">{shareHints.join(". ")} — Share knowledge, above.</div>
        )}
        {mustDiscard && <div className="ap-warning">
          Over the hand limit: discard{eventsAllowed ? " or play an event" : ""}.
        </div>}
        {me.hand.length === 0 && <span className="ap-muted">No cards</span>}
        {groupHand(me.hand, state.cures, neededForCure).map((g) => (
          <div key={g.key} className="ap-hand-group">
            <div className={`ap-hand-head ${g.color && g.cure === "none" && g.have >= g.need ? "ready" : ""}`}>
              {g.color
                ? <>
                    <span className="ap-cube" data-disease={g.color} style={{ "--c": Colors[g.color] }} />
                    <span className="ap-grow">{g.color}</span>
                    <span title={g.cure === "none" ? "Cards of this colour toward a cure" : ""}>
                      {g.cure === "none" ? `${g.have}/${g.need}${g.have >= g.need ? " · cure ready" : ""}` : g.cure}
                    </span>
                  </>
                : <span className="ap-grow">Events</span>}
            </div>
            {g.cards.map((card) => renderCard(card))}
          </div>
        ))}
        {me.stored_event && renderCard(me.stored_event, true)}
      </div>

      {/* ── Others ── */}
      <div className="ap-section">
        <div className="ap-title">Team</div>
        {state.players.filter((p) => p.id !== me.id).map((p) => (
          <div key={p.id} className="ap-other">
            <span className="ap-role-dot" style={{ background: ROLE_COLORS[p.role] }} />
            <span className="ap-grow"><b>{p.name}</b> {p.role} · {p.city}</span>
            {awayTag(p)}
            <span className="ap-muted">{p.hand.length} cards</span>
            {Object.entries(cureProgress(p)).filter(([, [h, n]]) => h >= n).map(([color]) => (
              <span key={color} className="ap-ready-badge" title={`${p.name} has enough ${color} cards for a cure`}>
                <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} /> cure ready
              </span>
            ))}
            <div className="ap-other-hand">
              {p.hand.map((c) => (
                <span key={c.name} className="ap-mini" style={{ borderColor: Colors[c.color] ?? "var(--event)" }}>{c.name}</span>
              ))}
              {p.stored_event && <span className="ap-mini">{p.stored_event.name} (stored)</span>}
            </div>
          </div>
        ))}
      </div>

      {/* ── Log ── */}
      <div className="ap-section">
        <div className="ap-title">Log</div>
        <ul className="ap-log">
          {state.log.slice(0, 25).map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </div>
    </div>
  );
}
