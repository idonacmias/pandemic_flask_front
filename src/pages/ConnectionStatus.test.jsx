import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const { socket, user, connectSocket, sayWaiting } = vi.hoisted(() => {
  const on = {};
  return { connectSocket: vi.fn(), sayWaiting: vi.fn(), user: { current: { id: "1" } }, socket: {
    connected: false, on: (e, f) => { on[e] = f; }, off: (e) => { delete on[e]; }, fire: (e) => on[e]?.() } };
});
vi.mock("../context/SocketContext", () => ({ SERVER_URL: "", connectSocket, sayWaiting, useSocket: () => socket }));
vi.mock("../context/UserContext", () => ({ useUser: () => ({ user: user.current, refresh: () => {} }) }));
import ConnectionStatus from "./ConnectionStatus.jsx";

const answer = (error) => vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ error, max_players: 30, per_address: 5 }) })));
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
  expect(sayWaiting.mock.lastCall).toEqual([true]);
  act(() => socket.fire("connect"));
  expect(screen.queryByRole("status")).toBeNull();
  expect(sayWaiting.mock.lastCall).toEqual([false]);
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

test("too many players from one address", async () => {
  answer("Too many players from your internet connection");
  render(<ConnectionStatus />);
  await wait();
  expect(screen.getByRole("alertdialog").textContent).toContain("At most 5 players");
});

test("the place was given away: a button comes back", async () => {
  answer(null);
  render(<ConnectionStatus />);
  act(() => { socket.fire("place_given"); socket.fire("disconnect"); });
  await wait();
  expect(screen.getByRole("alertdialog").textContent).toContain("You were away");
  fireEvent.click(screen.getByRole("button", { name: "Come back" }));
  expect(connectSocket).toHaveBeenCalled();
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

test("failed tries in a row don't put the message off", async () => {
  answer(null);
  render(<ConnectionStatus />);
  for (let i = 0; i < 3; i++) {
    await act(() => vi.advanceTimersByTimeAsync(500));
    act(() => socket.fire("connect_error"));
  }
  expect(screen.getByRole("status").textContent).toContain("reconnecting");
});
