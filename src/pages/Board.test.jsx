import { render, act } from "@testing-library/react";
import { StageProvider } from "../context/StageContext.jsx";
import Board from "./Board.jsx";
import fixtures from "../lib/__fixtures__/patches.json";

// A real public game state (from the server, see lib/__fixtures__).
const base = fixtures.game.start.game_state ?? fixtures.game.start;

const renderBoard = (props) =>
  render(<StageProvider><Board state={base} {...props} /></StageProvider>);

test("draws every city and route", () => {
  const { container } = renderBoard();
  expect(container.querySelectorAll(".city-node")).toHaveLength(Object.keys(base.cities).length);
  expect(container.querySelectorAll(".route").length).toBeGreaterThanOrEqual(base.routes.length);
});

test("move targets: free and costly rings, the rest fades", () => {
  const reachable = {
    Chicago: [{ type: "driving", card: null }],
    Paris: [{ type: "direct_flight", card: "Paris" }],
  };
  const { container } = renderBoard({ reachable });
  expect(container.querySelector(".stage")).toHaveClass("choosing-move");
  expect(container.querySelectorAll(".city-node.reachable")).toHaveLength(2);
  expect(container.querySelector('.city-node.free[title^="Chicago"]')).toBeInTheDocument();
  expect(container.querySelector('.city-node.costly[title^="Paris"]')).toHaveAttribute(
    "title", "Paris: direct flight (discard Paris)");
});

test("cities that get cubes flash, and an outbreak shows a banner", () => {
  jest.useFakeTimers();
  const { container, rerender } = renderBoard();
  const next = JSON.parse(JSON.stringify(base));
  next.cities.Lima.disease.Yellow += 1;
  next.log = ["OUTBREAK of Yellow in Lima (1/8)", ...base.log];
  rerender(<StageProvider><Board state={next} /></StageProvider>);
  expect(container.querySelectorAll(".city-node.flash")).toHaveLength(1);
  expect(container.querySelector('.city-node.flash[title="Lima"]')).toBeInTheDocument();
  expect(container.querySelector(".event-banner")).toHaveTextContent("OUTBREAK of Yellow in Lima");
  act(() => { jest.advanceTimersByTime(4000); });
  expect(container.querySelectorAll(".city-node.flash")).toHaveLength(0);
  expect(container.querySelector(".event-banner")).toBeNull();
  jest.useRealTimers();
});

describe("keyboard and screen readers", () => {
  const clicks = [];
  const setup = (props = {}) =>
    render(<StageProvider><Board state={base} onCityClick={(c) => clicks.push(c)} {...props} /></StageProvider>);

  test("the map is one Tab stop; arrows move between cities; Enter clicks", () => {
    clicks.length = 0;
    const { container } = setup();
    const tabbable = container.querySelectorAll('.city-node[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    const start = tabbable[0];
    act(() => start.focus());
    const from = start.dataset.city;
    act(() => { start.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); });
    const now = document.activeElement.dataset.city;
    expect(now).toBeTruthy();
    expect(now).not.toBe(from);
    expect(base.cities[now].x).toBeGreaterThan(base.cities[from].x);
    act(() => { document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
    expect(clicks).toEqual([now]);
    // the focused city is now the map's Tab stop
    expect(container.querySelector('.city-node[tabindex="0"]').dataset.city).toBe(now);
  });

  test("R goes through the cities the move can reach", () => {
    const reachable = { Paris: [{ type: "direct_flight", card: "Paris" }], Chicago: [{ type: "driving", card: null }] };
    const { container } = setup({ reachable });
    const start = container.querySelector('.city-node[tabindex="0"]');
    expect(start.dataset.city).toBe("Chicago");                 // the first reachable one
    act(() => start.focus());
    act(() => { start.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true })); });
    expect(document.activeElement.dataset.city).toBe("Paris");
    act(() => { document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true })); });
    expect(document.activeElement.dataset.city).toBe("Chicago");
  });

  test("cities are labelled buttons; the decorations are hidden", () => {
    const { container, getByRole } = setup();
    const atlanta = getByRole("button", { name: /^Atlanta, / });
    expect(atlanta.getAttribute("aria-label")).toMatch(/research station/);
    expect(container.querySelector(".city-label")).toHaveAttribute("aria-hidden", "true");
    expect(getByRole("img", { name: /^Outbreaks: \d of 8/ })).toBeInTheDocument();
    expect(getByRole("img", { name: /^Cures: Blue/ })).toBeInTheDocument();
  });

  test("new log lines are announced", () => {
    const { container, rerender } = setup();
    const next = { ...base, log: ["Ann: Atlanta -> Chicago (driving)", ...base.log] };
    rerender(<StageProvider><Board state={next} onCityClick={() => {}} /></StageProvider>);
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent("Ann: Atlanta -> Chicago (driving)");
  });
});
