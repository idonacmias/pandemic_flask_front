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

// Slot order around the city circle: top, right, bottom, left.
// 1 player -> top | 2 -> top + right | 3 -> top + right + bottom | 4 -> all four
const SLOT_OFFSETS = [
  [0, -1],  // top
  [1, 0],   // right
  [0, 1],   // bottom
  [-1, 0],  // left
];

export default function Players({ players = [], citiesData, pad }) {
  if (!citiesData) return null;

  const remap = (v) => pad + (v / 100) * (100 - pad * 2);
  const seatsTaken = {}; // city name -> how many players are already placed there

  return players.map((player) => {
    const city = citiesData[player.city];
    if (!city) return null;

    const slot = seatsTaken[player.city] ?? 0;
    seatsTaken[player.city] = slot + 1;
    if (slot >= SLOT_OFFSETS.length) return null;

    const [ox, oy] = SLOT_OFFSETS[slot];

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