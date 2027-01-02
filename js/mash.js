// A MASH-UP: one Welter's body with another one's head, out of their own
// blocks (the game's StampedeMashRules.Data). Shaped like models.js's animals,
// so everything that draws one draws this.
const FIT = { least: 0.7, most: 1.5 }, made = new Map();
const headOf = (a) => a.parts.findIndex((p) => p[1] === "head");
const under = (a, n, root) => { for (let p = n; p >= 0; p = a.parts[p][2]) if (p === root) return true; return false; };
// How wide its trunk is: what there is of the body part.
const wide = (a) => { const [sx, sy, sz] = a.size; let lo = sx, hi = 0; for (let z = 0, i = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) { const c = a.blocks[i]; if (c && a.cells[c - 1][1] === 0) { if (x < lo) lo = x; if (x >= hi) hi = x + 1; } } return Math.max(hi - lo, 1); };

/** -> an animal, or null when the two cannot be joined. */
export const mash = (body, head) => {
  const id = `${body.id}+${head.id}`;
  if (made.has(id)) return made.get(id);
  const hb = headOf(body), hh = headOf(head), to = hb > 0 && body.parts[hb][3], from = hh > 0 && head.parts[hh][3];
  if (!to || !from) { made.set(id, null); return null; }
  const s = Math.min(FIT.most, Math.max(FIT.least, wide(body) / wide(head)));
  // (The middle of each from left to right is its own `mid`.)
  const off = [body.mid - (head.mid - from[0]) * s, to[1], to[2]], keep = [], own = [];
  const parts = [], mats = body.mats.concat(head.mats), cells = [], seen = new Map();
  // (A part may be listed before the one it hangs on: those first.)
  const deep = (a, n) => { let k = 0; for (let p = a.parts[n][2]; p >= 0; p = a.parts[p][2]) k++; return k; }, inOrder = (a) => a.parts.map((p, n) => [p, n, deep(a, n)]).sort((x, y) => x[2] - y[2] || x[1] - y[1]);
  inOrder(body).forEach(([p, n]) => { if (!under(body, n, hb)) { keep[n] = parts.length; parts.push([p[0], p[1], p[2] >= 0 && keep[p[2]] !== undefined ? keep[p[2]] : p[2] < 0 ? p[2] : 0, p[3], p[4]]); } });
  const put = (j) => j && [(j[0] - from[0]) * s + off[0], (j[1] - from[1]) * s + off[1], (j[2] - from[2]) * s + off[2]];
  inOrder(head).forEach(([p, n]) => { if (under(head, n, hh)) { own[n] = parts.length; parts.push([n === hh ? "head" : `mash_${p[0]}`, p[1], n === hh ? keep[body.parts[hb][2]] ?? 0 : own[p[2]] ?? 0, put(p[3]), p[4]]); } });
  const cell = (mat, part) => { const k = mat * 64 + part; let c = seen.get(k); if (!c) { if (cells.length >= 255) { c = cells.findIndex((q) => q[1] === part) + 1 || 1; } else c = cells.push([mat, part]); seen.set(k, c); } return c; };
  // The head's own box, in its blocks.
  const [hx, hy, hz] = head.size, lo = [hx, hy, hz], hi = [0, 0, 0], mine = head.cells.map(([, p]) => own[p] !== undefined);
  for (let z = 0, i = 0; z < hz; z++) for (let y = 0; y < hy; y++) for (let x = 0; x < hx; x++, i++) { const c = head.blocks[i]; if (c && mine[c - 1]) { const q = [x, y, z]; for (let k = 0; k < 3; k++) { if (q[k] < lo[k]) lo[k] = q[k]; if (q[k] >= hi[k]) hi[k] = q[k] + 1; } } }
  const at = (v, k) => (v + head.lo[k] - from[k]) * s + off[k], A = lo.map((v, k) => Math.floor(at(v, k))), B = hi.map((v, k) => Math.ceil(at(v, k)));
  const [bx, by, bz] = body.size, LO = A.map((v, k) => Math.min(v, body.lo[k])), HI = B.map((v, k) => Math.max(v, body.lo[k] + body.size[k])), size = HI.map((v, k) => v - LO[k]);
  if (size.some((v) => v > 250) || parts.reduce((n, q) => n + (q[1] === "leg" && q[4] ? 2 : 1), 0) > 26) { made.set(id, null); return null; }
  const blocks = new Uint8Array(size[0] * size[1] * size[2]), where = (x, y, z) => x - LO[0] + (y - LO[1]) * size[0] + (z - LO[2]) * size[0] * size[1];
  for (let z = 0, i = 0; z < bz; z++) for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++, i++) { const c = body.blocks[i]; if (!c) continue; const [mat, part] = body.cells[c - 1]; if (keep[part] !== undefined) blocks[where(x + body.lo[0], y + body.lo[1], z + body.lo[2])] = cell(mat, keep[part]); }
  for (let z = A[2]; z < B[2]; z++) for (let y = A[1]; y < B[1]; y++) for (let x = A[0]; x < B[0]; x++) {
    const q = [x, y, z].map((v, k) => Math.floor((v + 0.5 - off[k]) / s + from[k] - head.lo[k]));
    if (q[0] < 0 || q[1] < 0 || q[2] < 0 || q[0] >= hx || q[1] >= hy || q[2] >= hz) continue;
    const c = head.blocks[q[0] + q[1] * hx + q[2] * hx * hy];
    if (!c || !mine[c - 1]) continue;
    const [mat, part] = head.cells[c - 1];
    blocks[where(x, y, z)] = cell(mat + body.mats.length, own[part]);
  }
  const out = { id, key: id.toUpperCase(), size, lo: LO, mid: body.mid, gait: body.gait, two: body.two, shiny: body.shiny, green: body.green, mats, parts, cells, blocks };
  // (Phones: only the last ones made are kept.)
  if (made.size > 24) made.delete(made.keys().next().value);
  made.set(id, out);
  return out;
};
