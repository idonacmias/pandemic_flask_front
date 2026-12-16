import { applyPatch } from "./patch.js";

// The server sends the whole game once ("game_update", with a version) and
// after that only what changed ("game_patch" {lobby_id, base, version,
// changes}). A patch applies only to the version it was made from: if we
// hold another one (a message was missed), ask for the whole game again.

// -> { game, resync }: the new game, and whether to ask for the whole game.
export function applyGameMessage(game, type, msg, lobbyId) {
  if (msg?.lobby_id !== lobbyId) return { game, resync: false };
  if (type === "update") return { game: msg, resync: false };
  if (!game || game.version !== msg.base) return { game, resync: true };
  return { game: { ...applyPatch(game, msg.changes), version: msg.version }, resync: false };
}
