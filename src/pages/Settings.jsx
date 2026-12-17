import { useEffect } from "react";
import { THEMES, useSettings } from "../context/SettingsContext";
import { LANGUAGES, t } from "../lib/i18n.js";
import { beep, askNotifyPermission } from "../lib/alerts.js";
import { playSound } from "../lib/sounds.js";

const notifyHelp = () =>
  !("Notification" in window) ? t("This browser has no notifications.")
  : Notification.permission === "denied" ? t("Blocked for this site: allow notifications in the browser's site settings.")
  : t("Only while this tab is in the background.");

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
      <button className="settings-fab" aria-label={t("Settings")} title={t("Settings")} onClick={() => setOpen(true)}>
        <GearIcon />
      </button>

      {open && (
        <div className="settings-overlay" onClick={() => setOpen(false)}>
          <div className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title"
               onClick={(e) => e.stopPropagation()}>
            <div className="settings-head">
              <h2 id="settings-title">{t("Settings")}</h2>
              <button className="settings-close" aria-label={t("Close settings")} onClick={() => setOpen(false)}>✕</button>
            </div>

            <div>
              <div className="settings-section-title">{t("Language")}</div>
              <div className="language-row" role="group" aria-label={t("Language")}>
                {LANGUAGES.map((l) => (
                  <button key={l.id} lang={l.id} className={`theme-option ${settings.language === l.id ? "chosen" : ""}`}
                          aria-pressed={settings.language === l.id} onClick={() => update({ language: l.id })}>
                    <span className="theme-option-name">{l.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-section-title">{t("Look")}</div>
            <div className="theme-grid">
              {THEMES.map((theme) => (
                <button key={theme.id}
                        className={`theme-option ${settings.theme === theme.id ? "chosen" : ""}`}
                        aria-pressed={settings.theme === theme.id}
                        onClick={() => update({ theme: theme.id })}>
                  <span className="theme-swatches" aria-hidden="true">
                    {theme.swatches.map((c) => <span key={c} style={{ background: c }} />)}
                  </span>
                  <span className="theme-option-name">{t(theme.name)}</span>
                  <span className="theme-option-desc">{t(theme.desc)}</span>
                </button>
              ))}
            </div>

            <div>
              <div className="settings-section-title">{t("Options")}</div>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>{t("Disease shapes")}</b>
                  <span>{t("Blue ■ Yellow ● Red ▲ Black ◆ — tells diseases apart without colour.")}</span>
                </span>
                <input type="checkbox" checked={settings.shapes}
                       onChange={(e) => update({ shapes: e.target.checked })} />
              </label>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>{t("Reduce motion")}</b>
                  <span>{t("Turns off glows that pulse and other animations.")}</span>
                </span>
                <input type="checkbox" checked={settings.reduceMotion}
                       onChange={(e) => update({ reduceMotion: e.target.checked })} />
              </label>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>{t("Warn before costly moves")}</b>
                  <span>{t("Asks first before you spend a card you are collecting for a cure, or end your actions early.")}</span>
                </span>
                <input type="checkbox" checked={settings.warnings !== false}
                       onChange={(e) => update({ warnings: e.target.checked })} />
              </label>
            </div>

            <div>
              <div className="settings-section-title">{t("Sounds")}</div>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>{t("Game sound effects")}</b>
                  <span>{t("Moves, treating, infections, outbreaks, epidemics, cures, and the end of the game.")}</span>
                </span>
                <input type="checkbox" checked={!!settings.soundEffects}
                       onChange={(e) => { update({ soundEffects: e.target.checked }); if (e.target.checked) playSound("cure"); }} />
              </label>
            </div>

            <div>
              <div className="settings-section-title">{t("When it's your turn")}</div>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>{t("Play a sound")}</b>
                  <span>{t("Also when you must discard or the Dispatcher asks you. The tab title always shows it.")}</span>
                </span>
                <input type="checkbox" checked={settings.turnSound}
                       onChange={(e) => { update({ turnSound: e.target.checked }); if (e.target.checked) beep(); }} />
              </label>
              <label className="toggle-row">
                <span className="toggle-row-text">
                  <b>{t("Browser notification")}</b>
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
