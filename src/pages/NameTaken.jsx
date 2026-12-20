import { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import { t, tError } from "../lib/i18n.js";
import "../styles/Confirm.css";

// A guest back after a while whose name someone took meanwhile (an account,
// or after a day another guest): the server asks them for a new one, with a
// free one suggested. Same profile: their games, statistics and seat stay.
export default function NameTaken() {
  const socket = useSocket();
  const { login } = useUser();
  const [asked, setAsked] = useState(null);       // { msg, suggestion }, null: not asked
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ask = (data) => { setAsked(data); setName(data.suggestion ?? ""); setError(""); };
    socket.on("name_taken", ask);
    return () => socket.off("name_taken", ask);
  }, [socket]);

  if (!asked) return null;
  const choose = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("Please enter a name."));
    setBusy(true);
    try {
      await login(name.trim());                  // a guest renamed keeps their profile
      setAsked(null);
    } catch (err) {
      setError(err.message);
      if (err.suggestion) setName(err.suggestion);
    }
    setBusy(false);
  };
  return (
    <div className="confirm-backdrop">
      <form className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="name-taken-title" onSubmit={choose}>
        <h2 className="welcome-title" id="name-taken-title">{t("Choose a new name")}</h2>
        <p>{tError(asked.msg)}</p>
        <input className="input" aria-label={t("Name")} value={name} maxLength={32} autoFocus
               onChange={(e) => setName(e.target.value)} />
        {error && <p className="err" role="alert">{tError(error)}</p>}
        <div className="confirm-buttons">
          <button className="btn primary" type="submit" disabled={busy}>{t("Use this name")}</button>
        </div>
      </form>
    </div>
  );
}
