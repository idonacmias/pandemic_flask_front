import { useState, useEffect, useCallback, useRef } from "react";
import { loginPath } from "../lib/loginRedirect.js";
import { useNavigate, useLocation, useParams } from "react-router";
import { StageProvider } from "../context/StageContext.jsx";
import { useSocket, SERVER_URL } from "../context/SocketContext.jsx";
import GameSummary from "./GameSummary.jsx";
import Tutorial from "./Tutorial.jsx";
import { useUser } from "../context/UserContext";
import "../styles/Game.css";
import Board from "./Board.jsx";
import GameChat from "./GameChat.jsx";
import useTurnAlert, { needsMe } from "./useTurnAlert.js";
import PanelToggle from "./PanelToggle.jsx";
import useGameSync from "./useGameSync.js";
import ActionPanel from "./ActionPanel.jsx";
import Confirm from "./Confirm.jsx";
import LogOut from "./LogOut.jsx";
import { cureCost, moveCard } from "../lib/hints.js";
import TableSection from "./TableSection.jsx";
import usePresence from "./usePresence.js";
import { playSound, soundFor } from "../lib/sounds.js";
import { useSettings } from "../context/SettingsContext";
import { t, tn, tLog, tError } from "../lib/i18n.js";


export default function Game() {
  return (
    <StageProvider>
      <GameBoard />
    </StageProvider>
  );
}

