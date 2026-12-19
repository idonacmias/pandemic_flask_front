import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { SERVER_URL } from "../context/SocketContext";
import { useUser } from "../context/UserContext";
import { loginPath } from "../lib/loginRedirect.js";
import { t, tError } from "../lib/i18n.js";

// An invite link: /join/<room id>. Logs the visitor in first (the login page
// sends them back here), then into the room - or to its game once it has
// started (to watch it, if they aren't one of its players).
export default function Join() {
  const { id } = useParams();
  const { user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (!user) { navigate(loginPath(location.pathname), { replace: true }); return; }
    fetch(`${SERVER_URL}/lobby/${id}`, { credentials: "include" })
      .then(async (r) => ({ ok: r.ok, data: await r.json() }))
      .then(({ ok, data }) => {
        if (!ok) return setProblem(tError(data.error ?? "This room no longer exists"));
        if (data.banned) return setProblem(t("The host removed you from this room."));
        if (data.closed) return setProblem(tError("Only the players can see this game"));
        navigate(data.started ? `/game/${id}` : `/room/${id}`, { replace: true });
      })
      .catch(() => setProblem(t("Could not reach the server")));
  }, [user, id, navigate, location.pathname]);

  return (
    <div className="page">
      <div className="empty">
        {problem ? <>
          <p>{problem}</p>
          <p><Link to="/lobbies">{t("See the open rooms →")}</Link></p>
        </> : t("Joining…")}
      </div>
    </div>
  );
}
