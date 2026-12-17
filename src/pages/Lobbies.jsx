import { useState, useEffect } from "react";
import { loginPath } from "../lib/loginRedirect.js";
import { useNavigate, useLocation } from "react-router-dom";
import { useSocket, SERVER_URL } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import "../styles/Lobbies.css";

export const DIFFICULTY = { 4: "Introductory", 5: "Standard", 6: "Heroic" };

export default function Lobbies() {
  const socket = useSocket();
  const { user, refresh, logout } = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const [lobbies, setLobbies] = useState([]);
  const [newName, setNewName] = useState("");
  const [newDifficulty, setDifficulty] = useState("5");
  const [maxPlayer, setMaxPlayer] = useState("4");
  const [multiRole, setMultiRole] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const notice = location.state?.notice;     // e.g. "The host removed you from ..."
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!user) { navigate(loginPath(location.pathname)); return; }
  }, [user, navigate, location.pathname]);

  // re-read /me so "Your games" is up to date
  useEffect(() => { refresh(); }, [refresh]);

  const myGames = user?.games ?? [];
  const ongoing = myGames.filter((g) => g.status === "playing");
  const finished = myGames.filter((g) => g.status !== "playing");

  useEffect(() => {
    if (!socket) return;

    // Fetch current lobbies via REST on mount
    fetch(`${SERVER_URL}/lobbies`)
      .then((r) => r.json())
      .then(setLobbies)
      .catch(() => {});

    const onUpdate = (data) => setLobbies(data);
    const onCreated = ({ id }) => { navigate(`/room/${id}`); };

    socket.on("lobbies_updated", onUpdate);
    socket.on("lobby_created", onCreated);
    return () => {
      socket.off("lobbies_updated", onUpdate);
      socket.off("lobby_created", onCreated);
    };
  }, [socket, navigate]);

  const createLobby = (e) => {
    e.preventDefault();
    const diff = parseInt(newDifficulty); 
    const max = parseInt(maxPlayer);
    if (!newName.trim()) return;
    if (![4,5,6].includes(diff)) return;
    if (![2,3,4].includes(max)) return;

    setCreating(true);

    socket.emit("create_lobby", 
      { name: newName.trim(), 
        difficulty: diff, 
        max_player: max,
        multi_role: multiRole,
        private: isPrivate,
      });
  };

  const joinLobby = (lob) => {
    if (lob.started) {          // players go back in; anyone else watches
      navigate(`/game/${lob.lobby_id}`);
      return;
    }
    if (lob.members.length >= lob.max_num_players) return;
    socket.emit("join_lobby", { lobby_id: lob.lobby_id });
    navigate(`/room/${lob.lobby_id}`);
  };

  return (
    <div className="page lobbies-page">
      <header className="top-bar">
        <div className="brand small">
          <span className="brand-dot" />
          <span>Lobbies</span>
        </div>
        <div className="user-pill">
          <span className="dot online" />
          {user?.name}
          <button className="btn ghost logout-btn" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="lobbies-main">
        {notice && <div className="lobby-notice" role="status">{notice}</div>}
        {ongoing.length > 0 && (
          <section className="my-games">
            <h2>Your games in progress <span className="count">{ongoing.length}</span></h2>
            <ul className="lobby-list">
              {ongoing.map((g) => (
                <li key={g.lobby_id} className="lobby-item">
                  <div className="lobby-info">
                    <span className="lobby-name">{g.name}</span>
                    <span className="lobby-meta">
                      turn {g.turn_number} · {g.players.map((p) => `${p.name} (${p.role})`).join(", ")}
                    </span>
                  </div>
                  <div className="lobby-actions">
                    <button className="btn ghost" onClick={() => navigate(`/replay/${g.lobby_id}`)}>Replay</button>
                    <button className="btn join" onClick={() => navigate(`/game/${g.lobby_id}`)}>Resume →</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {finished.length > 0 && (
          <details className="my-games">
            <summary>Past games ({finished.length})</summary>
            <ul className="lobby-list">
              {finished.map((g) => (
                <li key={g.lobby_id} className="lobby-item">
                  <div className="lobby-info">
                    <span className="lobby-name">{g.name} — {g.status === "won" ? "won 🎉" : "lost"}</span>
                    <span className="lobby-meta">{g.result} · {g.turn_number} turns</span>
                  </div>
                  <button className="btn ghost" onClick={() => navigate(`/replay/${g.lobby_id}`)}>▶ Replay</button>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="lobbies-header">
          <h2>Active Rooms <span className="count">{lobbies.length}</span></h2>
          <button className="btn primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ New Room"}
          </button>
        </div>

        {showForm && (
          <form className="create-form" onSubmit={createLobby}>
            <input
              className="input"
              placeholder="Room name…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              maxLength={40}
            />
            <label className="form-field">
              Difficulty
              <select className="input" value={newDifficulty} onChange={(e) => setDifficulty(e.target.value)}>
                {Object.entries(DIFFICULTY).map(([n, name]) => (
                  <option key={n} value={n}>{name} — {n} epidemic cards</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              Players
              <select className="input" value={maxPlayer} onChange={(e) => setMaxPlayer(e.target.value)}>
                {[2, 3, 4].map((n) => <option key={n} value={n}>up to {n}</option>)}
              </select>
            </label>
            <label>
              allow the same role twice
              <input
                type="checkbox"
                checked={multiRole} // Controlled by the boolean state
                onChange={(e) => setMultiRole(e.target.checked)}
              />
            </label>
            <label title="Not in the list: people join with the room's invite link">
              private (invite link only)
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            </label>
            <button className="btn primary" type="submit" disabled={creating}>
              {creating ? "Creating…" : "Create"}
            </button>
          </form>
        )}

        {lobbies.length === 0 ? (
          <div className="empty">No rooms yet. Create the first one!</div>
        ) : (
          <ul className="lobby-list">
            {lobbies.map((lob) => (
              <li key={lob.lobby_id} className="lobby-item">
                <div className="lobby-info">
                  <span className="lobby-name">
                    {lob.name}{lob.private && <span className="room-private-inline"> · private</span>}
                  </span>
                  <span className="lobby-meta">
                    by <strong>{lob.creator_name}</strong>
                  </span>
                  <span className="lobby-meta">
                     players {lob.members.length} /{lob.max_num_players}
                  </span>
                  <span className="lobby-meta">
                    <strong>{DIFFICULTY[lob.difficulty] ?? "Custom"}</strong> · {lob.difficulty} epidemic cards
                  </span>
                  <span className="lobby-meta">
                    same role twice {lob.multi_role ? "allowed" : "not allowed"}
                  </span>
                </div>
                <button className="btn join" onClick={() => joinLobby(lob)}
                        disabled={!lob.started && lob.members.length >= lob.max_num_players}>
                  {lob.started
                    ? (lob.members.includes(user?.id) ? "Rejoin game →" : "Watch →")
                    : lob.members.length >= lob.max_num_players ? "Full" : "Join →"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
