import { useState } from "react";
import { Link } from "react-router";
import { useServerJson } from "../lib/useServerJson.js";
import { formatDuration } from "./GameSummary.jsx";
import { t, tn, tError } from "../lib/i18n.js";
import "../styles/Scores.css";

const DIFFICULTY = { 4: "Introductory", 5: "Standard", 6: "Heroic" };
export const difficultyName = (d) => (DIFFICULTY[d] ? t(DIFFICULTY[d]) : "?");
export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString() : "—");

// The team of a game: names link to profiles.
export function Team({ team }) {
  return (
    <span className="scores-team">
      {team.map((p, i) => (
        <span key={i}>
          {p.id ? <Link to={`/player/${p.id}`}>{p.name}</Link> : p.name}
          <span className="scores-role"> {tn(p.role)}</span>
        </span>
      ))}
    </span>
  );
}

// The brackets never mix, each has its own ranking (the server's BRACKETS).
const BRACKETS = [
  ["classic", "Classic", "Normal undo, and every player has a different role."],
  ["multi_role", "Same role twice", "Normal undo, and players may have the same role."],
  ["unlimited_undo", "Unlimited undo", "Any move can be taken back, as often as you like: these games only compete with each other."],
];
// Each has a list for every team size too (more players: harder to win). "" = all.
const TEAM_SIZES = [["", "All players"], ["1", "1 player"], ["2", "2 players"], ["3", "3 players"], ["4", "4 players"]];
const BADGES = [["multi_role", "same role twice"], ["tutorial", "tutorial"]];

export default function HighScores() {
  const [bracket, setBracket] = useState("classic");
  const [players, setPlayers] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const query = new URLSearchParams({ limit: 50, bracket, ...(players && { players }), ...(difficulty && { difficulty }) });
  const { data, error } = useServerJson(`/highscores?${query}`);

  return (
    <div className="page scores-page">
      <div className="scores">
        <Link className="rules-back" to="/lobbies">{t("← Back")}</Link>
        <h1>{t("High scores")}</h1>
        <div className="scores-brackets" role="tablist" aria-label={t("High scores")}>
          {BRACKETS.map(([name, label]) => (
            <button key={name} role="tab" aria-selected={bracket === name} onClick={() => setBracket(name)}>{t(label)}</button>
          ))}
        </div>
        <p className="scores-muted">{t(BRACKETS.find(([name]) => name === bracket)[2])}</p>
        <div className="scores-brackets small" role="tablist" aria-label={t("Players")}>
          {TEAM_SIZES.map(([n, label]) => (
            <button key={n} role="tab" aria-selected={players === n} onClick={() => setPlayers(n)}>{t(label)}</button>
          ))}
        </div>
        <div className="scores-filters">
          <label className={difficulty ? "chosen" : ""}>{t("Difficulty")}
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">{t("all")}</option>
              {[4, 5, 6].map((d) => <option key={d} value={d}>{difficultyName(d)}</option>)}
            </select>
          </label>
        </div>

        {error && <p className="err">{tError(error)}</p>}
        {!data && !error && <p className="scores-muted">{t("Loading…")}</p>}
        {data && data.games.length === 0 && <p className="scores-muted">{players || difficulty ? t("No won games with these settings yet. Be the first!") : t("No won games yet. Be the first!")}</p>}
        {data && data.games.length > 0 && (
          <table className="scores-table">
            <thead>
              <tr>
                <th>#</th><th>{t("Score")}</th><th>{t("Team")}</th><th>{t("Room")}</th>
                <th>{t("Players")}</th><th>{t("Difficulty")}</th><th>{t("Turns")}</th><th>{t("Outbreaks")}</th>
                <th>{t("Time")}</th><th>{t("Date")}</th><th />
              </tr>
            </thead>
            <tbody>
              {data.games.map((g) => (
                <tr key={g.lobby_id}>
                  <td className="scores-rank">{g.rank}</td>
                  <td className="scores-score">{g.score}</td>
                  <td><Team team={g.team} /></td>
                  <td>
                    {g.name ?? <span className="scores-muted">{t("private room")}</span>}
                    {BADGES.filter(([name]) => g[name] && name !== bracket).map(([name, text]) => <span key={name} className="scores-badge">{t(text)}</span>)}
                  </td>
                  <td>{g.player_count}</td>
                  <td>{difficultyName(g.difficulty)}</td>
                  <td>{g.turns}</td>
                  <td>{g.outbreaks}</td>
                  <td>{formatDuration(g.duration_seconds)}</td>
                  <td>{formatDate(g.finished_at)}</td>
                  <td>{g.replay && <Link to={`/replay/${g.lobby_id}`}>{t("Replay")}</Link>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="scores-how">
          {t("The score of a won game: 100 for the win, 10 per card left in the player deck, 25 per outbreak below 8 and 50 per eradicated disease, then ×1 Introductory, ×1.5 Standard, ×2 Heroic.")}
        </p>
      </div>
    </div>
  );
}
