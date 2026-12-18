import { useEffect, useRef } from "react";
import { useUser } from "../context/UserContext";
import { useT } from "../context/SettingsContext";
import "../styles/Confirm.css";

// "Welcome, <name>!" once, right after creating an account (on whatever page
// the login page sent the new player to). With an email: where the
// confirmation link went.
export default function Welcome() {
  const { welcome, closeWelcome } = useUser();
  const { t } = useT();
  const okRef = useRef(null);
  useEffect(() => {
    if (!welcome) return;
    okRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") closeWelcome(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [welcome, closeWelcome]);
  if (!welcome) return null;
  return (
    <div className="confirm-backdrop" onClick={closeWelcome}>
      <div className="confirm-box" role="dialog" aria-modal="true" aria-labelledby="welcome-title"
           onClick={(e) => e.stopPropagation()}>
        <h2 id="welcome-title" className="welcome-title">{t("Welcome, {name}!", { name: welcome.name })}</h2>
        <p>{t("Your name is yours now, and your games follow you to any device.")}</p>
        {welcome.email && (
          <p>{t("We sent a confirmation link to {email}. Open it to confirm the address.", { email: welcome.email })}</p>
        )}
        <div className="confirm-buttons">
          <button className="btn primary" ref={okRef} onClick={closeWelcome}>{t("Let's play →")}</button>
        </div>
      </div>
    </div>
  );
}
