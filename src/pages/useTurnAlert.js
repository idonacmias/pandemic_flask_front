import { useEffect, useRef } from "react";
import { useSettings } from "../context/SettingsContext";
import { beep, notify } from "../lib/alerts.js";
import { t } from "../lib/i18n.js";

// What the player has to do now, or null.
export function needsMe(state, userId) {
  if (!state || state.status !== "playing" || !userId) return null;
  if (state.pending_discard === userId) return t("You must discard a card");
  if (state.pending_request?.pawn_id === userId) return t("The Dispatcher asks to move your pawn");
  const current = state.players[state.current_player];
  if (current?.id !== userId) return null;
  if (state.phase === "actions") return t("It's your turn");
  if (state.phase === "infect") return t("Infect cities to end your turn");
  if (state.phase === "epidemic_pause") return t("Resolve the second epidemic");
  return null;
}

// Tab title "● It's your turn" while something is waiting for this player;
// a sound / notification (Settings) each time something new starts waiting.
export default function useTurnAlert(state, userId) {
  const { settings } = useSettings();
  const reason = needsMe(state, userId);
  const key = reason && `${reason}|${state.turn_number}|${state.phase}`;
  const lastKey = useRef(null);
  const baseTitle = useRef(document.title);

  useEffect(() => {
    const base = baseTitle.current;
    document.title = reason ? `● ${reason} · ${t("Pandemic")}` : base;
    return () => { document.title = base; };
  }, [reason]);

  useEffect(() => {
    if (!key || key === lastKey.current) { lastKey.current = key; return; }
    const first = lastKey.current === null && !document.hidden;   // just opened the page: no fuss
    lastKey.current = key;
    if (first) return;
    if (settings.turnSound) beep();
    if (settings.turnNotify) notify(reason);
  }, [key, reason, settings.turnSound, settings.turnNotify]);
}
