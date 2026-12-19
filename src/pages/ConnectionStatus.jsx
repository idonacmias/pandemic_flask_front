import { useEffect, useState } from "react";
import { SERVER_URL, connectSocket, sayWaiting, useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import { t, tError } from "../lib/i18n.js";
import "../styles/Confirm.css";

const DELAY_MS = 1200;   // a quick reconnect (e.g. after logging in) shows nothing

// Why the server refuses a player, explained in a box.
const BOXES = {
  "Sorry, we are full right now": (why) => t("{n} players are here, and that is all we have room for. Leave this page open: you get in as soon as there is a place.", { n: why.max_players }),
  "Too many players from your internet connection": (why) => t("At most {n} players can play from one internet connection. Leave this page open: you get in as soon as one of them leaves.", { n: why.per_address }),
};

// At the top of every page while the live connection of a logged-in player is
// down: "reconnecting…", or why the server refuses it (GET /connection): it is
// full, which a box explains first, or too many tabs. The socket keeps trying,
// except after the place was given away (StillHere.jsx): then a button does.
export default function ConnectionStatus() {
  const socket = useSocket();
  const { user, refresh } = useUser();
  const [down, setDown] = useState(false);
  const [refused, setRefused] = useState(null);      // { error, max_players }
  const [read, setRead] = useState(false);           // the box was closed
  const [away, setAway] = useState(false);           // the place went to someone else

  useEffect(() => {
    if (!user) return;
    let timer = null, gone = false;
    const lost = () => {
      if (timer) return;                  // (each failed try comes here: it must not start the wait again)
      timer = setTimeout(async () => {
        timer = null;
        const why = await fetch(`${SERVER_URL}/connection`, { credentials: "include" })
          .then((r) => r.json()).catch(() => null);
        if (gone || socket.connected) return;
        if (why?.error === "Not logged in") refresh();       // (the login ended: back to the login page)
        if (BOXES[why?.error]) sayWaiting(true);             // (until it gets in)
        setRefused(why?.error ? why : null);
        setDown(true);
      }, DELAY_MS);
    };
    const back = () => { clearTimeout(timer); timer = null; sayWaiting(false); setDown(false); setRefused(null); setRead(false); setAway(false); };
    const given = () => setAway(true);
    if (!socket.connected) lost();
    socket.on("connect", back);
    socket.on("disconnect", lost);
    socket.on("connect_error", lost);
    socket.on("place_given", given);
    return () => {
      gone = true;
      clearTimeout(timer);
      socket.off("connect", back);
      socket.off("disconnect", lost);
      socket.off("connect_error", lost);
      socket.off("place_given", given);
    };
  }, [socket, user, refresh]);

  if (user && away) return (
    <div className="confirm-backdrop">
      <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="away-title">
        <h2 className="welcome-title" id="away-title">{t("You were away")}</h2>
        <p>{t("Someone was waiting, so your place went to them. Your games and your seat are kept.")}</p>
        <div className="confirm-buttons">
          <button className="btn primary" autoFocus onClick={() => { setAway(false); connectSocket(); }}>{t("Come back")}</button>
        </div>
      </div>
    </div>
  );
  if (!user || !down) return null;
  const full = BOXES[refused?.error];
  return (
    <>
      <div className="connection-status" role="status" aria-live="polite">
        <span className="connection-dot" />{" "}
        {full ? t("We are full — waiting for a place…") : refused ? tError(refused.error) : t("Connection lost — reconnecting…")}
      </div>
      {full && !read && (
        <div className="confirm-backdrop">
          <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="full-title">
            <h2 className="welcome-title" id="full-title">{tError(refused.error)}</h2>
            <p>{full(refused)}</p>
            <div className="confirm-buttons">
              <button className="btn primary" autoFocus onClick={() => setRead(true)}>{t("OK, I'll wait")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
