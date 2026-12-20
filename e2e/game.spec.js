import { test, expect } from "@playwright/test";
import { player, seenMinutesAgo, createRoom, startGame, whoseTurn, playToTheEnd, markWon, mailLink } from "./helpers.js";

test("two players: invite, ready check, start, move, the other sees it, undo", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const bob = await player(browser, "Bob");
  const id = await createRoom(ann, "E2E table");

  // the host can't start before the guest is ready
  await bob.goto(`/join/${id}`);
  await expect(ann.getByRole("button", { name: "Waiting for 1 to be ready" })).toBeDisabled();
  await bob.getByRole("button", { name: "I'm ready" }).click();
  await ann.getByRole("button", { name: "Start game" }).click();
  for (const page of [ann, bob]) await expect(page).toHaveURL(new RegExp(`/game/${id}$`));

  const mover = await whoseTurn([ann, bob]);
  const other = mover === ann ? bob : ann;
  await expect(mover.getByText("4 actions left")).toBeVisible();

  // drive to a neighbouring city: a free move, offered on the map
  const target = mover.locator('.city-node[aria-label*="Move here: drive / ferry"]').first();
  const city = await target.getAttribute("data-city");
  await target.click();
  await expect(mover.getByText("3 actions left")).toBeVisible();
  await expect(mover.locator(".ap-log li").first()).toContainText(`-> ${city} (driving)`);
  await expect(other.locator(".ap-log li").first()).toContainText(`-> ${city} (driving)`);

  // take it back
  await mover.getByRole("button", { name: "↶ Undo" }).click();
  await expect(mover.getByText("4 actions left")).toBeVisible();
  await expect(other.locator(".ap-log li").first()).toContainText("undid");

  // "What can I do?": hints for this turn
  await mover.getByRole("button", { name: "💡 What can I do?" }).click();
  await expect(mover.locator(".ap-hints li").first()).toBeVisible();
  await mover.getByRole("button", { name: "Hide the hints" }).click();
  await expect(mover.locator(".ap-hints li")).toHaveCount(0);

  // ending the actions early asks first
  await mover.getByRole("button", { name: "End actions" }).click();
  const ask = mover.getByRole("alertdialog");
  await expect(ask).toContainText("You still have 4 actions.");
  await ask.getByRole("button", { name: "Cancel" }).click();
  await expect(ask).toHaveCount(0);
  await expect(mover.getByText("4 actions left")).toBeVisible();
  await mover.getByRole("button", { name: "End actions" }).click();
  await ask.getByRole("button", { name: "Do it anyway" }).click();
  await expect(mover.locator(".ap-log li", { hasText: "ends their actions" })).toHaveCount(1);
});

test("unlimited undo: the other player takes back the drawn cards", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const bob = await player(browser, "Bob");
  const id = await createRoom(ann, "Take it back", { unlimitedUndo: true });
  await startGame(ann, [bob], id);
  const mover = await whoseTurn([ann, bob]);
  const other = mover === ann ? bob : ann;
  const deck = await other.getByText(/^Deck \d+$/).textContent();

  await mover.getByRole("button", { name: "End actions" }).click();
  await mover.getByRole("button", { name: "Do it anyway" }).click();
  await expect(other.getByText(deck, { exact: true })).toHaveCount(0);       // cards were drawn
  await other.getByRole("button", { name: "↶ Undo" }).click();
  for (const page of [ann, bob]) {
    await expect(page.getByText(deck, { exact: true })).toBeVisible();
    await expect(page.getByText("4 actions left")).toBeVisible();
  }
  await expect(other.getByRole("button", { name: "↶ Undo" })).toBeDisabled();       // back at the start
});

test("private room: hidden from the list, joined by link; the host removes a guest", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const cid = await player(browser, "Cid");
  const id = await createRoom(ann, "Secret room", { private: true });

  await cid.reload();
  await expect(cid.getByText("Active Rooms")).toBeVisible();
  await expect(cid.getByText("Secret room")).toHaveCount(0);

  await cid.goto(`/join/${id}`);
  await expect(cid).toHaveURL(new RegExp(`/room/${id}$`));
  await expect(ann.locator(".member-name", { hasText: "Cid" })).toBeVisible();

  ann.once("dialog", (dialog) => dialog.accept());
  await ann.getByRole("button", { name: "Remove Cid" }).click();
  await expect(cid).toHaveURL(/\/lobbies$/);
  await expect(cid.getByText('The host removed you from "Secret room".')).toBeVisible();

  await cid.goto(`/join/${id}`);
  await expect(cid.getByText("The host removed you from this room.")).toBeVisible();
});

