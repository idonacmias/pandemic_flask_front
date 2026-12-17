import { useEffect } from "react";
import { THEMES, useSettings } from "../context/SettingsContext";
import { beep, askNotifyPermission } from "../lib/alerts.js";
import { playSound } from "../lib/sounds.js";

const notifyHelp = () =>
  !("Notification" in window) ? "This browser has no notifications."
  : Notification.permission === "denied" ? "Blocked for this site: allow notifications in the browser's site settings."
  : "Only while this tab is in the background.";

function GearIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

// The gear in the corner of every page + the panel it opens.
export default function Settings() {
  const { settings, update, open, setOpen } = useSettings();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <>
      <button className="settings-fab" aria-label="Settings" title="Settings" onClick={() => setOpen(true)}>
        <GearIcon />
      </button>

      {open && (
        <div className="settings-overlay" onClick={() => setOpen(false)}>
          <div className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title"
               onClick={(e) => e.stopPropagation()}>
            <div className="settings-head">
              <h2 id="settings-title">Settings</h2>
              <button className="settings-close" aria-label="Close settings" onClick={() => setOpen(false)}>✕</button>
            </div>

            <div className="settings-section-title">Look</div>
            <div className="theme-grid">
              {THEMES.map((t) => (
                <button key={t.id}
                        className={`theme-option ${settings.theme === t.id ? "chosen" : ""}`}
                        aria-pressed={settings.theme === t.id}
                        onClick={() => update({ theme: t.id })}>
                  <span className="theme-swatches" aria-hidden="true">
                    {t.swatches.map((c) => <span key={c} style={{ background: c }} />)}
                  </span>
                  <span className="theme-option-name">{t.name}</span>
                  <span className="theme-option-desc">{t.desc}</span>
                </button>
              ))}
            </div>

            <div>
              <div className="settings-section-title">Options</div>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>Disease shapes</b>
                  <span>Blue ■ Yellow ● Red ▲ Black ◆ — tells diseases apart without colour.</span>
                </span>
                <input type="checkbox" checked={settings.shapes}
                       onChange={(e) => update({ shapes: e.target.checked })} />
              </label>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>Reduce motion</b>
                  <span>Turns off glows that pulse and other animations.</span>
                </span>
                <input type="checkbox" checked={settings.reduceMotion}
                       onChange={(e) => update({ reduceMotion: e.target.checked })} />
              </label>
            </div>

            <div>
              <div className="settings-section-title">Sounds</div>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>Game sound effects</b>
                  <span>Moves, treating, infections, outbreaks, epidemics, cures, and the end of the game.</span>
                </span>
                <input type="checkbox" checked={!!settings.soundEffects}
                       onChange={(e) => { update({ soundEffects: e.target.checked }); if (e.target.checked) playSound("cure"); }} />
              </label>
            </div>

            <div>
              <div className="settings-section-title">When it's your turn</div>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>Play a sound</b>
                  <span>Also when you must discard or the Dispatcher asks you. The tab title always shows it.</span>
                </span>
                <input type="checkbox" checked={settings.turnSound}
                       onChange={(e) => { update({ turnSound: e.target.checked }); if (e.target.checked) beep(); }} />
              </label>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>Browser notification</b>
                  <span>{notifyHelp()}</span>
                </span>
                <input type="checkbox" checked={settings.turnNotify} disabled={!("Notification" in window)}
                       onChange={async (e) => {
                         const on = e.target.checked && (await askNotifyPermission());
                         update({ turnNotify: on });
                       }} />
              </label>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
