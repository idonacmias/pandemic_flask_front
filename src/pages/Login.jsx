import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import "../styles/Login.css";

export default function Login() {
  const { user, login } = useUser();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // A returning player (valid session cookie) goes straight in.
  useEffect(() => {
    if (user) navigate("/lobbies");
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter a name.");
    setError("");
    setLoading(true);
    try {
      await login(name.trim());
      navigate("/lobbies");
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
          <h1>Lobbies</h1>
        </div>
        <p className="subtitle">Enter your name to join the network.</p>
        <form onSubmit={handleSubmit}>
          <input
            className="input"
            placeholder="Your name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            autoFocus
          />
          {error && <p className="err">{error}</p>}
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? "Connecting…" : "Enter →"}
          </button>
        </form>
      </div>
    </div>
  );
}
