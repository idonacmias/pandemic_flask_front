import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useUser } from "../context/UserContext";
import { t, tError } from "../lib/i18n.js";
import "../styles/Login.css";

// The two links sent by email (back/lib/account_mail.py):
//   /confirm-email?code=…    the address becomes the account's
//   /reset-password?code=…   choose a new password (then you are logged in)

function Card({ title, children }) {
  return (
    <div className="page login-page">
      <div className="card login-card">
        <div className="brand"><span className="brand-dot" /><h1>{title}</h1></div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmEmail() {
  const { confirmEmail, user } = useUser();
  const [params] = useSearchParams();
  const [result, setResult] = useState(null);       // { email } | { error }
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;                      // once: the link works once
    asked.current = true;
    confirmEmail(params.get("code") || "")
      .then((data) => setResult({ email: data.email }))
      .catch((err) => setResult({ error: err.message }));
  }, [confirmEmail, params]);

  return (
    <Card title={t("Email")}>
      {!result && <p className="subtitle">{t("Confirming…")}</p>}
      {result?.email && <p className="login-ok" role="status">
        {t("{email} is confirmed: a forgotten password can be reset through it.", { email: result.email })}</p>}
      {result?.error && <p className="err" role="alert">{tError(result.error)}</p>}
      <Link className="btn primary" to={user ? "/profile" : "/"}>{t(user ? "To your profile →" : "To the game →")}</Link>
    </Card>
  );
}

export function ResetPassword() {
  const { resetPassword } = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError(t("Password: at least {n} characters", { n: 8 }));
    if (password !== repeat) return setError(t("The passwords are not the same."));
    setBusy(true);
    try {
      await resetPassword(params.get("code") || "", password);
      navigate("/lobbies");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Card title={t("New password")}>
      <p className="subtitle">{t("Choose a new password. Every device logged in to your account is logged out.")}</p>
      <form onSubmit={submit}>
        <input className="input" type="password" placeholder={t("New password…")} aria-label={t("New password")}
               value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password"
               maxLength={200} autoFocus />
        <input className="input" type="password" placeholder={t("Password again…")} aria-label={t("Password again")}
               value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" maxLength={200} />
        {error && <p className="err" role="alert">{tError(error)}</p>}
        <button className="btn primary" type="submit" disabled={busy}>{t("Save the new password →")}</button>
        <Link className="login-link" to="/">{t("← Back to log in")}</Link>
      </form>
    </Card>
  );
}
