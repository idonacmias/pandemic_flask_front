import React, { useEffect, useRef, useState } from "react";
import { useStage } from "../context/StageContext.jsx";
import City from "./City.jsx";
import Line from "./Line.jsx";
import InfectionBar from "./InfectionBar.jsx";
import OutbreakBar from "./OutbreakBar.jsx";
import Decks from "./Decks.jsx";
import CureTracker from "./CureTracker.jsx";
import Players from "./Players.jsx";
import { isArrowKey, nearestInDirection } from "../lib/mapNav.js";
import { t, tn } from "../lib/i18n.js";

const WRAP_ROUTES = new Set([
  "San Francisco-Tokyo",
  "San Francisco-Manila",
  "Sydney-Los Angeles",
]);

const isWrapRoute = (a, b) =>
  WRAP_ROUTES.has(`${a}-${b}`) || WRAP_ROUTES.has(`${b}-${a}`);

export const PAD = 15;
const remap = (v) => PAD + (v / 100) * (100 - PAD * 2);

// The map with everything on it, drawn from a (public) game state.
// Used by the live game and by the replay; `children` go on top (toasts...).
// Must be inside a StageProvider.
const COLORS = ["Blue", "Yellow", "Black", "Red"];
const FLASH_MS = 1800;
const BANNER_MS = 3500;

// What changed since the last state: cities that got cubes, and the
// epidemic / outbreak lines of the log (the log is newest first).
function changes(prev, cur) {
  const infected = new Set();
  for (const [name, city] of Object.entries(cur.cities)) {
    const before = prev.cities[name]?.disease ?? {};
    if (COLORS.some((c) => (city.disease?.[c] ?? 0) > (before[c] ?? 0))) infected.add(name);
  }
  const at = prev.log.length ? cur.log.indexOf(prev.log[0]) : cur.log.length;
  const fresh = (at < 0 ? cur.log.slice(0, 1) : cur.log.slice(0, at)).slice().reverse();
  const banners = fresh.filter((l) => /^(EPIDEMIC|OUTBREAK)/.test(l));
  return { infected, banners, fresh };
}

