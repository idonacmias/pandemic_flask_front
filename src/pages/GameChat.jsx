import { useEffect, useRef, useState } from "react";
import { useSocket } from "../context/SocketContext";
import { t, tn, tError } from "../lib/i18n.js";
import { chatColors, chatStyle, NOT_PAWN_COLORS } from "../lib/chatColors.js";
import { ROLE_COLORS } from "./Players.jsx";

// The chat of the game's room: a button over the map (with the number of
// unread messages) that opens a small panel. players: the game's players:
// their names have their pawn's colour; anyone else (spectators) gets a
// colour of their own (lib/chatColors.js).
export default function GameChat({ lobbyId, userId, players = [] }) {
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const listRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const onHistory = (d) => { if (d.lobby_id === lobbyId) setMessages(d.messages); };
    const onMessage = (m) => {
      if (m.lobby_id && m.lobby_id !== lobbyId) return;
      setMessages((prev) => [...prev, m].slice(-100));
      if (!openRef.current && m.user_id !== userId) setUnread((n) => n + 1);
    };
    const onError = ({ msg }) => { if (openRef.current) setError(msg); };
    socket.on("chat_history", onHistory);
    socket.on("new_message", onMessage);
    socket.on("game_error", onError);
    return () => {
      socket.off("chat_history", onHistory);
      socket.off("new_message", onMessage);
      socket.off("game_error", onError);
    };
  }, [socket, lobbyId, userId]);

  useEffect(() => {
    if (open) setUnread(0);
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [open, messages]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 3000);
    return () => clearTimeout(t);
  }, [error]);

  const colors = chatColors([], messages.map((m) => m.user_id).filter((id) => !players.some((p) => p.id === id)), NOT_PAWN_COLORS);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    socket.emit("send_message", { lobby_id: lobbyId, text: text.trim() });
    setText("");
  };

  return (
    <>
      <button className="chat-fab" onClick={() => setOpen(!open)} aria-expanded={open}
              aria-label={`Chat${unread ? `, ${unread} unread` : ""}`} title={t("Chat")}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
        </svg>
        {unread > 0 && <span className="chat-badge">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <div className="chat-panel" role="dialog" aria-label={t("Chat")}>
          <div className="chat-head">
            <b>{t("Chat")}</b>
            <button className="settings-close" aria-label={t("Close chat")} onClick={() => setOpen(false)}>✕</button>
          </div>
          <ul className="chat-list" ref={listRef}>
            {messages.length === 0 && <li className="chat-empty">{t("No messages yet.")}</li>}
            {messages.map((m, i) => {
              const seat = players.find((p) => p.id === m.user_id);
              return (
                <li key={i} className={m.user_id === userId ? "mine" : ""}>
                  <span className={seat ? "chat-name pawn" : "chat-name"} title={seat ? tn(seat.role) : undefined}
                        style={seat ? { "--pawn": ROLE_COLORS[seat.role] } : chatStyle(colors[m.user_id])}>
                    {m.user_name}
                  </span> {m.text}
                </li>
              );
            })}
          </ul>
          {error && <div className="chat-error">{tError(error)}</div>}
          <form className="chat-form" onSubmit={send}>
            <input className="input" value={text} onChange={(e) => setText(e.target.value)}
                   placeholder={t("Message…")} maxLength={200} autoFocus />
            <button className="ap-btn primary" type="submit">{t("Send")}</button>
          </form>
        </div>
      )}
    </>
  );
}
