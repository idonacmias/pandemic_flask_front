import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import HighScores from "./HighScores.jsx";
import Profile from "./Profile.jsx";

vi.mock("../context/UserContext", () => ({ useUser: () => ({ user: { id: "a", name: "Ann" } }) }));

const team = [{ id: "a", name: "Ann", role: "Medic" }, { id: "b", name: "Bob", role: "Scientist" }];
const game = (over) => ({ lobby_id: "g1", name: "Friday", private: false, status: "won", score: 900, difficulty: 6,
  player_count: 2, turns: 20, outbreaks: 2, duration_seconds: 3700, finished_at: "2026-12-01T10:00:00+00:00",
  team, replay: true, rank: 1, ...over });

let answers;
beforeEach(() => {
  answers = [];
  globalThis.fetch = vi.fn(async (url) => {
    answers.push(url);
    const body = url.includes("/highscores")
      ? { games: [game(), game({ lobby_id: "g2", tutorial: true, rank: 2, score: 700, name: null, private: true, replay: false })] }
      : { id: "a", name: "Ann", since: "2026-11-01T00:00:00+00:00", played: 3, won: 2, lost: 1, playing: 1,
          best: { score: 900, lobby_id: "g1" }, roles: [["Medic", 2], ["Scientist", 1]],
          by_difficulty: { 6: { played: 3, won: 2 } },
          totals: { cubes_removed: 31, cures: 4, cards_shared: 5, stations_built: 2, events_played: 1, actions: 80, moves: 40 },
          games: [{ ...game(), role: "Medic" }, { ...game({ lobby_id: "g3", status: "lost", score: null, replay: false }), role: "Medic" }] };
    return { ok: true, json: async () => body };
  });
});

test("high scores: ranked games, private rooms unnamed, filters ask the server again", async () => {
  render(<MemoryRouter><HighScores /></MemoryRouter>);
  expect(await screen.findByText("900")).toBeInTheDocument();
  expect(screen.getByText("private room")).toBeInTheDocument();
  expect(screen.getAllByText("tutorial")).toHaveLength(1);
  expect(screen.getAllByRole("link", { name: "Replay" })).toHaveLength(1);
  expect(screen.getAllByRole("link", { name: "Bob" })[0]).toHaveAttribute("href", "/player/b");
  expect(screen.getAllByText("1 h 1 min")).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Difficulty"), { target: { value: "6" } });
  await waitFor(() => expect(answers.at(-1)).toContain("difficulty=6"));
  // another bracket: its own list, with the same filter
  expect(answers.at(-1)).toContain("bracket=classic");
  fireEvent.click(screen.getByRole("tab", { name: "Unlimited undo" }));
  await waitFor(() => expect(answers.at(-1)).toMatch(/bracket=unlimited_undo&difficulty=6$/));
  // and a list for every team size
  expect(screen.getAllByRole("tab").map((x) => x.textContent).slice(3)).toEqual(["All players", "1 player", "2 players", "3 players", "4 players"]);
  fireEvent.click(screen.getByRole("tab", { name: "1 player" }));
  await waitFor(() => expect(answers.at(-1)).toMatch(/bracket=unlimited_undo&players=1&difficulty=6$/));
  fireEvent.click(screen.getByRole("tab", { name: "All players" }));
  await waitFor(() => expect(answers.at(-1)).not.toContain("players="));
  expect(screen.getByRole("tab", { name: "Classic" })).toHaveAttribute("aria-selected", "false");
});

test("profile: the record, totals and latest games", async () => {
  render(<MemoryRouter initialEntries={["/profile"]}><Routes><Route path="/profile" element={<Profile />} /></Routes></MemoryRouter>);
  expect(await screen.findByText("Your profile")).toBeInTheDocument();
  expect(answers[0]).toMatch(/\/player\/me$/);
  expect(screen.getByText("67%")).toBeInTheDocument();
  expect(screen.getByText("1 game in progress", { exact: false })).toBeInTheDocument();
  expect(screen.getByText("Medic", { selector: ".summary-tile b" })).toBeInTheDocument();
  expect(screen.getByText("31")).toBeInTheDocument();
  expect(screen.getAllByRole("row")).toHaveLength(3);       // header + 2 games
});
