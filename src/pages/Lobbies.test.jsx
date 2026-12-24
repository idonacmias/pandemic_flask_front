import { expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";

const { socket } = vi.hoisted(() => {
  const on = {};
  return { socket: { sent: [], on: (e, f) => { on[e] = f; }, off: (e) => { delete on[e]; },
                     fire: (e, d) => on[e]?.(d), emit: (e) => { socket.sent.push(e); } } };
});
vi.mock("../context/SocketContext", () => ({ useSocket: () => socket, SERVER_URL: "" }));
const me = { user: { id: "me", name: "Cid", account: true, games: [] }, refresh: () => {} };
vi.mock("../context/UserContext", () => ({ useUser: () => me }));
import Lobbies from "./Lobbies.jsx";

test("a refused room: the reason is shown, and one can try again", () => {
  vi.stubGlobal("fetch", () => new Promise(() => {}));
  render(<MemoryRouter><Lobbies /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "+ New Room" }));
  fireEvent.change(screen.getByPlaceholderText("Room name…"), { target: { value: "Fourth" } });
  const create = () => screen.getByRole("button", { name: /^(Create|Creating…)$/ });
  fireEvent.click(create());
  expect(screen.queryByRole("alert")).toBeNull();
  act(() => socket.fire("error", { msg: "You have too many rooms waiting: start or leave one first" }));
  expect(screen.getByRole("alert").textContent).toBe("You have too many rooms waiting: start or leave one first");
  expect(create().disabled).toBe(false);
  fireEvent.click(create());
  expect(screen.queryByRole("alert")).toBeNull();
  expect(socket.sent).toEqual(["create_lobby", "create_lobby"]);
});
