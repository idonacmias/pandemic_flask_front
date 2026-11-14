import { useState } from "react";
import { Colors } from "./Colors.jsx";
import "../styles/Card.css";

export default function DiseaseCard({ cityName, color, faceUp = true }) {
  const [flipped, setFlipped] = useState(!faceUp);

  return (
    <div className="card-wrapper" onClick={() => setFlipped(!flipped)}>
      <div className={`card ${flipped ? "flipped" : ""}`}>

        {/* Front — city name + disease color */}
        <div className="card-face card-front" style={{ borderColor: Colors[color] ?? "#444" }}>
          <div className="card-color-strip" style={{ background: Colors[color] ?? "#444" }} />
          <div className="card-content">
            <span className="card-city-name">{cityName}</span>
            <span className="card-color-label" style={{ color: Colors[color] ?? "#aaa" }}>
              {color}
            </span>
          </div>
        </div>

        {/* Back — sickening green + biohazard */}
        <div className="card-face card-back">
          <div className="card-back-content">
            <span className="biohazard">☣</span>
            <span className="card-back-label">INFECTION</span>
          </div>
        </div>

      </div>
    </div>
  );
}

// Empty placeholder card
export function CardPlaceholder({ label }) {
  return (
    <div className="card-wrapper">
      <div className="card-placeholder">
        <span className="placeholder-label">{label}</span>
      </div>
    </div>
  );
}
