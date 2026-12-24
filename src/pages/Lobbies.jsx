import { useState, useEffect } from "react";
import { loginPath } from "../lib/loginRedirect.js";
import { Link, useNavigate, useLocation } from "react-router";
import { useSocket, SERVER_URL } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import LogOut from "./LogOut.jsx";
import "../styles/Lobbies.css";
import { t, tn, tLog, tError } from "../lib/i18n.js";

export const DIFFICULTY = { 4: "Introductory", 5: "Standard", 6: "Heroic" };

export default function Lobbies() {
  const socket = useSocket();
  const { user, refresh } = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const [lobbies, setLobbies] = useState([]);
  const [newName, setNewName] = useState("");
  const [newDifficulty, setDifficulty] = useState("5");
  const [maxPlayer, setMaxPlayer] = useState("4");
  const [multiRole, setMultiRole] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const [unlimitedUndo, setUnlimitedUndo] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const notice = location.state?.notice;     // e.g. "The host removed you from ..."
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");         // why the server refused a new room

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
    fetch(`${SERVER_URL}/lobbies`, { credentials: "include" })     // (your private rooms too)
      .then((r) => r.json())
      .then(setLobbies)
      .catch(() => {});

    const onUpdate = (data) => setLobbies(data);
    const onCreated = ({ id }) => { navigate(`/room/${id}`); };
    const onError = ({ msg }) => { setError(msg); setCreating(false); };

    socket.on("error", onError);
    socket.on("lobbies_updated", onUpdate);
    socket.on("lobby_created", onCreated);
    return () => {
      socket.off("error", onError);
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

    setError("");
    setCreating(true);

    socket.emit("create_lobby", 
      { name: newName.trim(), 
        difficulty: diff, 
        max_player: max,
        multi_role: multiRole,
        private: isPrivate,
        tutorial,
        unlimited_undo: unlimitedUndo,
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
          <span>{t("Lobbies")}</span>
        </div>
        <div className="user-pill">
          <span className="dot online" />
          {user?.name}
          {user && !user.account && <Link className="guest-tag" to="/profile" title={t("Create an account to keep this name")}>{t("guest")}</Link>}
          <Link className="btn ghost" to="/profile">{t("Profile")}</Link>
          <Link className="btn ghost" to="/highscores">{t("High scores")}</Link>
          <Link className="btn ghost" to="/how-to-play">{t("How to play")}</Link>
          <LogOut className="btn ghost logout-btn" />
        </div>
      </header>

      <main className="lobbies-main">
        {notice && <div className="lobby-notice" role="status">{notice}</div>}
        {ongoing.length > 0 && (
          <section className="my-games">
            <h2>{t("Your games in progress")} <span className="count">{ongoing.length}</span></h2>
            <ul className="lobby-list">
              {ongoing.map((g) => (
                <li key={g.lobby_id} className="lobby-item">
                  <div className="lobby-info">
                    <span className="lobby-name">{g.name}</span>
                    <span className="lobby-meta">
                      {t("turn {n}", { n: g.turn_number })} · {g.players.map((p) => `${p.name} (${tn(p.role)})`).join(", ")}
                    </span>
                  </div>
                  <div className="lobby-actions">
                    <button className="btn ghost" onClick={() => navigate(`/replay/${g.lobby_id}`)}>{t("Replay")}</button>
                    <button className="btn join" onClick={() => navigate(`/game/${g.lobby_id}`)}>{t("Resume →")}</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {finished.length > 0 && (
          <details className="my-games">
            <summary>{t("Past games ({n})", { n: finished.length })}</summary>
            <ul className="lobby-list">
              {finished.map((g) => (
                <li key={g.lobby_id} className="lobby-item">
                  <div className="lobby-info">
                    <span className="lobby-name">{g.name} — {g.status === "won" ? t("won 🎉") : t("lost")}</span>
                    <span className="lobby-meta">{tLog(g.result)} · {t("{n} turns", { n: g.turn_number })}</span>
                  </div>
                  <button className="btn ghost" onClick={() => navigate(`/replay/${g.lobby_id}`)}>{t("▶ Replay")}</button>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="lobbies-header">
          <h2>{t("Active Rooms")} <span className="count">{lobbies.length}</span></h2>
          <button className="btn primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? t("Cancel") : t("+ New Room")}
          </button>
        </div>

        {error && <p className="err" role="alert">{tError(error)}</p>}
        {showForm && (
          <form className="create-form" onSubmit={createLobby}>
            <input
              className="input"
              placeholder={t("Room name…")}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              maxLength={40}
            />
            <label className="form-field">
              {t("Difficulty")}
              <select className="input" value={newDifficulty} onChange={(e) => setDifficulty(e.target.value)}>
                {Object.entries(DIFFICULTY).map(([n, name]) => (
                  <option key={n} value={n}>{t(name)} — {t("{n} epidemic cards", { n })}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              {t("Players")}
              <select className="input" value={maxPlayer} onChange={(e) => setMaxPlayer(e.target.value)}>
                {[2, 3, 4].map((n) => <option key={n} value={n}>{t("up to {n}", { n })}</option>)}
              </select>
            </label>
            <label>
              {t("allow the same role twice")}
              <input
                type="checkbox"
                checked={multiRole} // Controlled by the boolean state
                onChange={(e) => setMultiRole(e.target.checked)}
              />
            </label>
            <label title={t("The game explains itself as you play: tips for new players")}>
              {t("tutorial (tips while you play)")}
              <input type="checkbox" checked={tutorial} onChange={(e) => setTutorial(e.target.checked)} />
            </label>
            <label title={t("Any player can take back any move, step by step: also other players' turns and drawn cards")}>
              {t("unlimited undo")}
              <input type="checkbox" checked={unlimitedUndo} onChange={(e) => setUnlimitedUndo(e.target.checked)} />
            </label>
            <label title={t("Not in the list: people join with the room's invite link")}>
              {t("private (invite link only)")}
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            </label>
            <button className="btn primary" type="submit" disabled={creating}>
              {creating ? t("Creating…") : t("Create")}
            </button>
          </form>
        )}

        {lobbies.length === 0 ? (
          <div className="empty">{t("No rooms yet. Create the first one!")}</div>
        ) : (
          <ul className="lobby-list">
            {lobbies.map((lob) => (
              <li key={lob.lobby_id} className="lobby-item">
                <div className="lobby-info">
                  <span className="lobby-name">
                    {lob.name}{lob.private && <span className="room-private-inline"> {t("· private")}</span>}
                    {lob.tutorial && <span className="room-tutorial-inline"> {t("· tutorial")}</span>}
                    {lob.unlimited_undo && <span className="room-tutorial-inline"> {t("· unlimited undo")}</span>}
                  </span>
                  <span className="lobby-meta">
                    {t("by")} <strong>{lob.creator_name}</strong>
                  </span>
                  <span className="lobby-meta">
                     {t("players {n} / {max}", { n: lob.members.length, max: lob.max_num_players })}
                  </span>
                  <span className="lobby-meta">
                    <strong>{t(DIFFICULTY[lob.difficulty] ?? "Custom")}</strong> · {t("{n} epidemic cards", { n: lob.difficulty })}
                  </span>
                  <span className="lobby-meta">
                    {lob.multi_role ? t("same role twice allowed") : t("same role twice not allowed")}
                  </span>
                </div>
                <button className="btn join" onClick={() => joinLobby(lob)}
                        disabled={lob.started ? lob.can_enter === false : lob.members.length >= lob.max_num_players}>
                  {lob.started
                    ? (lob.members.includes(user?.id) ? t("Rejoin game →") : lob.can_enter === false ? t("🔒 No watchers") : t("Watch →"))
                    : lob.members.length >= lob.max_num_players ? t("Full") : t("Join →")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
