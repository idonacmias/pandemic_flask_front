import { useEffect, useState } from "react";

// Who has the game open, from the server's "presence" messages:
// { online: [player ids], spectators: [names], open_seats: [player ids],
//   rematch: room id | null }. null until the first message.
export default function usePresence(socket, lobbyId) {
  const [presence, setPresence] = useState(null);
  useEffect(() => {
    if (!socket) return;
    const onPresence = (p) => { if (p.lobby_id === lobbyId) setPresence(p); };
    socket.on("presence", onPresence);
    return () => socket.off("presence", onPresence);
  }, [socket, lobbyId]);
  return presence;
}
