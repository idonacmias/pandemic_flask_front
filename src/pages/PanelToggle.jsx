import { useEffect } from "react";
import { t } from "../lib/i18n.js";

// On small screens (see "Small screens" in styles/Game.css) the side panel is
// a drawer over the map: this button opens and closes it. Hidden on wide
// screens, where the panel is always shown.
// alert: show a dot on the closed button (the player has something to do).
export default function PanelToggle({ open, setOpen, label = "Actions", alert = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <>
      {open && <div className="panel-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}
      <button type="button" className="panel-fab" aria-expanded={open} aria-controls="side-panel"
              onClick={() => setOpen(!open)}>
        {open ? t("✕ Map") : `☰ ${t(label)}`}
        {!open && alert && <span className="panel-fab-alert" />}
        {!open && alert && <span className="sr-only"> {t("(your turn to act)")}</span>}
      </button>
    </>
  );
}
