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