test("a private game: closed to watchers; the players let someone in and throw them out", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const bob = await player(browser, "Bob");
  const eve = await player(browser, "Eve");
  const id = await createRoom(ann, "Family game", { private: true });
  await startGame(ann, [bob], id);

  await eve.goto(`/game/${id}`);                       // she has the address
  await expect(eve).toHaveURL(/\/lobbies$/);
  await expect(eve.getByText("Only the players can see this game")).toBeVisible();
  await eve.goto(`/join/${id}`);
  await expect(eve.getByText("Only the players can see this game")).toBeVisible();

  await bob.getByRole("button", { name: "Let people watch" }).click();
  await expect(ann.getByText("Anyone can watch this game")).toBeVisible();
  await eve.goto(`/game/${id}`);
  await expect(eve.getByText("you are watching")).toBeVisible();

  await ann.getByRole("button", { name: "Remove Eve" }).click();
  await ann.getByRole("alertdialog").getByRole("button", { name: "Remove", exact: true }).click();
  await expect(eve).toHaveURL(/\/lobbies$/);
  await expect(eve.getByText("The players removed you from this game")).toBeVisible();
  await eve.goto(`/game/${id}`);
  await expect(eve).toHaveURL(/\/lobbies$/);

  await bob.reload();                                  // the players themselves come and go
  await expect(bob.locator(".city-node").first()).toBeVisible();
});

test("a spectator watches, switches to Hebrew (right to left), and the replay steps", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const bob = await player(browser, "Bob");
  const dan = await player(browser, "Dan");
  const id = await createRoom(ann, "Watched");
  await startGame(ann, [bob], id);

  await dan.goto(`/game/${id}`);
  await expect(dan.getByText("· you are watching")).toBeVisible();
  await expect(ann.getByText("Dan is watching")).toBeVisible();

  const side = async (selector) => {        // which half of the screen a button is on
    const box = await dan.locator(selector).boundingBox();
    return box.x + box.width / 2 < 700 ? "left" : "right";
  };
  expect([await side(".settings-fab"), await side(".chat-fab")]).toEqual(["right", "right"]);
  const hebrewFont = () => dan.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.includes("Hebrew UI") && f.status === "loaded").length;
  });
  expect(await hebrewFont()).toBe(0);          // an English page doesn't download it
  await dan.getByRole("button", { name: "Settings" }).click();
  await dan.getByRole("button", { name: "עברית" }).click();
  await expect(dan.locator("html")).toHaveAttribute("dir", "rtl");
  // the open settings panel switches at once
  await expect(dan.locator("#settings-title")).toHaveText("הגדרות");
  await expect(dan.getByText("צלילי משחק")).toBeVisible();
  await dan.getByRole("button", { name: "English" }).click();
  await expect(dan.locator("#settings-title")).toHaveText("Settings");
  await dan.getByRole("button", { name: "עברית" }).click();
  await expect(dan.locator("#settings-title")).toHaveText("הגדרות");
  await dan.keyboard.press("Escape");
  // the settings and chat buttons move to the reading side
  expect([await side(".settings-fab"), await side(".chat-fab")]).toEqual(["left", "left"]);
  expect(await hebrewFont()).toBeGreaterThan(0);     // Hebrew text is drawn in the Hebrew font
  await dan.waitForTimeout(1000);
  await dan.screenshot({ path: "test-results/rtl-buttons.png" });
  await expect(dan.getByText("· את/ה צופה")).toBeVisible();
  // the map keeps its geography
  expect(await dan.locator(".stage").evaluate((el) => getComputedStyle(el).direction)).toBe("ltr");

  await ann.goto(`/replay/${id}`);
  await expect(ann.getByText(/^Step 0 \/ \d+/)).toBeVisible();
  await ann.keyboard.press("End");
  await ann.keyboard.press("Home");
  await expect(ann.getByText(/^Step 0 \/ \d+/)).toBeVisible();
});

