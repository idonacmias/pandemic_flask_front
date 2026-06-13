import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import "../styles/Game.css";

// ── Placeholder city data (replace with real data from server later) ─────────
const CITIES = [
  { id: "atlanta",  name: "Atlanta",   x: 18, y: 38, color: "#4a90d9" },
  { id: "newyork",  name: "New York",  x: 23, y: 30, color: "#4a90d9" },
  { id: "london",   name: "London",    x: 44, y: 25, color: "#4a90d9" },
  { id: "paris",    name: "Paris",     x: 46, y: 28, color: "#4a90d9" },
  { id: "moscow",   name: "Moscow",    x: 56, y: 22, color: "#e74c3c" },
  { id: "cairo",    name: "Cairo",     x: 52, y: 40, color: "#e67e22" },
  { id: "lagos",    name: "Lagos",     x: 46, y: 48, color: "#e67e22" },
  { id: "karachi",  name: "Karachi",   x: 63, y: 38, color: "#8e44ad" },
  { id: "delhi",    name: "Delhi",     x: 67, y: 35, color: "#8e44ad" },
  { id: "mumbai",   name: "Mumbai",    x: 65, y: 43, color: "#8e44ad" },
  { id: "bangkok",  name: "Bangkok",   x: 74, y: 43, color: "#8e44ad" },
  { id: "beijing",  name: "Beijing",   x: 77, y: 28, color: "#e74c3c" },
  { id: "seoul",    name: "Seoul",     x: 82, y: 28, color: "#e74c3c" },
  { id: "tokyo",    name: "Tokyo",     x: 85, y: 32, color: "#e74c3c" },
  { id: "sydney",   name: "Sydney",    x: 84, y: 68, color: "#e74c3c" },
  { id: "santiago", name: "Santiago",  x: 24, y: 70, color: "#27ae60" },
  { id: "bogota",   name: "Bogota",    x: 22, y: 52, color: "#27ae60" },
  { id: "miami",    name: "Miami",     x: 20, y: 43, color: "#4a90d9" },
];

// ── Placeholder card hand ─────────────────────────────────────────────────────
const PLACEHOLDER_HAND = [
  { id: "c1", city: "Atlanta", color: "#4a90d9" },
  { id: "c2", city: "Tokyo",   color: "#e74c3c" },
  { id: "c3", city: "Cairo",   color: "#e67e22" },
  { id: "c4", city: "Delhi",   color: "#8e44ad" },
  { id: "c5", city: "Lagos",   color: "#e67e22" },
];

