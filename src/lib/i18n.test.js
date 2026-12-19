import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { setLanguage, t, tn, tLog, tError, textDir } from "./i18n.js";
import { HE } from "./i18n_he.js";
import SERVER from "./__fixtures__/server_sentences.json";

afterEach(() => setLanguage("en"));

// One example of every sentence the server can show, found in its source by
// back/tools/server_sentences.py (which says how to write this file again).

test("English is the default and leaves everything as it is", () => {
  expect(t("Your hand ({n}/{max})", { n: 3, max: 7 })).toBe("Your hand (3/7)");
  expect(tn("Paris")).toBe("Paris");
  expect(tLog("Ann goes first")).toBe("Ann goes first");
  expect(textDir()).toBe("ltr");
});

test("Hebrew: interface, names and right to left", () => {
  setLanguage("he");
  expect(textDir()).toBe("rtl");
  expect(t("Your hand ({n}/{max})", { n: 3, max: 7 })).toBe("היד שלך (3/7)");
  expect(tn("Paris")).toBe("פריז");
  expect(tn("Quarantine Specialist")).toBe("מומחה הסגר");
  expect(t("not translated at all")).toBe("not translated at all");
});

// What is left in English (names of players don't count)
const english = (text) => text.replace(/Ann|Bob|Gmail|Google|Enter/g, "").match(/[a-z]{4,}/gi);

test.each(SERVER.log)("Hebrew, in the log: %s", (line) => {
  setLanguage("he");
  expect(tLog(line)).toMatch(/[א-ת]/);
  expect(english(tLog(line))).toBeNull();
});

test.each(SERVER.error)("Hebrew, a message: %s", (line) => {
  setLanguage("he");
  expect(tError(line)).toMatch(/[א-ת]/);
  expect(english(tError(line))).toBeNull();
});

// Where the backend is next to this folder (on a developer's computer)
const BACK = path.resolve(import.meta.dirname, "../../../back");
test.skipIf(!fs.existsSync(`${BACK}/.venv/bin/python`))("the list of the server's sentences is up to date", () => {
  const now = execFileSync(`${BACK}/.venv/bin/python`, [`${BACK}/tools/server_sentences.py`], { encoding: "utf-8" });
  expect(SERVER).toEqual(JSON.parse(now));
});

test("Hebrew: how log lines read", () => {
  setLanguage("he");
  expect(tLog("the Dispatcher's move is no longer possible: no Paris card in hand for a direct flight"))
    .toMatch(/^בקשת המתאם כבר לא אפשרית: אין ביד/);
  expect(tLog("Ann: Atlanta -> Paris (direct flight, discarding Paris)")).toBe("Ann: אטלנטה ← פריז (טיסה ישירה, משליך/ה פריז)");
  expect(tLog("Ann moves Bob: Atlanta -> Chicago (to pawn)")).toBe("Ann מזיז/ה את Bob: אטלנטה ← שיקגו (אל כלי אחר)");
});

test("Hebrew: placeholders are kept in every translation", () => {
  for (const [en, he] of Object.entries(HE)) {
    const want = (en.match(/\{\w+\}/g) ?? []).sort();
    const got = (he.match(/\{\w+(?::\w+)?\}/g) ?? []).map((p) => p.replace(/:\w+/, "")).sort();   // {color:fp} is {color}
    expect([en, got]).toEqual([en, want]);
  }
});

test("Hebrew: the server's error messages", () => {
  setLanguage("he");
  expect(tError("no actions left")).toBe("לא נשארו פעולות");
  expect(tError("it is Bob's turn")).toBe("זה התור של Bob");
  expect(tError("you need 5 Blue cards, you have 3")).toBe("צריך 5 קלפים כחולים, יש לך 3");
  expect(tError("can't move Paris -> Tokyo: Tokyo is not adjacent to Paris; no Tokyo card in hand for a direct flight"))
    .toBe("אי אפשר לעבור מפריז לטוקיו: טוקיו לא שכנה לפריז; אין ביד את הקלף טוקיו לטיסה ישירה");
  expect(tError("Not everyone is ready: Bob, Cid")).toBe("לא כולם מוכנים: Bob, Cid");
  expect(tError("something new")).toBe("something new");
  setLanguage("en");
  expect(tError("no actions left")).toBe("no actions left");
});

test("Hebrew: colours agree with cubes and cards", () => {
  setLanguage("he");
  expect(t("{n} {color} cubes", { n: 3, color: tn("Yellow") })).toBe("3 קוביות צהובות");
  expect(t("1 {color} cube", { color: "Red" })).toBe("קובייה אדומה אחת");
  expect(tLog("Ann treats 2 Blue cube(s) in Paris")).toBe("Ann מטפל/ת ב-2 קוביות כחולות בפריז");
  expect(tError("no Black cubes in Paris")).toBe("אין קוביות שחורות בפריז");
  expect(t("Discover a cure for {color} here: you hold {n} {color} cards.", { color: tn("Blue"), n: 5 }))
    .toBe("גלו כאן תרופה לכחול: יש לך 5 קלפים כחולים.");
  setLanguage("en");
  expect(t("{n} {color} cubes", { n: 3, color: "Yellow" })).toBe("3 Yellow cubes");
});
