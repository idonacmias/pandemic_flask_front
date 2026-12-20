// Unique names in real browsers: a few players (guests and accounts) come,
// refresh, leave for good, come back, log out, sign up and take names, at
// random but repeatable (E2E_SEED). Every answer the page shows is checked
// against a small model of the rules (back/tools/name_simulator.py does
// the same on the server alone, with 100 players and thousands of moves).
//
//   E2E_SIM=1 [E2E_SEED=1] [E2E_STEPS=120] npx playwright test e2e/names-sim.spec.js
//
// The backend runs with a short GUEST_GRACE here (playwright.config.js), so
// "gone for good" is the real timer, only quicker.
import { test, expect } from "@playwright/test";

test.skip(!process.env.E2E_SIM, "only with E2E_SIM=1 (a few minutes)");

const GRACE_MS = 3000;                 // GUEST_GRACE in playwright.config.js, in ms
const PLAYERS = 8, STEPS = Number(process.env.E2E_STEPS ?? 120);
const NAMES = ["Ann", "ann", "ANN", "Bob", "BOB", "Dana", "Eli", " eli "];
const PASSWORD = "secret-pass";
// What must come up in a run
const NEEDED = [
  "new guest / free / ok", "new guest / account / refused", "new guest / guest here / refused",
  "new guest / guest gone / ok", "new guest / took the offered name",
  "sign up / new / free / ok", "sign up / new / account / refused",
  "sign up / guest on the profile / self / ok", "sign up / guest on the profile / account / refused",
  "refresh / guest", "refresh / account", "leave / guest", "leave / account",
  "come back / guest", "come back / account", "log out / guest", "log out / account",
];

const key = (name) => name.trim().split(/\s+/).join(" ").toLowerCase();
const clean = (name) => name.trim().split(/\s+/).join(" ");

