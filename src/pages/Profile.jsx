import { useEffect, useState } from "react";
import { loginPath } from "../lib/loginRedirect.js";
import { Link, useNavigate, useParams } from "react-router";
import { useServerJson } from "../lib/useServerJson.js";
import { useUser } from "../context/UserContext";
import { GoogleMark } from "./Login.jsx";
import { formatDuration } from "./GameSummary.jsx";
import { Team, difficultyName, formatDate } from "./HighScores.jsx";
import { t, tn, tError } from "../lib/i18n.js";
import "../styles/Scores.css";

const TOTALS = [
  ["cubes_removed", "Cubes removed"], ["cures", "Cures discovered"], ["cards_shared", "Cards shared"],
  ["stations_built", "Stations built"], ["events_played", "Events played"], ["actions", "Actions"],
];

// Your account: a guest turns their profile into an account (same name or
// another, games kept); an account changes its password, or adds one if it
// logs in with Google only; Google can be connected.
function Account({ me }) {
  const { register, changePassword, refresh, loginWithGoogle, connectGoogle } = useUser();
  const google = useServerJson("/auth/google").data?.enabled;
  const adding = me.account && !me.password;           // (logs in with Google only)
  const [name, setName] = useState(me.name);
  const [old, setOld] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [note, setNote] = useState({ text: "", error: false });
  const [busy, setBusy] = useState(false);
  const [connecting, setConnecting] = useState(false);     // "Connect Google": asks for the password first
  const [googlePassword, setGooglePassword] = useState("");
  const [googleNote, setGoogleNote] = useState("");

  const connect = async (e) => {
    e.preventDefault();
    setGoogleNote("");
    try { await connectGoogle(googlePassword); } catch (err) { setGoogleNote(tError(err.message)); }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setNote({ text: t("Password: at least {n} characters", { n: 8 }), error: true });
    if (password !== repeat) return setNote({ text: t("The passwords are not the same."), error: true });
    setBusy(true);
    try {
      if (me.account) {
        await changePassword(old, password);
        setNote({ text: t(adding ? "Password added: you can log in with your name too." : "Password changed. Your other devices were logged out."), error: false });
        if (adding) await refresh();
      } else {
        await register(name.trim(), password);
        setNote({ text: t("Your account is ready: log in with it on any device."), error: false });
      }
      setOld(""); setPassword(""); setRepeat("");
    } catch (err) {
      setNote({ text: tError(err.message), error: true, again: err.message === AGAIN });
    }
    setBusy(false);
  };

  return (
    <section className="scores-account">
      <h2>{t("Account")}</h2>
      <p className="scores-muted">
        {adding ? t("You log in with Google. Add a password to log in with your name too.")
          : me.account ? t("Your name is yours alone: log in with your password on any device.")
          : t("You are playing as a guest. Create an account to keep this name and play from any device: your games and statistics stay.")}
      </p>
      <form onSubmit={submit}>
        {!me.account && (
          <input className="input" aria-label={t("Name")} value={name} maxLength={32} autoComplete="username"
                 onChange={(e) => setName(e.target.value)} />
        )}
        {me.account && !adding && (
          <input className="input" type="password" placeholder={t("Current password…")} aria-label={t("Current password")}
                 value={old} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" />
        )}
        <input className="input" type="password" placeholder={t(me.account ? "New password…" : "Password…")}
               aria-label={t(me.account ? "New password" : "Password")} value={password}
               onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" maxLength={200} />
        <input className="input" type="password" placeholder={t("Password again…")} aria-label={t("Password again")}
               value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" maxLength={200} />
        <button className="btn primary" type="submit" disabled={busy}>
          {t(adding ? "Add a password" : me.account ? "Change password" : "Create account")}
        </button>
        {note.text && <p className={note.error ? "err" : "scores-ok"} role={note.error ? "alert" : "status"}>{note.text}</p>}
        {note.again && <AgainWithGoogle />}
      </form>
      {me.google && <p className="scores-muted">{t("Google is connected: you can log in with it.")}</p>}
      {google && !me.google && (
        <>
          <p className="scores-muted">
            {t(me.account ? "Or log in with Google too: connect your Google account."
              : "Or use your Google account: you become an account named after it, and your games and statistics stay.")}
          </p>
          {me.account && connecting ? (
            <form onSubmit={connect}>
              <input className="input" type="password" placeholder={t("Current password…")} aria-label={t("Password to connect Google")}
                     value={googlePassword} onChange={(e) => setGooglePassword(e.target.value)} autoComplete="current-password" required autoFocus />
              <button type="submit" className="btn google-btn"><GoogleMark />{t("Connect Google")}</button>
              {googleNote && <p className="err" role="alert">{googleNote}</p>}
            </form>
          ) : (
            <button type="button" className="btn google-btn"
                    onClick={() => (me.account ? setConnecting(true) : loginWithGoogle("/profile"))}>
              <GoogleMark />{t(me.account ? "Connect Google" : "Continue with Google")}
            </button>
          )}
        </>
      )}
    </section>
  );
}

