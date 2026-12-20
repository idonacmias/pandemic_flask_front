import { useState, useEffect, useRef } from "react";
import { loginPath } from "../lib/loginRedirect.js";
import { useNavigate, useLocation, useParams } from "react-router";
import { useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import { ROLE_COLORS } from "./Players.jsx";
import "../styles/Room.css";
import { t, tn, tError } from "../lib/i18n.js";
import { chatColors, chatStyle } from "../lib/chatColors.js";

// The waiting room: members, their roles, ready check, chat, invite link.
// The host (creator) starts the game once everyone else is ready, and can
// remove a player (who then can't come back).
export default function Room() {
  const { id } = useParams();
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();

  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef(null);
  const entered = useRef(false);       // the server sent this room: we are in it

  useEffect(() => {
    if (!user) { navigate(loginPath(location.pathname)); return; }
  }, [user, navigate, location.pathname]);

  useEffect(() => {
    if (!socket || !user) return;

    // join the room now, and again after every reconnect (a new connection
    // is in no room: without this the page would stop hearing the others)
    const join = () => socket.emit("join_lobby", { lobby_id: id });
    entered.current = false;
    join();

    const onRoomState = (data) => {
      if (data.id !== id) return;
      if (data.started) navigate(`/game/${id}`);
      else { entered.current = true; setRoom(data); }
    };
    const onMessage = (msg) => {
      if (msg.lobby_id && msg.lobby_id !== id) return;
      setMessages((prev) => [...prev, msg]);
    };
    const onHistory = (d) => { if (d.lobby_id === id) setMessages(d.messages); };
    const onLobbiesUpdated = (list) => {
      // our room disappeared (everyone left). Not before we are in it: a
      // private room is listed only for its members, and a list sent for
      // someone else's move may come between our "join" and the answer.
      if (entered.current && !list.find((lob) => lob.lobby_id === id)) navigate("/lobbies");
    };
    const onSwitchPage = ({ lobby_id }) => navigate(`/game/${lobby_id}`);
    const onKicked = ({ lobby_id, name }) => {
      if (lobby_id === id) navigate("/lobbies", { state: { notice: t("The host removed you from \"{name}\".", { name }) } });
    };
    const onError = ({ msg }) => setError(msg);
    const onJoinError = ({ msg }) => {
      if (/already started/.test(msg)) navigate(`/game/${id}`);      // watch it instead
      else if (/removed|full|Invalid lobby/.test(msg)) navigate("/lobbies", { state: { notice: tError(msg) } });
    };

    socket.on("connect", join);
    socket.on("room_state", onRoomState);
    socket.on("chat_history", onHistory);
    socket.on("new_message", onMessage);
    socket.on("lobbies_updated", onLobbiesUpdated);
    socket.on("switch_page", onSwitchPage);
    socket.on("kicked", onKicked);
    socket.on("game_error", onError);
    socket.on("error", onJoinError);
    return () => {
      socket.off("connect", join);
      socket.off("room_state", onRoomState);
      socket.off("chat_history", onHistory);
      socket.off("new_message", onMessage);
      socket.off("lobbies_updated", onLobbiesUpdated);
      socket.off("switch_page", onSwitchPage);
      socket.off("kicked", onKicked);
      socket.off("game_error", onError);
      socket.off("error", onJoinError);
    };
  }, [socket, id, user, navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  if (!room) return <div className="page"><div className="empty">{t("Loading room...")}</div></div>;

  const isHost = room.creator_id === user?.id;
  const isReady = (memberId) => room.ready.includes(memberId);
  const notReady = room.members.filter((m) => m.id !== room.creator_id && !isReady(m.id));
  const inviteUrl = `${window.location.origin}/join/${id}`;

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    socket.emit("send_message", { lobby_id: id, text: text.trim() });
    setText("");
  };

  // Roles: pick one before the game starts ("" = random). Without the lobby's
  // "multi role" option a role someone else picked can't be chosen.
  const colors = chatColors(room.members.map((m) => m.id), messages.map((m) => m.user_id));
  const myRole = room.members.find((m) => m.id === user?.id)?.role ?? "";
  const takenBy = (role) => room.members.find((m) => m.id !== user?.id && m.role === role);
  const chooseRole = (role) => socket.emit("choose_role", { lobby_id: id, role });

  const leaveRoom = () => {
    socket.emit("leave_lobby", { lobby_id: id });
    navigate("/lobbies");
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t("Could not copy: select the link and copy it"));
    }
  };

  const kick = (m) => {
    if (window.confirm(t("Remove {name} from this room? They won't be able to join it again.", { name: m.name }))) {
      socket.emit("kick_player", { lobby_id: id, player_id: m.id });
    }
  };

  const mainButton = isHost ? (
    <button className="btn primary start-game-btn" disabled={notReady.length > 0}
            title={notReady.length ? t("Waiting for {names}", { names: notReady.map((m) => m.name).join(", ") }) : t("Start the game")}
            onClick={() => socket.emit("start_game", { lobby_id: id })}>
      {notReady.length ? t("Waiting for {n} to be ready", { n: notReady.length }) : t("Start game")}
    </button>
  ) : (
    <button className={`btn ${isReady(user?.id) ? "join" : "primary"} start-game-btn`}
            aria-pressed={isReady(user?.id)}
            onClick={() => socket.emit("set_ready", { lobby_id: id, ready: !isReady(user?.id) })}>
      {isReady(user?.id) ? t("✓ Ready (click to undo)") : t("I'm ready")}
    </button>
  );

  return (
    <div className="page room-page">
      <header className="top-bar">
        <div className="room-buttons-top-cornered">
          <button className="btn ghost back-btn" onClick={leaveRoom}>{t("← Back")}</button>
          {mainButton}
        </div>
        <div className="brand small">
          <span className="brand-dot" />
          <span>{room.name}</span>
          {room.private && <span className="room-private" title={t("Not in the public list: join by link only")}>{t("private")}</span>}
          {room.tutorial && <span className="room-private room-tutorial" title={t("The game explains itself as you play: tips for new players")}>{t("tutorial")}</span>}
          {room.unlimited_undo && <span className="room-private room-tutorial" title={t("Any player can take back any move, step by step: also other players' turns and drawn cards")}>{t("unlimited undo")}</span>}
          {error && <span className="err" role="alert">{tError(error)}</span>}
        </div>
        <div className="user-pill">
          <span className="dot online" />
          {user?.name}
        </div>
      </header>

      <div className="room-layout">
        <aside className="members-panel">
          <h3>{t("Members")} <span className="count">{room.members.length}/{room.max_players}</span></h3>
          <ul className="member-list">
            {room.members.map((m) => (
              <li key={m.id} className={`member-item ${m.id === user?.id ? "me" : ""}`}>
                <span className="dot online" />
                <span className="member-name">{m.name}</span>
                {m.is_creator && <span className="crown" title={t("Host")}>👑</span>}
                {m.id === user?.id && <span className="you-tag">{t("you")}</span>}
                {!m.is_creator && (
                  <span className={`ready-tag ${isReady(m.id) ? "yes" : ""}`}>{isReady(m.id) ? t("ready") : t("not ready")}</span>
                )}
                {isHost && m.id !== user?.id && (
                  <button className="kick-btn" onClick={() => kick(m)} aria-label={t("Remove {name}", { name: m.name })}
                          title={t("Remove {name}", { name: m.name })}>✕</button>
                )}
                <span className="member-role" style={{ borderColor: ROLE_COLORS[m.role] ?? "var(--border)" }}>
                  {m.role ? tn(m.role) : t("random role")}
                </span>
              </li>
            ))}
          </ul>

          <h3>{t("Invite")}</h3>
          <div className="invite-box">
            <input className="input invite-url" readOnly value={inviteUrl} aria-label={t("Invite link")}
                   onFocus={(e) => e.target.select()} />
            <button className="btn join" onClick={copyInvite}>{copied ? t("Copied ✓") : t("Copy link")}</button>
            <p className="invite-note">
              {room.private ? t("Private room: only people with this link can join.") : t("Anyone with this link joins this room.")}
            </p>
          </div>

          <h3>{t("Your role")}</h3>
          <ul className="role-list">
            <li>
              <button className={`role-option ${myRole === "" ? "chosen" : ""}`} onClick={() => chooseRole("")}>
                {t("🎲 Random")}
              </button>
            </li>
            {(room.roles ?? []).map((role) => {
              const owner = room.multi_role ? null : takenBy(role);
              return (
                <li key={role}>
                  <button
                    className={`role-option ${myRole === role ? "chosen" : ""}`}
                    disabled={!!owner}
                    onClick={() => chooseRole(role)}
                    title={owner ? t("taken by {name}", { name: owner.name }) : ""}
                  >
                    <span className="role-dot" style={{ background: ROLE_COLORS[role] }} />
                    {tn(role)}
                    {owner && <span className="role-owner">{owner.name}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="chat-area">
          <div className="messages">
            {messages.length === 0 && (
              <div className="empty">{t("No messages yet. Say hi!")}</div>
            )}
            {messages.map((msg, i) => {
              const isMe = msg.user_id === user?.id;
              return (
                <div key={i} className={`msg ${isMe ? "msg-me" : "msg-other"}`}>
                  {!isMe && <span className="msg-author" style={chatStyle(colors[msg.user_id])}>{msg.user_name}</span>}
                  <div className="msg-bubble">{msg.text}</div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form className="chat-form" onSubmit={sendMessage}>
            <input
              className="input"
              placeholder={t("Message…")}
              aria-label={t("Message")}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={200}
            />
            <button className="btn primary" type="submit">{t("Send")}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
