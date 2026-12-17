import { loginPath, safeNext } from "./loginRedirect.js";

test("back to where the visitor was, but only on this site", () => {
  expect(loginPath("/join/abc")).toBe("/?next=%2Fjoin%2Fabc");
  expect(safeNext("/join/abc")).toBe("/join/abc");
  expect(safeNext("//evil.example")).toBe("/lobbies");
  expect(safeNext("https://evil.example")).toBe("/lobbies");
  expect(safeNext(null)).toBe("/lobbies");
});
