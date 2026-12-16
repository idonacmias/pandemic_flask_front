import { CardPlaceholder } from "./DiseaseCard.jsx";
import ResearchCard from "./ResearchCard.jsx";
import "../styles/Card.css";

// Open information: click to see the whole pile.
export default function ResearchDiscardDeck({ playerDiscard = [], onOpen }) {
  const top = playerDiscard[0];
  return (
    <button className="card-bar-section pile-button" onClick={onOpen}
            aria-label={`Show the player discard pile (${playerDiscard.length} cards)`}>
      <div className="card-row">
        {top
          ? <ResearchCard
              title={top.name}
              description={top.description ?? (top.population != null ? `Pop. ${top.population.toLocaleString()}` : "")}
              color={top.color}
              faceUp={true}
              flippable={false}
            />
          : <CardPlaceholder label="Empty" />}
      </div>
      <span className="deck-count">Discard · {playerDiscard.length}</span>
    </button>
  );
}