// reachable: {city: [{type, card}]} - cities to highlight as move targets.
// onNewLines(lines): called with the log lines each new state added (sounds).
export default function Board({ state, onCityClick, reachable = null, revealDecks = false, onNewLines, children }) {
  const onNewLinesRef = useRef(onNewLines);
  onNewLinesRef.current = onNewLines;
  const { stageRef } = useStage();
  const citiesData = state?.cities;
  const routes = state?.routes;

  // ── Show what just happened ──
  const prevRef = useRef(null);
  const [flash, setFlash] = useState(() => new Set());
  const [banners, setBanners] = useState([]);   // [{id, text}]
  const [announce, setAnnounce] = useState("");  // read out by screen readers
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = state;
    if (!prev || !state || prev.cities === state.cities && prev.log === state.log) return;
    if (Object.keys(prev.cities).length !== Object.keys(state.cities).length) return;
    const { infected, banners: lines, fresh } = changes(prev, state);
    const timers = [];
    if (fresh.length) {
      setAnnounce(fresh.slice(-4).join(". "));
      onNewLinesRef.current?.(fresh);
    }
    if (infected.size) {
      setFlash(infected);
      timers.push(setTimeout(() => setFlash(new Set()), FLASH_MS));
    }
    if (lines.length) {
      setBanners(lines.slice(-3).map((text, i) => ({ id: `${Date.now()}-${i}`, text })));
      timers.push(setTimeout(() => setBanners([]), BANNER_MS));
    }
    return () => timers.forEach(clearTimeout);
  }, [state]);

  const renderRoads = () => {
    if (!routes || !citiesData) return null;
    return routes.map(([cityA, cityB], i) => {
      const a = citiesData[cityA];
      const b = citiesData[cityB];
      if (!a || !b) return null;

      const ax = remap(a.x), ay = remap(a.y);
      const bx = remap(b.x), by = remap(b.y);

      if (isWrapRoute(cityA, cityB)) {
        const left  = ax < bx ? { x: ax, y: ay } : { x: bx, y: by };
        const right = ax < bx ? { x: bx, y: by } : { x: ax, y: ay };
        const midY  = (left.y + right.y) / 2;
        return (
          <React.Fragment key={i}>
            <Line x1={left.x}  y1={left.y}  x2={0}   y2={midY} />
            <Line x1={right.x} y1={right.y} x2={100} y2={midY} />
          </React.Fragment>
        );
      }

      return <Line key={i} x1={ax} y1={ay} x2={bx} y2={by} />;
    });
  };

  // ── Keyboard: the map is one Tab stop; the arrow keys go from city to city ──
  const nodes = useRef({});
  const [focusCity, setFocusCity] = useState(null);
  const reachableNames = reachable ? Object.keys(reachable).sort() : [];
  const currentCity = state?.players?.[state.current_player]?.city;
  const tabStop = citiesData?.[focusCity] ? focusCity
    : reachableNames[0] ?? (citiesData?.[currentCity] ? currentCity : Object.keys(citiesData ?? {})[0]);

  const onCityKey = (name) => (e) => {
    let next = null;
    if (isArrowKey(e.key)) {
      next = nearestInDirection(citiesData, name, e.key);
    } else if ((e.key === "r" || e.key === "R") && reachableNames.length) {
      // the next city the current move can reach (R), or the one before (Shift+R)
      const i = reachableNames.indexOf(name);
      const step = e.shiftKey ? -1 : 1;
      next = reachableNames[(i < 0 ? (step > 0 ? 0 : -1) : i + step + reachableNames.length) % reachableNames.length]
        ?? reachableNames[reachableNames.length - 1];
    } else {
      return;
    }
    e.preventDefault();
    if (next) nodes.current[next]?.focus();
  };

  const pawnsAt = {};
  for (const p of state?.players ?? []) (pawnsAt[p.city] ??= []).push(`${p.name} (${tn(p.role)})`);

  const renderCities = () => {
    if (!citiesData) return null;
    return Object.entries(citiesData).map(([name, city]) => (
      <City
        key={name}
        name={name}
        pad={PAD}
        onClick={onCityClick ? () => onCityClick(name) : undefined}
        reach={reachable?.[name] ?? null}
        flash={flash.has(name)}
        pawns={pawnsAt[name]}
        tabbable={name === tabStop}
        nodeRef={(el) => { nodes.current[name] = el; }}
        onKeyDown={onCityKey(name)}
        onFocus={() => setFocusCity(name)}
        {...city}
      />
    ));
  };

  return (
    <div className={`stage${reachable && Object.keys(reachable).length ? " choosing-move" : ""}`} ref={stageRef}
         role="group" aria-label={t("World map")} aria-describedby="map-keys">
      <p id="map-keys" className="sr-only">
        {t("Arrow keys: go to the nearest city in that direction.")}
        {onCityClick ? " " + t("Enter: move there (or use the chosen event card).") : ""}
        {reachableNames.length ? " " + t("R: the next city you can move to ({n}).", { n: reachableNames.length }) : ""}
      </p>
      <div className="sr-only" aria-live="polite">{announce}</div>
      {renderRoads()}
      {renderCities()}
      <Players players={state?.players} citiesData={citiesData} pad={PAD} />
      <InfectionBar level={state?.infection_rate ?? 0} />
      <OutbreakBar outbreaks={state?.outbreaks ?? 0} />
      <Decks game={state && { game_state: state }} revealDecks={revealDecks} />
      <CureTracker cures={state?.cures} />
      {banners.length > 0 && (
        <div className="event-banners" aria-hidden="true">
          {banners.map((b) => (
            <div key={b.id} className={`event-banner ${b.text.startsWith("EPIDEMIC") ? "epidemic" : "outbreak"}`}>
              {b.text}
            </div>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
