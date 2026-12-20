import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { SERVER_URL, connectSocket, reconnectSocket } from "./SocketContext";

const UserContext = createContext(null);

// Who is logged in comes from the server's session cookie (GET /me), so a
// returning player is restored automatically - with the list of their games.
export function UserProvider({ children }) {
  const [user, setUser] = useState(null);     // { id, name, account, email, games: [...] }
  const [loading, setLoading] = useState(true);
  const [welcome, setWelcome] = useState(null);  // { name, email }: a new account (pages/Welcome.jsx)
  const closeWelcome = useCallback(() => setWelcome(null), []);

  const refresh = useCallback(() =>
    fetch(`${SERVER_URL}/me`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { setUser(data); if (data) connectSocket(); })
      .catch(() => setUser(null))
      .finally(() => setLoading(false)), []);

  useEffect(() => { refresh(); }, [refresh]);

  // POST to the server; throws the server's message on an error.
  const post = async (path, body) => {
    const r = await fetch(`${SERVER_URL}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    // (not JSON: a proxy's error page, e.g. while the server wakes up)
    const data = await r.json().catch(() => ({ error: "The server is not answering: try again in a minute" }));
    if (!r.ok || data.error) {
      const error = new Error(data.error ?? "Login failed");
      error.suggestion = data.suggestion;      // a taken name: a free one like it (Bob2)
      throw error;
    }
    return data;
  };

  // A new login: the socket reconnects (its handshake carries the cookie).
  const loggedIn = async (data) => {
    reconnectSocket();
    await refresh();
    return data;
  };

  const lang = () => document.documentElement.lang || "en";       // the emails come in this language
  const login = async (name) => loggedIn(await post("/login", { name }));                 // as a guest
  const loginAccount = async (name, password) => loggedIn(await post("/login", { name, password }));
  const register = async (name, password, email = "") => {
    const data = await loggedIn(await post("/register", { name, password, email, lang: lang() }));
    setWelcome({ name: data.name ?? name, email });
    return data;
  };
  const changePassword = (old, next) => post("/account/password", { old, new: next });
  // Email: a confirmation link to a new address; "forgot my password"; the links.
  const setEmail = (email, password) => post("/account/email", { email, password, lang: lang() });
  const forgotPassword = (name) => post("/password/forgot", { name, lang: lang() });
  const confirmEmail = async (code) => { const data = await post("/account/email/confirm", { code }); await refresh(); return data; };
  const resetPassword = async (code, password) => loggedIn(await post("/password/reset", { code, password }));
  // "Continue with Google": the whole page goes to Google and comes back to
  // `next`. link: a code from connectGoogle (the profile's "Connect Google").
  const loginWithGoogle = (next, link = "") => {
    window.location.assign(`${SERVER_URL}/auth/google/start?next=${encodeURIComponent(next)}&lang=${lang()}`
      + `&link=${encodeURIComponent(link)}`);
  };
  const connectGoogle = async (password) => loginWithGoogle("/profile", (await post("/account/google", { password })).code);

  const logout = async () => {
    await fetch(`${SERVER_URL}/logout`, { method: "POST", credentials: "include" }).catch(() => {});
    // A fresh start on the login page: nothing of this player is left behind,
    // and whoever logs in next isn't sent back to this page (a game, say).
    window.location.assign("/");
  };

  // Wait for /me before rendering, so pages don't bounce to the login screen.
  if (loading) return <div className="page"><div className="empty">Loading…</div></div>;

  return (
    <UserContext.Provider value={{ user, setUser, refresh, login, loginAccount, register, changePassword,
                                  setEmail, forgotPassword, confirmEmail, resetPassword, loginWithGoogle, connectGoogle, logout,
                                  welcome, closeWelcome }}>
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);
