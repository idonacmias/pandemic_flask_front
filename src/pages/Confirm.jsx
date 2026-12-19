import { useEffect, useRef } from "react";
import { t } from "../lib/i18n.js";
import "../styles/Confirm.css";

// "Are you sure?" before a costly move (lib/hints.js says when).
// ask = { text, yes, onYes, always: can't be turned off }; onClose() closes it; onStopAsking() turns the
// warnings off (Settings).
export default function Confirm({ ask, onClose, onStopAsking }) {
  const yesRef = useRef(null);
  useEffect(() => {
    if (!ask) return;
    yesRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ask, onClose]);
  if (!ask) return null;
  return (
    <div className="confirm-backdrop" onClick={onClose}>
      <div className="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="confirm-text"
           onClick={(e) => e.stopPropagation()}>
        <p id="confirm-text">{ask.text}</p>
        <div className="confirm-buttons">
          <button className="ap-btn" onClick={onClose}>{t("Cancel")}</button>
          <button className="ap-btn primary" ref={yesRef} onClick={() => { onClose(); ask.onYes(); }}>
            {ask.yes ?? t("Do it anyway")}
          </button>
        </div>
        {ask.always ? null : <button className="confirm-stop" onClick={() => { onStopAsking(); onClose(); ask.onYes(); }}>
          {t("Do it, and don't warn me again")}
        </button>}
      </div>
    </div>
  );
}
