import { useEffect } from "react";
import { Colors } from "./Colors.jsx";
import "../styles/Card.css";

const describe = (card) =>
  card.type === "epidemic" ? "Epidemic"
  : card.type === "event" ? card.description
  : card.population != null ? `Pop. ${card.population.toLocaleString()}` : card.color;

// A discard pile, top card first. Discard piles are open information.
export default function PileViewer({ title, cards = [], removed = [], onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const renderList = (list) => (
    <ol className="pile-list">
      {list.map((card, i) => (
        <li key={`${card.name}-${i}`} className={`pile-card ${card.type ?? "city"}`}>
          <span className="pile-index">{i + 1}</span>
          <span className="ap-cube" data-disease={card.color ?? undefined}
                style={{ "--c": Colors[card.color] ?? "var(--event)" }} />
          <span className="pile-name">{card.name}</span>
          <span className="pile-desc">{describe(card)}</span>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel pile-panel" role="dialog" aria-modal="true" aria-labelledby="pile-title"
           onClick={(e) => e.stopPropagation()}>
        <div className="settings-head">
          <h2 id="pile-title">{title} <span className="count">{cards.length}</span></h2>
          <button className="settings-close" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {cards.length === 0
          ? <p className="pile-empty">The pile is empty.</p>
          : <>
              <div className="settings-section-title">Top of the pile first</div>
              {renderList(cards)}
            </>}
        {removed.length > 0 && (
          <>
            <div className="settings-section-title">Removed from the game</div>
            {renderList(removed)}
          </>
        )}
      </div>
    </div>
  );
}