test("the end of a game: statistics on the game-over screen and with the replay", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const bob = await player(browser, "Bob");
  const id = await createRoom(ann, "To the end");
  await startGame(ann, [bob], id);

  const final = await playToTheEnd([ann, bob], id);
  for (const page of [ann, bob]) {
    await expect(page.getByRole("heading", { name: "Defeat" })).toBeVisible();
    await expect(page.getByText("Outbreaks per turn")).toBeVisible();
    await expect(page.locator(".summary-bar")).toHaveCount(final.turn_number);
    await expect(page.locator(".summary-tile", { hasText: "Outbreaks" })).toContainText(`${final.outbreaks}/8`);
    await expect(page.locator(".summary-team tbody tr")).toHaveCount(2);
  }
  await ann.locator(".game-over-box").screenshot({ path: "test-results/game-over.png" });

  await ann.getByRole("button", { name: "Watch the replay" }).click();
  await ann.getByText("Game summary").click();
  await expect(ann.locator(".replay-summary .summary-team tbody tr")).toHaveCount(2);

  // her profile has the game; Bob's is a click away; the high scores (no wins yet)
  await ann.goto("/lobbies");
  await ann.getByRole("link", { name: "Profile" }).click();
  await expect(ann.getByRole("heading", { name: "Your profile" })).toBeVisible();
  await expect(ann.locator(".summary-tile", { hasText: "Games finished" })).toContainText("1");
  await expect(ann.locator(".summary-tile", { hasText: "Lost" })).toContainText("1");
  await expect(ann.locator(".scores-table tbody tr")).toHaveCount(1);
  await ann.getByRole("link", { name: "Bob" }).click();
  await expect(ann.getByRole("heading", { name: "Bob" })).toBeVisible();
  await ann.goto("/highscores");
  await expect(ann.getByText("No won games yet. Be the first!")).toBeVisible();

  // won (made so in the database): it tops the high scores, for everyone,
  // and someone who wasn't in it may watch it too (a public room)
  markWon(id, 1234);
  const cid = await player(browser, "Cid");
  await cid.getByRole("link", { name: "High scores" }).click();
  const row = cid.locator(".scores-table tbody tr").first();
  await expect(row).toContainText("1234");
  await expect(row).toContainText("To the end");
  await expect(row.getByRole("link", { name: "Ann" })).toBeVisible();
  await cid.getByLabel("Difficulty").selectOption({ label: "Heroic" });
  await expect(cid.getByText("No won games with these settings yet. Be the first!")).toBeVisible();
  await cid.getByLabel("Difficulty").selectOption({ label: "all" });
  await expect(row).toContainText("1234");
  await cid.getByRole("tab", { name: "Unlimited undo" }).click();
  await expect(cid.getByText("No won games yet. Be the first!")).toBeVisible();
  await cid.getByRole("tab", { name: "Classic" }).click();
  await expect(row).toContainText("1234");
  await cid.getByRole("tab", { name: "3 players" }).click();
  await expect(cid.getByText("No won games with these settings yet. Be the first!")).toBeVisible();
  await cid.getByRole("tab", { name: "2 players" }).click();
  await expect(row).toContainText("1234");
  await row.getByRole("link", { name: "Replay" }).click();
  await expect(cid).toHaveURL(new RegExp(`/replay/${id}$`));
  await expect(cid.getByText("Game summary")).toBeVisible();
  await expect(cid.getByRole("button", { name: "← Back" })).toBeVisible();
  await ann.goto("/profile");
  await expect(ann.locator(".summary-tile", { hasText: "Best score" })).toContainText("1234");
  await expect(ann.locator(".summary-tile", { hasText: "Win rate" })).toContainText("100%");
});

