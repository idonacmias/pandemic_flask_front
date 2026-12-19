import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import LogOut from "./LogOut.jsx";

const who = { user: null, logout: vi.fn() };
vi.mock("../context/UserContext", () => ({ useUser: () => who }));

const show = (account, inGame) => {
  who.user = { id: "a", name: "Ann", account };
  who.logout.mockClear();
  render(<MemoryRouter><Routes>
    <Route path="/" element={<LogOut inGame={inGame} />} /><Route path="/profile" element={<p>the profile</p>} />
  </Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
};

test.each([true, false])("a guest is warned, and can keep their games with an account (in a game: %s)", (inGame) => {
  show(false, inGame);
  expect(screen.getByRole("alertdialog")).toHaveTextContent("lose this player and their games for good");
  expect(who.logout).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("alertdialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
  fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
  expect(screen.getByText("the profile")).toBeInTheDocument();
  expect(who.logout).not.toHaveBeenCalled();
});

test("a guest may log out anyway", () => {
  show(false, true);
  fireEvent.click(screen.getByRole("button", { name: "Log out anyway" }));
  expect(who.logout).toHaveBeenCalledTimes(1);
});

test("an account is asked in a game only", () => {
  show(true, false);
  expect(who.logout).toHaveBeenCalledTimes(1);
});

test("an account in a game: the games stay saved", () => {
  show(true, true);
  expect(who.logout).not.toHaveBeenCalled();
  const box = screen.getByRole("alertdialog");
  expect(box).toHaveTextContent("Your games stay saved");
  fireEvent.click([...box.querySelectorAll("button")].find((b) => b.textContent === "Log out"));
  expect(who.logout).toHaveBeenCalledTimes(1);
});
