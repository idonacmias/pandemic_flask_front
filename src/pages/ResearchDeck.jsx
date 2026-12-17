import { CardPlaceholder } from "./DiseaseCard.jsx";
import { t } from "../lib/i18n.js";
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
          : <CardPlaceholder label={t("Empty")} />}
      </div>
      <span className="deck-count">{t("Player")} · {count}{onOpen ? " · " + t("show") : ""}</span>
    </>
  );
  return onOpen
    ? <button className="card-bar-section pile-button" onClick={onOpen}
              aria-label={t("Show the player draw pile ({n} cards)", { n: count })}>{body}</button>
    : <div className="card-bar-section" title={t("Player deck: {n} cards", { n: count })}>{body}</div>;
}