test("a tutorial room: the game explains itself, and the rules page", async ({ browser }) => {
  const ann = await player(browser, "Ann");
  const bob = await player(browser, "Bob");
  const id = await createRoom(ann, "Learning", { tutorial: true });
  await expect(ann.locator(".room-tutorial")).toBeVisible();
  await expect(bob.getByText("· tutorial")).toBeVisible();
  await startGame(ann, [bob], id);

  const mover = await whoseTurn([ann, bob]);
  const tips = mover.locator(".tutorial-card");
  await expect(tips.getByRole("heading", { name: "Welcome to Pandemic" })).toBeVisible();
  await tips.getByRole("button", { name: "Got it" }).click();
  await expect(tips.getByRole("heading", { name: /^Your role: / })).toBeVisible();
  await expect(mover.locator(".ap-role-help")).toHaveClass(/tutorial-target/);
  await tips.getByRole("button", { name: "Got it" }).click();
  await expect(tips.getByRole("heading", { name: "Your turn: 4 actions" })).toBeVisible();
  await mover.screenshot({ path: "test-results/tutorial.png" });
  // the tips stay dismissed after a reload
  await mover.reload();
  await expect(mover.locator(".tutorial-card").getByRole("heading", { name: "Your turn: 4 actions" })).toBeVisible();

  // in Hebrew: the same tip, translated, with the role and names in Hebrew
  await mover.getByRole("button", { name: "Settings" }).click();
  await mover.getByRole("button", { name: "עברית" }).click();
  await mover.keyboard.press("Escape");
  await expect(mover.locator(".tutorial-card").getByRole("heading", { name: "התור שלך: 4 פעולות" })).toBeVisible();
  await mover.locator(".tutorial-card").getByRole("button", { name: "הבנתי" }).click();
  await expect(mover.locator(".tutorial-card h3")).not.toHaveText(/[A-Za-z]{3}/);
  await expect(mover.locator(".tutorial-card p")).not.toHaveText(/[A-Za-z]{4}/);
  await mover.getByRole("button", { name: "הגדרות" }).click();
  await mover.getByRole("button", { name: "English" }).click();
  await mover.keyboard.press("Escape");

  const rules = await mover.context().newPage();
  await rules.goto("/how-to-play");
  await expect(rules.getByRole("heading", { name: "How to play" })).toBeVisible();
  await expect(rules.getByText("Quarantine Specialist")).toBeVisible();
});

test("chat: names in the pawn's colour (spectators their own), even with the same name", async ({ browser }) => {
  const ann = await player(browser, "Sam");
  // the one way two players share a name: an account made while the guest is here
  const bob = await (await browser.newContext()).newPage();
  await bob.goto("/");
  await bob.getByRole("tab", { name: "Create account" }).click();
  await bob.getByPlaceholder("Your name…").fill("Sam");
  await bob.getByLabel("Password", { exact: true }).fill("sam-secret");
  await bob.getByLabel("Password again").fill("sam-secret");
  await bob.getByRole("button", { name: "Create account →" }).click();
  await bob.getByRole("button", { name: "Let's play →" }).click();
  await expect(bob).toHaveURL(/\/lobbies$/);
  const dan = await player(browser, "Dan");
  const id = await createRoom(ann, "Two Sams");
  await startGame(ann, [bob], id);
  await dan.goto(`/game/${id}`);

  const say = async (page, text) => {
    if (!(await page.locator(".chat-panel").isVisible())) await page.getByRole("button", { name: /^Chat/ }).click();
    await page.getByPlaceholder("Message…").fill(text);
    await page.getByRole("button", { name: "Send" }).click();
  };
  await say(ann, "hello from the first Sam");
  await say(bob, "hello from the second Sam");
  await say(dan, "hello from Dan");
  await say(ann, "me again");

  const names = dan.locator(".chat-list .chat-name");
  await expect(names).toHaveCount(4);
  const colors = await names.evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
  expect(colors[0]).toBe(colors[3]);                        // the same person: the same colour
  expect(new Set(colors.slice(0, 3)).size).toBe(3);         // three people: three colours
  await expect(dan.locator(".chat-list .chat-name.pawn")).toHaveCount(3);   // players: their pawn's colour
  // and the same colours for Ann's view
  const annColors = await ann.locator(".chat-list .chat-name").evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
  expect(annColors).toEqual(colors);
  await dan.locator(".chat-panel").screenshot({ path: "test-results/chat-colours.png" });
});

