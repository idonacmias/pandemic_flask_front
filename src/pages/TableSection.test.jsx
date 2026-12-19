import { render, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import TableSection from "./TableSection.jsx";
import ActionPanel from "./ActionPanel.jsx";
import fixtures from "../lib/__fixtures__/patches.json";

const base = fixtures.game.start.game_state ?? fixtures.game.start;
const [p0, p1] = base.players;
const everyone = base.players.map((p) => p.id);
const presence = (over = {}) => ({ online: everyone.filter((id) => id !== p1.id), spectators: [], open_seats: [], rematch: null, ...over });

test("a player sees who is away and can play for them or offer the seat", () => {
  const sent = [];
  let cover = null;
  const { getByRole, getByText } = render(
    <TableSection state={base} presence={presence({ spectators: ["Dan"] })} userId={p0.id}
                  coverFor={null} setCoverFor={(id) => { cover = id; }} send={(...a) => sent.push(a)} />);
  expect(getByText(/is away/)).toHaveTextContent(`${p1.name} is away`);   // (only p1)
  fireEvent.click(getByRole("button", { name: `Play for ${p1.name}` }));
  expect(cover).toBe(p1.id);
  fireEvent.click(getByRole("button", { name: "Offer their seat" }));
  expect(sent).toEqual([["open_seat", { player_id: p1.id }]]);
  expect(getByText("Watching: Dan")).toBeInTheDocument();
});

test("someone watching can take an offered seat", () => {
  const sent = [];
  const { getByRole } = render(
    <TableSection state={base} presence={presence({ open_seats: [p1.id] })} userId="dan"
                  coverFor={null} setCoverFor={() => {}} send={(...a) => sent.push(a)} />);
  fireEvent.click(getByRole("button", { name: "Take this seat" }));
  expect(sent).toEqual([["take_seat", { player_id: p1.id }]]);
});

test("nothing to show when everyone is here", () => {
  const { container } = render(
    <TableSection state={base} presence={presence({ online: everyone })} userId={p0.id}
                  coverFor={null} setCoverFor={() => {}} send={() => {}} />);
  expect(container).toBeEmptyDOMElement();
});

test("an event card holder is told they can play it on someone else's turn", () => {
  const state = JSON.parse(JSON.stringify(base));
  const other = state.players.find((p) => p.id !== state.players[state.current_player].id);
  other.hand.push({ name: "Airlift", type: "event", color: null, description: "" });
  const panel = (userId) => render(
    <MemoryRouter>
      <ActionPanel state={state} userId={userId} lobbyId="L" send={() => {}} mapMode={{ type: "move" }}
                   setMapMode={() => {}} move={{ moveType: "", pawnId: "", card: "" }} setMove={() => {}}
                   undo={null} forecastCards={null} clearForecast={() => {}} />
    </MemoryRouter>);
  const { container, unmount } = panel(other.id);
  expect(container.querySelector(".ap-event-prompt")).toHaveTextContent(/You can play .*Airlift.* now/);
  unmount();
  const current = state.players[state.current_player];
  expect(panel(current.id).container.querySelector(".ap-event-prompt")).toBeNull();
});

const panelProps = { lobbyId: "L", mapMode: { type: "move" }, setMapMode: () => {}, setMove: () => {},
                     move: { moveType: "", pawnId: "", card: "" }, undo: null, clearForecast: () => {} };

test("Forecast: no cancelling, its player arranges the cards, the others wait", () => {
  const state = { ...JSON.parse(JSON.stringify(base)), status: "playing", phase: "actions", pending_forecast: p0.id };
  const sent = [];
  const panel = (userId) => render(
    <MemoryRouter>
      <ActionPanel {...panelProps} state={state} userId={userId} send={(...a) => sent.push(a)}
                   forecastCards={["Paris", "Lima", "Tokyo"].map((name) => ({ name }))} />
    </MemoryRouter>);
  const mine = panel(p0.id);
  expect(sent).toEqual([["forecast_peek"]]);
  expect(mine.queryByRole("button", { name: "Cancel" })).toBeNull();
  fireEvent.click(mine.getByRole("button", { name: "Move Tokyo up" }));
  fireEvent.click(mine.getByRole("button", { name: "Confirm" }));
  expect(sent.at(-1)).toEqual(["arrange_forecast", { order: ["Paris", "Tokyo", "Lima"] }]);
  mine.unmount();
  const other = panel(p1.id);
  expect(other.getByText(`${p0.name} is arranging the Forecast cards`)).toBeInTheDocument();
  expect(other.queryByText(/Tokyo/, { selector: ".ap-forecast *" })).toBeNull();
  expect(other.queryByRole("button", { name: "End actions" })).toBeNull();
});

test("undo: one's own move, or anyone's in a room with unlimited undo", () => {
  const button = (undo) => {
    const { getByRole, unmount } = render(
      <MemoryRouter><ActionPanel {...panelProps} state={base} userId={p0.id} undo={undo} forecastCards={null} send={() => {}} /></MemoryRouter>);
    const { disabled } = getByRole("button", { name: "↶ Undo" });
    unmount();
    return !disabled;
  };
  expect(button({ player_id: p0.id, label: "x" })).toBe(true);
  expect(button({ player_id: p1.id, label: "x", anyone: false })).toBe(false);
  expect(button({ player_id: p1.id, label: "x", anyone: true })).toBe(true);
  expect(button(null)).toBe(false);
});

test("a player throws a watcher out, and closes the door (both ask first)", () => {
  const sent = [], asked = [];
  const { getByRole } = render(
    <TableSection state={base} presence={presence({ online: everyone, spectators: ["Dan"], watchers: [{ id: "d", name: "Dan" }], closed: false })}
                  userId={p0.id} coverFor={null} setCoverFor={() => {}} send={(...a) => sent.push(a)} confirm={(ask) => asked.push(ask)} />);
  fireEvent.click(getByRole("button", { name: "Remove Dan" }));
  fireEvent.click(getByRole("button", { name: "No watchers" }));
  expect(sent).toEqual([]);
  asked.forEach((ask) => ask.onYes());
  expect(sent).toEqual([["remove_watcher", { player_id: "d" }], ["set_door", { closed: true }]]);
});

test("a closed game can be opened; a watcher has no such buttons", () => {
  const sent = [];
  const table = (userId, closed) => render(
    <TableSection state={base} presence={presence({ online: everyone, spectators: ["Dan"], watchers: [{ id: "d", name: "Dan" }], closed })}
                  userId={userId} coverFor={null} setCoverFor={() => {}} send={(...a) => sent.push(a)} />);
  const player = table(p0.id, true);
  fireEvent.click(player.getByRole("button", { name: "Let people watch" }));
  expect(sent).toEqual([["set_door", { closed: false }]]);
  player.unmount();
  expect(table("d", false).queryAllByRole("button")).toEqual([]);
});
