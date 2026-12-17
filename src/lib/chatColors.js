// A colour for each person in a chat, from their account id (unique on the
// server), so names that look alike are told apart. The room's members are
// placed first, in id order, each in their own slot of the palette (when a
// slot is taken the next free one is used): no two members share a colour,
// and the same people get the same colours in the waiting room and the game.
// Others (spectators) come after them. The colours are CSS variables
// --chat-1 .. --chat-8 in styles/themes.css, readable on each theme.
export const CHAT_COLORS = 8;

function hash(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

// The palette slots no pawn colour looks like (red, yellow, blue, violet):
// for spectators in the game chat, where the players have their pawn's colour.
export const NOT_PAWN_COLORS = [1, 3, 6, 7];

// {id: slot} for the members, then the other ids; slots: which of 1..8 to use.
export function chatColors(members, others = [], slots = null) {
  const palette = slots ?? Array.from({ length: CHAT_COLORS }, (_, i) => i + 1);
  const slot = {}, taken = new Set();
  const place = (id) => {
    if (!id || id in slot) return;
    let i = hash(id) % palette.length;
    for (let k = 0; k < palette.length && taken.has(i); k++) i = (i + 1) % palette.length;
    slot[id] = palette[i];
    taken.add(i);
  };
  [...members].sort().forEach(place);
  others.forEach(place);
  return slot;
}

// The style that colours a name: style={chatStyle(slot)}.
export const chatStyle = (slot) => (slot ? { "--who": `var(--chat-${slot})` } : undefined);
