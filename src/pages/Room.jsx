import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import { ROLE_COLORS } from "./Players.jsx";
import "../styles/Room.css";

export default function Room() {
  const { id } = useParams();
  console.log(id)
  const socket = useSocket();
  const { user } = useUser();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const bottomRef = useRef(null);



  useEffect(() => {
    if (!user) { navigate("/"); return; }
  }, [user, navigate]);

  useEffect(() => {
    if (!socket || !user) return;

    // Join the room on mount
    socket.emit("join_lobby", { lobby_id: id });

    const onRoomState = (data) => setRoom(data);
    const onMessage = (msg) => {
      if (msg.lobby_id && msg.lobby_id !== id) return;
      setMessages((prev) => [...prev, msg]);
    };
    const onHistory = (d) => { if (d.lobby_id === id) setMessages(d.messages); };
    socket.on("chat_history", onHistory);
    const onLobbiesUpdated = (list) => {
      // If our room disappeared (everyone left), go back
      if (!list.find((lob) => lob.lobby_id === id)) navigate("/lobbies");
    };
  
  const onSwitchPage = ({lobby_id}) => {
    console.log('onSwitchPage')
    navigate(`/game/${lobby_id}`);
  };

    socket.on("room_state", onRoomState);
    socket.on("new_message", onMessage);
    socket.on("lobbies_updated", onLobbiesUpdated);
    socket.on("switch_page", onSwitchPage);
    const onError = ({ msg }) => setError(msg);
    socket.on("game_error", onError);

    return () => {
      socket.off("room_state", onRoomState);
      socket.off("new_message", onMessage);
      socket.off("chat_history", onHistory);
      socket.off("lobbies_updated", onLobbiesUpdated);
      socket.off("switch_page", onSwitchPage);
      socket.off("game_error", onError);
    };
  }, [socket, id, user, navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  
  if (!room) return <div className="page"><div className="empty">Loading room...</div></div>;

  const isPlayerRoomAdmin = () => {
    if (room.creator_id === user?.id) return true
    return false
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    socket.emit("send_message", { lobby_id: id, text: text.trim() });
    setText("");
  };

  // Roles: pick one before the game starts ("" = random). Without the lobby's
  // "multi role" option a role someone else picked can't be chosen.
  const myRole = room.members.find((m) => m.id === user?.id)?.role ?? "";
  const takenBy = (role) => room.members.find((m) => m.id !== user?.id && m.role === role);
  const chooseRole = (role) => socket.emit("choose_role", { lobby_id: id, role });

  const leaveRoom = () => {
    socket.emit("leave_lobby", { lobby_id: id });
    navigate("/lobbies");
  };

  const gameModButtonName = () => {
    if (isPlayerRoomAdmin()) 
        return 'start game';
    else 
      return 'ready';
  };

  const clickGameMod = () => {
    if (isPlayerRoomAdmin()) startGame();
    else playerClickedReady();
  };

  const startGame = () => {
    if(isPlayerRoomAdmin())
      socket.emit("start_game", {lobby_id: id });                                        
    
    else
      console.log('hi')
  };

  const playerClickedReady = () => {
    console.log('playerClickedReady')
  }; 

  
  return (
    <div className="page room-page">
      <header className="top-bar">
        <div className="room-buttons-top-cornered">
          <button className="btn ghost back-btn" onClick={leaveRoom}>← Back</button>
          <button className="btn ghost start-game-btn" onClick={clickGameMod}>{gameModButtonName()}</button>
        </div>
        <div className="brand small">
          <span className="brand-dot" />
          <span>{room?.name ?? "Room"}</span>
          {error && <span className="err">{error}</span>}
        </div>
        <div className="user-pill">
          <span className="dot online" />
          {user?.name}
        </div>
      </header>

      <div className="room-layout">
        {/* Sidebar – members */}
        <aside className="members-panel">
          <h3>Members <span className="count">{room?.members?.length ?? 0}</span></h3>
          <ul className="member-list">
            {(room?.members ?? []).map((m) => (
              <li key={m.id} className={`member-item ${m.id === user?.id ? "me" : ""}`}>
                <span className="dot online" />
                <span className="member-name">{m.name}</span>
                {m.is_creator && <span className="crown" title="Room creator">👑</span>}
                {m.id === user?.id && <span className="you-tag">you</span>}
                <span className="member-role" style={{ borderColor: ROLE_COLORS[m.role] ?? "var(--border)" }}>
                  {m.role ?? "random role"}
                </span>
              </li>
            ))}
          </ul>

          <h3>Your role</h3>
          <ul className="role-list">
            <li>
              <button className={`role-option ${myRole === "" ? "chosen" : ""}`} onClick={() => chooseRole("")}>
                🎲 Random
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
                    title={owner ? `taken by ${owner.name}` : ""}
                  >
                    <span className="role-dot" style={{ background: ROLE_COLORS[role] }} />
                    {role}
                    {owner && <span className="role-owner">{owner.name}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Main – chat */}
        <div className="chat-area">
          <div className="messages">
            {messages.length === 0 && (
              <div className="empty">No messages yet. Say hi!</div>
            )}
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
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
            />
            <button className="btn primary" type="submit">Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}
