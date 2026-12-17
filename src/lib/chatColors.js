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

// {id: 1..8} for the members, then the other ids.
export function chatColors(members, others = []) {
  const slot = {}, taken = new Set();
  const place = (id) => {
    if (!id || id in slot) return;
    let i = hash(id) % CHAT_COLORS;
    for (let k = 0; k < CHAT_COLORS && taken.has(i); k++) i = (i + 1) % CHAT_COLORS;
    slot[id] = i + 1;
    taken.add(i);
  };
  [...members].sort().forEach(place);
  others.forEach(place);
  return slot;
}

// The style that colours a name: style={chatStyle(slot)}.
export const chatStyle = (slot) => (slot ? { "--who": `var(--chat-${slot})` } : undefined);
