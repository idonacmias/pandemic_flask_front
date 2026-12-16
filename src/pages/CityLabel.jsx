// Styled by the theme: .city-label in styles/themes.css.
export default function CityLabel({ x, y, name, reachable = false }) {
  return (
    <div aria-hidden="true" className={`city-label${reachable ? " reachable" : ""}`}
         style={{ left: `${x}%`, top: `calc(${y}% + var(--city-size) / 2 + 2px)` }}>
      {name}
    </div>
  );
}
