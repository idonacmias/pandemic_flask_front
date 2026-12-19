import { createContext, useContext } from "react";
import { io } from "socket.io-client";

// VITE_SERVER_URL (at build time) says where the backend is: an address
// ("http://localhost:5000", the default) or a path on this site's own
// address ("/api", in production: deploy/Caddyfile sends /api/* to it).
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";
const SAME_SITE = SERVER_URL.startsWith("/");

const SocketContext = createContext(null);

// Create socket ONCE outside the component, at module level.
// withCredentials: the session cookie goes with the handshake, and the server
// logs the socket in from it. Without a login the server accepts no connection,
// so UserContext connects once it knows who is playing.
const options = { transports: ["websocket"], withCredentials: true, autoConnect: false };
const socket = SAME_SITE ? io({ ...options, path: `${SERVER_URL}/socket.io` }) : io(SERVER_URL, options);

// While waiting for a place in a full server, each try says so: after a restart
// those who were in go first (the server's lib/capacity.py).
export function sayWaiting(waiting) {
  socket.io.opts.query = waiting ? { waiting: 1 } : {};
}

// The cookie is read at the handshake, so after logging in / out over HTTP the
// socket reconnects to pick up the new cookie.
export function reconnectSocket() {
  socket.disconnect();
  socket.connect();
}

// (not while it is connecting: a second connect() then would log in twice on one line)
export const connectSocket = () => { if (!socket.active) socket.connect(); };

export function SocketProvider({ children }) {
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
