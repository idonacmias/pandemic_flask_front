import { useState } from "react";
import "../styles/Card.css";

export default function ResearchCard({ title, description, faceUp = true }) {
  const [flipped, setFlipped] = useState(!faceUp);

  return (
    <div className="card-wrapper" onClick={() => setFlipped(!flipped)}>
      <div className={`card ${flipped ? "flipped" : ""}`}>

        {/* Front — title + description */}
        <div className="card-face card-front research-front">
          <div className="card-color-strip research-strip" />
          <div className="card-content">
            <span className="card-city-name">{title}</span>
            <span className="card-color-label research-label">{description}</span>
          </div>
        </div>

        {/* Back — dark with research symbol */}
        <div className="card-face card-back research-back">
          <div className="card-back-content">
            <span className="biohazard">🔬</span>
            <span className="card-back-label">RESEARCH</span>
          </div>
        </div>

      </div>
    </div>
  );
}

export function CardPlaceholder({ label }) {
  return (
    <div className="card-wrapper">
      <div className="card-placeholder">
        <span className="placeholder-label">{label}</span>
      </div>
    </div>
  );
}
