import { Link, useParams } from "react-router";
import { useServerJson } from "../lib/useServerJson.js";
import { useUser } from "../context/UserContext";
import { formatDuration } from "./GameSummary.jsx";
import { Team, difficultyName, formatDate } from "./HighScores.jsx";
import { t, tn, tError } from "../lib/i18n.js";
import "../styles/Scores.css";

const TOTALS = [
  ["cubes_removed", "Cubes removed"], ["cures", "Cures discovered"], ["cards_shared", "Cards shared"],
  ["stations_built", "Stations built"], ["events_played", "Events played"], ["actions", "Actions"],
];

// A player's record (the server's /player/<id>): /profile is your own.
export default function Profile() {
  const { id = "me" } = useParams();
  const { user } = useUser();
  const { data: p, error } = useServerJson(`/player/${id}`);
  const mine = p && user && p.id === user.id;

  return (
    <div className="page scores-page">
      <div className="scores">
        <Link className="rules-back" to="/lobbies">{t("← Back")}</Link>
        {error && <p className="err">{tError(error)}</p>}
        {!p && !error && <p className="scores-muted">{t("Loading…")}</p>}
        {p && (
          <>
            <h1>{mine ? t("Your profile") : p.name}</h1>
            <p className="scores-muted">
              {mine && <>{p.name} · </>}{t("playing since {date}", { date: formatDate(p.since) })}
              {p.playing > 0 && <> · {t(p.playing === 1 ? "1 game in progress" : "{n} games in progress", { n: p.playing })}</>}
            </p>

            <div className="summary-tiles">
              <div className="summary-tile"><b>{p.played}</b><span>{t("Games finished")}</span></div>
              <div className="summary-tile"><b>{p.won}</b><span>{t("Won")}</span></div>
              <div className="summary-tile"><b>{p.lost}</b><span>{t("Lost")}</span></div>
              <div className="summary-tile">
                <b>{p.played ? `${Math.round((100 * p.won) / p.played)}%` : "—"}</b><span>{t("Win rate")}</span>
              </div>
              <div className="summary-tile"><b>{p.best?.score ?? "—"}</b><span>{t("Best score")}</span></div>
              <div className="summary-tile">
                <b className="scores-small">{p.roles[0] ? tn(p.roles[0][0]) : "—"}</b><span>{t("Favourite role")}</span>
              </div>
            </div>

            {p.played > 0 && (
              <div className="scores-two">
                <section>
                  <h2>{t("By difficulty")}</h2>
                  <ul className="scores-list">
                    {[4, 5, 6].filter((d) => p.by_difficulty[d]).map((d) => (
                      <li key={d}>{difficultyName(d)}: {t("{won} of {played} won",
                        { won: p.by_difficulty[d].won, played: p.by_difficulty[d].played })}</li>
                    ))}
                  </ul>
                  <h2>{t("Roles")}</h2>
                  <ul className="scores-list">
                    {p.roles.map(([role, n]) => <li key={role}>{tn(role)}: {n}</li>)}
                  </ul>
                </section>
                <section>
                  <h2>{t("In all games")}</h2>
                  <ul className="scores-list">
                    {TOTALS.map(([key, label]) => <li key={key}>{t(label)}: <b>{p.totals[key]}</b></li>)}
                  </ul>
                </section>
              </div>
            )}

            <h2>{t("Latest games")}</h2>
            {p.games.length === 0 && <p className="scores-muted">{t("No finished games yet.")}</p>}
            {p.games.length > 0 && (
              <table className="scores-table">
                <thead>
                  <tr>
                    <th>{t("Date")}</th><th>{t("Result")}</th><th>{t("Score")}</th><th>{t("Role")}</th>
                    <th>{t("Team")}</th><th>{t("Room")}</th><th>{t("Difficulty")}</th><th>{t("Turns")}</th>
                    <th>{t("Time")}</th><th />
                  </tr>
                </thead>
                <tbody>
                  {p.games.map((g) => (
                    <tr key={g.lobby_id}>
                      <td>{formatDate(g.finished_at)}</td>
                      <td className={g.status === "won" ? "scores-won" : "scores-lost"}>{t(g.status === "won" ? "won" : "lost")}</td>
                      <td className="scores-score">{g.score ?? "—"}</td>
                      <td>{g.role ? tn(g.role) : "—"}</td>
                      <td><Team team={g.team} /></td>
                      <td>{g.name ?? <span className="scores-muted">{t("private room")}</span>}</td>
                      <td>{difficultyName(g.difficulty)}</td>
                      <td>{g.turns}</td>
                      <td>{formatDuration(g.duration_seconds)}</td>
                      <td>{g.replay && <Link to={`/replay/${g.lobby_id}`}>{t("Replay")}</Link>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </div>
  );
}
