// Text for the replay page: what each step is called and which log lines it added.
import { t, tLog } from "./i18n.js";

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
  arrange_forecast: "Arrange the Forecast cards",
  undo: "Undo",
};

// One line for the list of steps: the step's first log line, which names the
// player itself; otherwise "<player>: <event>".
export function stepTitle(step, lines) {
  const name = t(EVENT_NAMES[step.event] ?? step.event);
  const first = lines[0];
  if (!first) return `${step.player}: ${name}`;
  return first.includes(step.player) ? tLog(first) : `${step.player}: ${tLog(first)}`;
}

// The log lines a step added, oldest first (the log is newest first and
// capped). A step puts k new lines on top: the smallest k after which the
// rest of the log is the previous log (as much of it as the cap left), so a
// new line that repeats the previous newest one still counts as new.
// An undo rewinds the log to before the undone action and adds one line, so
// nothing matches: then only the newest line is new.
export function newLines(prev, cur) {
  if (!prev) return cur.log.slice().reverse();
  if (!prev.log.length) return cur.log.slice().reverse();
  for (let k = 0; k < cur.log.length; k++) {
    const overlap = Math.min(prev.log.length, cur.log.length - k);
    let same = true;
    for (let j = 0; j < overlap && same; j++) same = cur.log[k + j] === prev.log[j];
    if (same) return cur.log.slice(0, k).reverse();
  }
  return cur.log.slice(0, 1);
}

// Where each turn starts: the indexes of `states` whose turn number differs
// from the state before (0, the setup, included).
export function turnStarts(states) {
  return states.map((s, i) => i).filter((i) => i === 0 || states[i].turn_number !== states[i - 1].turn_number);
}

// The index to jump to from `index`: the next turn's start (dir 1), or this
// turn's start - or the previous turn's when already there (dir -1).
export function jumpTurn(starts, index, dir, last) {
  if (dir > 0) return starts.find((i) => i > index) ?? last;
  return [...starts].reverse().find((i) => i < index) ?? 0;
}

// What to mark on the slider: [{index, kind, text}] for epidemics, outbreaks
// and cures, from the lines each step added (stepLines[i] = lines of step i).
const MARKS = [[/^EPIDEMIC/, "epidemic"], [/^OUTBREAK/, "outbreak"], [/discovers the cure/, "cure"]];
export function markers(stepLines) {
  const out = [];
  stepLines.forEach((lines, index) => {
    for (const [pattern, kind] of MARKS) {
      const line = lines.find((l) => pattern.test(l));
      if (line) out.push({ index, kind, text: line });
    }
  });
  return out;
}
