export default function Label({ x, y, text, color = "#e8ecf0", fontSize = 14 }) {
  return (
    <div
      className="stage-label"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        color: color,
        fontSize: `${fontSize}px`,
      }}
    >
      {text}
    </div>
  );
}