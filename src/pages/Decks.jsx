import { useState } from "react";
import ResearchDeck from "./ResearchDeck.jsx";
import ResearchDiscardDeck from "./ResearchDiscardDeck.jsx";
import InfectionDeck from "./InfectionDeck.jsx";
import InfectionDiscardDeck from "./InfectionDiscardDeck.jsx";
import PileViewer from "./PileViewer.jsx";
import "../styles/Card.css";
import { t } from "../lib/i18n.js";

// All four decks in one row in the top-right corner of the map, the one area
// no city reaches at any window size (the bottom-right holds Sydney).
// Draw piles: back + count only (their order is secret, the server doesn't
// send it). Discard piles: open information, click one to see all of it.
// revealDecks: a finished game's replay may show the draw piles too.
export default function Decks({ game, revealDecks = false }) {
  const state = game?.game_state;
  const [open, setOpen] = useState(null);   // "infection" | "player" | null

  const infectionDiscard = state?.discard_infection_cards ?? [];
  const playerDiscard = state?.discard_player_cards ?? [];
  const removed = state?.removed_cards ?? [];
  const infectionDraw = revealDecks ? state?.infection_cards : null;
  const playerDraw = revealDecks ? state?.player_cards : null;

  return (
    <>
      <div className="card-bar top">
        <InfectionDeck count={state?.infection_cards_count ?? 0}
                       onOpen={infectionDraw ? () => setOpen("infection-draw") : null} />
        <InfectionDiscardDeck infectionDiscard={infectionDiscard} onOpen={() => setOpen("infection")} />
        <div className="card-divider" />
        <ResearchDeck count={state?.player_cards_count ?? 0}
                      onOpen={playerDraw ? () => setOpen("player-draw") : null} />
        <ResearchDiscardDeck playerDiscard={playerDiscard} onOpen={() => setOpen("player")} />
      </div>

      {open === "infection" && (
        <PileViewer title={t("Infection discard pile")} cards={infectionDiscard}
                    removed={removed.filter((c) => c.type !== "event")} onClose={() => setOpen(null)} />
      )}
      {open === "infection-draw" && infectionDraw && (
        <PileViewer title={t("Infection draw pile")} cards={infectionDraw} onClose={() => setOpen(null)} />
      )}
      {open === "player-draw" && playerDraw && (
        <PileViewer title={t("Player draw pile")} cards={playerDraw} onClose={() => setOpen(null)} />
      )}
      {open === "player" && (
        <PileViewer title={t("Player discard pile")} cards={playerDiscard}
                    removed={removed.filter((c) => c.type === "event")} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