function GameBoard() {
  const { id } = useParams();
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();

  const game = useGameSync(socket, id);
  const presence = usePresence(socket, id);
  const { settings, update: updateSettings } = useSettings();
  const [ask, setAsk] = useState(null);       // a warning waiting for an answer (Confirm)
  // Covering: playing the turns of a player who is away (commands carry
  // as_player); stops by itself when they come back.
  const [coverFor, setCoverFor] = useState(null);
  useEffect(() => {
    if (coverFor && presence?.online.includes(coverFor)) setCoverFor(null);
  }, [coverFor, presence]);
  const actingId = coverFor ?? user?.id;
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);        // the end-of-game statistics
  const [forecastCards, setForecastCards] = useState(null);   // only ever sent to us

  // What a click on the map does:
  //   { type: "move" }                       move (with the options in `move`)
  //   { type: "airlift", pawnId }            play Airlift on that city
  //   { type: "grant", removeCity }          play Government Grant on that city
  const [mapMode, setMapMode] = useState({ type: "move" });
  const [move, setMove] = useState({ moveType: "", pawnId: "", card: "" });

  // Small screens: the panel is a drawer over the map. Choosing how to move
  // or an event card's city happens on the map, so close it then.
  const [panelOpen, setPanelOpen] = useState(false);
  useEffect(() => { setPanelOpen(false); }, [mapMode.type, move.moveType]);

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) { navigate(loginPath(location.pathname)); return; }
  }, [user, navigate, location.pathname]);

  // ── Errors and the private Forecast cards (the game itself: useGameSync) ──
  useEffect(() => {
    if (!socket) return;

    const onError = ({ msg }) => setError(msg);
    const onForecast = ({ cards }) => setForecastCards(cards);
    const onRematch = ({ lobby_id, room }) => { if (lobby_id === id) navigate(`/room/${room}`); };
    const onClosed = ({ lobby_id, msg }) => {       // (private, or the players removed us)
      if (lobby_id === id) navigate("/lobbies", { state: { notice: tError(msg) } });
    };
    socket.on("game_error", onError);
    socket.on("game_closed", onClosed);
    socket.on("forecast_cards", onForecast);
    socket.on("rematch_room", onRematch);
    return () => {
      socket.off("rematch_room", onRematch);
      socket.off("forecast_cards", onForecast);
      socket.off("game_error", onError);
      socket.off("game_closed", onClosed);
    };
  }, [socket, id, navigate]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const send = useCallback((event, payload = {}) => {
    setError("");
    socket.emit(event, { lobby_id: id, ...payload, ...(coverFor ? { as_player: coverFor } : {}) });
  }, [socket, id, coverFor]);

  const state = game?.game_state;
  const isPlayer = !!state?.players.some((p) => p.id === user?.id);

  useTurnAlert(state, user?.id);

  // Small screens: the map is larger than the screen (it scrolls), so start
  // with my pawn in view.
  const scrolledToMe = useRef(false);
  useEffect(() => {
    if (scrolledToMe.current || !state || !user) return;
    const me = state.players.find((p) => p.id === user.id) ?? state.players[state.current_player];
    const node = me && document.querySelector(`.stage .city-node[data-city="${me.city}"]`);
    if (!node) return;
    scrolledToMe.current = true;
    const layout = node.closest(".game-layout");
    if (layout.scrollWidth > layout.clientWidth || layout.scrollHeight > layout.clientHeight) {
      node.scrollIntoView({ block: "center", inline: "center" });
    }
  }, [state, user]);

  // Cities the current move would reach (only on my turn, in move mode):
  // the server sends every option; keep the pawn and movement chosen in the panel.
  const reachable = (() => {
    if (!state || mapMode.type !== "move" || !game?.moves) return null;
    const pawnId = move.pawnId || actingId;
    const all = game.moves[pawnId];
    if (!all || state.players[state.current_player]?.id !== actingId) return null;
    if (!move.moveType) return all;
    const only = {};
    for (const [city, ways] of Object.entries(all)) {
      const match = ways.filter((w) => w.type === move.moveType);
      if (match.length) only[city] = match;
    }
    return only;
  })();

  // A costly move: ask first (unless the warnings are off in Settings).
  const askFirst = useCallback((text, onYes) => {
    if (settings.warnings === false) onYes();
    else setAsk({ text, onYes });
  }, [settings.warnings]);
  const closeAsk = useCallback(() => setAsk(null), []);

  const onCityClick = (cityName) => {
    if (!state) return;
    if (mapMode.type === "airlift") {
      send("play_event", { card: "Airlift", city: cityName, pawn_id: mapMode.pawnId });
      setMapMode({ type: "move" });
    } else if (mapMode.type === "grant") {
      send("play_event", { card: "Government Grant", city: cityName, remove_city: mapMode.removeCity });
      setMapMode({ type: "move" });
    } else {
      const go = () => send("move_player", {
        city: cityName,
        move_type: move.moveType,
        pawn_id: move.pawnId,
        card: move.card,
      });
      const mover = state.players.find((p) => p.id === actingId);
      const card = reachable?.[cityName] && moveCard(reachable[cityName], move);
      const cost = card && mover && cureCost(state, mover, card);
      if (cost) {
        askFirst(t("This move discards {card}, one of your {n} {color} cards toward a cure ({need} needed).",
                   { card: tn(card), n: cost.n, color: tn(cost.color), need: cost.need }), go);
      } else go();
    }
  };

  // The game is over: fetch its statistics (saved by the server as it ended).
  const finished = !!state && state.status !== "playing";
  useEffect(() => {
    if (!finished) return;
    let gone = false;
    fetch(`${SERVER_URL}/game/${id}/stats`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (!gone) setStats(s ?? { error: true }); })
      .catch(() => { if (!gone) setStats({ error: true }); });
    return () => { gone = true; };
  }, [finished, id]);

  const renderGameOver = () => {
    if (!state || state.status === "playing") return null;
    const won = state.status === "won";
    return (
      <div className="game-over">
        <div className={`game-over-box ${won ? "won" : "lost"}`}>
          <h2>{won ? t("Victory!") : t("Defeat")}</h2>
          <p>{tLog(state.result)}</p>
          {stats?.error
            ? <p className="game-over-stats">
                {t("Turns: {turns} · Outbreaks: {outbreaks} · Cures: {cures}/4", { turns: state.turn_number, outbreaks: state.outbreaks,
                  cures: Object.values(state.cures).filter((c) => c !== "none").length })}
              </p>
            : <GameSummary stats={stats} />}
          {presence?.rematch && isPlayer && <p className="game-over-stats">{t("A rematch room is open.")}</p>}
          <div className="game-over-actions">
            {isPlayer && (
              <button className="btn primary" onClick={() => socket.emit("rematch", { lobby_id: id })}>
                {presence?.rematch ? t("Join the rematch →") : t("Play again")}
              </button>
            )}
            {isPlayer && <button className="btn ghost" onClick={() => navigate(`/replay/${id}`)}>{t("Watch the replay")}</button>}
            {won && <button className="btn ghost" onClick={() => navigate("/highscores")}>{t("See the high scores")}</button>}
            <button className={`btn ${isPlayer ? "ghost" : "primary"}`} onClick={() => navigate("/lobbies")}>{t("Back to lobbies")}</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`game-layout${panelOpen ? " panel-open" : ""}`}>
      <a href="#map-keys" className="skip-link" onClick={(e) => {
        e.preventDefault();
        setPanelOpen(false);
        document.querySelector('.stage .city-node[tabindex="0"]')?.focus();
      }}>{t("Skip to the map")}</a>
      {state && <PanelToggle open={panelOpen} setOpen={setPanelOpen} alert={!!needsMe(state, actingId)} />}
      {state && (
        <ActionPanel
          state={state}
          userId={actingId}
          lobbyId={id}
          send={send}
          mapMode={mapMode}
          setMapMode={setMapMode}
          move={move}
          setMove={setMove}
          undo={game?.undo}
          unlimitedUndo={!!game?.unlimited_undo}
          forecastCards={forecastCards}
          clearForecast={() => setForecastCards(null)}
          online={presence?.online ?? null}
          askFirst={askFirst}
        >
          {/* Leaving keeps the seat: the game is under "Your games in progress" */}
          <nav className="ap-leave" aria-label={t("Leave the game page")}>
            <button className="ap-btn" onClick={() => navigate("/lobbies")}>{t("← Lobbies")}</button>
            <LogOut className="ap-btn" inGame />
          </nav>
          <TableSection state={state} presence={presence} userId={user?.id}
                        coverFor={coverFor} setCoverFor={setCoverFor} send={send}
                        confirm={(ask) => setAsk({ ...ask, always: true })} />
        </ActionPanel>
      )}
      <Board state={state} onCityClick={isPlayer ? onCityClick : undefined} reachable={reachable}
             onNewLines={(lines) => { const s = settings.soundEffects && soundFor(lines); if (s) playSound(s); }}>
        {error && <div className="game-toast" role="alert" onClick={() => setError("")}>{tError(error)}</div>}
        {renderGameOver()}
        {game?.tutorial && isPlayer && state.status === "playing" && (() => {
          const me = state.players.find((p) => p.id === actingId);
          const current = state.players[state.current_player];
          return <Tutorial lobbyId={id} ctx={{ state, me, current, myTurn: current?.id === actingId,
                                               moves: game.moves?.[actingId] ?? {} }} />;
        })()}
      </Board>
      {user && <GameChat lobbyId={id} userId={user.id} players={state?.players} />}
      <Confirm ask={ask} onClose={closeAsk} onStopAsking={() => updateSettings({ warnings: false })} />
    </div>
  );
}
