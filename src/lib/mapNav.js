// Arrow keys on the map: from one city to the nearest city in that direction.
// points: {name: {x, y}} (y grows downwards). Returns a name, or null.

const DIRECTIONS = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

export function nearestInDirection(points, from, key) {
  const dir = DIRECTIONS[key];
  const start = points[from];
  if (!dir || !start) return null;
  let best = null;
  let bestScore = Infinity;
  for (const [name, p] of Object.entries(points)) {
    if (name === from) continue;
    const dx = p.x - start.x;
    const dy = p.y - start.y;
    const along = dx * dir[0] + dy * dir[1];        // how far in the wanted direction
    const across = Math.abs(dx * dir[1] - dy * dir[0]);
    if (along <= 0 || across > along * 2) continue;  // behind, or too far to the side
    const score = along + across * 2;                // prefer cities straight ahead
    if (score < bestScore) { bestScore = score; best = name; }
  }
  return best;
}

export const isArrowKey = (key) => key in DIRECTIONS;
