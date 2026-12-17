import { CardPlaceholder } from "./DiseaseCard.jsx";
import { t, tn } from "../lib/i18n.js";
import ResearchCard from "./ResearchCard.jsx";
import "../styles/Card.css";

// Open information: click to see the whole pile.
export default function ResearchDiscardDeck({ playerDiscard = [], onOpen }) {
  const top = playerDiscard[0];
  return (
    <button className="card-bar-section pile-button" onClick={onOpen}
            aria-label={t("Show the player discard pile ({n} cards)", { n: playerDiscard.length })}>
      <div className="card-row">
        {top
          ? <ResearchCard
              title={tn(top.name)}
              description={top.description ? tn(top.description) : (top.population != null ? `${t("Pop.")} ${top.population.toLocaleString()}` : "")}
              color={top.color}
              faceUp={true}
              flippable={false}
            />
          : <CardPlaceholder label={t("Empty")} />}
      </div>
      <span className="deck-count">{t("Discard")} · {playerDiscard.length}</span>
    </button>
  );
}