export default function Game() {
  const { id } = useParams();
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();

  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedCard, setSelectedCard] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const bottomRef = useRef(null);

  // TODO: replace all below with real game state from server
  const [hand] = useState(PLACEHOLDER_HAND);
  const [currentTurn] = useState(user?.name ?? "Waiting...");
  const [actionsLeft, setActionsLeft] = useState(4);

  useEffect(() => {
    if (!user) { navigate("/"); return; }
  }, [user, navigate]);

  useEffect(() => {
    if (!socket || !user) return;
    const onMessage = (msg) => setMessages((prev) => [...prev, msg]);
    socket.on("new_message", onMessage);
    return () => socket.off("new_message", onMessage);
  }, [socket, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleCityClick = (city) => {
    setSelectedCity(city.id === selectedCity ? null : city.id);
    console.log(`[city clicked] ${city.name}`);
    // TODO: emit city action to server
  };

  const handleCardClick = (card) => {
    setSelectedCard(card.id === selectedCard ? null : card.id);
    console.log(`[card clicked] ${card.city}`);
    // TODO: emit card play to server
  };

  const handleAction = (action) => {
    if (actionsLeft <= 0) return;
    console.log(`[action] ${action}`);
    setActionsLeft((prev) => prev - 1);
    // TODO: emit action to server
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    socket.emit("send_message", { lobby_id: id, text: chatText.trim() });
    setChatText("");
  };

  const isMyTurn = currentTurn === user?.name;

  return (
    <div className="game-page">

      {/* ── Top Bar ───────────────────────────────────────────────── */}
      <header className="game-topbar">
        <div className="brand small">
          <span className="brand-dot" />
          <span>Pandemic</span>
        </div>

        <div className="turn-indicator">
          <span className={`turn-dot ${isMyTurn ? "my-turn" : ""}`} />
          <span>{isMyTurn ? "Your Turn" : `${currentTurn}'s Turn`}</span>
          {isMyTurn && (
            <span className="actions-left">
              {actionsLeft} action{actionsLeft !== 1 ? "s" : ""} left
            </span>
          )}
        </div>

        <div className="topbar-right">
          <button className="btn ghost small" onClick={() => setChatOpen(!chatOpen)}>
            💬 Chat
          </button>
          <div className="user-pill">
            <span className="dot online" />
            {user?.name}
          </div>
        </div>
      </header>

      {/* ── Main Layout ───────────────────────────────────────────── */}
      <div className="game-layout">

        {/* ── Left: Role Panel ────────────────────────────────────── */}
        <aside className="role-panel">
          <h3>Your Role</h3>
          <div className="role-card">
            <div className="role-icon">🧬</div>
            <div className="role-name">Medic</div>
            <p className="role-desc">
              Remove all cubes of one color when treating.
              Auto-removes cubes when entering a cured city.
            </p>
          </div>

          <h3>Players</h3>
          <ul className="game-player-list">
            {/* TODO: replace with real players from game state */}
            {[
              { name: "Player 1", role: "Medic",      color: "#00e5a0" },
              { name: "Player 2", role: "Researcher", color: "#0099ff" },
              { name: "Player 3", role: "Scientist",  color: "#ff4757" },
            ].map((p, i) => (
              <li key={i} className={`game-player-item ${p.name === user?.name ? "active-player" : ""}`}>
                <span className="player-role-dot" style={{ background: p.color }} />
                <span>{p.name}</span>
                <span className="player-role-tag">{p.role}</span>
              </li>
            ))}
          </ul>
        </aside>

        {/* ── Center: World Map ────────────────────────────────────── */}
        <main className="board-area">
          <div className="world-map">

            {/* Placeholder map — replace src with real map image */}
            <div className="map-placeholder">
              🌍 World Map — drop your map image here
            </div>

            {/* City markers */}
            {CITIES.map((city) => (
              <button
                key={city.id}
                className={`city-marker ${selectedCity === city.id ? "selected" : ""}`}
                style={{ left: `${city.x}%`, top: `${city.y}%`, "--city-color": city.color }}
                onClick={() => handleCityClick(city)}
                title={city.name}
              >
                <span className="city-dot" />
                <span className="city-label">{city.name}</span>
              </button>
            ))}

            {/* City action popup */}
            {selectedCity && (() => {
              const city = CITIES.find(c => c.id === selectedCity);
              return (
                <div className="city-popup" style={{ left: `${city.x}%`, top: `${city.y}%` }}>
                  <strong>{city.name}</strong>
                  <div className="city-actions">
                    <button className="btn primary small" onClick={() => handleAction("move")}>Move</button>
                    <button className="btn ghost small"   onClick={() => handleAction("treat")}>Treat</button>
                    <button className="btn ghost small"   onClick={() => handleAction("build")}>Build</button>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Action bar */}
          <div className="action-bar">
            <span className="action-bar-label">Actions:</span>
            <button className="btn ghost small" onClick={() => handleAction("share")}    disabled={!isMyTurn}>Share Card</button>
            <button className="btn ghost small" onClick={() => handleAction("cure")}     disabled={!isMyTurn}>Discover Cure</button>
            <button className="btn ghost small" onClick={() => handleAction("pass")}     disabled={!isMyTurn}>Pass</button>
            <button className="btn primary small" onClick={() => handleAction("end_turn")} disabled={!isMyTurn}>End Turn →</button>
          </div>
        </main>

        {/* ── Right: Cards + Chat ──────────────────────────────────── */}
        <aside className="right-panel">
          <div className="hand-section">
            <h3>Your Hand <span className="count">{hand.length}</span></h3>
            <div className="card-hand">
              {hand.map((card) => (
                <button
                  key={card.id}
                  className={`city-card ${selectedCard === card.id ? "selected" : ""}`}
                  style={{ "--card-color": card.color }}
                  onClick={() => handleCardClick(card)}
                >
                  <span className="card-color-bar" />
                  <span className="card-city-name">{card.city}</span>
                </button>
              ))}
            </div>
          </div>

          {chatOpen && (
            <div className="game-chat">
              <h3>Chat</h3>
              <div className="messages">
                {messages.length === 0 && <div className="empty">No messages yet.</div>}
                {messages.map((msg, i) => {
                  const isMe = msg.user_id === user?.id;
                  return (
                    <div key={i} className={`msg ${isMe ? "msg-me" : "msg-other"}`}>
                      {!isMe && <span className="msg-author">{msg.user_name}</span>}
                      <div className="msg-bubble">{msg.text}</div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              <form className="chat-form" onSubmit={sendMessage}>
                <input
                  className="input"
                  placeholder="Message…"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                />
                <button className="btn primary" type="submit">→</button>
              </form>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}