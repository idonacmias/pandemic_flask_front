import { pawnSides } from "../lib/cityLayout.js";
import "../styles/Players.css";
import { tn } from "../lib/i18n.js";

export const ROLE_COLORS = {
  "Dispatcher":            "#FFC0CB", // pink
  "Medic":                 "#FFA500", // orange
  "Scientist":             "#FFFFFF", // white
  "Researcher":            "#8B4513", // brown
  "Operations Expert":     "#40E0D0", // turquoise
  "Contingency Planner":   "#90EE90", // light green
  "Quarantine Specialist": "#006400", // dark green
};

// The four places around a city circle; which a city uses first comes from
// lib/cityLayout.js (the sides where a pawn covers the least).
const SIDE_OFFSETS = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };

export default function Players({ players = [], citiesData, pad }) {
  if (!citiesData) return null;

  const remap = (v) => pad + (v / 100) * (100 - pad * 2);
  const seatsTaken = {}; // city name -> how many players are already placed there

  return players.map((player) => {
    const city = citiesData[player.city];
    if (!city) return null;

    const slot = seatsTaken[player.city] ?? 0;
    seatsTaken[player.city] = slot + 1;
    const sides = pawnSides(player.city);
    if (slot >= sides.length) return null;

    const [ox, oy] = SIDE_OFFSETS[sides[slot]];

    return (
      <div
        key={player.id}
        className="player-dot"
        aria-hidden="true"
        title={`${player.name} - ${tn(player.role)}`}
        style={{
          left: `calc(${remap(city.x)}% + ${ox} * (var(--city-size) / 2 + 6px))`,
          top:  `calc(${remap(city.y)}% + ${oy} * (var(--city-size) / 2 + 6px))`,
          background: ROLE_COLORS[player.role] ?? "#888888",
        }}
      />
    );
  });
}