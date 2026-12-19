import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const { socket } = vi.hoisted(() => {
  const on = {};
  return { socket: { connected: true, on: (e, f) => { on[e] = f; }, off: (e) => { delete on[e]; },
                     fire: (e, d) => on[e]?.(d), emit: vi.fn() } };
});
vi.mock("../context/SocketContext", () => ({ useSocket: () => socket }));
import StillHere from "./StillHere.jsx";

beforeEach(() => { vi.useFakeTimers(); socket.emit.mockClear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

test("tells the server about activity, at most once a minute", () => {
  render(<StillHere />);
  fireEvent.keyDown(window);
  fireEvent.pointerMove(window);
  expect(socket.emit.mock.calls).toEqual([["active"]]);
  vi.advanceTimersByTime(61_000);
  fireEvent.pointerDown(window);
  expect(socket.emit).toHaveBeenCalledTimes(2);
});

test("asked: a countdown, and a click answers at once", () => {
  render(<StillHere />);
  fireEvent.keyDown(window);
  act(() => socket.fire("still_here", { seconds: 60 }));
  act(() => vi.advanceTimersByTime(10_000));
  expect(screen.getByRole("alertdialog").textContent).toContain("in 50 seconds");
  fireEvent.pointerDown(screen.getByRole("button", { name: "I'm here" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(socket.emit).toHaveBeenCalledTimes(2);
});

test("the question goes away when the time is over", () => {
  render(<StillHere />);
  act(() => socket.fire("still_here", { seconds: 60 }));
  act(() => vi.advanceTimersByTime(61_000));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(socket.emit).not.toHaveBeenCalled();
});
