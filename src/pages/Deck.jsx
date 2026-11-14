import { useState } from "react";
import DiseaseCard, { CardPlaceholder } from "./DiseaseCard.jsx";
import ResearchCard from "./ResearchCard.jsx";
import "../styles/Card.css";

export default function Deck({ pad = 15 }) {

  const remap = (v) => pad + (v / 100) * (100 - pad * 2);
  const deckLeft = `${remap(66.47)}%`;

  const [playerDeck] = useState([
    { title: "Airlift",         description: "Move any pawn to any city" },
    { title: "One Quiet Night", description: "Skip the next Infect step" },
    { title: "Resilient Pop.",  description: "Remove any card from discard" },
  ]);
  const [playerDiscard] = useState([]);

  const [infectionDeck] = useState([
    { cityName: "Tokyo",   color: "Red"    },
    { cityName: "Lagos",   color: "Yellow" },
    { cityName: "Cairo",   color: "Black"  },
    { cityName: "London",  color: "Blue"   },
  ]);
  const [infectionDiscard] = useState([]);

  return (
    <>
      {/* ── Infection Cards — top bar ── */}
      <div className="card-bar top" style={{ left: deckLeft, right: 0 }}>
        <div className="card-bar-section">
          <div className="card-row">
            {infectionDeck.length > 0
              ? <DiseaseCard cityName={infectionDeck[0].cityName} color={infectionDeck[0].color} faceUp={false} />
              : <CardPlaceholder label="Empty" />}
          </div>
        </div>
        <div className="card-divider" />
        <div className="card-bar-section">
          <div className="card-row">
            {infectionDiscard.length > 0
              ? <DiseaseCard cityName={infectionDiscard[0].cityName} color={infectionDiscard[0].color} faceUp={true} />
              : <CardPlaceholder label="Empty" />}
          </div>
        </div>
      </div>

      {/* ── Player Cards — bottom bar ── */}
      <div className="card-bar bottom" style={{ left: deckLeft, right: 0 }}>
        <div className="card-bar-section">
          <div className="card-row">
            {playerDeck.length > 0
              ? <ResearchCard title={playerDeck[0].title} description={playerDeck[0].description} faceUp={false} />
              : <CardPlaceholder label="Empty" />}
          </div>
        </div>
        <div className="card-divider" />
        <div className="card-bar-section">
          <div className="card-row">
            {playerDiscard.length > 0
              ? <ResearchCard title={playerDiscard[0].title} description={playerDiscard[0].description} faceUp={true} />
              : <CardPlaceholder label="Empty" />}
          </div>
        </div>
      </div>
    </>
  );
}