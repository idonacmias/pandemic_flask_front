import { tn } from "../lib/i18n.js";

// Styled by the theme: .city-label in styles/themes.css.
// place: below (default) | above | left | right of the city (lib/cityLayout.js).
const GAP = "var(--city-size) / 2";

function position(x, y, place) {
  switch (place) {
    case "above": return { left: `${x}%`, top: `calc(${y}% - ${GAP} - 2px)`, transform: "translate(-50%, -100%)" };
    case "left":  return { left: `calc(${x}% - ${GAP} - 4px)`, top: `${y}%`, transform: "translate(-100%, -50%)" };
    case "right": return { left: `calc(${x}% + ${GAP} + 4px)`, top: `${y}%`, transform: "translate(0, -50%)" };
    default:      return { left: `${x}%`, top: `calc(${y}% + ${GAP} + 2px)` };
  }
}

export default function CityLabel({ x, y, name, reachable = false, place = "below" }) {
  return (
    <div aria-hidden="true" className={`city-label${reachable ? " reachable" : ""}`} data-place={place}
         style={position(x, y, place)}>
      {tn(name)}
    </div>
  );
}
