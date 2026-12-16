import { applyPatch } from "./patch.js";
import fixtures from "./__fixtures__/patches.json";

// The server makes patches in Python (back/lib/event_store.py); these cases
// come from it (back/tools/make_patch_fixtures.py): the browser must get
// exactly the same document.

describe("applyPatch matches the server", () => {
  test.each(fixtures.cases.map((c) => [c.name, c]))("%s", (_, c) => {
    expect(applyPatch(c.old, c.ops)).toEqual(c.new);
  });

  test("a game of 40 steps, patch after patch", () => {
    const { start, steps, end } = fixtures.game;
    let doc = start;
    for (const step of steps) doc = applyPatch(doc, step.ops);
    expect(doc).toEqual(end);
  });
});

test("does not change the document it is given", () => {
  const doc = { l: [1, 2, 3], o: { a: 1 } };
  const copy = JSON.parse(JSON.stringify(doc));
  applyPatch(doc, [{ op: "splice", path: ["l"], at: 0, del: 1, ins: [] }, { op: "set", path: ["o", "a"], value: 2 }]);
  expect(doc).toEqual(copy);
});

test("refuses unknown operations", () => {
  expect(() => applyPatch({}, [{ op: "move", path: ["a"] }])).toThrow(/unknown/);
});
