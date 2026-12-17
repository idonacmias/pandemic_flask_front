import { render, screen } from "@testing-library/react";
import GameSummary, { formatDuration } from "./GameSummary.jsx";
import { setLanguage } from "../lib/i18n.js";

afterEach(() => setLanguage("en"));

const STATS = {
  status: "won", result: "All four diseases are cured!", difficulty: 5, turns: 4, duration_seconds: 3720,
  players: [
    { name: "Ann", role: "Medic", actions: 12, moves: 7, cubes_removed: 9, cards_shared: 1, cures: 1, events_played: 0, stations_built: 0 },
    { name: "Bob", role: "Scientist", actions: 11, moves: 5, cubes_removed: 2, cards_shared: 0, cures: 3, events_played: 1, stations_built: 1 },
  ],
  outbreaks: 3, outbreaks_by_turn: [0, 2, 0, 1],
  epidemics: [{ turn: 2, city: "Lagos" }],
  cures: [{ color: "Blue", turn: 2, by: "Ann" }, { color: "Red", turn: 3, by: "Bob" },
          { color: "Black", turn: 4, by: "Bob" }, { color: "Yellow", turn: 4, by: "Bob" }],
  eradicated: [{ color: "Blue", turn: 3 }],
  cubes_placed: 30, fewest_cubes_left: { Blue: 12, Yellow: 18, Black: 20, Red: 2 },
  player_cards_left: 7, undone_moves: 0, score: 518,
  score_parts: [{ label: "the win", points: 100 }, { label: "cards left in the player deck", points: 70 },
                { label: "outbreaks below 8", points: 125 }, { label: "eradicated diseases", points: 50 }],
  score_factor: { label: "Standard difficulty", factor: 1.5 },
};

test("a won game: score, numbers, outbreaks per turn, cures, close calls, the team", () => {
  const { container } = render(<GameSummary stats={STATS} />);
  expect(screen.getByText("518")).toBeInTheDocument();
  expect(screen.getByText("+100")).toBeInTheDocument();
  expect(screen.getByText("×1.5")).toBeInTheDocument();
  expect(screen.getByText("1 h 2 min")).toBeInTheDocument();
  expect(screen.getByText("3/8")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Turn 2: 2, Turn 3: 0, Turn 4: 1/ })).toBeInTheDocument();
  expect(container.querySelectorAll(".summary-bar")).toHaveLength(4);
  expect(container.querySelector(".summary-bar span.epidemic").textContent).toBe("2");
  expect(screen.getByText(/Lagos \(turn 2\)/)).toBeInTheDocument();
  expect(screen.getByText(/Ann, turn 2 · eradicated/)).toBeInTheDocument();
  expect(screen.getByText("fewest Red cubes left: 2").closest("li")).toHaveClass("close");
  const rows = container.querySelectorAll(".summary-team tbody tr");
  expect([...rows[1].querySelectorAll("td")].map((td) => td.textContent))
    .toEqual(["Bob Scientist", "11", "5", "2", "0", "3", "1"]);
});

test("a lost game has no score; still loading says so", () => {
  const { rerender } = render(<GameSummary stats={null} />);
  expect(screen.getByText("Adding up the game…")).toBeInTheDocument();
  rerender(<GameSummary stats={{ ...STATS, status: "lost", score: null, score_parts: [] }} />);
  expect(screen.queryByText("points")).toBeNull();
});

test("durations, and Hebrew", () => {
  expect(formatDuration(30)).toBe("under a minute");
  expect(formatDuration(600)).toBe("10 min");
  setLanguage("he");
  render(<GameSummary stats={STATS} />);
  expect(screen.getByText("התפרצויות בכל תור")).toBeInTheDocument();
  expect(screen.getByText(/לאגוס \(תור 2\)/)).toBeInTheDocument();
});