// An account without a password changes its password or email only just
// after logging in with Google (the server says so otherwise): this does it.
const AGAIN = "For safety, log in with Google again first";
function AgainWithGoogle() {
  const { loginWithGoogle } = useUser();
  return (
    <button type="button" className="btn google-btn" onClick={() => loginWithGoogle("/profile")}>
      <GoogleMark />{t("Log in with Google again")}
    </button>
  );
}

// Your email (accounts): where a forgotten password's reset link goes.
// A new address counts once confirmed (the link sent to it).
function EmailBox({ user }) {
  const { setEmail } = useUser();
  const [email, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState({ text: "", error: false });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { sent_to } = await setEmail(email.trim(), user.password ? password : "");
      setNote({ text: t("We sent a link to {email}: open it to confirm the address (check the spam folder too).", { email: sent_to }), error: false });
      setAddress(""); setPassword("");
    } catch (err) {
      setNote({ text: tError(err.message), error: true, again: err.message === AGAIN });
    }
    setBusy(false);
  };

  return (
    <section className="scores-account">
      <h2>{t("Email")}</h2>
      <p className="scores-muted">
        {user.email ? t("Your email: {email}. A forgotten password can be reset through it.", { email: user.email })
          : t("No email yet: add one, so you can reset your password if you forget it.")}
      </p>
      <form onSubmit={submit}>
        <input className="input" type="email" placeholder={t(user.email ? "A new email…" : "Your email…")}
               aria-label={t("Email")} value={email} onChange={(e) => setAddress(e.target.value)}
               autoComplete="email" maxLength={254} required />
        {user.password && (
          <input className="input" type="password" placeholder={t("Current password…")} aria-label={t("Password for the email")}
                 value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        )}
        <button className="btn primary" type="submit" disabled={busy}>{t("Send a confirmation link")}</button>
        {note.text && <p className={note.error ? "err" : "scores-ok"} role={note.error ? "alert" : "status"}>{note.text}</p>}
        {note.again && <AgainWithGoogle />}
      </form>
    </section>
  );
}

