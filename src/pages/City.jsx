import DiseaseCube from "./DiseaseCube.jsx";
import CityLabel from "./CityLabel.jsx";
import { cityLayout } from "../lib/cityLayout.js";
import { Colors } from "./Colors.jsx";

const WAY_NAMES = {
  driving: "drive / ferry",
  shuttle_flight: "shuttle flight",
  to_pawn: "to another pawn",
  direct_flight: "direct flight",
  charter_flight: "charter flight",
  operations_flight: "operations flight (any city card)",
};

export function describeWays(ways) {
  return ways.map((w) => `${WAY_NAMES[w.type] ?? w.type}${w.card ? ` (discard ${w.card})` : ""}`).join(" or ");
}

const CUBE_ORDER = ["Blue", "Yellow", "Black", "Red"];

// What a screen reader says for a city, e.g. "Paris, 2 blue cubes, research
// station, Ann (Medic) here. Move here: direct flight (discard Paris)".
export function describeCity({ name, disease, isResearchStation, pawns = [], reach }) {
  const parts = [name];
  const cubes = CUBE_ORDER.filter((c) => (disease?.[c] ?? 0) > 0)
    .map((c) => `${disease[c]} ${c.toLowerCase()} cube${disease[c] > 1 ? "s" : ""}`);
  parts.push(cubes.length ? cubes.join(", ") : "no cubes");
  if (isResearchStation) parts.push("research station");
  if (pawns.length) parts.push(`${pawns.join(", ")} here`);
  return parts.join(", ") + (reach ? `. Move here: ${describeWays(reach)}` : "");
}

// How a city looks (filled dot, glowing ring, cell...) comes from the theme:
// .city-node / .station in styles/themes.css, coloured through --c.
// reach: how the current player can get here ([{type, card}], first = what a
// click does); flash: cubes were just added here.
// Keyboard: the dot is the focusable part (Board moves the focus with the
// arrow keys, tabbable: the one city Tab stops at); Enter or Space = a click.
export default function City({ x, y, color, name, disease, pad, isResearchStation = false, onClick,
                               reach = null, flash = false, pawns = [], tabbable = false,
                               nodeRef, onKeyDown, onFocus }) {
  const layout = cityLayout(name);      // where its name and cubes go
  const mx = pad + (x / 100) * (100 - pad * 2);
  const my = pad + (y / 100) * (100 - pad * 2);

  const keyDown = (e) => {
    if (onClick && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onClick();
      return;
    }
    onKeyDown?.(e);
  };

  // display: "contents" -> the wrapper has no box of its own, so the children keep
  // positioning against the stage. Clicks on any child bubble up to onClick.
  // Everything but the dot is hidden from screen readers: the dot's label says it all.
  return (
    <div onClick={onClick} style={{ display: "contents", cursor: onClick ? "pointer" : "default" }}>
      <div className={`city-node${reach ? ` reachable ${reach.some((w) => !w.card && w.type !== "operations_flight") ? "free" : "costly"}` : ""}${flash ? " flash" : ""}`}
           data-color={color}
           data-city={name}
           ref={nodeRef}
           role={onClick ? "button" : "img"}
           tabIndex={tabbable ? 0 : -1}
           aria-label={describeCity({ name, disease, isResearchStation, pawns, reach })}
           onKeyDown={keyDown}
           onFocus={onFocus}
           title={reach ? `${name}: ${describeWays(reach)}` : name}
           style={{ left: `${mx}%`, top: `${my}%`, "--c": Colors[color] }} />
      {isResearchStation && <div className="station" aria-hidden="true" title="Research station" style={{ left: `${mx}%`, top: `${my}%` }} />}
      {disease && <DiseaseCube cityX={mx} cityY={my} cityColor={color} disease={disease} side={layout.cubes} />}
      <CityLabel x={mx} y={my} name={name} reachable={!!reach} place={layout.label} />
    </div>
  );
}
