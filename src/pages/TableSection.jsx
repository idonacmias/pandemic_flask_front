import { t, tn } from "../lib/i18n.js";
// Who is at the table, at the top of the side panel: players who are away
// (another player can play for them, or offer their seat to someone
// watching), open seats for watchers, and who is watching.
export default function TableSection({ state, presence, userId, coverFor, setCoverFor, send }) {
  if (!presence) return null;
  const isPlayer = state.players.some((p) => p.id === userId);
  const playing = state.status === "playing";
  const away = state.players.filter((p) => p.id !== userId && !presence.online.includes(p.id));
  const seatOpen = (id) => presence.open_seats.includes(id);
  const covered = state.players.find((p) => p.id === coverFor);
  const waitingOn = state.phase === "discard" ? state.pending_discard : state.players[state.current_player]?.id;
  const openSeats = state.players.filter((p) => seatOpen(p.id));

  const rows = [];
  if (covered) {
    rows.push(
      <div key="cover" className="ap-cover" role="status">
        {t("You are playing for")} <b>{covered.name}</b>
        <button className="ap-btn small" onClick={() => setCoverFor(null)}>{t("Back to my seat")}</button>
      </div>
    );
  }
  if (isPlayer && playing) {
    for (const p of away) {
      rows.push(
        <div key={p.id} className="ap-away">
          <span className="ap-away-dot" aria-hidden="true" />
          <span className="ap-grow"><b>{p.name}</b> {t(p.id === waitingOn ? "is away — the game waits for them" : "is away")}</span>
          <div className="ap-away-buttons">
            {coverFor !== p.id && (
              <button className="ap-btn small" onClick={() => setCoverFor(p.id)}
                      title={t("Play {name}'s turns until they come back", { name: p.name })}>{t("Play for {name}", { name: p.name })}</button>
            )}
            <button className="ap-btn small" onClick={() => send(seatOpen(p.id) ? "close_seat" : "open_seat", { player_id: p.id })}
                    title={t("Someone watching can take over their pawn, role and cards")}>
              {seatOpen(p.id) ? t("Withdraw seat offer") : t("Offer their seat")}
            </button>
          </div>
        </div>
      );
    }
  }
  if (!isPlayer && playing) {
    for (const p of openSeats) {
      rows.push(
        <div key={p.id} className="ap-away">
          <span className="ap-grow">{t("{name}'s seat ({role}) is free", { name: p.name, role: tn(p.role) })}</span>
          <button className="ap-btn small primary" onClick={() => send("take_seat", { player_id: p.id })}>{t("Take this seat")}</button>
        </div>
      );
    }
  }
  if (presence.spectators.length) {
    rows.push(<div key="watch" className="ap-muted">{t("Watching: {names}", { names: presence.spectators.join(", ") })}</div>);
  }
  if (!rows.length) return null;
  return <div className="ap-section ap-table">{rows}</div>;
}
