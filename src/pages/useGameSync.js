import { useEffect, useRef, useState } from "react";
import { applyGameMessage } from "../lib/gameSync.js";

// The live game of a lobby: joins its room (again after every reconnect) and
// keeps the game up to date from "game_update" / "game_patch".
export default function useGameSync(socket, lobbyId) {
  const [game, setGame] = useState();
  const gameRef = useRef();
  const resyncing = useRef(false);

  useEffect(() => {
    if (!socket) return;
    gameRef.current = undefined;
    const join = () => socket.emit("join_game", { lobby_id: lobbyId });

    const handle = (type) => (msg) => {
      const { game: next, resync } = applyGameMessage(gameRef.current, type, msg, lobbyId);
      if (resync) {
        if (!resyncing.current) { resyncing.current = true; join(); }
        return;
      }
      if (type === "update") resyncing.current = false;
      if (next !== gameRef.current) { gameRef.current = next; setGame(next); }
    };
    const onUpdate = handle("update");
    const onPatch = handle("patch");

    join();                          // also after a page refresh
    socket.on("connect", join);      // ... and after a reconnect
    socket.on("game_update", onUpdate);
    socket.on("game_patch", onPatch);
    return () => {
      socket.emit("leave_game", { lobby_id: lobbyId });   // (the others see we left)
      socket.off("connect", join);
      socket.off("game_update", onUpdate);
      socket.off("game_patch", onPatch);
    };
  }, [socket, lobbyId]);

  return game;
}
