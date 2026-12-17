import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { ROLE_HELP } from "../lib/roles.js";
import { t, tn } from "../lib/i18n.js";
import "../styles/HowToPlay.css";

// The rules, short. Each section: a title, then paragraphs; a list is an array.
const SECTIONS = [
  ["The goal", [
    "Pandemic is played together: everyone wins or loses as a team. Four diseases spread around the world. Discover a cure for all four to win.",
  ]],
  ["How you lose", [[
    "8 outbreaks.",
    "A disease needs cubes and none are left of its colour.",
    "A player has to draw from the player deck and it is empty: time is up.",
  ]]],
  ["Your turn", [
    "A turn has three steps: 4 actions, then draw 2 player cards, then infect cities.",
  ]],
  ["The actions (4 per turn)", [[
    "Drive / ferry: move along a line to a neighbouring city.",
    "Direct flight: discard a city card to fly to that city.",
    "Charter flight: discard the card of the city you are in to fly anywhere.",
    "Shuttle flight: fly from a research station to another research station.",
    "Build a research station: discard the card of the city you are in.",
    "Treat disease: remove a cube from your city (all cubes of that colour once it is cured).",
    "Share knowledge: give or take the card of the city you are in, with a player in the same city.",
    "Discover a cure: at a research station, discard 5 cards of one colour.",
  ]]],
  ["Drawing cards", [
    "After your actions you draw 2 player cards. You may hold 7 cards: discard down to 7 when you have more.",
    "An Epidemic card in the player deck: the infection rate goes up, a new city gets 3 cubes, and the infection discard pile is shuffled and put back on top of the infection deck - the cities already infected will be hit again soon.",
  ]],
  ["Infecting cities", [
    "The infection deck puts one cube on as many cities as the infection rate (2 at the start, 4 at the end).",
    "Outbreak: a city that would get a 4th cube of a colour gets none; instead each neighbouring city gets one. That can set off more outbreaks, but a city has only one outbreak per chain.",
  ]],
  ["Cures and eradication", [
    "Once a disease is cured, treating it removes all its cubes in the city. When its last cube leaves the board it is eradicated: no new cubes of that colour are placed.",
  ]],
  ["Event cards", [
    "Event cards come in the player deck. Playing one costs no action and you can play it at almost any time, even on another player's turn - but not while the cities are being infected.",
  ]],
];

export default function HowToPlay() {
  const { user } = useUser();
  return (
    <div className="page rules-page">
      <div className="rules">
        <Link className="rules-back" to={user ? "/lobbies" : "/"}>{t("← Back")}</Link>
        <h1>{t("How to play")}</h1>
        {SECTIONS.map(([title, parts]) => (
          <section key={title}>
            <h2>{t(title)}</h2>
            {parts.map((part, i) => Array.isArray(part)
              ? <ul key={i}>{part.map((item) => <li key={item}>{t(item)}</li>)}</ul>
              : <p key={i}>{t(part)}</p>)}
          </section>
        ))}
        <section>
          <h2>{t("The roles")}</h2>
          <dl className="rules-roles">
            {Object.entries(ROLE_HELP).map(([role, help]) => (
              <div key={role}><dt>{tn(role)}</dt><dd>{t(help)}</dd></div>
            ))}
          </dl>
        </section>
        <p className="rules-tip">{t("New to the game? Tick “tutorial” when you create a room: the game then explains itself as you play.")}</p>
      </div>
    </div>
  );
}
