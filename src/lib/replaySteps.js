// Text for the replay page: what each step is called and which log lines it added.

export const EVENT_NAMES = {
  start_game: "Game set up",
  move_player: "Move",
  build_research_station: "Build station",
  treat_disease: "Treat",
  share_knowledge: "Share knowledge",
  discover_cure: "Discover cure",
  answer_request: "Answer request",
  take_event: "Store event",
  pass_turn: "End actions, draw",
  continue_drawing: "Continue drawing",
  infect_cities: "Infect cities",
  discard_card: "Discard",
  play_event: "Event card",
  undo: "Undo",
};

// One line for the list of steps: the step's first log line, which names the
// player itself; otherwise "<player>: <event>".
export function stepTitle(step, lines) {
  const name = EVENT_NAMES[step.event] ?? step.event;
  const first = lines[0];
  if (!first) return `${step.player}: ${name}`;
  return first.includes(step.player) ? first : `${step.player}: ${first}`;
}

// The log lines a step added, oldest first (the log is newest first and capped).
// An undo rewinds the log to before the undone action and adds one line, so
// the previous newest line is gone: then only the newest line is new.
export function newLines(prev, cur) {
  if (!prev) return cur.log.slice().reverse();
  const at = prev.log.length ? cur.log.indexOf(prev.log[0]) : cur.log.length;
  return (at < 0 ? cur.log.slice(0, 1) : cur.log.slice(0, at)).slice().reverse();
}
