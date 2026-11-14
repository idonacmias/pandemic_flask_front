import "../styles/Button.css";

export default function Button({ x, y, label, onClick }) {
  return (
    <button
      className="stage-button"
      style={{ left: `${x}%`,
               top: `${y}%`,
            }}
      onClick={onClick}
    >
      {label}
    </button>
  );
}