import { expect } from "@playwright/test";

// A player in their own browser (own cookies), logged in, on the lobbies page.
export async function player(browser, name) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/");
  await page.getByPlaceholder("Your name…").fill(name);
  await page.getByRole("button", { name: "Enter →" }).click();
  await expect(page).toHaveURL(/\/lobbies$/);
  return page;
}

// Create a room from the lobbies page; returns its id (the creator is in it).
export async function createRoom(page, name, { private: isPrivate = false } = {}) {
  await page.getByRole("button", { name: "+ New Room" }).click();
  await page.getByPlaceholder("Room name…").fill(name);
  if (isPrivate) await page.getByLabel("private (invite link only)").check();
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
