import { loginPath, safeNext } from "./loginRedirect.js";

test("back to where the visitor was, but only on this site", () => {
  expect(loginPath("/join/abc")).toBe("/?next=%2Fjoin%2Fabc");
  expect(safeNext("/join/abc")).toBe("/join/abc");
  expect(safeNext("//evil.example")).toBe("/lobbies");
  expect(safeNext("https://evil.example")).toBe("/lobbies");
  // browsers read \ as /, and leave out a tab
  for (const next of ["/\\evil.example/x", "/\t/evil.example/x", "/\n/evil.example", "///", "/\\", "javascript:alert(1)", ""]) {
    expect(safeNext(next)).toBe("/lobbies");
  }
  expect(safeNext("/reset-password?code=a%2Fb#x")).toBe("/reset-password?code=a%2Fb#x");
  expect(safeNext(null)).toBe("/lobbies");
});
