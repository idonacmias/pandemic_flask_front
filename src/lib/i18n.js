// Languages. The English text is the key: t("Your hand") gives the Hebrew
// when the language is Hebrew, else the English - so anything not (yet)
// translated simply stays English.
//
//   t(text, vars)   UI text; {name} placeholders are filled from vars
//   tn(name)        a game name: city, role, disease colour, event card
//   tLog(line)      a line of the game log (written by the server in English)
//   tError(msg)     an error message from the server
//
// Components that show text call useT() (context/SettingsContext), so they
// redraw when the language changes; t / tn / tLog read the current language.
import { HE, HE_NAMES, HE_LOG, HE_ERRORS, HE_ERROR_TEXT, HE_COLOR_FORMS } from "./i18n_he.js";

export const LANGUAGES = [
  { id: "en", name: "English", dir: "ltr" },
  { id: "he", name: "עברית", dir: "rtl" },
];

let current = "en";

export function setLanguage(lang) {
  current = LANGUAGES.some((l) => l.id === lang) ? lang : "en";
}
export const getLanguage = () => current;
export const textDir = () => LANGUAGES.find((l) => l.id === current).dir;

const fill = (text, vars) =>
  vars ? text.replace(/\{(\w+)(?::(\w+))?\}/g, (m, key, form) =>
    (key in vars ? String(form ? colorForm(vars[key], form) : vars[key]) : m)) : text;

// A colour as an adjective, in Hebrew: {color:fs} one feminine thing (a cube),
// {color:fp} feminine things (cubes), {color:mp} masculine things (cards).
// The colour may come in English or already translated; other values stay.
export function colorForm(value, form) {
  const forms = HE_COLOR_FORMS[value] ?? HE_COLOR_FORMS[HE_NAMES[value]];
  return forms?.[form] ?? value;
}

export function t(text, vars) {
  return fill(current === "he" ? HE[text] ?? text : text, vars);
}

export function tn(name) {
  if (name == null || current !== "he") return name;
  return HE_NAMES[name] ?? name;
}

// A log line: the first pattern of HE_LOG that matches rewrites it (its
// groups are game names or players' names, or other log lines for the undo).
export function tLog(line) {
  if (current !== "he" || typeof line !== "string") return line;
  for (const [pattern, make] of HE_LOG) {
    const m = line.match(pattern);
    if (m) return make(m.slice(1), { tn, tLog, tError });
  }
  return line;
}

// An error message from the server: a fixed one, a pattern (illegal moves
// with names in them), or a sentence of the interface; else as it is.
export function tError(msg) {
  if (current !== "he" || typeof msg !== "string") return msg;
  if (msg in HE_ERROR_TEXT) return HE_ERROR_TEXT[msg];
  for (const [pattern, make] of HE_ERRORS) {
    const m = msg.match(pattern);
    if (m) return make(m.slice(1), { tn, tError });
  }
  return t(msg);
}
