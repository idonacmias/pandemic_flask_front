import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Tutorial from "./Tutorial.jsx";

const me = { id: "a", name: "Ann", role: "Medic", city: "Atlanta", hand: [] };
const state = {
  status: "playing", phase: "actions", actions_left: 4, current_player: 0, epidemics_drawn: 0, outbreaks: 0,
  cures: { Blue: "none", Yellow: "none", Black: "none", Red: "none" }, players: [me],
  cities: { Atlanta: { isResearchStation: true, disease: {} } },
};
const ctx = { state, me, current: me, myTurn: true, moves: {} };
const show = () => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <div className="ap-role-help">Medic help</div>
    <Tutorial lobbyId="g1" ctx={ctx} />
  </MemoryRouter>);

beforeEach(() => localStorage.clear());

test("tips one after another, the target highlighted, remembered per game", () => {
  const { container, unmount } = show();
  expect(screen.getByText("Welcome to Pandemic")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Got it" }));
  expect(screen.getByText("Your role: Medic")).toBeInTheDocument();
  expect(container.querySelector(".ap-role-help")).toHaveClass("tutorial-target");
  fireEvent.click(screen.getByRole("button", { name: "Got it" }));
  expect(container.querySelector(".ap-role-help")).not.toHaveClass("tutorial-target");
  expect(screen.getByText("Your turn: 4 actions")).toBeInTheDocument();
  unmount();
  show();                                   // opened again: carries on where it was
  expect(screen.getByText("Your turn: 4 actions")).toBeInTheDocument();
});

test("hide the tips, and show them again", () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Hide the tips" }));
  expect(screen.queryByText("Welcome to Pandemic")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Show the tips" }));
  expect(screen.getByText("Welcome to Pandemic")).toBeInTheDocument();
});