// A player's record (the server's /player/<id>): /profile is your own.
export default function Profile() {
  const { id = "me" } = useParams();
  const { user } = useUser();
  const { data: p, error } = useServerJson(`/player/${id}`);
  const mine = p && user && p.id === user.id;
  const navigate = useNavigate();
  useEffect(() => {              // (also when the login ends while the page is open)
    if (id === "me" && !user) navigate(loginPath("/profile"));
  }, [id, user, navigate]);

  return (
    <div className="page scores-page">
      <div className="scores">
        <Link className="rules-back" to="/lobbies">{t("← Back")}</Link>
        {error && <p className="err">{tError(error)}</p>}
        {!p && !error && <p className="scores-muted">{t("Loading…")}</p>}
        {p && (
          <>
            <h1>{mine ? t("Your profile") : p.name}</h1>
            <p className="scores-muted">
              {mine && <>{p.name} · </>}{!(mine ? user.account : p.account) && <>{t("guest")} · </>}{t("playing since {date}", { date: formatDate(p.since) })}
              {p.playing > 0 && <> · {t(p.playing === 1 ? "1 game in progress" : "{n} games in progress", { n: p.playing })}</>}
            </p>

            <div className="summary-tiles">
              <div className="summary-tile"><b>{p.played}</b><span>{t("Games finished")}</span></div>
              <div className="summary-tile"><b>{p.won}</b><span>{t("Won")}</span></div>
              <div className="summary-tile"><b>{p.lost}</b><span>{t("Lost")}</span></div>
              <div className="summary-tile">
                <b>{p.played ? `${Math.round((100 * p.won) / p.played)}%` : "—"}</b><span>{t("Win rate")}</span>
              </div>
              <div className="summary-tile"><b>{p.best?.score ?? "—"}</b><span>{t("Best score")}</span></div>
              <div className="summary-tile">
                <b className="scores-small">{p.roles[0] ? tn(p.roles[0][0]) : "—"}</b><span>{t("Favourite role")}</span>
              </div>
            </div>

            {p.played > 0 && (
              <div className="scores-two">
                <section>
                  <h2>{t("By difficulty")}</h2>
                  <ul className="scores-list">
                    {[4, 5, 6].filter((d) => p.by_difficulty[d]).map((d) => (
                      <li key={d}>{difficultyName(d)}: {t("{won} of {played} won",
                        { won: p.by_difficulty[d].won, played: p.by_difficulty[d].played })}</li>
                    ))}
                  </ul>
                  <h2>{t("Roles")}</h2>
                  <ul className="scores-list">
                    {p.roles.map(([role, n]) => <li key={role}>{tn(role)}: {n}</li>)}
                  </ul>
                </section>
                <section>
                  <h2>{t("In all games")}</h2>
                  <ul className="scores-list">
                    {TOTALS.map(([key, label]) => <li key={key}>{t(label)}: <b>{p.totals[key]}</b></li>)}
                  </ul>
                </section>
              </div>
            )}

            {mine && <Account me={{ ...p, account: user.account, password: user.password, google: user.google }} />}
            {mine && user.account && <EmailBox user={user} />}

            <h2>{t("Latest games")}</h2>
            {p.games.length === 0 && <p className="scores-muted">{t("No finished games yet.")}</p>}
            {p.games.length > 0 && (
              <table className="scores-table">
                <thead>
                  <tr>
                    <th>{t("Date")}</th><th>{t("Result")}</th><th>{t("Score")}</th><th>{t("Role")}</th>
                    <th>{t("Team")}</th><th>{t("Room")}</th><th>{t("Difficulty")}</th><th>{t("Turns")}</th>
                    <th>{t("Time")}</th><th />
                  </tr>
                </thead>
                <tbody>
                  {p.games.map((g, i) => (
                    <tr key={g.lobby_id ?? i}>
                      <td>{formatDate(g.finished_at)}</td>
                      <td className={g.status === "won" ? "scores-won" : "scores-lost"}>{t(g.status === "won" ? "won" : "lost")}</td>
                      <td className="scores-score">{g.score ?? "—"}</td>
                      <td>{g.role ? tn(g.role) : "—"}</td>
                      <td><Team team={g.team} /></td>
                      <td>{g.name ?? <span className="scores-muted">{t("private room")}</span>}
                        {g.unlimited_undo && <span className="scores-badge">{t("unlimited undo")}</span>}</td>
                      <td>{difficultyName(g.difficulty)}</td>
                      <td>{g.turns}</td>
                      <td>{formatDuration(g.duration_seconds)}</td>
                      <td>{g.replay && <Link to={`/replay/${g.lobby_id}`}>{t("Replay")}</Link>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </div>
  );
}
