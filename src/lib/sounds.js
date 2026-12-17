// Game sound effects, made with Web Audio (no sound files). One sound per
// update - the most important of what just happened (see soundFor).

// [pattern on a new log line, sound], most important first
const RULES = [
  [/^GAME WON/, "won"],
  [/^GAME LOST/, "lost"],
  [/^EPIDEMIC/, "epidemic"],
  [/^OUTBREAK/, "outbreak"],
  [/discovers the cure|is ERADICATED/, "cure"],
  [/ is infected with /, "infect"],
  [/ treats | clears /, "treat"],
  [/builds a research station|^Government Grant/, "build"],
  [/ -> .*\(|^Airlift: /, "move"],
];

// The sound for these new log lines, or null.
export function soundFor(lines) {
  for (const [pattern, sound] of RULES) {
    if (lines.some((line) => pattern.test(line))) return sound;
  }
  return null;
}

// Each sound: notes [frequency Hz, start s, length s, wave, volume]
const SOUNDS = {
  move:     [[520, 0, 0.08, "triangle", 0.12], [700, 0.06, 0.1, "triangle", 0.1]],
  treat:    [[880, 0, 0.12, "sine", 0.15], [1100, 0.08, 0.14, "sine", 0.12]],
  build:    [[392, 0, 0.12, "square", 0.08], [523, 0.1, 0.18, "square", 0.08]],
  infect:   [[180, 0, 0.18, "sawtooth", 0.1], [150, 0.12, 0.22, "sawtooth", 0.08]],
  outbreak: [[220, 0, 0.18, "sawtooth", 0.16], [208, 0.2, 0.18, "sawtooth", 0.16], [196, 0.4, 0.3, "sawtooth", 0.16]],
  epidemic: [[110, 0, 0.6, "sawtooth", 0.2], [165, 0, 0.6, "square", 0.08], [98, 0.55, 0.7, "sawtooth", 0.2]],
  cure:     [[523, 0, 0.15, "sine", 0.18], [659, 0.12, 0.15, "sine", 0.18], [784, 0.24, 0.3, "sine", 0.18]],
  won:      [[523, 0, 0.18, "triangle", 0.2], [659, 0.15, 0.18, "triangle", 0.2], [784, 0.3, 0.18, "triangle", 0.2],
             [1047, 0.45, 0.5, "triangle", 0.2]],
  lost:     [[392, 0, 0.3, "sawtooth", 0.15], [330, 0.3, 0.3, "sawtooth", 0.15], [262, 0.6, 0.7, "sawtooth", 0.15]],
};

let audio = null;

export function playSound(name) {
  const notes = SOUNDS[name];
  if (!notes) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const now = audio.currentTime;
    for (const [freq, at, length, wave, volume] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + at);
      gain.gain.exponentialRampToValueAtTime(volume, now + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(now + at);
      osc.stop(now + at + length + 0.05);
    }
  } catch {
    // no audio: never mind
  }
}
