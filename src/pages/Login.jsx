import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import "../styles/Login.css";
import { v4 as uuidv4 } from 'uuid';

export default function Login() {
  const socket = useSocket();
  const { setUser } = useUser();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  useEffect(() => {
    if (!socket) return;
    const onLoggedIn = (data) => {
      setUser(data);
      navigate("/lobbies");
    };
    const onError = (data) => {
      setError(data.msg);
      setLoading(false);
    };
    socket.on("logged_in", onLoggedIn);
    socket.on("error", onError);
    return () => {
      socket.off("logged_in", onLoggedIn);
      socket.off("error", onError);
    };
  }, [socket, setUser, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter a name.");
    setError("");
    setLoading(true);
    const id = uuidv4();
    socket.emit("login", { name: name.trim(), id });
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
