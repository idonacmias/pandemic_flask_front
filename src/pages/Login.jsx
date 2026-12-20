import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { safeNext } from "../lib/loginRedirect.js";
import { useUser } from "../context/UserContext";
import { useServerJson } from "../lib/useServerJson.js";
import "../styles/Login.css";
import { t, tError } from "../lib/i18n.js";

const MODES = [
  ["login", "Log in"],
  ["register", "Create account"],
  ["guest", "Play as guest"],
];
const PASSWORD_MIN = 8;
// What the server says when Google sends the player back without a login
// (only these: the address is anyone's to write, so other text isn't shown).
const GOOGLE_ERRORS = [
  "Google login isn't set up on this server", "The Google login took too long: try again",
  "Google login was cancelled", "Google login didn't work: try again",
  "That Google account is connected to another account", "This link has expired: ask for a new one",
  "This link doesn't work (any more)",
];

// Log in to an account, create one, or play as a guest (name only).
export default function Login() {
  const { user, login, loginAccount, register, forgotPassword, loginWithGoogle } = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));     // back to an invite link, etc.
  const googleError = params.get("google_error") === null ? null    // back from Google without a login
    : GOOGLE_ERRORS.find((e) => e === params.get("google_error")) ?? "Google login didn't work: try again";
  const google = useServerJson("/auth/google").data?.enabled;
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);          // forgot: the reset link is on its way
  const [error, setError] = useState(googleError ?? "");
  const [suggestion, setSuggestion] = useState(null);   // the name was taken: a free one like it
  const [loading, setLoading] = useState(false);

  // A returning player (valid session cookie) goes straight in (unless
  // connecting Google from the profile failed: they see why first).
  useEffect(() => {
    if (user && !googleError) navigate(next);
  }, [user, navigate, next, googleError]);

  const byEmail = mode === "login" || mode === "forgot";      // the first field takes an email too
  const switchTo = (m) => { setMode(m); setError(""); setSuggestion(null); setPassword(""); setRepeat(""); setSent(false); };

  // chosen: the name to use (the suggestion's button sends it before the field shows it)
  const handleSubmit = async (e, chosen = name) => {
    e.preventDefault();
    setSuggestion(null);
    const name = chosen;
    if (!name.trim()) return setError(t(byEmail ? "Please enter your name or email." : "Please enter a name."));
    if (mode === "forgot") {
      setLoading(true);
      try { await forgotPassword(name.trim()); setSent(true); } catch (err) { setError(err.message); }
      setLoading(false);
      return;
    }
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
      else await register(name.trim(), password, email.trim());
      navigate(next);
    } catch (err) {
      setError(err.message);
      setSuggestion(err.suggestion ?? null);
      setLoading(false);
    }
  };

  const subtitle = {
    login: "Log in with your name or email, and your password.",
    register: "Your name is yours alone, and your games follow you to any device.",
    guest: "Just a name: no password. You can create an account later and keep your games.",
    forgot: "Forgot your password? Give your name or email: if your account has a confirmed email, we send it a link to choose a new password.",
  }[mode];
  const submit = { login: "Log in →", register: "Create account →", guest: "Enter →", forgot: "Send the link →" }[mode];

  return (
    <div className="page login-page">
      <div className="card login-card">
        <div className="brand">
          <span className="brand-dot" />
          <h1>{t("Lobbies")}</h1>
        </div>
        <div className="login-tabs" role="tablist">
          {MODES.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id || (mode === "forgot" && id === "login")}
                    className={mode === id || (mode === "forgot" && id === "login") ? "active" : ""}
                    onClick={() => switchTo(id)}>
              {t(label)}
            </button>
          ))}
        </div>
        <p className="subtitle">{t(subtitle)}</p>
        <form onSubmit={handleSubmit}>
          <input
            className="input"
            placeholder={t(byEmail ? "Your name or email…" : "Your name…")}
            aria-label={t(byEmail ? "Name or email" : "Name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={byEmail ? 254 : 32}
            autoComplete={mode === "guest" ? "nickname" : "username"}
            autoFocus
          />
          {(mode === "login" || mode === "register") && (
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
          {mode === "register" && (
            <input
              className="input" type="email"
              placeholder={t("Email (optional)…")}
              aria-label={t("Email (optional)")}
              title={t("Only to reset a forgotten password. We send a link to confirm it.")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              autoComplete="email"
            />
          )}
          {error && <p className="err" role="alert">{tError(error)}</p>}
          {suggestion && (
            <button type="button" className="login-link" disabled={loading}
                    onClick={(e) => { setName(suggestion); handleSubmit(e, suggestion); }}>
              {t("Use {name}", { name: suggestion })}
            </button>
          )}
          {sent && (
            <p className="login-ok" role="status">
              {t("If an account has this name or email, a link is on its way. Check your inbox (and the spam folder): the link works for an hour.")}
            </p>
          )}
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? t("Connecting…") : t(submit)}
          </button>
          {mode === "login" && (
            <button type="button" className="login-link" onClick={() => switchTo("forgot")}>{t("Forgot your password?")}</button>
          )}
          {mode === "forgot" && (
            <button type="button" className="login-link" onClick={() => switchTo("login")}>{t("← Back to log in")}</button>
          )}
        </form>
        {google && mode !== "forgot" && (
          <>
            <div className="login-or"><span>{t("or")}</span></div>
            <button type="button" className="btn google-btn" onClick={() => loginWithGoogle(next)}>
              <GoogleMark />{t("Continue with Google")}
            </button>
          </>
        )}
        {user && googleError && (
          <button type="button" className="login-link" onClick={() => navigate(next)}>{t("Back to the game →")}</button>
        )}
      </div>
    </div>
  );
}

// Google's "G", as its sign-in buttons show it.
export function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
