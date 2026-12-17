import { Colors } from "./Colors.jsx";

const ORDER = ["Blue", "Yellow", "Black", "Red"];
const SIZE = 10;   // px
const STEP = 12;   // px between cubes

// The cubes of one city: one row per disease, just above-right of the city,
// the city's own colour first. Their look (square, round, glowing...) comes
// from the theme: .cube in styles/themes.css.
// side: right (default) | left | above the city (lib/cityLayout.js).
function position(cityX, cityY, side, row, i, inRow) {
  const out = SIZE / 2 + 4;      // from the city's edge to the first cube's centre
  if (side === "left") return {
    left: `calc(${cityX}% - var(--city-size) / 2 - ${out + i * STEP}px)`,
    top: `calc(${cityY}% - var(--city-size) / 2 + ${row * STEP}px)`,
  };
  if (side === "above") return {
    left: `calc(${cityX}% + ${(i - (inRow - 1) / 2) * STEP}px)`,
    top: `calc(${cityY}% - var(--city-size) / 2 - ${out + row * STEP}px)`,
  };
  return {
    left: `calc(${cityX}% + var(--city-size) / 2 + ${out + i * STEP}px)`,
    top: `calc(${cityY}% - var(--city-size) / 2 + ${row * STEP}px)`,
  };
}

export default function DiseaseCube({ cityX, cityY, cityColor, disease, side = "right" }) {
  const colors = [cityColor, ...ORDER.filter((c) => c !== cityColor)]
    .filter((c) => (disease?.[c] ?? 0) > 0);

  return colors.flatMap((color, row) =>
    Array.from({ length: disease[color] }, (_, i) => (
      <div
        key={`${color}-${i}`}
        className="rectangle cube"
        aria-hidden="true"
        data-disease={color}
        title={`${disease[color]} ${color}`}
        style={{
          ...position(cityX, cityY, side, row, i, disease[color]),
          width: SIZE,
          height: SIZE,
          "--c": Colors[color],
        }}
      />
    ))
  );
}
