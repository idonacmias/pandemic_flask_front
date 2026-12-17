import { createContext, useContext } from "react";
import { io } from "socket.io-client";

// Set VITE_SERVER_URL (at build time) to run against another backend.
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

const SocketContext = createContext(null);

// Create socket ONCE outside the component, at module level.
// withCredentials: the session cookie goes with the handshake, and the server
// logs the socket in from it.
const socket = io(SERVER_URL, { transports: ["websocket"], withCredentials: true });

// The cookie is read at the handshake, so after logging in / out over HTTP the
// socket reconnects to pick up the new cookie.
export function reconnectSocket() {
  socket.disconnect();
  socket.connect();
}

export function SocketProvider({ children }) {
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
