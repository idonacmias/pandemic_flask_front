import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadSeen, nextTip, saveSeen } from "../lib/tutorial.js";
import { t, tn } from "../lib/i18n.js";
import "../styles/Tutorial.css";

// Names in a tip's text: roles, colours and cities are translated, the role
// help is a sentence of the interface.
const translateVars = (vars) =>
  Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, k === "help" ? t(v) : tn(v)]));

// The tip card of a tutorial game (lib/tutorial.js says which tip and when).
// ctx: { state, me, myTurn, current, moves }.
export default function Tutorial({ lobbyId, ctx }) {
  const [seen, setSeen] = useState(() => loadSeen(lobbyId));
  const off = seen.includes("off");
  const tip = off ? null : nextTip(ctx, seen);

  // Point at what the tip talks about.
  useEffect(() => {
    const el = tip?.target && document.querySelector(tip.target);
    if (!el) return;
    el.classList.add("tutorial-target");
    return () => el.classList.remove("tutorial-target");
  }, [tip?.target, tip?.id]);

  const store = (next) => { setSeen(next); saveSeen(lobbyId, next); };
  const remember = (ids) => store([...new Set([...seen, ...ids])]);

  if (off) {
    return (
      <button className="tutorial-show" onClick={() => store(seen.filter((s) => s !== "off"))}>
        {t("Show the tips")}
      </button>
    );
  }
  if (!tip) return null;
  const vars = tip.vars ? translateVars(tip.vars(ctx)) : undefined;
  const number = seen.filter((id) => id !== "off").length + 1;      // the how-manieth tip this is
  return (
    <aside className="tutorial-card" role="status" aria-live="polite" aria-label={t("Tutorial")}>
      <div className="tutorial-head">
        <span className="tutorial-badge">{t("Tutorial")} · {t("tip {n}", { n: number })}</span>
        <Link to="/how-to-play" target="_blank" rel="noreferrer" className="tutorial-rules">{t("All the rules ↗")}</Link>
      </div>
      <h3>{t(tip.title, vars)}</h3>
      <p>{t(tip.text, vars)}</p>
      <div className="tutorial-actions">
        <button className="btn primary" onClick={() => remember([tip.id])}>{t("Got it")}</button>
        <button className="btn ghost" onClick={() => remember(["off"])}>{t("Hide the tips")}</button>
      </div>
    </aside>
  );
}
