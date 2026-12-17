import DiseaseCard, { CardPlaceholder } from "./DiseaseCard.jsx";
import { t } from "../lib/i18n.js";
import "../styles/Card.css";

// The draw pile is secret: the server only sends how many cards are left.
// onOpen (replays of finished games only): click to see the pile in order.
export default function InfectionDeck({ count = 0, onOpen = null }) {
  const body = (
    <>
      <div className="card-row">
        {count > 0 ? <DiseaseCard faceUp={false} /> : <CardPlaceholder label={t("Empty")} />}
      </div>
      <span className="deck-count">{t("Infection")} · {count}{onOpen ? " · " + t("show") : ""}</span>
    </>
  );
  return onOpen
    ? <button className="card-bar-section pile-button" onClick={onOpen}
              aria-label={t("Show the infection draw pile ({n} cards)", { n: count })}>{body}</button>
    : <div className="card-bar-section" title={t("Infection deck: {n} cards", { n: count })}>{body}</div>;
}
