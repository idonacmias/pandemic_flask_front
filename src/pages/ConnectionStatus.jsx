import { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext";
import { t } from "../lib/i18n.js";

const DELAY_MS = 1200;   // a quick reconnect (e.g. after logging in) shows nothing

// "Reconnecting…" at the top of every page while the live connection is down.
export default function ConnectionStatus() {
  const socket = useSocket();
  const [down, setDown] = useState(false);

  useEffect(() => {
    let timer = null;
    const lost = () => { clearTimeout(timer); timer = setTimeout(() => setDown(true), DELAY_MS); };
    const back = () => { clearTimeout(timer); setDown(false); };
    if (!socket.connected) lost();
    socket.on("connect", back);
    socket.on("disconnect", lost);
    socket.on("connect_error", lost);
    return () => {
      clearTimeout(timer);
      socket.off("connect", back);
      socket.off("disconnect", lost);
      socket.off("connect_error", lost);
    };
  }, [socket]);

  if (!down) return null;
  return (
    <div className="connection-status" role="status" aria-live="polite">
      <span className="connection-dot" /> {t("Connection lost — reconnecting…")}
    </div>
  );
}
