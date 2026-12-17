import { useEffect } from "react";
import { loginPath } from "../lib/loginRedirect.js";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext.jsx";
import { useUser } from "../context/UserContext";
import { ROLE_COLORS } from "./Players.jsx";
import ResearchCard from "./ResearchCard.jsx";
import "../styles/Hands.css";
import useGameSync from "./useGameSync.js";

const cardDescription = (card) =>
  card.description ?? (card.population != null ? `Pop. ${card.population.toLocaleString()}` : "");

export default function Hands() {
  const { id } = useParams();
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user) { navigate(loginPath(location.pathname)); return; }
  }, [user, navigate, location.pathname]);

  const game = useGameSync(socket, id);

  const players = game?.game_state?.players ?? [];

  return (
    <div className="hands-page">
      <header className="hands-header">
        <button className="btn ghost" onClick={() => navigate(`/game/${id}`)}>← Back to board</button>
        <h2>Player hands</h2>
      </header>

      {!game && <div className="empty">Loading hands...</div>}

      <div className="hands-list">
        {players.map((player) => {
          const hand = player.hand ?? [];
          const isMe = player.id === user?.id;
          return (
            <section key={player.id} className={`hand-row ${isMe ? "me" : ""}`}>
              <div className="hand-owner">
                <span className="hand-role-dot" style={{ background: ROLE_COLORS[player.role] ?? "#888" }} />
                <span className="hand-name">{player.name}{isMe && " (you)"}</span>
                <span className="hand-role">{player.role}</span>
                <span className="count">{hand.length}</span>
              </div>
              <div className="hand-cards">
                {hand.length === 0 && <span className="hand-empty">No cards</span>}
                {hand.map((card) => (
                  <ResearchCard
                    key={`${player.id}-${card.name}`}
                    title={card.name}
                    description={cardDescription(card)}
                    color={card.color}
                    flippable={false}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}