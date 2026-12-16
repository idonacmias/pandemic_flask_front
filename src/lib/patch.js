// The patch format of back/lib/event_store.py, applied in the browser:
//   {op: "set",    path: [...], value}
//   {op: "del",    path: [...]}
//   {op: "splice", path: [...], at, del, ins: [...]}      (lists)
// Returns a new document; `doc` is not changed.

// Everything here is JSON (it came from the server as JSON): a JSON copy is a
// full deep copy, and works in every browser (structuredClone doesn't yet).
const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

export function applyPatch(doc, ops) {
  let out = clone(doc);
  for (const op of ops) {
    const path = op.path;
    if (path.length === 0) {
      if (op.op !== "set") throw new Error(`bad root operation ${op.op}`);
      out = clone(op.value);
      continue;
    }
    if (op.op === "splice") {
      get(out, path).splice(op.at, op.del, ...clone(op.ins));
      continue;
    }
    const parent = get(out, path.slice(0, -1));
    const key = path[path.length - 1];
    if (op.op === "set") parent[key] = clone(op.value);
    else if (op.op === "del") {
      if (Array.isArray(parent)) parent.splice(key, 1);
      else delete parent[key];
    } else throw new Error(`unknown patch operation ${op.op}`);
  }
  return out;
}

const get = (doc, path) => path.reduce((d, key) => d[key], doc);
