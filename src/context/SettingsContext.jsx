import { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGES, setLanguage, textDir, t, tn, tLog } from "../lib/i18n.js";

// Look-and-feel options. Saved in this browser (localStorage) and applied as
// attributes on <html>, which styles/themes.css reads:
//   data-theme="situation|atlas|clinical|petri|classic"
//   data-shapes="on|off"    disease shapes for colour-blind players
//   data-motion="reduce|full"
//   lang / dir             the language (lib/i18n.js); Hebrew is right-to-left
export const THEMES = [
  { id: "situation", name: "Situation Room", desc: "Night-shift command centre with a glowing map.",
    swatches: ["#0B1220", "#4DA3FF", "#FFC94D", "#FF5A5F", "#D9DEE7"] },
  { id: "atlas", name: "Field Atlas", desc: "A working paper map with ink routes and pins.",
    swatches: ["#F1E8D8", "#2F5D8A", "#B07A12", "#A63A2B", "#2B2620"] },
  { id: "clinical", name: "Clinical Dashboard", desc: "White, precise, every number readable.",
    swatches: ["#F5F6F8", "#2563EB", "#CA8A04", "#DC2626", "#111827"] },
  { id: "petri", name: "Petri Dish", desc: "Cities are cells, diseases are glowing colonies.",
    swatches: ["#05181C", "#3FD1FF", "#E4FF5A", "#FF5C93", "#B79CFF"] },
  { id: "classic", name: "Classic", desc: "The original look.",
    swatches: ["#FFFFFF", "#0000FF", "#FFFF00", "#FF0000", "#000000"] },
];

const STORAGE_KEY = "pandemic-settings";

function defaults() {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const hebrew = (navigator.language || "").toLowerCase().startsWith("he");
  return { theme: "situation", shapes: false, reduceMotion: !!reduce, turnSound: false, turnNotify: false,
           soundEffects: false, warnings: true, language: hebrew ? "he" : "en" };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const merged = { ...defaults(), ...saved };
    if (!THEMES.some((t) => t.id === merged.theme)) merged.theme = defaults().theme;
    if (!LANGUAGES.some((l) => l.id === merged.language)) merged.language = defaults().language;
    return merged;
  } catch {
    return defaults();
  }
}

function apply(settings) {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.shapes = settings.shapes ? "on" : "off";
  root.dataset.motion = settings.reduceMotion ? "reduce" : "full";
  setLanguage(settings.language);
  root.lang = settings.language;
  root.dir = textDir();
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    const s = load();
    apply(s);              // before the first paint: no flash of the wrong theme
    return s;
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    apply(settings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  // The language, before anything below draws itself: t() reads it while
  // rendering (in the effect above it would come one render too late).
  setLanguage(settings.language);

  const update = (patch) => setSettings((prev) => ({ ...prev, ...patch }));

  return (
    <SettingsContext.Provider value={{ settings, update, open, setOpen }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);

// Text in the chosen language; the component redraws when it changes.
export function useT() {
  useContext(SettingsContext);
  return { t, tn, tLog };
}
