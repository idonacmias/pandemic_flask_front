import { render, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
