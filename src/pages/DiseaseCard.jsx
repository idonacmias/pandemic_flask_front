import { Colors } from "./Colors.jsx";
import "../styles/Card.css";
import { t, tn } from "../lib/i18n.js";

// An infection card. It never turns over by itself: the deck shows only the
// back (faceUp=false, and it is given no city at all), a discard shows its face.
export default function DiseaseCard({ cityName, color, faceUp = true }) {
  return (
    <div className="card-wrapper">
      <div className={`card ${faceUp ? "" : "flipped"}`}>

        {/* Front — city name + disease color */}
        {faceUp && (
          <div className="card-face card-front" style={{ borderColor: Colors[color] ?? "var(--border)" }}>
            <div className="card-color-strip" style={{ background: Colors[color] ?? "var(--border)" }} />
            <div className="card-content">
              <span className="card-city-name">{tn(cityName)}</span>
            </div>
          </div>
        )}

        {/* Back — biohazard */}
        <div className="card-face card-back">
          <div className="card-back-content">
            <span className="biohazard">☣</span>
            <span className="card-back-label">{t("INFECTION")}</span>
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
