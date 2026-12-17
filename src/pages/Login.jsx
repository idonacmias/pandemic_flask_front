import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { safeNext } from "../lib/loginRedirect.js";
import { useUser } from "../context/UserContext";
import "../styles/Login.css";
import { t, tError } from "../lib/i18n.js";

export default function Login() {
  const { user, login } = useUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));     // back to an invite link, etc.
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // A returning player (valid session cookie) goes straight in.
  useEffect(() => {
    if (user) navigate(next);
  }, [user, navigate, next]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("Please enter a name."));
    setError("");
    setLoading(true);
    try {
      await login(name.trim());
      navigate(next);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="page login-page">
      <div className="card login-card">
        <div className="brand">
          <span className="brand-dot" />
          <h1>{t("Lobbies")}</h1>
        </div>
        <p className="subtitle">{t("Enter your name to join the network.")}</p>
        <form onSubmit={handleSubmit}>
          <input
            className="input"
            placeholder={t("Your name…")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            autoFocus
          />
          {error && <p className="err">{tError(error)}</p>}
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? t("Connecting…") : t("Enter →")}
          </button>
        </form>
      </div>
    </div>
  );
}
