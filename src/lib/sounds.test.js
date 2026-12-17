import { soundFor } from "./sounds.js";

test("the most important thing that happened decides the sound", () => {
  expect(soundFor(["Ann: Atlanta -> Chicago (driving)"])).toBe("move");
  expect(soundFor(["Ann treats 1 Blue cube(s) in Paris"])).toBe("treat");
  expect(soundFor(["Ann ends their actions", "Ann draws Paris", "Lima is infected with Yellow"])).toBe("infect");
  expect(soundFor(["Lima is infected with Yellow", "OUTBREAK of Yellow in Lima (1/8)"])).toBe("outbreak");
  expect(soundFor(["OUTBREAK of Red in Seoul (2/8)", "EPIDEMIC in Seoul! Infection rate is now 2"])).toBe("epidemic");
  expect(soundFor(["Bob discovers the cure for Red!", "GAME WON: all four diseases are cured!"])).toBe("won");
  expect(soundFor(["Ann ends their actions"])).toBeNull();
});
