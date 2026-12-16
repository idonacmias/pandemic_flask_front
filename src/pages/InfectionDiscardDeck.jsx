import DiseaseCard, { CardPlaceholder } from "./DiseaseCard.jsx";
import "../styles/Card.css";

// Open information: click to see the whole pile.
export default function InfectionDiscardDeck({ infectionDiscard = [], onOpen }) {
  const top = infectionDiscard[0];
  return (
    <button className="card-bar-section pile-button" onClick={onOpen}
            aria-label={`Show the infection discard pile (${infectionDiscard.length} cards)`}>
      <div className="card-row">
        {top ? <DiseaseCard cityName={top.name} color={top.color} /> : <CardPlaceholder label="Empty" />}
      </div>
      <span className="deck-count">Discard · {infectionDiscard.length}</span>
    </button>
  );
}
