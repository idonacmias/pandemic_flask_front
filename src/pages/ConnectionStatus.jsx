import { useEffect, useState } from "react";
import { SERVER_URL, useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import { t, tError } from "../lib/i18n.js";
import "../styles/Confirm.css";

const DELAY_MS = 1200;   // a quick reconnect (e.g. after logging in) shows nothing

// At the top of every page while the live connection of a logged-in player is
// down: "reconnecting…", or why the server refuses it (GET /connection): it is
// full, which a box explains first, or too many tabs. The socket keeps trying.
export default function ConnectionStatus() {
  const socket = useSocket();
  const { user, refresh } = useUser();
  const [down, setDown] = useState(false);
  const [refused, setRefused] = useState(null);      // { error, max_players }
  const [read, setRead] = useState(false);           // the box was closed

  useEffect(() => {
    if (!user) return;
    let timer = null, gone = false;
    const lost = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const why = await fetch(`${SERVER_URL}/connection`, { credentials: "include" })
          .then((r) => r.json()).catch(() => null);
        if (gone || socket.connected) return;
        if (why?.error === "Not logged in") refresh();       // (the login ended: back to the login page)
        setRefused(why?.error ? why : null);
        setDown(true);
      }, DELAY_MS);
    };
    const back = () => { clearTimeout(timer); setDown(false); setRefused(null); setRead(false); };
    if (!socket.connected) lost();
    socket.on("connect", back);
    socket.on("disconnect", lost);
    socket.on("connect_error", lost);
    return () => {
      gone = true;
      clearTimeout(timer);
      socket.off("connect", back);
      socket.off("disconnect", lost);
      socket.off("connect_error", lost);
    };
  }, [socket, user, refresh]);

  if (!user || !down) return null;
  const full = refused?.error === "Sorry, we are full right now";
  return (
    <>
      <div className="connection-status" role="status" aria-live="polite">
        <span className="connection-dot" />{" "}
        {full ? t("We are full — waiting for a place…") : refused ? tError(refused.error) : t("Connection lost — reconnecting…")}
      </div>
      {full && !read && (
        <div className="confirm-backdrop">
          <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="full-title">
            <h2 className="welcome-title" id="full-title">{t("Sorry, we are full right now")}</h2>
            <p>{t("{n} players are here, and that is all we have room for. Leave this page open: you get in as soon as there is a place.", { n: refused.max_players })}</p>
            <div className="confirm-buttons">
              <button className="btn primary" autoFocus onClick={() => setRead(true)}>{t("OK, I'll wait")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
