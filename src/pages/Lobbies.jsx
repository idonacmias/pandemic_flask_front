import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import "../styles/Lobbies.css";

export default function Lobbies() {
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();
  const [lobbies, setLobbies] = useState([]);
  const [newName, setNewName] = useState("");
  const [newDifficulty, setDifficulty] = useState("");
  const [maxPlayer, setMaxPlayer] = useState("");
  const [multyRole, setMultyRole] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/"); return; }
  }, [user, navigate]);

  useEffect(() => {
    if (!socket) return;

    // Fetch current lobbies via REST on mount
    fetch("http://localhost:5000/lobbies")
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
        multy_role: multyRole
      });
  };

  const joinLobby = (lob) => {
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
        </div>
      </header>

      <main className="lobbies-main">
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
            <input
              className="input"
              placeholder="difficulty (4,5,6)"
              value={newDifficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              maxLength={1}
            />
            <input
              className="input"
              placeholder="max player"
              value={maxPlayer}
              onChange={(e) => setMaxPlayer(e.target.value)}
              maxLength={1}
            />
            <label>
              multy role
              <input
                type="checkbox"
                checked={multyRole} // Controlled by the boolean state
                onChange={(e) => setMultyRole(e.target.checked)}
              />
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
                  <span className="lobby-name">{lob.name}</span>
                  <span className="lobby-meta">
                    by <strong>{lob.creator_name}</strong>
                  </span>
                  <span className="lobby-meta">
                     players {lob.members.length} /{lob.max_num_players}
                  </span>
                  <span className="lobby-meta">
                    <strong>{lob.difficulty}</strong> epedemic cards 
                  </span>
                  <span className="lobby-meta">
                    multy role {lob.multy_role ? "on" : "off"}
                  </span>
                </div>
                <button className="btn join" onClick={() => joinLobby(lob)}>
                  Join →
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
