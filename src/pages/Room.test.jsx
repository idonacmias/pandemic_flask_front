import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";

const { socket } = vi.hoisted(() => {
  const on = {};
  return { socket: { connected: true, on: (e, f) => { on[e] = f; }, off: (e) => { delete on[e]; },
                     fire: (e, d) => on[e]?.(d), emit: () => {} } };
});
vi.mock("../context/SocketContext", () => ({ useSocket: () => socket }));
const me = { user: { id: "me", name: "Cid", account: false } };      // (one object, as the real context keeps it)
vi.mock("../context/UserContext", () => ({ useUser: () => me }));
import Room from "./Room.jsx";

afterEach(cleanup);

const ROOM = {
  id: "r1", name: "Secret room", creator_id: "ann", private: true, tutorial: false, unlimited_undo: false,
  members: [{ id: "ann", name: "Ann", is_creator: true, role: null }, { id: "me", name: "Cid", is_creator: false, role: null }],
  multi_role: false, roles: [], ready: [], max_players: 4, started: false,
};

const open = () => render(
  <MemoryRouter initialEntries={["/room/r1"]}>
    <Routes>
      <Route path="/room/:id" element={<Room />} />
      <Route path="/lobbies" element={<p>the lobbies</p>} />
    </Routes>
  </MemoryRouter>,
);

test("a list without the room, before entering it, doesn't send the player away", () => {
  // (a private room is listed only for members: a list sent for someone
  // else's move may come between "join" and the server's answer)
  open();
  act(() => socket.fire("lobbies_updated", []));
  expect(screen.queryByText("the lobbies")).toBeNull();
  act(() => socket.fire("room_state", ROOM));
  expect(screen.getByText("Secret room")).toBeTruthy();
});

test("once in the room, a list without it means it is gone", () => {
  open();
  act(() => socket.fire("room_state", ROOM));
  act(() => socket.fire("lobbies_updated", []));
  expect(screen.getByText("the lobbies")).toBeTruthy();
});
