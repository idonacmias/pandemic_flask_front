import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { StageProvider } from "../context/StageContext.jsx";
import { SERVER_URL } from "../context/SocketContext.jsx";
import { useUser } from "../context/UserContext";
import { applyPatch } from "../lib/patch.js";
import { EVENT_NAMES, newLines, stepTitle, turnStarts, jumpTurn, markers } from "../lib/replaySteps.js";
import Board from "./Board.jsx";
import "../styles/Game.css";
import PanelToggle from "./PanelToggle.jsx";
import GameSummary from "./GameSummary.jsx";
import "../styles/ActionPanel.css";
import "../styles/Replay.css";
import { t, tn, tLog, tError } from "../lib/i18n.js";

const SPEEDS = [0.5, 1, 2, 4, 8];   // steps per second

export default function Replay() {
  return (
    <StageProvider>
      <ReplayView />
    </StageProvider>
  );
}

function ReplayView() {
  // /replay/:id for the game's players, /shared/:token for anyone with a share link
  const { id, token } = useParams();
  const { user } = useUser();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);        // 0 = the setup, i = after step i
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [showDecks, setShowDecks] = useState(false);
  const listRef = useRef(null);
  const [panelOpen, setPanelOpen] = useState(false);   // small screens: the panel is a drawer

  useEffect(() => { if (!user && !token) navigate("/"); }, [user, token, navigate]);

  useEffect(() => {
    fetch(token ? `${SERVER_URL}/shared/${token}` : `${SERVER_URL}/replay/${id}`, { credentials: "include" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({ error: "The server is not answering: try again in a minute" }));
        if (!r.ok) throw new Error(body.error || `error ${r.status}`);
        setData(body);
      })
      .catch((e) => setError(e.message));
  }, [id, token]);

  // Share link (finished games, players only)
  const [shareError, setShareError] = useState("");
  const [copied, setCopied] = useState(false);
  const setSharing = async (on) => {
    setShareError("");
    try {
      const r = await fetch(`${SERVER_URL}/replay/${id}/share`, { method: on ? "POST" : "DELETE", credentials: "include" });
      const body = await r.json().catch(() => ({ error: "The server is not answering: try again in a minute" }));
      if (!r.ok) throw new Error(body.error || `error ${r.status}`);
      setData((d) => ({ ...d, share_token: body.share_token }));
    } catch (e) {
      setShareError(e.message);
    }
  };
  const shareUrl = data?.share_token ? `${window.location.origin}/shared/${data.share_token}` : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { setShareError(t("Couldn't copy: select the link and copy it")); }
  };

  // Every state of the game, built once from the start + the changes.
  const states = useMemo(() => {
    if (!data) return [];
    const out = [data.start];
    for (const step of data.steps) out.push(applyPatch(out[out.length - 1], step.changes));
    return out;
  }, [data]);

  const last = states.length - 1;
  const state = states[index];
  const starts = useMemo(() => turnStarts(states), [states]);
  const goTurn = useCallback((dir) => { setPlaying(false); setIndex((i) => jumpTurn(starts, i, dir, last)); }, [starts, last]);

  // Autoplay
  useEffect(() => {
    if (!playing) return;
    if (index >= last) { setPlaying(false); return; }
    const timer = setTimeout(() => setIndex((i) => Math.min(i + 1, last)), 1000 / speed);
    return () => clearTimeout(timer);
  }, [playing, index, last, speed]);

  // Keyboard: ← → step, space play/pause, Home/End
  useEffect(() => {
    const onKey = (e) => {
      if (["INPUT", "SELECT"].includes(e.target.tagName) && e.key !== " ") return;
      if (e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft") || e.key === "PageDown" || e.key === "PageUp") {
        e.preventDefault();
        goTurn(e.key === "ArrowRight" || e.key === "PageDown" ? 1 : -1);
      }
      else if (e.key === "ArrowRight") { setPlaying(false); setIndex((i) => Math.min(i + 1, last)); }
      else if (e.key === "ArrowLeft") { setPlaying(false); setIndex((i) => Math.max(i - 1, 0)); }
      else if (e.key === "Home") { setPlaying(false); setIndex(0); }
      else if (e.key === "End") { setPlaying(false); setIndex(last); }
      else if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
      else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, goTurn]);

  // Keep the current step visible in the list
  useEffect(() => {
    listRef.current?.querySelector(".current")?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const steps = data?.steps ?? [];
  const stepLines = useMemo(
    () => states.map((s, i) => newLines(states[i - 1], s)),
    [states]
  );
  const marks = useMemo(() => markers(stepLines), [stepLines]);

  if (error) {
    return (
      <div className="replay-message">
        <p>{t("Could not load the replay: {error}", { error: tError(error) })}</p>
        <button className="btn ghost" onClick={() => navigate(token ? "/" : "/lobbies")}>{token ? t("Open Pandemic") : t("Back to lobbies")}</button>
      </div>
    );
  }
  if (!state) return <div className="replay-message"><p>{t("Loading the replay…")}</p></div>;

  const step = index > 0 ? steps[index - 1] : null;
  const current = state.players[state.current_player];
  const play = () => { if (index >= last) setIndex(0); setPlaying(!playing); };

  return (
    <div className={`game-layout${panelOpen ? " panel-open" : ""}`}>
      <PanelToggle open={panelOpen} setOpen={setPanelOpen} label={t("Replay")} />
      <div className="action-panel replay-panel" id="side-panel">
        <div className="ap-section">
          <div className="ap-turn"><b>{t("Replay")}</b> · {data.name}</div>
          <div className="ap-muted">
            {t(data.status === "playing" ? "Game in progress" : data.status === "won" ? "Won" : "Lost")}
            {data.result ? ` — ${tLog(data.result)}` : ""}
          </div>
          {data.decks_revealed ? (
            <label className="replay-reveal">
              <input type="checkbox" checked={showDecks} onChange={(e) => setShowDecks(e.target.checked)} />
              {t("Show the draw piles (click a pile on the map to see its order)")}
            </label>
          ) : null}
          <div className="ap-muted replay-secret">
            {data.decks_revealed ? "" : t("The draw piles stay hidden until the game is over.")}
            {data.undone > 0 && " " + t(data.undone > 1 ? "{n} undone moves are left out." : "1 undone move is left out.", { n: data.undone })}
          </div>
        </div>

        <div className="ap-section replay-controls">
          <div className="replay-buttons">
            <button className="ap-btn" onClick={() => { setPlaying(false); setIndex(0); }} title={t("Start (Home)")}>⏮</button>
            <button className="ap-btn" onClick={() => goTurn(-1)} title={t("Previous turn (Shift+←)")} aria-label={t("Previous turn")}>⏪</button>
            <button className="ap-btn" onClick={() => { setPlaying(false); setIndex(Math.max(index - 1, 0)); }} title={t("Back (←)")}>◀</button>
            <button className="ap-btn primary" onClick={play} title={t("Play / pause (space)")}>{playing ? "❚❚" : "▶"}</button>
            <button className="ap-btn" onClick={() => { setPlaying(false); setIndex(Math.min(index + 1, last)); }} title={t("Forward (→)")}>▶</button>
            <button className="ap-btn" onClick={() => goTurn(1)} title={t("Next turn (Shift+→)")} aria-label={t("Next turn")}>⏩</button>
            <button className="ap-btn" onClick={() => { setPlaying(false); setIndex(last); }} title={t("End (End)")}>⏭</button>
          </div>
          <div className="replay-track">
            <div className="replay-marks">
              {marks.map((m) => (
                <button key={`${m.index}-${m.kind}`} className={`replay-mark ${m.kind}`}
                        style={{ left: `${last ? (m.index / last) * 100 : 0}%` }}
                        title={`${t("Step")} ${m.index}: ${tLog(m.text)}`} aria-label={`${t("Step")} ${m.index}: ${tLog(m.text)}`}
                        onClick={() => { setPlaying(false); setIndex(m.index); }} />
              ))}
            </div>
            <input type="range" min={0} max={last} value={index} aria-label={t("Step")}
                   onChange={(e) => { setPlaying(false); setIndex(Number(e.target.value)); }} />
          </div>
          <div className="replay-legend" aria-hidden="true">
            <span><i className="replay-mark epidemic" /> {t("epidemic")}</span>
            <span><i className="replay-mark outbreak" /> {t("outbreak")}</span>
            <span><i className="replay-mark cure" /> {t("cure")}</span>
          </div>
          <div className="replay-meta">
            <span>{t("Step {i} / {n} · turn {turn}", { i: index, n: last, turn: state.turn_number })}</span>
            <label>
              {t("Speed")}{" "}
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="ap-section">
          <div className="ap-title">
            {t("Turn {n}", { n: state.turn_number })} · {current?.name} ({tn(current?.role)})
          </div>
          <div className="replay-now">
            {step ? <><b>{step.player}</b> — {t(EVENT_NAMES[step.event] ?? step.event)}</> : <b>{t(EVENT_NAMES[data.start_event] ?? "Start")}</b>}
          </div>
          <ul className="ap-log replay-lines">
            {stepLines[index].map((line, i) => <li key={i}>{tLog(line)}</li>)}
          </ul>
          <div className="ap-stats">
            <span>{t("Outbreaks {n}/8", { n: state.outbreaks })}</span>
            <span>{t("Rate {n}", { n: state.infection_rate_value })}</span>
            <span>{t("Deck {n}", { n: state.player_cards_count })}</span>
          </div>
        </div>

        <div className="ap-section">
          <div className="ap-title">{t("Hands")}</div>
          {state.players.map((p) => (
            <div key={p.id} className="replay-hand">
              <b>{p.name}</b> <span className="ap-muted">{tn(p.role)} · {tn(p.city)}</span>
              <div className="ap-muted">{p.hand.map((c) => tn(c.name)).join(", ") || t("no cards")}</div>
            </div>
          ))}
        </div>

        <div className="ap-section replay-steps-section">
          <div className="ap-title">{t("All steps")}</div>
          <ol className="replay-steps" ref={listRef}>
            <li className={index === 0 ? "current" : ""}>
              <button type="button" aria-current={index === 0 ? "step" : undefined}
                      onClick={() => { setPlaying(false); setIndex(0); }}>
                <span className="replay-n">0</span> {t(EVENT_NAMES[data.start_event] ?? "Start")}
              </button>
            </li>
            {steps.map((s, i) => (
              <li key={s.seq} className={`${index === i + 1 ? "current" : ""} ${s.event === "undo" ? "undo" : ""}`}>
                <button type="button" aria-current={index === i + 1 ? "step" : undefined}
                        onClick={() => { setPlaying(false); setIndex(i + 1); }}>
                  <span className="replay-n">{i + 1}</span>
                  <span className="replay-step-text">{stepTitle(s, stepLines[i + 1])}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {data.stats && (
          <details className="ap-section replay-summary">
            <summary className="ap-title">{t("Game summary")}</summary>
            <GameSummary stats={data.stats} />
          </details>
        )}

        {!data.shared && data.status !== "playing" && (
          <div className="ap-section">
            <div className="ap-title">{t("Share this replay")}</div>
            {shareUrl ? (
              <>
                <input className="replay-share-url" readOnly value={shareUrl} onFocus={(e) => e.target.select()}
                       aria-label={t("Share link")} />
                <div className="ap-row">
                  <button className="ap-btn primary" onClick={copy}>{copied ? t("Copied ✓") : t("Copy link")}</button>
                  <button className="ap-btn ghost" onClick={() => setSharing(false)}>{t("Stop sharing")}</button>
                </div>
                <div className="ap-muted">{t("Anyone with the link can watch, without logging in, until a year after the game ended (then the replay is deleted; the statistics stay).")}</div>
              </>
            ) : (
              <button className="ap-btn" onClick={() => setSharing(true)}>{t("Make a read-only link")}</button>
            )}
            {shareError && <div className="ap-warning">{tError(shareError)}</div>}
          </div>
        )}

        <div className="ap-section">
          {data.shared && token && <button className="ap-btn" onClick={() => navigate("/")}>{t("Open Pandemic")}</button>}
          {data.shared && !token && <button className="ap-btn" onClick={() => navigate(-1)}>{t("← Back")}</button>}
          {!data.shared && (
            <button className="ap-btn" onClick={() => navigate(data.status === "playing" ? `/game/${id}` : "/lobbies")}>
                {data.status === "playing" ? t("← Back to the game") : t("← Back to lobbies")}
              </button>
          )}
        </div>
      </div>

      <Board state={state} revealDecks={showDecks} />
    </div>
  );
}
