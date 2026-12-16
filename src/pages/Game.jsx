import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { StageProvider } from "../context/StageContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { useUser } from "../context/UserContext";
import "../styles/Game.css";
import Board from "./Board.jsx";
import GameChat from "./GameChat.jsx";
import useTurnAlert, { needsMe } from "./useTurnAlert.js";
import PanelToggle from "./PanelToggle.jsx";
import useGameSync from "./useGameSync.js";
import ActionPanel from "./ActionPanel.jsx";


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

  const game = useGameSync(socket, id);
  const [error, setError] = useState("");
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
    if (!user) { navigate("/"); return; }
  }, [user, navigate]);

  // ── Errors and the private Forecast cards (the game itself: useGameSync) ──
  useEffect(() => {
    if (!socket) return;

    const onError = ({ msg }) => setError(msg);
    const onForecast = ({ cards }) => setForecastCards(cards);
    socket.on("game_error", onError);
    socket.on("forecast_cards", onForecast);
    return () => {
      socket.off("forecast_cards", onForecast);
      socket.off("game_error", onError);
    };
  }, [socket, id]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const send = useCallback((event, payload = {}) => {
    setError("");
    socket.emit(event, { lobby_id: id, ...payload });
  }, [socket, id]);

  const state = game?.game_state;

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
    const pawnId = move.pawnId || user?.id;
    const all = game.moves[pawnId];
    if (!all || state.players[state.current_player]?.id !== user?.id) return null;
    if (!move.moveType) return all;
    const only = {};
    for (const [city, ways] of Object.entries(all)) {
      const match = ways.filter((w) => w.type === move.moveType);
      if (match.length) only[city] = match;
    }
    return only;
  })();

  const onCityClick = (cityName) => {
    if (!state) return;
    if (mapMode.type === "airlift") {
      send("play_event", { card: "Airlift", city: cityName, pawn_id: mapMode.pawnId });
      setMapMode({ type: "move" });
    } else if (mapMode.type === "grant") {
      send("play_event", { card: "Government Grant", city: cityName, remove_city: mapMode.removeCity });
      setMapMode({ type: "move" });
    } else {
      send("move_player", {
        city: cityName,
        move_type: move.moveType,
        pawn_id: move.pawnId,
        card: move.card,
      });
    }
  };

  const renderGameOver = () => {
    if (!state || state.status === "playing") return null;
    const won = state.status === "won";
    return (
      <div className="game-over">
        <div className={`game-over-box ${won ? "won" : "lost"}`}>
          <h2>{won ? "Victory!" : "Defeat"}</h2>
          <p>{state.result}</p>
          <p className="game-over-stats">
            Turns: {state.turn_number} · Outbreaks: {state.outbreaks} · Cures: {
              Object.values(state.cures).filter((c) => c !== "none").length}/4
          </p>
          <div className="game-over-actions">
            <button className="btn ghost" onClick={() => navigate(`/replay/${id}`)}>Watch the replay</button>
            <button className="btn primary" onClick={() => navigate("/lobbies")}>Back to lobbies</button>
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
      }}>Skip to the map</a>
      {state && <PanelToggle open={panelOpen} setOpen={setPanelOpen} alert={!!needsMe(state, user?.id)} />}
      {state && (
        <ActionPanel
          state={state}
          userId={user?.id}
          lobbyId={id}
          send={send}
          mapMode={mapMode}
          setMapMode={setMapMode}
          move={move}
          setMove={setMove}
          undo={game?.undo}
          forecastCards={forecastCards}
          clearForecast={() => setForecastCards(null)}
        />
      )}
      <Board state={state} onCityClick={onCityClick} reachable={reachable}>
        {error && <div className="game-toast" role="alert" onClick={() => setError("")}>{error}</div>}
        {renderGameOver()}
      </Board>
      {user && <GameChat lobbyId={id} userId={user.id} />}
    </div>
  );
}
