import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { SERVER_URL, reconnectSocket } from "./SocketContext";

const UserContext = createContext(null);

// Who is logged in comes from the server's session cookie (GET /me), so a
// returning player is restored automatically - with the list of their games.
export function UserProvider({ children }) {
  const [user, setUser] = useState(null);     // { id, name, games: [...] }
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() =>
    fetch(`${SERVER_URL}/me`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false)), []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (name) => {
    const r = await fetch(`${SERVER_URL}/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error ?? "Login failed");
    reconnectSocket();            // new handshake with the new cookie
    await refresh();
    return data;
  };

  const logout = async () => {
    await fetch(`${SERVER_URL}/logout`, { method: "POST", credentials: "include" }).catch(() => {});
    setUser(null);
    reconnectSocket();
  };

  // Wait for /me before rendering, so pages don't bounce to the login screen.
  if (loading) return <div className="page"><div className="empty">Loading…</div></div>;

  return (
    <UserContext.Provider value={{ user, setUser, refresh, login, logout }}>
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);