test("accounts: a guest keeps their games as an account, logs in on another device; names are protected", async ({ browser }) => {
  const rina = await player(browser, "Rina");                  // a guest who plays a game
  const bob = await player(browser, "Bob");
  const id = await createRoom(rina, "Before the account");
  await startGame(rina, [bob], id);

  // she makes her guest profile an account, on her profile page
  await rina.goto("/profile");
  await expect(rina.getByText("You are playing as a guest.", { exact: false })).toBeVisible();
  await rina.getByLabel("Password", { exact: true }).fill("rina-secret");
  await rina.getByLabel("Password again").fill("rina-secret");
  await rina.getByRole("button", { name: "Create account" }).click();
  await expect(rina.getByRole("dialog")).toContainText("Welcome, Rina!");
  await rina.getByRole("button", { name: "Let's play →" }).click();
  await expect(rina.getByRole("dialog")).toHaveCount(0);
  await expect(rina.getByText("Your account is ready", { exact: false })).toBeVisible();
  await expect(rina.getByRole("button", { name: "Change password" })).toBeVisible();
  await expect(rina.getByText("1 game in progress", { exact: false })).toBeVisible();   // her game is still hers

  // another device: wrong password, then the right one; the same profile and game
  const laptop = await (await browser.newContext()).newPage();
  await laptop.goto("/");
  await laptop.getByLabel("Name").fill("rina");
  await laptop.getByLabel("Password").fill("not-it-at-all");
  await laptop.getByRole("button", { name: "Log in →" }).click();
  await expect(laptop.getByRole("alert")).toHaveText("Wrong name or password");
  await laptop.getByLabel("Password").fill("rina-secret");
  await laptop.getByRole("button", { name: "Log in →" }).click();
  await expect(laptop).toHaveURL(/\/lobbies$/);
  await expect(laptop.locator(".guest-tag")).toHaveCount(0);
  await laptop.goto(`/game/${id}`);
  await expect(laptop.locator(".ap-hand")).toBeVisible();          // her seat and hand, not watching
  await expect(laptop.getByText("· you are watching")).toHaveCount(0);
  await laptop.goto("/profile");
  await expect(laptop.getByText("1 game in progress", { exact: false })).toBeVisible();

  // from the game to the lobbies and back: she keeps her seat, Bob sees she is away
  await bob.goto(`/game/${id}`);
  await rina.close();
  await laptop.goto(`/game/${id}`);
  await expect(bob.locator(".ap-away", { hasText: "Rina" })).toHaveCount(0);
  await laptop.getByRole("button", { name: "← Lobbies" }).click();
  await expect(laptop).toHaveURL(/\/lobbies$/);
  await expect(bob.locator(".ap-away", { hasText: "Rina" })).toBeVisible();
  await laptop.getByRole("button", { name: "Resume →" }).click();
  await expect(laptop.locator(".ap-hand")).toBeVisible();
  await expect(bob.locator(".ap-away", { hasText: "Rina" })).toHaveCount(0);
  // logging out in the game: asked first, then the plain login page (not back to the game)
  await laptop.getByRole("button", { name: "Log out" }).click();
  const ask = laptop.getByRole("alertdialog");
  await expect(ask).toContainText("Your games stay saved");
  await ask.getByRole("button", { name: "Log out" }).click();
  await expect(laptop.getByRole("tab", { name: "Play as guest" })).toBeVisible();
  expect(new URL(laptop.url()).pathname + new URL(laptop.url()).search).toBe("/");
  await expect(bob.locator(".ap-away", { hasText: "Rina" })).toBeVisible();
  // a guest would lose everything: told so, and led to making an account
  await bob.getByRole("button", { name: "Log out" }).click();
  await expect(bob.getByRole("alertdialog")).toContainText("lose this player and their games for good");
  await bob.getByRole("button", { name: "Create an account" }).click();
  await expect(bob).toHaveURL(/\/profile$/);

  // a guest can't take her name
  const copycat = await (await browser.newContext()).newPage();
  await copycat.goto("/");
  await copycat.getByRole("tab", { name: "Play as guest" }).click();
  await copycat.getByPlaceholder("Your name…").fill("RINA");
  await copycat.getByRole("button", { name: "Enter →" }).click();
  await expect(copycat.getByRole("alert")).toHaveText("That name belongs to an account: log in, or choose another name");
  await copycat.getByRole("button", { name: "Use RINA2" }).click();          // the free name offered
  await expect(copycat).toHaveURL(/\/lobbies$/);
  await bob.goto("/lobbies");
  await expect(bob.locator(".guest-tag")).toBeVisible();                   // Bob is still a guest
});