function random(seed) {                // mulberry32: the same seed, the same run
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("names in the browser: guests and accounts, at random", async ({ browser }) => {
  test.setTimeout(15 * 60_000);
  const seed = Number(process.env.E2E_SEED ?? 1);
  const rnd = random(seed);
  const pickOf = (list) => list[Math.floor(rnd() * list.length)];
  const run = `${seed}x${Date.now() % 10_000}`;         // a fresh name now and then
  let fresh = 0;
  const people = [];   // the model: {kind, name, context, page (null: tab closed), gone (a guest whose visit ended)}
  const seen = new Map();
  const count = (...combo) => seen.set(combo.join(" / "), (seen.get(combo.join(" / ")) ?? 0) + 1);
  const log = [];

  // ── the model ──
  const loggedIn = (p) => p.kind === "account" || !p.gone;
  const account = (name, me) => people.some((p) => p !== me && p.kind === "account" && key(p.name) === key(name));
  const guestHolds = (name, me) => people.some((p) => p !== me && p.kind === "guest" && loggedIn(p) && key(p.name) === key(name));
  const free = (name, me) => !account(name, me) && !guestHolds(name, me);
  const whoHas = (name, me) => (me && key(me.name) === key(name) ? "self" : account(name, me) ? "account"
    : guestHolds(name, me) ? "guest here" : people.some((p) => p.kind === "guest" && key(p.name) === key(name)) ? "guest gone" : "free");
  const pick = () => {
    const r = rnd();
    if (r < 0.4 && people.length) { const n = pickOf(people).name; return pickOf([n, n.toUpperCase(), n.toLowerCase()]); }
    if (r < 0.5) return `New${run}x${fresh++}`;
    return pickOf(NAMES);
  };

  // ── checks on the page ──
  const header = async (p) => {
    await p.page.goto("/lobbies");
    const pill = p.page.locator(".user-pill");
    await expect(pill, `${p.name}: the header`).toContainText(p.name);
    await expect(pill.locator(".guest-tag"), `${p.name}: guest or account`).toHaveCount(p.kind === "guest" ? 1 : 0);
  };
  // After a name was sent: the lobbies (ok) or an error (refused), as the model says
  const outcome = async (page, ok, what, success) => {
    const refused = page.getByRole("alert");
    await expect(async () => expect(await success.isVisible() || await refused.isVisible()).toBe(true)).toPass();
    const gotOk = await success.isVisible();
    expect(gotOk, `${what}: the page says ${gotOk ? "ok" : await refused.textContent()}`).toBe(ok);
    return gotOk;
  };

  // ── what players do ──
  const newGuest = async (wanted) => {
    const name = wanted ?? pick(), has = whoHas(name), ok = free(name);
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("tab", { name: "Play as guest" }).click();
    await page.getByPlaceholder("Your name…").fill(name);
    await page.getByRole("button", { name: "Enter →" }).click();
    const gotOk = await outcome(page, ok, `new guest "${name}" (${has})`, page.locator(".user-pill"));
    count("new guest", has, gotOk ? "ok" : "refused");
    let used = name;
    if (!gotOk) {
      const use = page.getByRole("button", { name: /^Use / });             // the free name offered
      await expect(use, `new guest "${name}": a name offered`).toBeVisible();
      used = (await use.textContent()).replace(/^Use /, "");
      expect(free(used), `new guest "${name}": "${used}" offered, not free`).toBe(true);
      if (rnd() < 0.5) { await context.close(); return; }
      await use.click();
      await expect(page.locator(".user-pill")).toBeVisible();
      count("new guest", "took the offered name");
    }
    const p = { kind: "guest", name: clean(used), context, page, gone: false };
    people.push(p);
    await header(p);
  };

  const newAccount = async (wanted) => {
    const name = wanted ?? pick(), has = whoHas(name), ok = !account(name);
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("tab", { name: "Create account" }).click();
    await page.getByPlaceholder("Your name…").fill(name);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Password again").fill(PASSWORD);
    await page.getByRole("button", { name: "Create account →" }).click();
    const welcome = page.getByRole("button", { name: "Let's play →" });
    const gotOk = await outcome(page, ok, `sign up "${name}" (${has})`, welcome);
    count("sign up", "new", has, gotOk ? "ok" : "refused");
    if (!gotOk) {
      const use = page.getByRole("button", { name: /^Use / });
      await expect(use, `sign up "${name}": a name offered`).toBeVisible();
      expect(account((await use.textContent()).replace(/^Use /, "")), "an account's name offered").toBe(false);
      await context.close();
      return;
    }
    await welcome.click();
    const p = { kind: "account", name: clean(name), context, page, gone: false };
    people.push(p);
    await header(p);
  };

  // A guest makes an account on their profile page (the same player)
  const guestSignsUp = async (p, wanted) => {
    const name = wanted ?? (rnd() < 0.5 ? p.name : pick());
    const has = whoHas(name, p), ok = !account(name, p);
    await p.page.goto("/profile");
    await p.page.getByLabel("Name", { exact: true }).fill(name);
    await p.page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await p.page.getByLabel("Password again").fill(PASSWORD);
    await p.page.getByRole("button", { name: "Create account" }).click();
    const gotOk = await outcome(p.page, ok, `guest "${p.name}" signs up as "${name}" (${has})`,
      p.page.getByText("Your account is ready", { exact: false }));
    count("sign up", "guest on the profile", has, gotOk ? "ok" : "refused");
    if (gotOk) {
      await p.page.getByRole("button", { name: "Let's play →" }).click();
      Object.assign(p, { kind: "account", name: clean(name) });
    }
    await header(p);
  };

  const refresh = async (p) => {
    await p.page.reload();
    count("refresh", p.kind);
    await header(p);
  };

  // The tab closes; back past the grace: a guest is a new guest, an account is still in
  const leave = async (p) => {
    await p.page.close();
    p.page = null;
    await new Promise((r) => setTimeout(r, GRACE_MS + 2000));
    if (p.kind === "guest") p.gone = true;
    count("leave", p.kind);
  };

  const comeBack = async (p) => {
    p.page = await p.context.newPage();
    await p.page.goto("/lobbies");
    count("come back", p.kind);
    if (p.kind === "guest") {                                // a new guest: the login page
      await expect(p.page.getByRole("tab", { name: "Play as guest" }), `guest "${p.name}" back`).toBeVisible();
      await p.context.close();
      p.context = p.page = null;
      return;
    }
    await header(p);
  };

  const logOut = async (p) => {
    await p.page.goto("/lobbies");
    await p.page.getByRole("button", { name: "Log out" }).click();
    if (p.kind === "guest") await p.page.getByRole("button", { name: "Log out anyway" }).click();
    await expect(p.page.getByRole("tab", { name: "Play as guest" })).toBeVisible();
    count("log out", p.kind);
    if (p.kind === "guest") {
      p.gone = true;
      await p.context.close();
      p.context = p.page = null;
      return;
    }
    await p.page.getByLabel("Name").fill(p.name.toLowerCase());               // and back in, any case
    await p.page.getByLabel("Password").fill(PASSWORD);
    await p.page.getByRole("button", { name: "Log in →" }).click();
    await expect(p.page).toHaveURL(/\/lobbies$/);           // (logged in: before leaving the page)
    await header(p);
  };

  // ── the run ──
  for (let i = 0; i < STEPS; i++) {
    const open = people.filter((p) => p.page);
    const closed = people.filter((p) => !p.page && p.context);
    const choices = [];
    const living = people.filter((p) => p.context).length;
    if (living < PLAYERS) choices.push([newGuest, 4], [newAccount, 2]);
    for (const [act, w] of [[refresh, 2], [logOut, 1]]) if (open.length) choices.push([() => act(pickOf(open)), w]);
    const openGuests = open.filter((p) => p.kind === "guest");
    if (openGuests.length) choices.push([() => leave(pickOf(openGuests)), 2]);
    if (openGuests.length && living < PLAYERS) choices.push([() => newGuest(pickOf(openGuests).name.toUpperCase()), 1]);   // taken
    if (open.some((p) => p.kind === "account")) choices.push([() => leave(pickOf(open.filter((p) => p.kind === "account"))), 1]);
    const goneGuests = people.filter((p) => p.kind === "guest" && p.gone);
    if (goneGuests.length && living < PLAYERS) choices.push([() => newGuest(pickOf(goneGuests).name), 2]);   // a name that is free again
    if (closed.length) choices.push([() => comeBack(pickOf(closed)), 3]);
    const guests = open.filter((p) => p.kind === "guest");
    if (guests.length) choices.push([() => guestSignsUp(pickOf(guests)), 1]);
    let r = rnd() * choices.reduce((s, [, w]) => s + w, 0);
    const [action] = choices.find(([, w]) => (r -= w) < 0) ?? choices[0];
    log.push(`${i}: ${people.map((p) => `${p.name}${p.kind === "guest" ? "(g)" : ""}${p.page ? "" : p.gone ? "-gone" : "-away"}`).join(" ")}`);
    await action();
  }
  // ── then each case that didn't come up by chance, on purpose ──
  const freshName = () => `New${run}x${fresh++}`;
  const here = (kind) => people.find((p) => p.page && p.kind === kind);
  const aGuest = async () => here("guest") ?? (await newGuest(freshName()), here("guest"));
  const anAccount = async () => here("account") ?? (await newAccount(freshName()), here("account"));
  const anAccountName = async () => (people.find((p) => p.kind === "account") ?? await anAccount()).name;
  const goneGuestName = async () => {
    const gone = people.find((p) => p.kind === "guest" && p.gone);
    if (gone) return gone.name;
    const g = await aGuest();
    await leave(g);
    return g.name;
  };
  const FORCE = {
    "new guest / free / ok": () => newGuest(freshName()),
    "new guest / account / refused": async () => newGuest((await anAccountName()).toUpperCase()),
    "new guest / guest here / refused": async () => newGuest((await aGuest()).name.toLowerCase()),
    "new guest / guest gone / ok": async () => newGuest(await goneGuestName()),
    "new guest / took the offered name": async () => { while (!seen.has("new guest / took the offered name")) await newGuest((await aGuest()).name); },
    "sign up / new / free / ok": () => newAccount(freshName()),
    "sign up / new / account / refused": async () => newAccount((await anAccountName()).toLowerCase()),
    "sign up / guest on the profile / self / ok": async () => { const g = await aGuest(); await guestSignsUp(g, g.name); },
    "sign up / guest on the profile / account / refused": async () => guestSignsUp(await aGuest(), await anAccountName()),
    "refresh / guest": async () => refresh(await aGuest()),
    "refresh / account": async () => refresh(await anAccount()),
    "leave / guest": async () => leave(await aGuest()),
    "leave / account": async () => leave(await anAccount()),
    "come back / guest": async () => { const g = await aGuest(); await leave(g); await comeBack(g); },
    "come back / account": async () => { const a = await anAccount(); await leave(a); await comeBack(a); },
    "log out / guest": async () => logOut(await aGuest()),
    "log out / account": async () => logOut(await anAccount()),
  };
  const byChance = NEEDED.filter((c) => seen.has(c)).length;
  for (const c of NEEDED) if (!seen.has(c)) await FORCE[c]();
  console.log(`${byChance} of ${NEEDED.length} cases came up by chance, the rest on purpose`);
  for (const p of people) if (p.page) await header(p);
  console.log(`seed ${seed}:\n` + [...seen].sort().map(([c, n]) => `  ${c}  ${n}`).join("\n"));
  const missing = NEEDED.filter((c) => !seen.has(c));
  expect(missing, "combinations that never came up (another E2E_SEED, or more STEPS)").toEqual([]);
});
