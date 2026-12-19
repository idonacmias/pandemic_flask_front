import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const { socket, user } = vi.hoisted(() => {
  const on = {};
  return { user: { current: { id: "1" } }, socket: {
    connected: false, on: (e, f) => { on[e] = f; }, off: (e) => { delete on[e]; }, fire: (e) => on[e]?.() } };
});
vi.mock("../context/SocketContext", () => ({ SERVER_URL: "", useSocket: () => socket }));
vi.mock("../context/UserContext", () => ({ useUser: () => ({ user: user.current, refresh: () => {} }) }));
import ConnectionStatus from "./ConnectionStatus.jsx";

const answer = (error) => vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ error, max_players: 30 }) })));
const wait = () => act(() => vi.advanceTimersByTimeAsync(1300));
beforeEach(() => { vi.useFakeTimers(); user.current = { id: "1" }; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

test("a full server says sorry, and the message goes away once there is a place", async () => {
  answer("Sorry, we are full right now");
  render(<ConnectionStatus />);
  await wait();
  expect(screen.getByRole("alertdialog").textContent).toContain("30 players are here");
  fireEvent.click(screen.getByRole("button", { name: "OK, I'll wait" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("waiting for a place");
  act(() => socket.fire("connect"));
  expect(screen.queryByRole("status")).toBeNull();
});

test("a lost connection says it is reconnecting, without a box", async () => {
  answer(null);
  render(<ConnectionStatus />);
  await wait();
  expect(screen.getByRole("status").textContent).toContain("reconnecting");
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

test("nothing for a visitor who is not logged in", async () => {
  user.current = null;
  answer("Not logged in");
  render(<ConnectionStatus />);
  await wait();
  expect(screen.queryByRole("status")).toBeNull();
});
