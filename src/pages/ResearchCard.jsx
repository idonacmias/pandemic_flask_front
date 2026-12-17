import { useState } from "react";
import { Colors } from "./Colors.jsx";
import "../styles/Card.css";
import { t, tn } from "../lib/i18n.js";

// color      -> optional city color for the strip (hand cards)
// flippable  -> false for the deck: it must never reveal the top card
export default function ResearchCard({ title, description, color, faceUp = true, flippable = true }) {
  const [flipped, setFlipped] = useState(!faceUp);
  const accent = Colors[color];

  return (
    <div
      className="card-wrapper"
      style={{ cursor: flippable ? "pointer" : "default" }}
      onClick={() => flippable && setFlipped(!flipped)}
    >
      <div className={`card ${flipped ? "flipped" : ""}`}>

        {/* Front — title + description */}
        <div className="card-face card-front research-front">
          <div
            className="card-color-strip research-strip"
            style={accent ? { background: accent } : undefined}
          />
          <div className="card-content">
            <span className="card-city-name">{tn(title)}</span>
            <span className="card-color-label research-label">{tn(description)}</span>
          </div>
        </div>

        {/* Back — dark with research symbol */}
        <div className="card-face card-back research-back">
          <div className="card-back-content">
            <span className="biohazard">🔬</span>
            <span className="card-back-label">{t("RESEARCH")}</span>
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