import { useEffect } from "react";
import { useSocket } from "./SocketContext";
import { useUser } from "./UserContext";

export function AuthSync() {
  const socket = useSocket();
  const { user } = useUser();

  useEffect(() => {
    if (!socket || !user) return;
    socket.emit("login", { name: user.name, id: user.id });
  }, [socket, user]);

  return null; // renders nothing
}