test("email: confirm an address, forget the password, reset it from the link", async ({ browser }) => {
  const phone = await (await browser.newContext()).newPage();
  await phone.goto("/");
  await phone.getByRole("tab", { name: "Create account" }).click();
  await phone.getByLabel("Name").fill("Hila");
  await phone.getByLabel("Password", { exact: true }).fill("hila-first");
  await phone.getByLabel("Password again").fill("hila-first");
  await phone.getByLabel("Email (optional)").fill("hila@example.com");
  await phone.getByRole("button", { name: "Create account →" }).click();
  await expect(phone).toHaveURL(/\/lobbies$/);
  const welcome = phone.getByRole("dialog");                        // the welcome, and where the link went
  await expect(welcome).toContainText("Welcome, Hila!");
  await expect(welcome).toContainText("We sent a confirmation link to hila@example.com");
  await phone.getByRole("button", { name: "Let's play →" }).click();
  await expect(welcome).toHaveCount(0);

  await phone.goto(await mailLink("confirm-email"));               // the link in the email
  await expect(phone.getByRole("status")).toContainText("hila@example.com is confirmed");
  await phone.goto("/profile");
  await expect(phone.getByText("Your email: hila@example.com", { exact: false })).toBeVisible();

  // another browser: forgot, by email
  const laptop = await (await browser.newContext()).newPage();
  await laptop.goto("/");
  await laptop.getByRole("button", { name: "Forgot your password?" }).click();
  await laptop.getByLabel("Name or email").fill("HILA@example.com");
  await laptop.getByRole("button", { name: "Send the link →" }).click();
  await expect(laptop.getByRole("status")).toContainText("a link is on its way");
  await laptop.goto(await mailLink("reset-password"));
  await laptop.getByLabel("New password").fill("hila-second");
  await laptop.getByLabel("Password again").fill("hila-second");
  await laptop.getByRole("button", { name: "Save the new password →" }).click();
  await expect(laptop).toHaveURL(/\/lobbies$/);
  await expect(laptop.locator(".user-pill")).toContainText("Hila");

  // the phone was logged out; the old password no longer works, the new one does
  await phone.goto("/lobbies");
  await expect(phone).toHaveURL(/\/(\?.*)?$/);
  await phone.getByLabel("Name").fill("Hila");
  await phone.getByLabel("Password").fill("hila-first");
  await phone.getByRole("button", { name: "Log in →" }).click();
  await expect(phone.getByRole("alert")).toHaveText("Wrong name or password");
  await phone.getByLabel("Name or email").fill("hila@example.com");        // by email this time
  await phone.getByLabel("Password").fill("hila-second");
  await phone.getByRole("button", { name: "Log in →" }).click();
  await expect(phone).toHaveURL(/\/lobbies$/);
});

test("a guest away for a while whose name an account took chooses a new one, and keeps their game", async ({ browser }) => {
  const noga = await player(browser, "Noga");
  const bob = await player(browser, "Bob");
  const id = await createRoom(noga, "Noga's table");
  await startGame(noga, [bob], id);
  const cookies = noga.context();
  await noga.close();                                          // she leaves

  const other = await (await browser.newContext()).newPage();    // someone makes an account "Noga"
  await other.goto("/");
  await other.getByRole("tab", { name: "Create account" }).click();
  await other.getByPlaceholder("Your name…").fill("Noga");
  await other.getByLabel("Password", { exact: true }).fill("noga-secret");
  await other.getByLabel("Password again").fill("noga-secret");
  await other.getByRole("button", { name: "Create account →" }).click();
  await expect(other).toHaveURL(/\/lobbies$/);

  seenMinutesAgo("Noga", 70);                                  // over the hour a started game gives
  const back = await cookies.newPage();
  await back.goto(`/game/${id}`);
  const box = back.getByRole("alertdialog");
  await expect(box).toContainText("Your games and statistics are saved");
  await expect(box.getByLabel("Name")).toHaveValue("Noga2");
  await box.getByRole("button", { name: "Use this name" }).click();
  await expect(box).toHaveCount(0);
  await expect(back.locator(".ap-hand")).toBeVisible();          // her seat and cards, not watching
  await back.goto("/profile");
  await expect(back.getByText("1 game in progress", { exact: false })).toBeVisible();
  await expect(back.getByText("Noga2").first()).toBeVisible();
});
