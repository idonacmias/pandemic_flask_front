import { newLines, stepTitle } from "./replaySteps.js";

test("the lines a step added, oldest first", () => {
  const prev = { log: ["Ann: A -> B", "start"] };
  const cur = { log: ["Bob draws X", "Ann ends their actions", "Ann: A -> B", "start"] };
  expect(newLines(prev, cur)).toEqual(["Ann ends their actions", "Bob draws X"]);
});

test("after an undo only the newest line is new", () => {
  const prev = { log: ["Ann: A -> B", "start"] };
  const cur = { log: ["↶ Ann undid: Ann: A -> B", "start"] };
  expect(newLines(prev, cur)).toEqual(["↶ Ann undid: Ann: A -> B"]);
});

test("step titles name the player once", () => {
  expect(stepTitle({ player: "Ann", event: "move_player" }, ["Ann: A -> B"])).toBe("Ann: A -> B");
  expect(stepTitle({ player: "Ann", event: "infect_cities" }, ["Paris is infected"])).toBe("Ann: Paris is infected");
  expect(stepTitle({ player: "Ann", event: "pass_turn" }, [])).toBe("Ann: End actions, draw");
});

import { turnStarts, jumpTurn, markers } from "./replaySteps.js";

test("turns: where they start, and jumping between them", () => {
  const states = [1, 1, 1, 2, 2, 3, 3, 3].map((turn_number) => ({ turn_number }));
  const starts = turnStarts(states);
  expect(starts).toEqual([0, 3, 5]);
  expect(jumpTurn(starts, 1, 1, 7)).toBe(3);
  expect(jumpTurn(starts, 5, 1, 7)).toBe(7);      // last turn: to the end
  expect(jumpTurn(starts, 4, -1, 7)).toBe(3);     // to this turn's start
  expect(jumpTurn(starts, 3, -1, 7)).toBe(0);     // already there: the turn before
});

test("epidemics, outbreaks and cures are marked", () => {
  const lines = [[], ["Ann: A -> B (driving)"], ["OUTBREAK of Red in Seoul (1/8)", "OUTBREAK of Red in Tokyo (2/8)"],
                 ["EPIDEMIC in Lima! Infection rate is now 2"], ["Bob discovers the cure for Blue!"]];
  expect(markers(lines)).toEqual([
    { index: 2, kind: "outbreak", text: "OUTBREAK of Red in Seoul (1/8)" },
    { index: 3, kind: "epidemic", text: "EPIDEMIC in Lima! Infection rate is now 2" },
    { index: 4, kind: "cure", text: "Bob discovers the cure for Blue!" },
  ]);
});

test("a new line that repeats the previous newest one is still new", () => {
  const prev = { log: ["Ann treats 1 Red cube(s) in Lagos", "Ann: Cairo -> Lagos (driving)"] };
  const cur = { log: ["Ann treats 1 Red cube(s) in Lagos", ...prev.log] };
  expect(newLines(prev, cur)).toEqual(["Ann treats 1 Red cube(s) in Lagos"]);
});

test("a capped log: the oldest lines fall off the end", () => {
  const prev = { log: ["c", "b", "a"] };
  const cur = { log: ["e", "d", "c"] };        // two new lines, the cap dropped two
  expect(newLines(prev, cur)).toEqual(["d", "e"]);
});
