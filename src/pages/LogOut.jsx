import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { useUser } from "../context/UserContext";
import { t } from "../lib/i18n.js";
import "../styles/Confirm.css";

// "Log out", on the lobbies page and in a game. A guest is warned first: they
// have no password, so nobody can ever log in as them again. With an account
// only a game asks (inGame), since it is easy to hit by mistake there.
export default function LogOut({ className, inGame = false }) {
  const { user, logout } = useUser();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!user) return null;
  const guest = !user.account;

  return (
    <>
      <button className={className} onClick={() => (guest || inGame ? setOpen(true) : logout())}>{t("Log out")}</button>
      {/* (in the body: the game's side panel slides, which would move the box with it) */}
      {open && createPortal(
        <div className="confirm-backdrop" onClick={() => setOpen(false)}>
          <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="log-out-text"
               onClick={(e) => e.stopPropagation()}>
            <p id="log-out-text">
              {guest
                ? t("You are playing as a guest, without a password. If you log out, you lose this player and their games for good. Create an account to keep them.")
                : t("Log out? Your games stay saved: log in again to continue.")}
            </p>
            <div className="confirm-buttons">
              <button className="ap-btn" onClick={() => setOpen(false)}>{t("Cancel")}</button>
              <button className={`ap-btn ${guest ? "danger" : "primary"}`} autoFocus={!guest} onClick={logout}>
                {guest ? t("Log out anyway") : t("Log out")}
              </button>
              {guest && <button className="ap-btn primary" autoFocus onClick={() => navigate("/profile")}>{t("Create an account")}</button>}
            </div>
          </div>
        </div>, document.body)}
    </>
  );
}
