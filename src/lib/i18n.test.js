import { setLanguage, t, tn, tLog, tError, textDir } from "./i18n.js";
import { HE } from "./i18n_he.js";

afterEach(() => setLanguage("en"));

// One example of every sentence the server writes in the log (back/lib/game_logic.py, lib/undo.py).
const SERVER_LINES = [
  "Paris starts with 3 Blue cube(s)",
  "Roles: Ann is the Medic, Bob is the Quarantine Specialist",
  "Ann goes first",
  "GAME LOST: 8 outbreaks: the world panics",
  "GAME LOST: ran out of Red disease cubes",
  "GAME LOST: the player deck ran out: time is up",
  "GAME WON: all four diseases are cured!",
  "Paris: Blue is eradicated, no cube placed",
  "Paris is protected, no Blue cube placed",
  "OUTBREAK of Blue in Paris (3/8)",
  "Blue disease is ERADICATED",
  "Medic clears 2 Blue cube(s) in Paris",
  "Ann asks Bob to move to Paris (direct flight)",
  "Ann: Atlanta -> Chicago (driving)",
  "Ann: Atlanta -> Paris (direct flight, discarding Paris)",
  "Ann moves Bob: Atlanta -> Chicago (to pawn)",
  "Dan takes over Bob's seat (Medic)",
  "Bob declines the Dispatcher's move",
  "Ann withdraws the Dispatcher's move",
  "Bob agrees",
  "Ann builds a research station in Paris",
  "research station removed from Atlanta",
  "Ann treats 1 Blue cube(s) in Paris",
  "Ann gives Paris to Bob",
  "Ann discovers the cure for Blue!",
  "Ann stores Airlift",
  "Ann ends their actions",
  "Ann must discard down to 7 cards",
  "Two epidemics in a row! Event cards may be played before the second one",
  "Ann draws Ho Chi Minh City",
  "EPIDEMIC in Lagos! Infection rate is now 3",
  "One Quiet Night: no infections",
  "Lagos is infected with Yellow",
  "--- Bob's turn (Quarantine Specialist) ---",
  "Ann discards Paris",
  "Airlift: Bob flies to Tokyo",
  "Government Grant: research station in Tokyo",
  "One Quiet Night: the next infect step is skipped",
  "Resilient Population: Lagos is removed from the game",
  "Forecast: the top of the infection deck is rearranged",
  "Ann plays Forecast",
  "↶ Ann undid: Ann: Atlanta -> Chicago (driving)",
];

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

test("Hebrew: every log sentence of the server is translated", () => {
  setLanguage("he");
  for (const line of SERVER_LINES) {
    const out = tLog(line);
    expect([line, out]).not.toEqual([line, line]);
    expect([line, /[a-z]{4,}/i.test(out.replace(/Ann|Bob|Dan|Enter|Home|End|Shift/g, ""))]).toEqual([line, false]);
  }
  // the reason is a server error message, which stays English
  expect(tLog("the Dispatcher's move is no longer possible: Bob is not there"))
    .toBe("בקשת המתאם כבר לא אפשרית: Bob is not there");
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
