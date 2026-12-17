import DiseaseCard, { CardPlaceholder } from "./DiseaseCard.jsx";
import { t } from "../lib/i18n.js";
import "../styles/Card.css";

// Open information: click to see the whole pile.
export default function InfectionDiscardDeck({ infectionDiscard = [], onOpen }) {
  const top = infectionDiscard[0];
  return (
    <button className="card-bar-section pile-button" onClick={onOpen}
            aria-label={t("Show the infection discard pile ({n} cards)", { n: infectionDiscard.length })}>
      <div className="card-row">
        {top ? <DiseaseCard cityName={top.name} color={top.color} /> : <CardPlaceholder label={t("Empty")} />}
      </div>
      <span className="deck-count">{t("Discard")} · {infectionDiscard.length}</span>
    </button>
  );
}
