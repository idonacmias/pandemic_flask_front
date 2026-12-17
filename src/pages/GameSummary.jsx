import { Colors } from "./Colors.jsx";
import { t, tn } from "../lib/i18n.js";
import "../styles/GameSummary.css";

const COLORS = ["Blue", "Yellow", "Black", "Red"];

export function formatDuration(seconds) {
  if (seconds == null) return "—";
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
  if (h) return t("{h} h {m} min", { h, m });
  return m ? t("{m} min", { m }) : t("under a minute");
}

function Cube({ color }) {
  return <span className="ap-cube" data-disease={color} style={{ "--c": Colors[color] }} aria-hidden="true" />;
}

// The statistics of a finished game (the server's /game/<id>/stats, see
// back/lib/game_stats.py): score, numbers, outbreaks per turn, cures, the
// closest calls and what each player did.
export default function GameSummary({ stats }) {
  if (!stats) return <p className="summary-loading">{t("Adding up the game…")}</p>;
  const perTurn = stats.outbreaks_by_turn;
  const tallest = Math.max(1, ...perTurn);
  const epidemicTurns = new Set(stats.epidemics.map((e) => e.turn));
  const cureOf = Object.fromEntries(stats.cures.map((c) => [c.color, c]));
  const eradicated = new Set(stats.eradicated.map((e) => e.color));
  const tiles = [
    [t("Turns"), stats.turns],
    [t("Time played"), formatDuration(stats.duration_seconds)],
    [t("Outbreaks"), `${stats.outbreaks}/8`],
    [t("Epidemics"), `${stats.epidemics.length}/${stats.difficulty ?? "?"}`],
    [t("Cubes placed"), stats.cubes_placed],
    [t("Cards left in the deck"), stats.player_cards_left],
  ];

  return (
    <div className="summary">
      {stats.score != null && (
        <div className="summary-score">
          <div><b>{stats.score}</b> {t("points")}</div>
          <ul>
            {stats.score_parts.map((p) => <li key={p.label}>{t(p.label)} <span>+{p.points}</span></li>)}
            {stats.score_factor && (
              <li className="summary-factor">{t(stats.score_factor.label)} <span>×{stats.score_factor.factor}</span></li>
            )}
          </ul>
        </div>
      )}

      <div className="summary-tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="summary-tile"><b>{value}</b><span>{label}</span></div>
        ))}
      </div>

      <section>
        <h3>{t("Outbreaks per turn")}</h3>
        <div className="summary-chart" role="img"
             aria-label={perTurn.map((n, i) => `${t("Turn {n}", { n: i + 1 })}: ${n}`).join(", ")}>
          {perTurn.map((n, i) => (
            <div key={i} className="summary-bar" title={`${t("Turn {n}", { n: i + 1 })}: ${n}`}>
              <i style={{ height: `${(n / tallest) * 100}%` }} className={n ? "" : "zero"} />
              <span className={epidemicTurns.has(i + 1) ? "epidemic" : ""}>{i + 1}</span>
            </div>
          ))}
        </div>
        {stats.epidemics.length > 0 && (
          <p className="summary-note">
            <span className="epidemic-key" /> {t("Epidemics: {list}", {
              list: stats.epidemics.map((e) => t("{city} (turn {turn})", { city: tn(e.city), turn: e.turn })).join(", ") })}
          </p>
        )}
      </section>

      <section className="summary-two">
        <div>
          <h3>{t("Cures")}</h3>
          <ul className="summary-list">
            {COLORS.map((c) => (
              <li key={c}>
                <Cube color={c} /> {tn(c)}{" "}
                <span className="summary-muted">
                  {cureOf[c] ? t("{name}, turn {turn}", { name: cureOf[c].by ?? "?", turn: cureOf[c].turn }) : t("not cured")}
                  {eradicated.has(c) && ` · ${t("eradicated")}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>{t("Closest calls")}</h3>
          <ul className="summary-list">
            {COLORS.map((c) => (
              <li key={c} className={stats.fewest_cubes_left[c] <= 3 ? "close" : ""}>
                <Cube color={c} /> {t("fewest {color} cubes left: {n}", { color: tn(c), n: stats.fewest_cubes_left[c] })}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h3>{t("The team")}</h3>
        <table className="summary-team">
          <thead>
            <tr>
              <th>{t("Player")}</th><th>{t("Actions")}</th><th>{t("Moves")}</th>
              <th>{t("Cubes removed")}</th><th>{t("Cards shared")}</th><th>{t("Cures")}</th><th>{t("Events")}</th>
            </tr>
          </thead>
          <tbody>
            {stats.players.map((p, i) => (
              <tr key={i}>
                <td><b>{p.name}</b> <span className="summary-muted">{tn(p.role)}</span></td>
                <td>{p.actions}</td><td>{p.moves}</td><td>{p.cubes_removed}</td>
                <td>{p.cards_shared}</td><td>{p.cures}</td><td>{p.events_played}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
