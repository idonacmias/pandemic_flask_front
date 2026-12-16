import { Colors } from "./Colors.jsx";

const ORDER = ["Blue", "Yellow", "Black", "Red"];
const SIZE = 10;   // px
const STEP = 12;   // px between cubes

// The cubes of one city: one row per disease, just above-right of the city,
// the city's own colour first. Their look (square, round, glowing...) comes
// from the theme: .cube in styles/themes.css.
export default function DiseaseCube({ cityX, cityY, cityColor, disease }) {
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
          left: `calc(${cityX}% + var(--city-size) / 2 + ${4 + SIZE / 2 + i * STEP}px)`,
          top: `calc(${cityY}% - var(--city-size) / 2 + ${row * STEP}px)`,
          width: SIZE,
          height: SIZE,
          "--c": Colors[color],
        }}
      />
    ))
  );
}
