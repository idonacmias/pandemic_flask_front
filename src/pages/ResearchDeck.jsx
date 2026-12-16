import { CardPlaceholder } from "./DiseaseCard.jsx";
import ResearchCard from "./ResearchCard.jsx";
import "../styles/Card.css";

// The draw pile is secret: the server only sends how many cards are left.
// onOpen (replays of finished games only): click to see the pile in order.
export default function ResearchDeck({ count = 0, onOpen = null }) {
  const body = (
    <>
      <div className="card-row">
        {count > 0
          ? <ResearchCard faceUp={false} flippable={false} />
          : <CardPlaceholder label="Empty" />}
      </div>
      <span className="deck-count">Player · {count}{onOpen ? " · show" : ""}</span>
    </>
  );
  return onOpen
    ? <button className="card-bar-section pile-button" onClick={onOpen}
              aria-label={`Show the player draw pile (${count} cards)`}>{body}</button>
    : <div className="card-bar-section" title={`Player deck: ${count} cards`}>{body}</div>;
}
