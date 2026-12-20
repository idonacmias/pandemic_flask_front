import { expect } from "@playwright/test";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

// A player in their own browser (own cookies), logged in as a guest, on the lobbies page.
// Names are unique and the tests share one server: a name another test's
// guest holds gets the suggested one (Ann2...).
export async function player(browser, name) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("tab", { name: "Play as guest" }).click();
  await page.getByPlaceholder("Your name…").fill(name);
  await page.getByRole("button", { name: "Enter →" }).click();
  const suggested = page.getByRole("button", { name: /^Use / });
  await expect(async () => expect(page.url().endsWith("/lobbies") || await suggested.isVisible()).toBe(true)).toPass();
  if (!page.url().endsWith("/lobbies")) await suggested.click();
  await expect(page).toHaveURL(/\/lobbies$/);
  return page;
}

// The player of this name was last seen `minutes` ago (straight in the database).
export function seenMinutesAgo(name, minutes) {
  const url = process.env.E2E_DATABASE_URL || `sqlite:///${process.env.E2E_DB}`;
  execFileSync("uv", ["run", "python", "-c", `
import sys
from datetime import datetime, timedelta, timezone
from sqlalchemy import MetaData, Table, create_engine
from db import database_url
engine = create_engine(database_url(sys.argv[1]))
players = Table("players", MetaData(), autoload_with=engine)
with engine.begin() as db:
    db.execute(players.update().where(players.c.name == sys.argv[2], players.c.password_hash.is_(None))
               .values(last_seen=datetime.now(timezone.utc) - timedelta(minutes=int(sys.argv[3]))))
`, url, name, String(minutes)], { cwd: path.resolve(process.env.BACKEND_DIR ?? "../back") });
}

// Create a room from the lobbies page; returns its id (the creator is in it).
export async function createRoom(page, name, { private: isPrivate = false, tutorial = false, unlimitedUndo = false } = {}) {
  await page.getByRole("button", { name: "+ New Room" }).click();
  await page.getByPlaceholder("Room name…").fill(name);
  if (isPrivate) await page.getByLabel("private (invite link only)").check();
  if (tutorial) await page.getByLabel("tutorial (tips while you play)").check();
  if (unlimitedUndo) await page.getByLabel("unlimited undo").check();
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page).toHaveURL(/\/room\/[\w-]+$/);
  await expect(page.getByRole("heading", { name: /^Members/ })).toBeVisible();
  return page.url().split("/room/")[1];
}

// Host + guests: the guests come in by the invite link, say they are ready,
// the host starts. Everyone ends up on the game page.
export async function startGame(host, guests, id) {
  for (const guest of guests) {
    await guest.goto(`/join/${id}`);
    await expect(guest).toHaveURL(new RegExp(`/room/${id}$`));
    await guest.getByRole("button", { name: "I'm ready" }).click();
  }
  await host.getByRole("button", { name: "Start game" }).click();
  for (const page of [host, ...guests]) {
    await expect(page).toHaveURL(new RegExp(`/game/${id}$`));
    await expect(page.locator(".city-node").first()).toBeVisible();
  }
}

// Whichever of the pages has the turn (its panel says "your turn").
export async function whoseTurn(pages) {
  for (const page of pages) {
    if (await page.locator(".ap-you").count()) return page;
  }
  throw new Error("nobody has the turn");
}

// Play the game to its end from outside the browser, as the players whose
// pages these are (their login cookies): every turn drive somewhere, end the
// actions, discard when asked, infect. Without cures the game is lost.
// The backend, for talking to it from the tests: in production mode
// (E2E_PROD) it is at /api on the pages' own address (playwright.config.js).
const ORIGIN = "http://localhost:5099";
export const BACKEND = process.env.E2E_PROD ? `${ORIGIN}/api` : ORIGIN;

export async function playToTheEnd(pages, id, backend = BACKEND) {
  const { io } = await import("socket.io-client");
  const sockets = {};
  let cookies = "";                     // (a running game is only shown to someone logged in)
  const path = `${new URL(backend).pathname.replace(/\/$/, "")}/socket.io`;
  for (const page of pages) {
    const cookie = (await page.context().cookies(backend)).map((c) => `${c.name}=${c.value}`).join("; ");
    const me = await (await fetch(`${backend}/me`, { headers: { cookie } })).json();
    const socket = io(new URL(backend).origin, { path, transports: ["websocket"], extraHeaders: { cookie } });
    await new Promise((resolve) => socket.on("connect", resolve));
    sockets[me.id] = socket;
    cookies = cookie;
  }
  const state = async () => (await (await fetch(`${backend}/get_game/${id}`, { headers: { cookie: cookies } })).json()).game_state;
  const send = (pid, event, data = {}) => new Promise((resolve) => {
    sockets[pid].emit(event, { lobby_id: id, ...data });
    setTimeout(resolve, 40);
  });
  try {
    for (let step = 0; step < 3000; step++) {
      const s = await state();
      if (s.status !== "playing") return s;
      const cur = s.players[s.current_player];
      if (s.phase === "discard") {
        const p = s.players.find((x) => x.id === s.pending_discard);
        await send(p.id, "discard_card", { card: p.hand[0].name });
      } else if (s.phase === "epidemic_pause") await send(cur.id, "continue_drawing");
      else if (s.phase === "infect") await send(cur.id, "infect_cities");
      else if (s.actions_left === 4) await send(cur.id, "move_player", { city: s.cities[cur.city].routes[0] });
      else await send(cur.id, "pass_turn");
    }
    throw new Error("the game did not end");
  } finally {
    Object.values(sockets).forEach((s) => s.close());
  }
}

// Make a finished game a won one with this score, straight in the test
// database (SQLite or PostgreSQL, through the backend's own SQLAlchemy): a
// real win would take a whole scripted strategy. Its statistics are kept,
// only the result and the score change.
export function markWon(id, score) {
  const url = process.env.E2E_DATABASE_URL || `sqlite:///${process.env.E2E_DB}`;
  execFileSync("uv", ["run", "python", "-c", `
import sys
from sqlalchemy import MetaData, Table, create_engine
from db import database_url
engine = create_engine(database_url(sys.argv[1])); gid, score = sys.argv[2], int(sys.argv[3])
tables = MetaData()
stats_table = Table("game_stats", tables, autoload_with=engine)
records = Table("game_records", tables, autoload_with=engine)
with engine.begin() as db:
    stats = dict(db.execute(stats_table.select().where(stats_table.c.lobby_id == gid)).one().stats)
    stats.update(status="won", score=score, score_parts=[{"label": "the win", "points": score}], score_factor=None, score_version=2)
    db.execute(stats_table.update().where(stats_table.c.lobby_id == gid).values(status="won", score=score, stats=stats))
    db.execute(records.update().where(records.c.lobby_id == gid).values(status="won"))
`, url, id, String(score)], { cwd: path.resolve(process.env.BACKEND_DIR ?? "../back") });
}

// The newest link of this kind ("confirm-email" | "reset-password") in an
// email the backend "sent": in test mode emails are printed in its log.
export async function mailLink(kind) {
  const log = path.resolve("e2e-backend.log");
  for (let i = 0; i < 50; i++) {
    const links = fs.readFileSync(log, "utf8").match(new RegExp(`http://\\S+/${kind}\\?code=[\\w%-]+`, "g"));
    if (links) return new URL(links.at(-1)).pathname + new URL(links.at(-1)).search;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`no ${kind} link in the backend's log`);
}
