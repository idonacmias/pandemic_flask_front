import DiseaseCard, { CardPlaceholder } from "./DiseaseCard.jsx";
import "../styles/Card.css";

// The draw pile is secret: the server only sends how many cards are left.
// onOpen (replays of finished games only): click to see the pile in order.
export default function InfectionDeck({ count = 0, onOpen = null }) {
  const body = (
    <>
      <div className="card-row">
        {count > 0 ? <DiseaseCard faceUp={false} /> : <CardPlaceholder label="Empty" />}
      </div>
      <span className="deck-count">Infection · {count}{onOpen ? " · show" : ""}</span>
    </>
  );
  return onOpen
    ? <button className="card-bar-section pile-button" onClick={onOpen}
              aria-label={`Show the infection draw pile (${count} cards)`}>{body}</button>
    : <div className="card-bar-section" title={`Infection deck: ${count} cards`}>{body}</div>;
}
