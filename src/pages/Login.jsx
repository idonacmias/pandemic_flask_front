import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { safeNext } from "../lib/loginRedirect.js";
import { useUser } from "../context/UserContext";
import "../styles/Login.css";
import { t, tError } from "../lib/i18n.js";

const MODES = [
  ["login", "Log in"],
  ["register", "Create account"],
  ["guest", "Play as guest"],
];
const PASSWORD_MIN = 8;

// Log in to an account, create one, or play as a guest (name only).
export default function Login() {
  const { user, login, loginAccount, register } = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));     // back to an invite link, etc.
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // A returning player (valid session cookie) goes straight in.
  useEffect(() => {
    if (user) navigate(next);
  }, [user, navigate, next]);

  const switchTo = (m) => { setMode(m); setError(""); setPassword(""); setRepeat(""); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("Please enter a name."));
    if (mode !== "guest" && !password) return setError(t("Please enter a password."));
    if (mode === "register" && password.length < PASSWORD_MIN) {
      return setError(t("Password: at least {n} characters", { n: PASSWORD_MIN }));
    }
    if (mode === "register" && password !== repeat) return setError(t("The passwords are not the same."));
    setError("");
    setLoading(true);
    try {
      if (mode === "guest") await login(name.trim());
      else if (mode === "login") await loginAccount(name.trim(), password);
      else await register(name.trim(), password);
      navigate(next);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const subtitle = {
    login: "Log in with your name and password.",
    register: "Your name is yours alone, and your games follow you to any device.",
    guest: "Just a name: no password. You can create an account later and keep your games.",
  }[mode];
  const submit = { login: "Log in →", register: "Create account →", guest: "Enter →" }[mode];

  return (
    <div className="page login-page">
      <div className="card login-card">
        <div className="brand">
          <span className="brand-dot" />
          <h1>{t("Lobbies")}</h1>
        </div>
        <div className="login-tabs" role="tablist">
          {MODES.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id}
                    className={mode === id ? "active" : ""} onClick={() => switchTo(id)}>
              {t(label)}
            </button>
          ))}
        </div>
        <p className="subtitle">{t(subtitle)}</p>
        <form onSubmit={handleSubmit}>
          <input
            className="input"
            placeholder={t("Your name…")}
            aria-label={t("Name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            autoComplete={mode === "guest" ? "nickname" : "username"}
            autoFocus
          />
          {mode !== "guest" && (
            <input
              className="input" type="password"
              placeholder={t("Password…")}
              aria-label={t("Password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={200}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
            />
          )}
          {mode === "register" && (
            <input
              className="input" type="password"
              placeholder={t("Password again…")}
              aria-label={t("Password again")}
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              maxLength={200}
              autoComplete="new-password"
            />
          )}
          {error && <p className="err" role="alert">{tError(error)}</p>}
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? t("Connecting…") : t(submit)}
          </button>
        </form>
      </div>
    </div>
  );
}
