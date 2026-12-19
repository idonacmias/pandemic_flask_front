import { useEffect, useRef, useState } from "react";
import { useSocket } from "../context/SocketContext";
import { t } from "../lib/i18n.js";
import "../styles/Confirm.css";

const SIGNS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
const TELL_EVERY_MS = 60_000;

// Tells the server now and then that someone is at this page (any touch, key
// or mouse move). When the server is full and a player seems away, it asks:
// "Are you still here?", with a countdown; any sign of life answers.
export default function StillHere() {
  const socket = useSocket();
  const [left, setLeft] = useState(null);      // seconds to answer, null: not asked
  const until = useRef(null);

  useEffect(() => {
    let told = -Infinity;
    const alive = () => {
      const now = Date.now();
      if (!socket.connected || (until.current === null && now - told < TELL_EVERY_MS)) return;
      told = now;
      until.current = null;
      setLeft(null);
      socket.emit("active");
    };
    const asked = ({ seconds }) => { until.current = Date.now() + seconds * 1000; setLeft(seconds); };
    const over = () => { until.current = null; setLeft(null); };
    const clock = setInterval(() => {
      if (until.current === null) return;
      const s = Math.ceil((until.current - Date.now()) / 1000);
      if (s > 0) setLeft(s); else over();      // (the server says if the place is gone)
    }, 500);
    SIGNS.forEach((sign) => window.addEventListener(sign, alive, { passive: true }));
    socket.on("still_here", asked);
    socket.on("disconnect", over);
    return () => {
      clearInterval(clock);
      SIGNS.forEach((sign) => window.removeEventListener(sign, alive));
      socket.off("still_here", asked);
      socket.off("disconnect", over);
    };
  }, [socket]);

  if (left === null) return null;
  return (
    <div className="confirm-backdrop">
      <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="still-title">
        <h2 className="welcome-title" id="still-title">{t("Are you still here?")}</h2>
        <p>{t("We are full and someone is waiting. Your place goes to them in {n} seconds.", { n: left })}</p>
        <div className="confirm-buttons">
          <button className="btn primary" autoFocus>{t("I'm here")}</button>
        </div>
      </div>
    </div>
  );
}
