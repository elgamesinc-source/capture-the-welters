// The Welter mixer: the body of a Welter nobody has built. It takes one Welter's
// body, another's head and another's tail, joins them, and colors the lot for the
// zone and for what its line's first sentence says. The same two always give the same
// body, so an idea that was posted looks as it did when it was made.
// What it makes is shaped like models.js's animals, so gl.js and motion.js take it.
import { LENDS } from "./mixer-data.js";
import { LOOKS, PALETTES, PART, TINTS, likeOf, lineOf, ours, plain as words } from "./mixer-words.js";
export { ours };
import { read } from "./reader.js";

const MAIN = 0, SECOND = 1, THIRD = 2, BELLY = 3, WHITE = 4, ACCENT = 5, FOOT = 6, SKIN = 7, DARK = 8, EYE = 9;
const [TWO, HORNS, TUSKS, WINGS, MANE, TAIL] = [1, 2, 4, 8, 16, 32];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const light = (c) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shaded = (c, by) => (by < 0 ? mix(c, [10, 8, 30], 0.24 * -by) : mix(c, [255, 255, 250], 0.26 * by));
/** Numbers that come out the same for the same words. */
const sum = (text) => {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return h;
};
// Welters posted while commas and capitals still counted keep the look they had.
const KEPT = { "772764878": -841644324, "1411335773": 2095666772, "-1445879478": -1312215481, "-1571219124": 1786119954 };
const dice = (text) => {
  let h = sum(text); h = KEPT[h] ?? h;
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const noise = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the plan
/** Which Welters to take from, worked out from the words alone: { zones } are the packs it needs. */
export const planOf = (zone, text, name = "") => {
  const line = lineOf(text); text = words(text); if (name) name = words(name) || "welter";
  const own = name && !line ? read(name, text) : null, said = line ? [line.first, line.size, line.animal, line.look] : [], first = line ? line.first : text, chance = dice(own ? `${name}/${text}` : `${zone}/${first}`);
  // (Somewhere new: the area its words sound like, or any.)
  if (zone < 0) zone = own && own.land >= 0 ? own.land : Math.floor(chance() * PALETTES.length);
  const pick = (list) => list[Math.floor(chance() * list.length)];
  const like = own ? { kinds: own.kinds.length ? own.kinds : own.bodies, two: own.two, body: own.kinds.length > 0 && !own.bodies.length } : likeOf(said[2]) || {}, look = own ? { ...own.look } : { ...like.look, ...LOOKS[said[3]] }, part = LOOKS[said[3]] ? null : PART.exec(said[3] || "");
  // What it has: horns, wings and the like, each in its own color.
  const parts = own ? own.parts.map((p) => ({ word: p.word, tint: p.tint || (["wings", "tail", "mane", "hooves", "shell"].includes(p.word) ? null : { color: "#f4ecd8" }) })) : part ? [{ word: part[2], tint: TINTS[part[1]] || { color: "#f0e8d0" } }] : [];
  const has = (w) => parts.some((p) => p.word === w), word = part && part[2];
  const all = LENDS.flatMap((row, z) => row.map(([kind, w, h, has], n) => ({ z, n, kind, w, h, has })));
  const near = (list, least = 2) => { const own = list.filter((a) => a.z === zone); return own.length >= least ? own : list; };
  const LOW = new Set(["crab", "turtle", "spider", "octopus", "scorpion", "centipede", "beetle", "ray", "seal", "lobster", "hedgehog", "stegosaurus"]);
  const here = all.filter((a) => a.z === zone), plain = here.filter((a) => !LOW.has(a.kind));
  const backed = look.back || look.body, bodies = own ? own.bodies : (look.body || (word === "shell" ? "turtle beetle" : "")).split(" ").filter(Boolean);
  const kin = all.filter((a) => (like.kinds || []).includes(a.kind)), sort = (to, list) => list.map((a) => ({ a, far: Math.abs(Math.log(a.w / to.w)) + Math.abs(Math.log(a.h / to.h)) + chance() * 0.45 })).sort((p, q) => p.far - q.far).map((p) => p.a);
  const birds = all.filter((a) => ["hawk", "rooster", "owl", "heron", "parrot"].includes(a.kind));
  let tries;
  if (bodies.length || (like.body && kin.length)) {
    if (word === "beak" && !own) kin.splice(0, kin.length, ...near(kin, 1).slice(0, 3));
    // Its body says what it is.
    const from = bodies.length ? near(all.filter((a) => bodies.includes(a.kind))) : near(kin), body = pick(from);
    const heads = bodies.length && kin.length && !like.body ? near(kin, 1) : kin.filter((a) => a !== body && a.z === body.z).concat(here);
    tries = sort(body, (word === "beak" ? near(birds) : heads).filter((a) => a !== body)).slice(0, 7).map((head) => ({ body, head }));
    tries.push(...sort(body, here.filter((a) => a !== body)).slice(0, 4).map((head) => ({ body, head })));
    if (own) {
      // Somebody's own animal: a head of that animal on a body of that animal, or of the two they named.
      const list = bodies.length ? kin.length ? kin : from : kin;
      tries = sort(body, list.filter((a) => a !== body)).slice(0, 9).map((head) => ({ body, head }));
      if (!bodies.length || !kin.length) tries.push({ body, head: body });
      else tries.push(...from.filter((a) => a !== body).slice(0, 5).flatMap((b) => sort(b, list).slice(0, 3).map((head) => ({ body: b, head }))));
      // (Nothing to put that head on: a body from its zone.)
      const spare = list[0] || from[0]; tries.push(...sort(spare, plain.filter((a) => a !== spare)).slice(0, 5).map((b) => ({ body: b, head: spare })), { body: spare, head: spare });
    }
  } else {
    const head = pick(near(word === "beak" && !/bird|eagle|hawk|owl|raven|parrot|penguin|duck|heron|pelican|seagull|rooster|phoenix|griffin|pterodactyl/.test(said[2] || "") ? birds : kin.length ? kin : plain)), legs = (a) => (backed ? !(a.has & TWO) : !like.two === !(a.has & TWO));
    const fit = plain.filter((a) => a !== head && legs(a)), rest = plain.filter((a) => a !== head && !legs(a));
    tries = [...sort(head, fit).slice(0, 7), ...sort(head, rest).slice(0, 3)].map((body) => ({ body, head }));
  }
  const lend = (bit) => { const list = all.filter((a) => a.has & bit), own = list.filter((a) => a.z === zone), from = own.length ? own : list.filter((a, n) => a.z === list[Math.floor(chance() * list.length)].z), at = Math.floor(chance() * from.length); return [0, 1, 2].map((n) => from[(at + n) % from.length]).filter((a, n, l) => a && l.indexOf(a) === n); };
  const plan = {
    zone, tries, look, parts, seed: Math.floor(chance() * 1e6), kind: said[2] || "", size: said[1] || "", body: !!like.body,
    tail: pick(here.filter((a) => a.has & TAIL)) || null, colors: pick(PALETTES[zone]), turn: (chance() - 0.5) * 0.05,
    wings: like.wings || look.wings || has("wings") ? lend(WINGS) : null, horns: has("horns") ? lend(HORNS) : null, tusks: has("tusks") ? lend(TUSKS) : null, mane: has("mane") || look.mane ? lend(MANE) : null,
    id: own ? `mix-${zone}-${name}/${text}` : `mix-${zone}-${first}`, scale: own ? own.size : 1, least: own ? 500 : 1,
  };
  plan.zones = [...new Set([zone, ...tries.flatMap((t) => [t.body.z, t.head.z]), ...[plan.tail, ...(plan.wings || []), ...(plan.horns || []), ...(plan.tusks || []), ...(plan.mane || [])].filter(Boolean).map((a) => a.z)])];
  return plan;
};

// ------------------------------------------------- blocks, taken and put down
// Everything is measured from the middle of an animal: x is 0 between its two
// halves, so the left of a thing is the right of it with x turned to -1 - x.
const pieceOf = (a, wanted) => {
  const [sx, sy, sz] = a.size, [lx, ly, lz] = a.lo, take = a.parts.map((p, n) => wanted(p, n)), out = [];
  for (let z = 0, i = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) {
    const c = a.blocks[i];
    if (c && take[a.cells[c - 1][1]]) out.push(x + lx - a.mid, y + ly, z + lz, a.cells[c - 1][0], a.cells[c - 1][1]);
  }
  return out;
};
const boxOf = (cells) => {
  const lo = [999, 999, 999], hi = [-999, -999, -999];
  for (let i = 0; i < cells.length; i += 5) for (let k = 0; k < 3; k++) { if (cells[i + k] < lo[k]) lo[k] = cells[i + k]; if (cells[i + k] >= hi[k]) hi[k] = cells[i + k] + 1; }
  return { lo, hi, size: hi.map((h, k) => h - lo[k]) };
};
const jointOf = (a, n) => { const j = a.parts[n][3]; return j && [j[0] - a.mid, j[1], j[2]]; };
const under = (a, n, root) => { for (let p = n; p >= 0; p = a.parts[p][2]) if (p === root) return true; return false; };

class Clay {
  constructor(box) {
    this.lo = [box.lo[0] - 46, box.lo[1] - 2, box.lo[2] - 40]; this.hi = [-this.lo[0], box.hi[1] + 46, box.hi[2] + 48];
    this.s = this.hi.map((h, k) => h - this.lo[k]); this.up = this.s[0]; this.on = this.s[0] * this.s[1];
    this.v = new Uint16Array(this.on * this.s[2]);
    this.mats = []; this.parts = []; this.kinds = [null]; this.seen = new Map();
  }
  at(x, y, z) { x -= this.lo[0]; y -= this.lo[1]; z -= this.lo[2]; return x < 0 || y < 0 || z < 0 || x >= this.s[0] || y >= this.s[1] || z >= this.s[2] ? -1 : x + y * this.up + z * this.on; }
  get(x, y, z) { const i = this.at(x, y, z); return i < 0 ? 0 : this.v[i]; }
  mat(color, role = WHITE, shade = 0, lit = 0) { const k = `${color}/${role}/${shade}/${lit ? 1 : 0}`; let n = this.seen.get(k); if (n === undefined) { n = this.mats.push([...color, role, shade, lit ? 1 : 0]) - 1; this.seen.set(k, n); } return n; }
  kind(mat, part) { const k = mat * 64 + part; let n = this.seen.get(k); if (n === undefined) { n = this.kinds.push([mat, part]) - 1; this.seen.set(k, n); } return n; }
  part(name, kind, parent, joint, knee = null) { return this.parts.push([name, kind, parent, joint, knee]) - 1; }
  partAt(i) { const c = this.v[i]; return c ? this.kinds[c][1] : -1; }
  /** Every block that touches the air: f(index, x, y, z, [mat, part]). */
  skin(f) {
    const { v, s, up, on, lo, kinds } = this, todo = [];
    for (let z = 1; z < s[2] - 1; z++) for (let y = 1; y < s[1] - 1; y++) { let i = y * up + z * on + 1; for (let x = 1; x < s[0] - 1; x++, i++) if (v[i] && !(v[i - 1] && v[i + 1] && v[i - up] && v[i + up] && v[i - on] && v[i + on])) todo.push(i, x + lo[0], y + lo[1], z + lo[2]); }
    for (let k = 0; k < todo.length; k += 4) f(todo[k], todo[k + 1], todo[k + 2], todo[k + 3], kinds[v[todo[k]]]);
  }
  box(part, mat, x0, x1, y0, y1, z0, z1, over) { const c = this.kind(mat, part); for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = this.at(x, y, z); if (i >= 0 && (over || !this.v[i])) this.v[i] = c; } }
}

// How a loose piece sits at a shift: how much of it is inside what is there already.
const sits = (clay, cells, dx, dy, dz, inPart, every = 1) => {
  let inside = 0, other = 0, n = 0;
  for (let i = 0; i < cells.length; i += 5 * every) { n++; const at = clay.at(cells[i] + dx, cells[i + 1] + dy, cells[i + 2] + dz), c = at < 0 ? 0 : clay.v[at]; if (c) { if (clay.kinds[c][1] === inPart) inside++; else other++; } }
  return [inside / n, other / n, inside * every];
};

// -------------------------------------------------------------- the making
/** `packs`: a Map of zone number to that zone's animals in order. -> an animal, or null if nothing fitted. */
export const build = (plan, packs) => {
  const get = (one) => packs.get(one.z)[one.n];
  let best = null;
  for (const t of plan.tries) {
    const body = get(t.body), head = get(t.head), fit = trunkOf(body) >= plan.least || body === head ? seat(body, head, plan.look.back) : null;
    if (fit && (!best || fit.bad < best.bad)) best = { ...fit, body, head };
    if (best && best.bad < 1) break;
  }
  return best && finish(plan, best, get);
};

// How many blocks its body itself has: a shark is nearly all head.
const trunkOf = (a) => { if (a.trunk === undefined) { a.trunk = 0; for (const c of a.blocks) if (c && a.cells[c - 1][1] === 0) a.trunk++; } return a.trunk; };
const headOf = (a) => a.parts.findIndex((p) => p[1] === "head");
const bodyCells = (a) => { const h = headOf(a), loose = new Set(["tail", "soft", "horn", "wing", "head", "ear"]); return pieceOf(a, (p, n) => !under(a, n, h) && !loose.has(p[1])); };
// Tries a head on a body: where its own neck goes, then a little to each side of that.
const seat = (body, head, back) => {
  const jb = jointOf(body, headOf(body)), jh = jointOf(head, headOf(head)), n = headOf(head);
  if (!jb || !jh) return null;
  const base = bodyCells(body), clay = new Clay(boxOf(base)), cells = pieceOf(head, (p, k) => under(head, k, n)), own = [], eyes = [];
  for (let i = 0; i < base.length; i += 5) clay.v[clay.at(base[i], base[i + 1], base[i + 2])] = clay.kind(0, base[i + 4] === 0 ? 0 : 1);
  for (let i = 0; i < cells.length; i += 5) { if (cells[i + 4] === n) own.push(...cells.slice(i, i + 5)); if (head.mats[cells[i + 3]][3] === EYE) eyes.push(...cells.slice(i, i + 5)); }
  const at = [0, Math.round(jb[1] - jh[1]), Math.round(jb[2] - jh[2])];
  let best = null;
  for (let r = 0; r <= 9; r++) for (let dz = -r; dz <= r; dz++) for (const dy of r === Math.abs(dz) ? [0, 1, -1, 2, -2, 3, 4].filter((d) => Math.abs(d) <= r + 1) : []) {
    const [inside, other, count] = sits(clay, own, 0, at[1] + dy, at[2] + dz, 0, 3);
    if (count < 24) continue;
    const blind = eyes.length ? sits(clay, eyes, 0, at[1] + dy, at[2] + dz + 1, 0) : [0, 0];
    const bad = Math.max(0, inside - 0.16) * 9 + Math.max(0, 0.03 - inside) * 12 + other * 7 + (blind[0] + blind[1]) * 12 + r * 0.05 + Math.abs(dy) * 0.03;
    if (!best || bad < best.bad) best = { bad, shift: [0, at[1] + dy, at[2] + dz], cells, own };
  }
  // A thing on its back wants a back that its head does not cover.
  if (best && back) { const f = boxOf(own), t = boxOf(base.filter((_, i) => base[i - (i % 5) + 4] === 0)), clear = f.lo[2] + best.shift[2] - t.lo[2]; best.bad += Math.max(0, 20 - clear) * 0.25 + Math.max(0, 9 - t.size[0]) * 0.2; }
  return best;
};

const finish = (plan, { body, head, shift, cells: headCells, own: headOwn }, get) => {
  const chance = dice(plan.id + "!"), { look, parts: wears } = plan, has = (w) => wears.find((p) => p.word === w), toneOf = (w) => { const t = has(w)?.tint; return t ? { rgb: rgb(t.color), lit: t.lit } : null; }, base = bodyCells(body), clay = new Clay(boxOf(base)), hb = headOf(body), hh = headOf(head);
  // Its colors: what each job is painted, dark, middle and light.
  const [main, second, belly, bright] = (look.pal || plan.colors).map(rgb), third = Math.abs(light(second) - light(bright)) > 0.16 ? mix(second, bright, 0.5) : mix(second, [255, 255, 255], 0.45);
  const jobs = { [MAIN]: main, [SECOND]: second, [THIRD]: third, [BELLY]: belly, [ACCENT]: bright, [FOOT]: light(main) > 0.35 ? mix(main, [30, 20, 40], 0.66) : mix(main, [255, 240, 220], 0.45) };
  const dyed = (a, m, tone) => {
    const [r, g, b, role, shade, lit] = a.mats[m];
    if (tone) return clay.mat(shaded(tone.rgb, shade), WHITE, shade, tone.lit || (lit && !tone.dull));
    if (role === EYE && look.eyes) return clay.mat(rgb(look.eyes), EYE, 0, !look.dull);
    if (role === EYE && lit) return clay.mat(light(bright) > 0.3 ? bright : [255, 226, 60], EYE, 0, 1);
    if (role === SKIN) return clay.mat(mix([r, g, b], mix(main, [255, 170, 170], 0.6), 0.55), SKIN, shade, lit);
    if (jobs[role]) return clay.mat(shaded(jobs[role], shade), role, shade, lit);
    return clay.mat([r, g, b], role, shade, lit);
  };
  const put = (a, cells, d, names, tone, over) => {
    const mats = a.mats.map(() => -1);
    for (let i = 0; i < cells.length; i += 5) {
      const at = clay.at(cells[i] + d[0], cells[i + 1] + d[1], cells[i + 2] + d[2]);
      if (at < 0 || (clay.v[at] && !over)) continue;
      const m = cells[i + 3];
      if (mats[m] < 0) mats[m] = dyed(a, m, tone);
      clay.v[at] = clay.kind(mats[m], names[cells[i + 4]]);
    }
  };
  // The body and its legs (and arms).
  const ids = [];
  body.parts.forEach((p, n) => { if (n === 0 || (!under(body, n, hb) && !["tail", "soft", "horn", "wing", "ear"].includes(p[1]))) ids[n] = clay.part(p[0], n ? p[1] : "body", n ? ids[p[2]] ?? 0 : -1, jointOf(body, n), p[4]); });
  put(body, base, [0, 0, 0], ids);
  const trunk = boxOf(base.filter((_, i) => base[i - (i % 5) + 4] === 0)), floor = boxOf(base).lo[1];
  // The head, with its ears and horns.
  const hid = [];
  // (One part's own parts can be listed before it: THORNMANE's mane comes before its head.)
  const worn = (n) => { if (hid[n] !== undefined) return hid[n]; const p = head.parts[n], up = n === hh ? 0 : worn(p[2]), j = jointOf(head, n); return (hid[n] = clay.part(n === hh ? "head" : p[0], p[1], up, j && j.map((v, k) => v + shift[k]))); };
  head.parts.forEach((p, n) => { if (under(head, n, hh)) worn(n); });
  put(head, headCells, shift, hid);
  const H = hid[hh], face = boxOf(headOwn); face.lo = face.lo.map((v, k) => v + shift[k]); face.hi = face.hi.map((v, k) => v + shift[k]);
  // What the body wore itself: a mane, plates, a cloak. Only where there is room for it.
  const extras = (a, test, d, parentOf, tone, least = 0.5) => { let worn = 0; a.parts.forEach((p, n) => {
    if (!test(p, n)) return;
    const cells = pieceOf(a, (_, k) => k === n);
    if (!cells.length) return;
    const side = typeof d === "function" ? d(p, n, cells) : d;
    if (!side || 1 - sits(clay, cells, ...side, -1)[1] < least) return;
    const j = jointOf(a, n) || boxOf(cells).lo, names = []; names[n] = clay.part(p[0], p[1], parentOf(p), j.map((v, k) => v + side[k]));
    put(a, cells, side, names, tone);
    worn++;
  }); return worn; };
  const winged = body.parts.some((p) => /^wing_[rl]$/.test(p[0]));
  extras(body, (p, n) => n > 0 && !under(body, n, hb) && ["soft", "horn", "wing"].includes(p[1]) && !(has("mane") && /^mane/.test(p[0])), [0, 0, 0], () => 0, null, 0.62);
  const feather = has("wings")?.tint;
  if (has("wings") || look.wings) clay.parts.forEach((p, n) => { if (/^wing_[rl]$/.test(p[0])) recolor(clay, n, typeof look.wings === "string" ? rgb(look.wings) : feather ? rgb(feather.color) : look.pal ? bright : rgb(plan.colors[3]), feather && feather.lit); });

  // A pair, or one in the middle, lent by another Welter: it is moved in until it holds on.
  const lent = (list, ...how) => list.some((from) => lentBy(from, ...how));
  const lentBy = (from, test, parent, hold, toward, tone, onto) => {
    const a = get(from), ah = headOf(a), box = onto.head ? boxOf(pieceOf(a, (p, n) => n === ah)) : boxOf(pieceOf(a, (p, n) => n === 0)), to = onto.box;
    return extras(a, (p) => test(p), (p, n, cells) => {
      const j = jointOf(a, n), left = j[0] > 0.6 ? 1 : j[0] < -0.6 ? -1 : 0;
      const x = left ? Math.round(Math.abs(j[0]) * (to.size[0] / box.size[0] - 1)) : 0;
      const d = [left * x, Math.round(to.lo[1] + ((j[1] - box.lo[1]) / box.size[1]) * to.size[1] - j[1]), Math.round(to.lo[2] + ((j[2] - box.lo[2]) / box.size[2]) * to.size[2] - j[2])];
      for (let k = 0; k < 26; k++) {
        const s = [d[0] + left * toward[0] * (k - 6), d[1] + toward[1] * (k - 6), d[2] + toward[2] * (k - 6)];
        const [inside, other] = sits(clay, cells, ...s, parent);
        if (inside * cells.length / 5 >= hold && inside < 0.5 && other < 0.3) return s;
      }
      return null;
    }, () => parent, tone, 0.45);
  };
  const headBox = { head: true, box: { ...face, size: face.hi.map((h, k) => h - face.lo[k]) } };
  if (plan.horns) { if (clay.parts.some((p) => /^(horn|antler)/.test(p[0]) && p[2] === H)) clay.parts.forEach((p, n) => { if (/^(horn|antler)/.test(p[0])) recolor(clay, n, toneOf("horns").rgb, toneOf("horns").lit); }); else if (!lent(plan.horns, (p) => /^(horn|antler)/.test(p[0]), H, 7, [0, -1, 0], toneOf("horns"), headBox)) grow(clay, H, face, toneOf("horns"), true); }
  if (plan.tusks) { if (clay.parts.some((p) => /^tusk/.test(p[0]))) clay.parts.forEach((p, n) => { if (/^tusk/.test(p[0])) recolor(clay, n, toneOf("tusks").rgb, toneOf("tusks").lit); }); else if (!lent(plan.tusks, (p) => /^tusk/.test(p[0]), H, 5, [0, 0, -1], toneOf("tusks"), headBox)) grow(clay, H, face, toneOf("tusks"), false); }
  if (plan.wings && !winged) lent(plan.wings, (p) => /^wing_[rl]$/.test(p[0]), 0, 9, [-1, 0, 0], typeof look.wings === "string" ? { rgb: rgb(look.wings) } : toneOf("wings"), { box: trunk });
  if (plan.mane) {
    plan.mane.some((one) => { const a = get(one), ja = jointOf(a, headOf(a)), jb = clay.parts[H][3], color = look.mane ? { rgb: rgb(look.mane) } : toneOf("mane");
    return extras(a, (p) => /^mane(_[rl])?$/.test(p[0]), [0, Math.round(jb[1] - ja[1]), Math.round(jb[2] - ja[2])], () => 0, color, 0.25); });
  }
  // The tail: another Welter's, unless this one is known by its own.
  const own = body.parts.findIndex((p) => p[1] === "tail"), t = plan.tail && get(plan.tail), other = t ? t.parts.findIndex((p) => p[1] === "tail") : -1;
  const place = own >= 0 ? jointOf(body, own) : [0, trunk.lo[1] + trunk.size[1] * 0.55, trunk.lo[2]], glow = look.tailGlow && { rgb: rgb(look.tailGlow), lit: true }, paintTail = glow || toneOf("tail");
  let tail = false;
  const hang = (a, n, far) => {
    const cells = pieceOf(a, (_, k) => k === n), j = jointOf(a, n);
    for (let k = 0; k <= far; k++) for (const dz of k ? [k, -k] : [0]) {
      const d = [0, Math.round(place[1] - j[1]), Math.round(place[2] - j[2]) + dz], [inside, hit, count] = sits(clay, cells, ...d, 0);
      if (count < 4 || inside > 0.4 || hit > 0.12 || boxOf(cells).lo[1] + d[1] < floor) continue;
      const names = []; names[n] = clay.part("tail", "tail", 0, [j[0] + d[0], j[1] + d[1], j[2] + d[2]]);
      put(a, cells, d, names, paintTail);
      return true;
    }
    return false;
  };
  if (look.tail === "lolly") lolly(clay, place, trunk);
  else if (plan.body && own >= 0) { const names = []; names[own] = clay.part("tail", "tail", 0, jointOf(body, own)); put(body, pieceOf(body, (_, k) => k === own), [0, 0, 0], names, paintTail); tail = true; }
  else if (other >= 0) tail = hang(t, other, 9);
  if (!tail && look.tail !== "lolly" && own >= 0) { const names = []; names[own] = clay.part("tail", "tail", 0, jointOf(body, own)); put(body, pieceOf(body, (_, k) => k === own), [0, 0, 0], names, paintTail); }

  const world = { clay, H, trunk, face, floor, colors: { main, second, belly, bright }, seed: plan.seed, chance, two: body.two, tint: toneOf("scales") };
  coat(world, look, has("scales") && "scales");
  for (const w of ["fangs", "jaws", "teeth"]) if (has(w)) { fangs(world, w === "fangs" ? 1 : 2, toneOf(w)); break; }
  for (const w of ["claws", "hooves"]) if (has(w)) feet(world, w, toneOf(w) || { rgb: bright });
  if (has("beak")) beak(world, toneOf("beak"));
  if (has("shell")) shell(world, toneOf("shell") || { rgb: second });
  if (look.headTint) dyeHead(world, look.headTint);
  if (look.face) onFace(world, look.face);
  if (look.eyeCount !== undefined) eyesOf(world, look.eyeCount, look.eyes);
  if (look.back) onBack(world, look.back, look.spikes);
  if (look.on) onHead(world, look.on);
  if (look.shades) shades(world);
  if (look.heads > 1) heads(world, look.heads);
  return pack(plan, clay, body, look);
};

const recolor = (clay, part, color, lit) => { const to = new Map(); for (let i = 0; i < clay.v.length; i++) { const c = clay.v[i]; if (!c || clay.kinds[c][1] !== part) continue; if (!to.has(c)) { const m = clay.mats[clay.kinds[c][0]]; to.set(c, clay.kind(clay.mat(shaded(color, m[4]), WHITE, m[4], lit), part)); } clay.v[i] = to.get(c); } };

// ------------------------------------------------------------ painted on
const coat = (w, look, word) => {
  const { clay, H, trunk, face, floor, seed, colors } = w, tall = Math.max(trunk.hi[1], face.hi[1]) - floor, kept = new Set([EYE, DARK]);
  const ink = (hex, lit, shade = 0) => clay.mat(shaded(rgb(hex), shade), WHITE, shade, lit), set = (i, k, mat) => { clay.v[i] = clay.kind(mat, k[1]); };
  const blob = (x, y, z, size, share) => {
    const cx = Math.floor(x / size), cy = Math.floor(y / size), cz = Math.floor(z / size);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = [cx + a, cy + b, cz + c]; if (noise(q[0] + seed, q[1], q[2]) > share) continue; const r = size * (0.24 + 0.2 * noise(q[2], q[0] + seed, q[1])), p = q.map((v, k) => (v + 0.3 + 0.4 * noise(v + k * 31, seed, q[(k + 1) % 3])) * size); if ((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2 < r * r) return true; }
    return false;
  };
  const smooth = (x, y, z, s) => { const f = [x / s, y / s, z / s], b = f.map(Math.floor), t = f.map((v, k) => { const u = v - b[k]; return u * u * (3 - 2 * u); }); let n = 0; for (let k = 0; k < 8; k++) { const d = [k & 1, (k >> 1) & 1, k >> 2]; n += noise(b[0] + d[0] + seed, b[1] + d[1], b[2] + d[2]) * d.reduce((p, v, i) => p * (v ? t[i] : 1 - t[i]), 1); } return n; };
  const free = (x, y, z) => !clay.get(x, y, z);
  if (look.blocks) { const list = look.blocks.map(rgb); clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (kept.has(m[3]) || m[5]) return; set(i, k, clay.mat(shaded(list[(k[1] * 2 + Math.floor((y - floor) / 9) + Math.floor(z / 11) + 40) % list.length], m[4]), WHITE, m[4])); }); }
  if (look.scales || word === "scales") clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (m[3] > THIRD) return; const row = Math.floor((y + z) / 3), edge = ((y + z) % 3 + 3) % 3 === 0 || (((Math.abs(x) + row * 2) % 4) === 0); if (!edge) return; const c = w.tint ? w.tint.rgb : shaded(m.slice(0, 3), -1.4); set(i, k, clay.mat(mix(m.slice(0, 3), c, w.tint ? 0.72 : 1), m[3], m[4], w.tint && w.tint.lit)); });
  if (look.stripes) { const [hex, every, wide] = look.stripes, a = ink(hex); clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (m[3] > THIRD || k[1] === H && z > face.hi[2] - 8) return; const along = w.two ? y : z, bend = Math.round(2.2 * smooth(Math.abs(x), y, z, 6)) + Math.floor((w.two ? Math.abs(x) : Math.abs(x) + y) / 5); if ((((along + bend) % every) + every) % every < wide) set(i, k, a); }); }
  if (look.spots) { const [hex, size, share, lit] = look.spots, a = ink(hex, lit); clay.skin((i, x, y, z, k) => { if (clay.mats[k[0]][3] <= BELLY && !(k[1] === H && z > face.hi[2] - 5) && blob(x, y, z, size, share)) set(i, k, a); }); }
  if (look.cracks) { const [hex, lit] = look.cracks, a = ink(hex, lit); clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (m[3] <= BELLY && !(k[1] === H && z > face.hi[2] - 4) && Math.abs(smooth(x, y, z, 8) - 0.5) < 0.05) set(i, k, a); }); }
  if (look.runes) { const a = clay.mat(colors.bright, WHITE, 0, 1); clay.skin((i, x, y, z, k) => { if (clay.mats[k[0]][3] > BELLY || k[1] === H && z > face.hi[2] - 4) return; const u = (((z % 5) + 5) % 5), v = (((y % 7) + 7) % 7); if (v > 0 && v < 5 && u > 0 && u < 4 && noise(Math.floor(z / 5) * 9 + u, Math.floor(y / 7) * 9 + v, seed) > 0.5 && noise(Math.floor(z / 5), Math.floor(y / 7), seed) > 0.25) set(i, k, a); }); }
  if (look.wrap) { const [hex, every, wide] = look.wrap, a = ink(hex), b = ink(hex, 0, -1); clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (kept.has(m[3]) || m[3] === WHITE || (k[1] === H && z > face.hi[2] - 4 && wide > 1)) return; const v = ((y + Math.floor((z + (x < 0 ? -x : x)) / 6)) % every + every) % every; if (v < wide) set(i, k, v === 0 && wide > 2 ? b : a); }); }
  if (look.dots) { const list = look.dots.map((h) => ink(h, look.lit)); clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (m[3] > BELLY) return; const q = [x, y, z].map((v) => Math.floor(v / 2)), n = noise(q[0] + seed, q[1], q[2]); if (n < 0.085) set(i, k, list[Math.floor((n / 0.085) * list.length)]); }); }
  if (look.low) { const [hex, up] = look.low, a = [ink(hex), ink(hex, 0, -1)]; clay.skin((i, x, y, z, k) => { if (kept.has(clay.mats[k[0]][3])) return; if (y - floor < tall * up * (0.62 + 0.6 * smooth(x, 0, z, 5))) set(i, k, a[noise(x, y, z) > 0.8 ? 1 : 0]); }); }
  if (look.top) {
    const [hex, much, drips, lit] = look.top, a = [ink(hex, lit), ink(hex, lit, lit ? 1 : -0.5)], todo = [];
    clay.skin((i, x, y, z, k) => { if (!free(x, y + 1, z) || kept.has(clay.mats[k[0]][3])) return; const high = (y - floor) / tall; if (high > 0.34 && (k[1] === H ? z < face.hi[2] - 5 || y > face.hi[1] - 6 : true) && smooth(x, y, z, 6) < 0.25 + much * 0.62) todo.push([i, x, y, z, k]); });
    for (const [i, x, y, z, k] of todo) { set(i, k, a[noise(x, y, z) > 0.84 ? 1 : 0]); const far = drips ? Math.floor(1 + 7 * noise(x >> 1, seed, z >> 1) ** 2) : noise(x >> 1, seed, z >> 1) > 0.5 ? 1 : 0; for (let d = 1; d <= far; d++) { const at = clay.at(x, y - d, z), c = clay.v[at]; if (!c || kept.has(clay.mats[clay.kinds[c][0]][3]) || !(free(x - 1, y - d, z) || free(x + 1, y - d, z) || free(x, y - d, z - 1) || free(x, y - d, z + 1))) break; set(at, clay.kinds[c], a[0]); } }
  }
  if (look.spikes) { const a = ink(look.spikes), out = []; clay.skin((i, x, y, z, k) => { if (clay.mats[k[0]][3] > FOOT || clay.mats[k[0]][3] === WHITE || (k[1] === H && z > face.hi[2] - 4) || noise(x, y, z) > 0.055) return; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0]]) if (free(x + dx, y + dy, z + dz) && free(x + 2 * dx, y + 2 * dy, z + 2 * dz)) { out.push([x + dx, y + dy, z + dz, k], [x + 2 * dx, y + 2 * dy, z + 2 * dz, k]); break; } }); for (const [x, y, z, k] of out) clay.v[clay.at(x, y, z)] = clay.kind(a, k[1]); }
  if (look.icicles) { const a = ink(look.icicles), b = ink("#ffffff"), out = []; clay.skin((i, x, y, z, k) => { if (!free(x, y - 1, z) || y - floor < tall * 0.2 || clay.parts[k[1]][1] === "leg") return; const n = noise(x >> 1, seed, z >> 1); if (((x % 4) + 4) % 4 < 2 && ((z % 4) + 4) % 4 < 2 && n > 0.3) out.push([x, y, z, k, 2 + Math.floor(n * 6)]); }); for (const [x, y, z, k, far] of out) for (let d = 1; d <= far && y - d > floor + 3 && free(x, y - d, z); d++) if (d < far - 1 || (x & 1 && z & 1)) clay.v[clay.at(x, y - d, z)] = clay.kind(d > far - 2 ? b : a, k[1]); }
  if (look.chest) { const a = ink(look.chest, 1), b = ink("#ffc0d8", 1), y0 = Math.round(trunk.lo[1] + trunk.size[1] * 0.5), z0 = Math.round(trunk.lo[2] + trunk.size[2] * 0.5); clay.skin((i, x, y, z, k) => { if (k[1] !== 0 || (free(x, y + 1, z) && free(x, y, z + 1))) return; const u = Math.abs(w.two ? (x < 0 ? -1 - x : x) : z - z0), v = y - y0; if (v <= 3 - (u < 1 ? 1 : u > 3 ? 1 : 0) && v >= u - 5 && u < 5) set(i, k, u < 2 && v > -2 && v < 2 ? b : a); }); }
  if (look.wheels) { const a = ink("#22262e"), b = ink("#ffc22e"); clay.skin((i, x, y, z, k) => { const p = clay.parts[k[1]]; if (p[1] !== "leg" || !/r$/.test(p[0]) && /hl$|^leg_l$/.test(p[0]) || y - floor > 6) return; set(i, k, Math.abs(y - floor - 3) + Math.abs(z - Math.round(p[3][2])) < 3 ? b : a); }); }
  if (look.bell) { const a = ink(look.bell), b = ink(look.bell, 0, -1), j = clay.parts[H][3], y = Math.round(Math.min(j[1], face.lo[1] + 4)); let z = trunk.hi[2] + 12; while (z > trunk.lo[2] && free(0, y, z) && free(0, y - 3, z)) z--; clay.box(0, a, -3, 3, y - 6, y - 1, z, z + 6); clay.box(0, b, -4, 4, y - 7, y - 6, z - 1, z + 7); clay.box(0, ink("#4a2e1a"), -1, 1, y - 9, y - 7, z + 2, z + 4); }
};

// ------------------------------------------------------------ stuck on
const fangs = ({ clay, H, face }, rows, tone) => {
  const mat = clay.mat(tone.rgb, WHITE, 0, tone.lit), tip = clay.mat(shaded(tone.rgb, 1), WHITE, 1, tone.lit), half = (face.hi[0] - face.lo[0]) / 2, xs = rows > 1 ? [1, 4, 7, 10].filter((x) => x < half * 0.7) : [Math.max(1, Math.round(half * 0.36))];
  for (const x of xs) {
    // The front of its mouth in this column: the lowest block near its nose.
    let at = null;
    for (let z = face.hi[2] - 1; z > face.hi[2] - 12 && !at; z--) for (let y = face.lo[1]; y < face.lo[1] + (face.hi[1] - face.lo[1]) * 0.6; y++) if (clay.partAt(clay.at(x, y, z)) === H && clay.partAt(clay.at(x, y, z - 1)) === H) { at = [y, z]; break; }
    if (!at) continue;
    const long = rows > 1 ? 3 : 6;
    for (const s of [x, -x - 2]) { clay.box(H, mat, s, s + 2, at[0] - long + 2, at[0] + 1, at[1] - 1, at[1] + 1); clay.box(H, tip, s + (s < 0 ? 1 : 0), s + (s < 0 ? 2 : 1), at[0] - long, at[0] - long + 2, at[1] - 1, at[1] + 1); if (rows === 1) clay.box(H, mat, s, s + 2, at[0], at[0] + 2, at[1] + 1, at[1] + 2); }
  }
};
const feet = ({ clay, floor }, word, tone) => {
  const mat = clay.mat(tone.rgb, WHITE, 0, tone.lit), low = clay.mat(shaded(tone.rgb, -1), WHITE, -1, tone.lit), toes = new Map();
  clay.skin((i, x, y, z, k) => { const p = clay.parts[k[1]]; if (p[1] !== "leg" || y - floor > 4) return; if (word === "hooves" || y - floor < 2) clay.v[i] = clay.kind(y === floor ? low : mat, k[1]); if (word === "claws" && y === floor) { const q = `${k[1]}/${x}`; if (!(toes.get(q)?.[0] >= z)) toes.set(q, [z, x, k[1]]); } });
  for (const [z, x, part] of toes.values()) if (((x % 3) + 3) % 3 !== (x < 0 ? 2 : 0)) { clay.box(part, mat, x, x + 1, floor, floor + 3, z + 1, z + 3); clay.box(part, low, x, x + 1, floor, floor + 1, z + 3, z + 4); }
};
// What sticks out of its face, painted; or a beak of its own where nothing does.
const beak = ({ clay, H, face }, tone) => {
  const area = [], part = (x, y, z) => clay.partAt(clay.at(x, y, z)) === H, dye = (shade) => clay.kind(clay.mat(shaded(tone.rgb, shade), WHITE, shade, tone.lit), H);
  for (let z = face.lo[2]; z < face.hi[2]; z++) { let n = 0; for (let y = face.lo[1]; y < face.hi[1]; y++) for (let x = face.lo[0]; x < face.hi[0]; x++) if (part(x, y, z)) n++; area.push(n); }
  const most = Math.max(...area); let z = face.hi[2] - 1;
  while (z > face.lo[2] && area[z - face.lo[2]] < most * 0.4) z--;
  if (face.hi[2] - 1 - z >= 3) { clay.skin((i, x, y, zz, k) => { if (k[1] === H && zz > z && ![EYE, SKIN].includes(clay.mats[k[0]][3]) && light(clay.mats[k[0]]) > 0.12) clay.v[i] = dye(clay.mats[k[0]][4] > 0 ? 0 : clay.mats[k[0]][4]); }); return; }
  const y0 = Math.round(face.lo[1] + (face.hi[1] - face.lo[1]) * 0.42);
  for (let d = -1; d < 9; d++) { const r = Math.max(1, Math.round(4 - d * 0.42)), up = Math.max(1, Math.round(3.4 - d * 0.34)); clay.box(H, clay.mat(tone.rgb, WHITE, 0, tone.lit), -r, r, y0 - (d > 5 ? 2 : 0), y0 + up, face.hi[2] - 1 + d, face.hi[2] + d); if (d < 5) clay.box(H, clay.mat(shaded(tone.rgb, -1), WHITE, -1, tone.lit), -r, r, y0 - 2, y0 - 1, face.hi[2] - 1 + d, face.hi[2] + d); }
};
const shell = ({ clay, trunk, seed }, tone) => {
  const mats = [-1, 0, 1].map((n) => clay.mat(shaded(tone.rgb, n), WHITE, n, tone.lit)), low = trunk.lo[1] + trunk.size[1] * 0.42;
  clay.skin((i, x, y, z, k) => { if ((k[1] !== 0 && clay.parts[k[1]][1] !== "soft") || y < low || clay.mats[k[0]][3] === EYE || (k[1] !== 0 && clay.parts[k[1]][2] !== 0)) return; const u = Math.floor((Math.abs(x) + 2) / 5) + Math.floor((z + 200) / 6), edge = (Math.abs(x) + 2) % 5 === 0 || (z + 200) % 6 === 0; clay.v[i] = clay.kind(mats[edge ? 0 : noise(u, Math.floor(z / 6), seed) > 0.5 ? 2 : 1], k[1]); });
};
// Horns or tusks of its own, where no other Welter's would sit.
const grow = (clay, H, face, tone, horns) => {
  const mats = [-1, 0, 1].map((n) => clay.mat(shaded(tone.rgb, n), WHITE, n, tone.lit)), half = (face.hi[0] - face.lo[0]) / 2, x0 = Math.max(2, Math.round(half * (horns ? 0.55 : 0.5)));
  for (const s of [1, -1]) {
    const part = clay.part(`${horns ? "horn" : "tusk"}_${s > 0 ? "l" : "r"}`, "horn", H, [s * x0, horns ? face.hi[1] - 2 : face.lo[1] + 4, horns ? (face.lo[2] + face.hi[2]) / 2 : face.hi[2] - 3]);
    for (let n = 0; n < 15; n++) {
      const t = n / 14, out = horns ? Math.sin(t * 2.2) * 6 : Math.sin(t * 2) * 2, x = Math.round(x0 + out), thick = t < 0.35 ? 2 : t < 0.8 ? 1.5 : 1, z = Math.round(horns ? (face.lo[2] + face.hi[2]) / 2 + t * t * 4 : face.hi[2] - 4 + Math.sin(t * 2) * 9);
      let y = Math.round(horns ? face.hi[1] - 3 + t * 15 : face.lo[1] + 4 - Math.sin(t * 3) * 3 + t * t * 9);
      if (horns && n === 0) y -= 3;
      const a = Math.round(thick); clay.box(part, mats[n > 11 ? 2 : n % 4 === 0 ? 0 : 1], s > 0 ? x - a : -x - a, s > 0 ? x + a : -x + a, y, y + 2, z - a, z + a);
    }
  }
};
const lolly = (clay, [, y0, z0], trunk) => {
  const y = Math.round(y0), z = Math.round(Math.min(z0, trunk.lo[2] + 4)), part = clay.part("tail", "tail", 0, [0, y, z]), white = clay.mat([255, 255, 255]), pink = clay.mat([255, 74, 138]);
  for (let i = 0; i < 12; i++) clay.box(part, white, -1, 1, y + Math.floor(i * 0.8), y + Math.floor(i * 0.8) + 2, z - i, z - i + 2);
  const cy = y + 17, cz = z - 15;
  for (let a = -8; a < 8; a++) for (let b = -8; b < 8; b++) { const r = Math.hypot(a + 0.5, b + 0.5); if (r > 8) continue; clay.box(part, ((Math.atan2(a + 0.5, b + 0.5) / 6.283) * 3 + r * 0.28 + 9) % 1 < 0.5 ? pink : white, -2, 2, cy + a, cy + a + 1, cz + b, cz + b + 1); }
};
// The top of its back at a place along it, where nothing hangs over it.
const backAt = ({ clay, trunk }, z, x = 0) => { for (let y = clay.hi[1] - 1; y > trunk.lo[1]; y--) { const p = clay.partAt(clay.at(x, y, z)); if (p >= 0) return p === 0 || clay.parts[p][1] === "soft" ? [y + 1, p] : null; } return null; };
const spot = (w, along) => { const { trunk } = w, z = Math.round(trunk.lo[2] + trunk.size[2] * along); for (let d = 0; d < 14; d++) for (const s of [z - d, z + d]) { const t = s >= trunk.lo[2] + 2 && s < trunk.hi[2] - 2 && backAt(w, s); if (t) return [t[0], s, t[1]]; } return null; };
const onBack = (w, what, ink) => {
  const { clay, trunk } = w, c = (hex, lit) => clay.mat(rgb(hex), WHITE, 0, lit);
  const many = (places, f) => places.forEach((along, n) => { const s = spot(w, along); if (s) f(s[0], s[1], s[2], n); });
  const round = (part, mat, x, y, z, r, high = 1) => { for (let a = -Math.ceil(r); a < r; a++) for (let b = -Math.ceil(r); b < r; b++) if (Math.hypot(a + 0.5, b + 0.5) <= r) clay.box(part, mat, x + a, x + a + 1, y, y + high, z + b, z + b + 1); };
  const wide = Math.max(3, Math.round(trunk.size[0] * 0.22));
  if (what === "tree") { const [t, g, h] = [c("#7a4a26"), c("#2f9e3a"), c("#5ac84a")]; many([0.16, 0.42, 0.68], (y, z, p, n) => { const x = [wide, -wide, 1][n] - 1; clay.box(p, t, x, x + 2, y - 2, y + 4, z, z + 2); clay.box(p, g, x - 3, x + 5, y + 4, y + 7, z - 3, z + 5); clay.box(p, h, x - 2, x + 4, y + 7, y + 10, z - 2, z + 4); clay.box(p, g, x - 1, x + 3, y + 10, y + 12, z - 1, z + 3); clay.box(p, h, x, x + 2, y + 12, y + 14, z, z + 2); }); }
  if (what === "bird") { const sets = [["#3aa8ff", "#1f6ad0"], ["#ff5a4a", "#c8302a"], ["#ffd23a", "#e89a1e"]]; many([0.18, 0.44, 0.7], (y, z, p, n) => { const [a, b] = sets[n].map((h) => c(h)), x = [-wide - 1, wide - 2, -2][n]; clay.box(p, b, x + 1, x + 3, y - 1, y + 1, z, z + 1); clay.box(p, a, x, x + 4, y, y + 4, z - 2, z + 3); clay.box(p, a, x, x + 4, y + 3, y + 7, z + 1, z + 5); clay.box(p, c("#ff9a1e"), x + 1, x + 3, y + 4, y + 5, z + 5, z + 7); clay.box(p, c("#1a1a24"), x, x + 1, y + 5, y + 6, z + 4, z + 5, true); clay.box(p, c("#1a1a24"), x + 3, x + 4, y + 5, y + 6, z + 4, z + 5, true); clay.box(p, b, x - 1, x, y + 1, y + 3, z - 2, z + 2); clay.box(p, b, x + 4, x + 5, y + 1, y + 3, z - 2, z + 2); clay.box(p, b, x + 1, x + 3, y + 2, y + 3, z - 5, z - 2); }); }
  if (what === "board") { const s = spot(w, 0.4); if (s) { const [a, b, e] = [c("#ffffff"), c("#ff5a4a"), c("#18c4d8")], len = 20; for (let z = -len; z < len; z++) { const r = Math.round(7 * Math.sqrt(Math.max(0, 1 - ((z + 0.5) / len) ** 2)) ** 0.7); clay.box(s[2], Math.abs(z) % 10 < 3 ? e : a, -r, r, s[0] + 2, s[0] + 4, s[1] + z, s[1] + z + 1); clay.box(s[2], b, -1, 1, s[0] + 4, s[0] + 5, s[1] + z, s[1] + z + 1); } clay.box(s[2], c("#e8a23c"), -2, 2, s[0] - 2, s[0] + 2, s[1] - 5, s[1] + 5); clay.box(s[2], b, -1, 1, s[0] + 4, s[0] + 9, s[1] - len + 2, s[1] - len + 6); } }
  if (what === "lily") { const [g, d, p1, y1] = [c("#4fc23a"), c("#2f8a2e"), c("#ff8ac8"), c("#ffe04a")]; many([0.16, 0.45, 0.74], (y, z, p, n) => { const x = [wide - 1, -wide + 1, 0][n]; round(p, n % 2 ? d : g, x, y, z, 6); round(p, n % 2 ? g : d, x, y + 1, z, 3.2); if (n !== 1) { round(p, p1, x, y + 2, z, 2.6, 2); clay.box(p, y1, x - 1, x + 1, y + 4, y + 5, z - 1, z + 1); } }); }
  if (what === "shroom") { const [s, r, d] = [c("#fff2dc"), c("#f0322b"), c("#ffffff")]; many([0.14, 0.42, 0.7], (y, z, p, n) => { const x = [wide, -wide, 0][n], k = n === 1 ? 1 : 0; clay.box(p, s, x - 1, x + 1, y - 2, y + 4 + k, z - 1, z + 1); round(p, r, x, y + 4 + k, z, 4.6, 2); round(p, r, x, y + 6 + k, z, 3.3, 2); for (const [a, b] of [[-3, -1], [2, 1], [-1, 3], [0, -4]]) clay.box(p, d, x + a, x + a + 1, y + 5 + k, y + 6 + k, z + b, z + b + 1, true); clay.box(p, d, x - 1, x + 1, y + 8 + k, y + 9 + k, z - 1, z + 1); }); }
  if (what === "coral") { const sets = ["#ff5d7e", "#ffb13d", "#b46aff"]; many([0.14, 0.42, 0.7], (y, z, p, n) => { const a = c(sets[n]), x = [wide, -wide, 0][n]; clay.box(p, a, x - 1, x + 1, y - 2, y + 10, z - 1, z + 1); clay.box(p, a, x - 5, x - 1, y + 4, y + 6, z - 1, z + 1); clay.box(p, a, x - 5, x - 3, y + 6, y + 10, z - 1, z + 1); clay.box(p, a, x + 1, x + 4, y + 2, y + 4, z - 1, z + 1); clay.box(p, a, x + 3, x + 5, y + 4, y + 8, z - 1, z + 1); clay.box(p, a, x - 1, x + 1, y + 6, y + 8, z + 1, z + 5); clay.box(p, a, x - 1, x + 1, y + 8, y + 12, z + 3, z + 5); }); }
  if (what === "spines") { const a = c(ink), b = clay.mat(shaded(rgb(ink), -1)); for (let z = trunk.lo[2] + 2, n = 0; z < trunk.hi[2] - 3; z += 5, n++) { const t = backAt(w, z); if (!t) continue; const high = 7 + (n % 2) * 3; for (let h = -2; h < high; h++) { const r = h > high - 3 ? 1 : 2; clay.box(t[1], h < 1 ? b : a, -r, r, t[0] + h, t[0] + h + 1, z - r, z + r); } } }
  if (what === "cannon") { const s = spot(w, 0.45); if (s) { const [a, b, g] = [c("#3a4256"), c("#5a6478"), c("#ffc22e")], y = s[0] + 6; const tube = (mat, z0, z1, rad, hole = 0) => { for (let u = -7; u < 7; u++) for (let v = -7; v < 7; v++) { const d = Math.hypot(u + 0.5, v + 0.5); if (d <= rad && d >= hole) clay.box(s[2], mat, u, u + 1, y + v, y + v + 1, s[1] + z0, s[1] + z1); } }; clay.box(s[2], c("#8a5a34"), -6, 6, s[0] - 2, s[0] + 3, s[1] - 7, s[1] + 5); tube(a, -9, 12, 4.6); tube(b, -11, -9, 3); tube(g, -3, -1, 5.4); tube(g, 7, 9, 5.4); tube(b, 12, 16, 6, 3.4); tube(c("#14161e"), 12, 13, 3.4); } }
  if (what === "peak") { const s = spot(w, 0.36); if (s) { const [a, b, e] = [c("#8a8f9a"), c("#6a7080"), c("#ffffff")]; for (let h = 0; h < 15; h++) round(s[2], h > 9 ? e : noise(h, w.seed, 1) > 0.5 ? a : b, 0, s[0] - 2 + h, s[1], 9.5 - h * 0.62); round(s[2], a, 5, s[0] - 2, s[1] - 7, 5, 4); round(s[2], e, 5, s[0] + 2, s[1] - 7, 3.2, 2); } }
  if (what === "gems") { const sets = [["#c07aff", "#e8c8ff"], ["#5ad8ff", "#c8f4ff"], ["#ff7ad0", "#ffd0f0"]]; many([0.12, 0.36, 0.6, 0.8], (y, z, p, n) => { const [a, b] = sets[n % 3].map((h) => c(h, 1)), x = [wide - 1, -wide + 1, 2, -2][n], high = [9, 12, 8, 7][n]; clay.box(p, a, x - 2, x + 2, y - 2, y + high, z - 2, z + 2); clay.box(p, b, x - 1, x + 1, y + high, y + high + 3, z - 1, z + 1); clay.box(p, b, x - 2, x - 1, y, y + high - 2, z + 1, z + 2, true); }); }
  if (what === "plates") { const a = clay.mat(w.colors.bright), b = clay.mat(shaded(w.colors.bright, -1)); for (let z = trunk.lo[2] + 3, n = 0; z < trunk.hi[2] - 4; z += 7, n++) { const t = backAt(w, z); if (!t) continue; const high = 6 + Math.round(5 * Math.sin(Math.PI * clamp((z - trunk.lo[2]) / trunk.size[2], 0, 1))), x = n % 2 ? 1 : -3; for (let h = -2; h < high; h++) { const r = Math.round(3.6 * Math.min(1, (high - h) / 5)); clay.box(t[1], h > high - 3 ? b : a, x, x + 2, t[0] + h, t[0] + h + 1, z - r, z + r); } } }
  if (what === "key") { const s = spot(w, 0.4); if (s) { const [a, b] = [c("#ffc22e"), c("#d8901e")]; clay.box(s[2], b, -1, 1, s[0] - 2, s[0] + 7, s[1] - 1, s[1] + 1); for (const side of [-5, 5]) for (let u = -5; u < 5; u++) for (let v = -5; v < 5; v++) { const r = Math.hypot(u + 0.5, v + 0.5); if (r < 5 && r > 2) clay.box(s[2], a, side + u, side + u + 1, s[0] + 9 + v, s[0] + 10 + v, s[1] - 1, s[1] + 1); } clay.box(s[2], a, -2, 2, s[0] + 6, s[0] + 12, s[1] - 1, s[1] + 1); } }
  if (what === "wires") { const sets = ["#f0322b", "#ffd22e", "#2f8af5", "#3ad05a"]; many([0.12, 0.34, 0.56, 0.76], (y, z, p, n) => { const a = c(sets[n]), x = [wide, -wide, wide - 2, -1][n], s = x < 0 ? -1 : 1; for (let t = 0; t <= 1; t += 0.03) { const h = Math.sin(t * 2.5) * 11, u = Math.round(x + s * t * 11); clay.box(p, a, u - 1, u + 1, Math.round(y - 2 + h), Math.round(y + h), z - 1, z + 1); } const u = x + s * 11; clay.box(p, c("#ffe88a", 1), u - 1, u + 1, Math.round(y - 2 + Math.sin(2.5) * 11) - 2, Math.round(y - 2 + Math.sin(2.5) * 11), z - 1, z + 1); }); }
  if (what === "rocket") { const s = spot(w, 0.4); if (s) { const [a, r, d] = [c("#f4f6fa"), c("#f0322b"), c("#3a4256")], y = s[0] + 6; const tube = (mat, z0, z1, rad) => { for (let u = -6; u < 6; u++) for (let v = -6; v < 6; v++) if (Math.hypot(u + 0.5, v + 0.5) <= rad) clay.box(s[2], mat, u, u + 1, y + v, y + v + 1, s[1] + z0, s[1] + z1); }; clay.box(s[2], d, -2, 2, s[0] - 2, s[0] + 2, s[1] - 6, s[1] + 6); tube(a, -11, 9, 4.6); tube(r, 9, 12, 3.8); tube(r, 12, 15, 2.6); tube(r, 15, 17, 1.5); tube(r, 2, 4, 4.9); tube(d, -13, -11, 3.6); tube(c("#ffb02e", 1), -17, -13, 2.8); tube(c("#fff06a", 1), -21, -17, 1.6); clay.box(s[2], r, -9, 9, y - 1, y + 1, s[1] - 11, s[1] - 5); clay.box(s[2], r, -1, 1, y, y + 9, s[1] - 11, s[1] - 5); } }
};
const onHead = (w, what) => {
  const { clay, H, face } = w, c = (hex, lit, shade = 0) => clay.mat(shaded(rgb(hex), shade), WHITE, shade, lit), half = Math.round((face.hi[0] - face.lo[0]) / 2), mid = Math.round(face.lo[2] + (face.hi[2] - face.lo[2]) * 0.42);
  let top = face.lo[1];
  for (let z = mid - 2; z < mid + 3; z++) for (let y = face.hi[1]; y > face.lo[1]; y--) if (clay.partAt(clay.at(1, y, z)) === H) { top = Math.max(top, y + 1); break; }
  const disc = (mat, y, r, high = 1, hole = 0) => { for (let a = -Math.ceil(r); a < r; a++) for (let b = -Math.ceil(r); b < r; b++) { const d = Math.hypot(a + 0.5, b + 0.5); if (d <= r && d >= hole) clay.box(H, mat, a, a + 1, y, y + high, mid + b, mid + b + 1); } };
  const r = clamp(half * 0.92, 5, 11);
  if (what === "star") { const a = c("#ff8a3a"), b = c("#ffd08a"); for (let u = -9; u < 9; u++) for (let v = -9; v < 9; v++) { const d = Math.hypot(u + 0.5, v + 0.5), g = Math.atan2(u + 0.5, v + 0.5), far = 4.2 + 5 * Math.max(0, Math.cos(g * 5)) ** 2; if (d <= far) clay.box(H, d < 2 || (Math.cos(g * 5) > 0.9 && (d | 0) % 2) ? b : a, u, u + 1, top - 1, top + 2, mid + v, mid + v + 1); } }
  if (what === "cap") { disc(c("#fff2dc"), top - 1, r * 0.6, 3); disc(c("#f0322b"), top + 1, r * 1.35, 2); disc(c("#f0322b"), top + 3, r * 1.15, 2); disc(c("#f0322b"), top + 5, r * 0.8, 2); for (let n = 0; n < 7; n++) { const g = n * 0.9, d = r * 1.02; clay.box(H, c("#ffffff"), Math.round(Math.cos(g) * d) - 1, Math.round(Math.cos(g) * d) + 1, top + 3, top + 5, mid + Math.round(Math.sin(g) * d) - 1, mid + Math.round(Math.sin(g) * d) + 1, true); } disc(c("#ffffff"), top + 7, 1.8); }
  if (what === "crown") { disc(c("#ffc21a"), top - 2, r, 5, r - 2); disc(c("#d8901e"), top - 2, r, 1, r - 2); for (let n = 0; n < 8; n++) { const g = (n * Math.PI) / 4 + 0.39, x = Math.round(Math.cos(g) * (r - 1)), z = mid + Math.round(Math.sin(g) * (r - 1)); clay.box(H, c("#ffc21a"), x - 1, x + 1, top + 3, top + 7, z - 1, z + 1); clay.box(H, c(n % 2 ? "#ff3a5a" : "#3ad8ff", 1), x - 1, x + 1, top + 7, top + 9, z - 1, z + 1); } }
  const wide = clamp(half * 1.2, 7, 14);
  if (what === "tophat" || what === "pirate" || what === "cowboy" || what === "santa") {
    const a = c({ tophat: "#26242e", pirate: "#26242e", cowboy: "#9a6232", santa: "#e8322e" }[what]), b = c({ tophat: "#e8322e", pirate: "#ffc21a", cowboy: "#5a3418", santa: "#ffffff" }[what]);
    disc(what === "santa" ? b : a, top - 1, what === "santa" ? r : wide, what === "santa" ? 3 : 2); disc(b, top + 1, r * 0.78, 2);
    if (what === "santa") { for (let n = 0; n < 11; n++) disc(a, top + 2 + n, r * 0.76 * (1 - n / 13)); clay.box(H, b, -2, 2, top + 12, top + 16, mid - 2, mid + 2, true); }
    else disc(a, top + 3, r * 0.74, what === "tophat" ? 9 : 5);
    if (what === "cowboy" || what === "pirate") for (const s of [1, -1]) clay.box(H, a, s > 0 ? Math.round(wide) - 2 : -Math.round(wide), s > 0 ? Math.round(wide) : -Math.round(wide) + 2, top, top + 4, mid - 5, mid + 5);
    if (what === "pirate") { const f = mid + Math.round(r * 0.74), k = c("#ffffff"); clay.box(H, k, -2, 2, top + 4, top + 8, f - 1, f + 1, true); clay.box(H, c("#26242e"), -2, -1, top + 5, top + 6, f, f + 2, true); clay.box(H, c("#26242e"), 1, 2, top + 5, top + 6, f, f + 2, true); }
  }
  if (what === "party" || what === "wizard") { const a = c(what === "party" ? "#ff4a8a" : "#4a3ac8"), b = c(what === "party" ? "#3ad8ff" : "#ffd22e", what !== "party"), tall = what === "party" ? 14 : 19; if (what === "wizard") disc(a, top - 1, wide, 2); for (let n = 0; n < tall; n++) disc(what === "party" && n % 4 < 2 ? b : a, top + n, Math.max(1, r * 0.8 * (1 - n / tall))); if (what === "party") clay.box(H, c("#ffe14a"), -2, 2, top + tall - 1, top + tall + 3, mid - 2, mid + 2, true); else for (const [u, h] of [[-3, 4], [2, 7], [-1, 11]]) clay.box(H, b, u, u + 2, top + h, top + h + 2, mid, mid + Math.round(r), false); }
  if (what === "halo") disc(c("#ffe88a", 1), top + 5, r * 0.95, 2, r * 0.95 - 2.4);
  if (what === "bow") { const a = c("#ff4a8a"), b = c("#ffb8d4"); for (const s of [1, -1]) for (let n = 1; n < 8; n++) { const h = Math.round(1 + n * 0.55); clay.box(H, a, s > 0 ? n : -n - 1, s > 0 ? n + 1 : -n, top + 2 - h, top + 3 + h, mid - 1, mid + 2); } clay.box(H, b, -2, 2, top, top + 5, mid - 2, mid + 3, true); }
  if (what === "antenna") for (const s of [1, -1]) { const x = Math.round(half * 0.45); for (let n = -1; n < 9; n++) { const u = x + (n >> 2); clay.box(H, c("#5a6478"), s > 0 ? u : -u - 1, s > 0 ? u + 1 : -u, top + n, top + n + 1, mid, mid + 1); } const u = x + 2; clay.box(H, c("#ffe14a", 1), s > 0 ? u - 1 : -u - 2, s > 0 ? u + 2 : -u + 1, top + 8, top + 11, mid - 1, mid + 2); }
  if (what === "helmet") { const a = c("#c8963a"), b = c("#8a5f22"), kind = (m) => clay.kind(m, H); clay.skin((i, x, y, z, k) => { if (k[1] === H && y > top - Math.max(5, (face.hi[1] - face.lo[1]) * 0.34) && clay.mats[k[0]][3] !== EYE) clay.v[i] = kind(a); }); disc(a, top, r * 0.8, 2); disc(b, top, r * 0.95, 1); for (let z = -r; z < r; z++) { const h = 7 * Math.sqrt(Math.max(0, 1 - (z / r) ** 2)); clay.box(H, c("#e0322b"), -1, 1, top + 1, top + 3 + Math.round(h), mid + Math.round(z), mid + Math.round(z) + 1); } }
};

// ------------------------------------------------- what only visitors ask for
const isHead = (clay, H) => { const all = clay.parts.map((p, n) => { let k = n; while (k >= 0 && k !== H) k = clay.parts[k][2]; return k === H; }); return (n) => all[n]; };
// The front of its face in a column, and where its eyes are.
const frontOf = ({ clay, H, face }, x, y) => { for (let z = face.hi[2] + 1; z > face.lo[2]; z--) if (clay.partAt(clay.at(x, y, z)) === H) return z; return null; };
const lookAt = (w) => { const { clay, H, face } = w; let n = 0, y = 0, x = 0; clay.skin((i, a, b, c, k) => { if (k[1] === H && clay.mats[k[0]][3] === EYE) { n++; y += b; x += Math.abs(a + 0.5); } }); return n ? { y: Math.round(y / n), x: Math.round(x / n) } : { y: Math.round(face.lo[1] + (face.hi[1] - face.lo[1]) * 0.6), x: 4 }; };
const dyeHead = ({ clay, H }, tint) => { const to = rgb(tint.color), on = isHead(clay, H); clay.skin((i, x, y, z, k) => { const m = clay.mats[k[0]]; if (on(k[1]) && m[3] <= FOOT) clay.v[i] = clay.kind(clay.mat(shaded(to, m[4]), WHITE, m[4], tint.lit), k[1]); }); };
const shut = ({ clay, H, colors }) => { const skin = clay.mat(colors.main, MAIN, 0); clay.skin((i, x, y, z, k) => { if (k[1] === H && clay.mats[k[0]][3] === EYE) clay.v[i] = clay.kind(skin, H); }); };
const eyeAt = (w, x, y, r, z, hex) => { const { clay, H } = w, white = clay.mat([255, 255, 255], EYE), ink = clay.mat(hex ? rgb(hex) : [24, 18, 30], EYE, 0, !!hex); for (let a = -r; a < r; a++) for (let b = -r; b < r; b++) { const d = Math.hypot(a + 0.5, b + 0.5); if (d > r) continue; clay.box(H, white, x + a, x + a + 1, y + b, y + b + 1, z - 1, z + 1, true); if (d <= r * 0.56) clay.box(H, ink, x + a, x + a + 1, y + b, y + b + 1, z + 1, z + 2, true); } };
const eyesOf = (w, n, hex) => {
  const { face } = w, { y, x } = lookAt(w), half = Math.round((face.hi[0] - face.lo[0]) / 2), put = (u, v, r) => { const z = frontOf(w, u < 0 ? u : Math.min(u, half - 1), v); if (z !== null) eyeAt(w, u, v, r, z + 1, hex); };
  if (n === 2) return;
  if (n < 2) { shut(w); if (n) put(0, y, clamp(Math.round(half * 0.5), 4, 7)); return; }
  const up = Math.min(y + 5, face.hi[1] - 3);
  put(0, up, 3);
  if (n > 3) for (const s of [1, -1]) put(s * Math.min(x + 3, half - 3), up, 2);
  if (n > 5) for (const s of [1, -1]) put(s * Math.min(x + 2, half - 3), Math.max(y - 5, face.lo[1] + 2), 2);
};
const shades = (w) => { const { clay, H, face } = w, { y } = lookAt(w), half = Math.round((face.hi[0] - face.lo[0]) / 2), a = clay.mat([24, 22, 34], DARK), b = clay.mat([120, 200, 255], DARK, 1, 1); for (let x = -half + 1; x < half - 1; x++) { const z = frontOf(w, x, y); if (z === null) continue; const mid = Math.abs(x + 0.5) < 1.2, glass = !mid && Math.abs(x + 0.5) < half * 0.82; clay.box(H, a, x, x + 1, y + (glass ? -2 : 0), y + 2, z + 1, z + 3, true); if (glass && ((x + 40) % Math.max(4, half) === 1)) clay.box(H, b, x, x + 1, y, y + 1, z + 3, z + 4, true); } };
// A round (or square) thing where its face was: a wheel, a pizza, a clock.
const FACES = {
  wheel: { rim: "#26282f", edge: 4, deep: 5, fill: "#b8c0cc", hub: "#ffc22e", spokes: ["#5a6478", 6], tread: "#4a4e5a" }, gear: { rim: "#8a94a4", edge: 3, deep: 3, fill: "#b8c4d2", hub: "#5a6478", rays: ["#8a94a4", 10, 3] }, pizza: { rim: "#c8782e", edge: 3, deep: 3, fill: "#ffcf4a", spots: ["#d8321e", "#d8321e", "#3f9a3a"] }, clock: { rim: "#8a5a34", edge: 2, deep: 3, fill: "#fff8e8", marks: "#26242e" }, cookie: { rim: "#b87a3a", edge: 2, deep: 3, fill: "#d89a52", spots: ["#4a2818", "#4a2818"] },
  donut: { rim: "#d89a52", edge: 2, deep: 4, fill: "#ff8ac4", spots: ["#ffffff", "#ffe04a", "#3ad8ff"] }, sun: { rim: "#ffb01e", edge: 2, deep: 2, fill: "#ffe04a", lit: true, rays: ["#ff9a1e", 12, 4] }, flower: { rim: "#ffd22e", edge: 1, deep: 2, fill: "#ffc22e", rays: ["#ff6ab0", 8, 6] }, moon: { rim: "#d8dce8", edge: 2, deep: 3, fill: "#eef0f8", spots: ["#c0c6d8", "#b0b8cc"] }, basketball: { rim: "#ff8a2e", edge: 1, deep: 5, fill: "#ff8a2e", cross: "#26242e" }, soccer: { rim: "#f4f4f8", edge: 1, deep: 5, fill: "#f8f8fc", spots: ["#26242e", "#26242e"] },
  target: { rim: "#e8322e", edge: 3, deep: 2, fill: "#ffffff", hub: "#e8322e" }, button: { rim: "#3a8af5", edge: 2, deep: 2, fill: "#5aa8ff" }, coin: { rim: "#d8901e", edge: 2, deep: 2, fill: "#ffc82e" }, mirror: { rim: "#ffc22e", edge: 2, deep: 2, fill: "#d8f4ff" }, waffle: { rim: "#b8742a", edge: 2, deep: 3, fill: "#e8a84a", grid: "#b8742a" }, planet: { rim: "#5a6af0", edge: 2, deep: 5, fill: "#7a8aff", ring: "#ffd28a" }, pumpkin: { rim: "#e8701a", edge: 2, deep: 6, fill: "#ff8a1e", glow: true }, skull: { rim: "#e8e2d0", edge: 2, deep: 4, fill: "#fbf7ea", glow: true }, eyeball: { rim: "#f0f0f6", edge: 2, deep: 6, fill: "#ffffff", one: true }, tv: { rim: "#2a2e3a", edge: 3, deep: 4, fill: "#3ad8f0", lit: true, square: true },
};
const onFace = (w, what) => {
  const { clay, H, face, floor } = w, f = FACES[what], half = (face.hi[0] - face.lo[0]) / 2, r = clamp(Math.round(Math.max(half, (face.hi[1] - face.lo[1]) / 2) * 1.25), 13, 19), cy = Math.max(Math.round((face.lo[1] + face.hi[1]) / 2), floor + r + 1), z0 = face.hi[2] - 2, z1 = z0 + f.deep;
  const c = (h, glow) => clay.mat(rgb(h), WHITE, 0, glow), put = (mat, a, b, from, to) => clay.box(H, mat, a, a + 1, cy + b, cy + b + 1, from, to, true), all = r + (f.rays ? f.rays[2] : 0) + (f.ring ? 7 : 1);
  shut(w);
  for (let a = -all; a < all; a++) for (let b = -all; b < all; b++) {
    const u = a + 0.5, v = b + 0.5, d = f.square ? Math.max(Math.abs(u), Math.abs(v) * 1.2) : Math.hypot(u, v), g = Math.atan2(v, u) / 6.2832 + 1;
    if (d > r) { if (f.rays && !f.square) { const t = Math.abs((g * f.rays[1]) % 1 - 0.5) * 2; if (d < r + f.rays[2] && t > (f.rays[2] > 5 ? 0.16 : 0.42)) put(c(f.rays[0], f.lit), a, b, z0, z1 - 1); } if (f.ring && Math.abs(v - u * 0.25) < 1.6 && d < r + 7) put(c(f.ring), a, b, z0 + 1, z1 + 1); continue; }
    if (f.tread && d > r - 1.2 && (g * 20) % 1 < 0.5) { put(c(f.tread), a, b, z0 + 1, z1 - 1); continue; }
    if (d > r - f.edge) { put(c(f.rim, f.lit && !f.square), a, b, z0, z1); continue; }
    let mat = c(f.fill, f.lit);
    if (f.spokes) { mat = (g * f.spokes[1]) % 1 < 0.34 ? c(f.fill) : c(f.spokes[0]); }
    if (f.spots && noise(Math.floor((a + 40) / 4), Math.floor((b + 40) / 4), 7) > 0.66 && Math.hypot((a + 40) % 4 - 1.5, (b + 40) % 4 - 1.5) < 1.9) mat = c(f.spots[(Math.floor((a + 40) / 4) + Math.floor((b + 40) / 4)) % f.spots.length]);
    if (f.cross && (Math.abs(u) < 1 || Math.abs(v) < 1 || Math.abs(Math.abs(u) - r * 0.62 - v * v * 0.02) < 0.8)) mat = c(f.cross);
    if (f.grid && ((a + 40) % 5 === 0 || (b + 40) % 5 === 0)) mat = c(f.grid);
    if (f.marks && d > r - f.edge - 2.4 && Math.abs((g * 12) % 1 - 0.5) > 0.36) mat = c(f.marks);
    if (f.marks && ((Math.abs(u) < 1 && v > 0 && v < r * 0.6) || (Math.abs(v) < 1 && u > 0 && u < r * 0.45))) mat = c(f.marks);
    put(mat, a, b, z0, z1 - 1);
  }
  if (f.hub) for (let a = -3; a < 3; a++) for (let b = -3; b < 3; b++) if (Math.hypot(a + 0.5, b + 0.5) <= 3) put(c(f.hub), a, b, z1 - 1, z1 + 1);
  // Its eyes and a mouth, on the front of it.
  const e = Math.max(2, Math.round(r * 0.2)), x = Math.round(r * 0.42), up = cy + Math.round(r * 0.28);
  if (f.one) { eyeAt(w, 0, cy, Math.round(r * 0.56), z1 - 1, "#3a8af5"); return; }
  if (f.glow) { const hole = what === "skull" ? clay.mat([26, 20, 30], EYE) : clay.mat([255, 226, 74], EYE, 0, 1), k = e + 1; for (const s of [1, -1]) for (let n = 0; n < k * 2; n++) clay.box(H, hole, s * x - Math.ceil(k * (1 - n / (k * 2.4))), s * x + Math.ceil(k * (1 - n / (k * 2.4))), up - k + n, up - k + n + 1, z1 - 2, z1, true); for (let n = -3; n < 3; n++) clay.box(H, hole, n * 2 + (n < 0 ? 0 : 0), n * 2 + 2, cy - Math.round(r * 0.5) + (n & 1), cy - Math.round(r * 0.5) + 2 + (n & 1), z1 - 2, z1, true); return; }
  for (const s of [1, -1]) eyeAt(w, s * x, up, e + 1, z1);
  const mouth = clay.mat([60, 20, 30], DARK); for (let n = -4; n < 4; n++) clay.box(H, mouth, n, n + 1, cy - Math.round(r * 0.46) + (Math.abs(n + 0.5) > 2.6 ? 1 : 0), cy - Math.round(r * 0.46) + 2 + (Math.abs(n + 0.5) > 2.6 ? 1 : 0), z1 - 1, z1 + 1, true);
};
// More heads, next to the first: all it has on its head comes along.
const heads = (w, n) => {
  const { clay, H, face } = w, on = isHead(clay, H), cells = [], wide = Math.round((face.hi[0] - face.lo[0]) * 0.94), high = Math.round((face.hi[1] - face.lo[1]) * 0.8);
  for (let z = 0, i = 0; z < clay.s[2]; z++) for (let y = 0; y < clay.s[1]; y++) for (let x = 0; x < clay.s[0]; x++, i++) { const c = clay.v[i]; if (c && on(clay.kinds[c][1])) { cells.push(x + clay.lo[0], y + clay.lo[1], z + clay.lo[2], c); clay.v[i] = 0; } }
  const half = Math.round(wide / 2), to = n === 2 ? [[-half, 0, 0], [half, 0, 0]] : [[0, 0, 0], [wide, -2, -3], [-wide, -2, -3], [half, high, -5], [-half, high, -5]].slice(0, n), old = clay.parts.map((p) => [...p]);
  to.forEach((d, k) => {
    const names = [];
    old.forEach((p, m) => { if (!on(m)) return; const j = p[3] && [p[3][0] + d[0], p[3][1] + d[1], p[3][2] + d[2]]; if (!k) { clay.parts[m][3] = j; names[m] = m; } else names[m] = clay.part(`${p[0]}_${k}`, p[1], m === H ? 0 : names[p[2]], j, p[4]); });
    for (let i = 0; i < cells.length; i += 4) { const at = clay.at(cells[i] + d[0], cells[i + 1] + d[1], cells[i + 2] + d[2]); if (at >= 0 && !clay.v[at]) { const [m, p] = clay.kinds[cells[i + 3]]; clay.v[at] = clay.kind(m, names[p]); } }
    // (A neck, where it would hang in the air.)
    if (d[0] && n > 2) { const j = old[H][3], s = d[0] > 0 ? 1 : -1, a = clay.mat(w.colors.main, MAIN), y = Math.round(j[1]) + (d[1] > 0 ? 4 : 0); for (let u = 0; u < Math.abs(d[0]); u++) { const v = Math.round((u / Math.abs(d[0])) * d[1]); clay.box(0, a, s * u - 2, s * u + 2, y + v - 3, y + v + 2, Math.round(j[2]) - 2, Math.round(j[2]) + 3); } }
  });
};

// ---------------------------------------------------------------- done
const MOST = 26;   // joints gl.js can turn
const pack = (plan, clay, body, look) => {
  // Too many joints: the softest bits go stiff. Empty parts go.
  const count = clay.parts.map(() => 0);
  for (let i = 0; i < clay.v.length; i++) { const p = clay.partAt(i); if (p >= 0) count[p]++; }
  const into = clay.parts.map((_, n) => n), joints = () => clay.parts.reduce((n, p, k) => n + (into[k] === k && count[k] ? (p[1] === "leg" && p[4] ? 2 : 1) : 0), 0);
  for (const kind of ["soft", "horn", "ear", "wing", "head"]) for (let n = clay.parts.length - 1; n > 0 && joints() > MOST; n--) if (clay.parts[n][1] === kind && into[n] === n && !clay.parts.some((p, k) => p[2] === n && into[k] === k && count[k])) { into[n] = clay.parts[n][2]; while (into[into[n]] !== into[n]) into[n] = into[into[n]]; }
  const keep = clay.parts.map((_, n) => into[n] === n && (count[n] > 0 || n === 0)), number = []; let next = 0;
  clay.parts.forEach((_, n) => { if (keep[n]) number[n] = next++; });
  const home = (n) => { while (!keep[n]) n = into[n] !== n ? into[n] : clay.parts[n][2]; return number[n]; };
  const { v, s, up, on } = clay, lo = [s[0], s[1], s[2]], hi = [0, 0, 0];
  for (let z = 0, i = 0; z < s[2]; z++) for (let y = 0; y < s[1]; y++) for (let x = 0; x < s[0]; x++, i++) if (v[i]) { if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x >= hi[0]) hi[0] = x + 1; if (y >= hi[1]) hi[1] = y + 1; if (z >= hi[2]) hi[2] = z + 1; }
  const size = hi.map((h, k) => h - lo[k]), blocks = new Uint16Array(size[0] * size[1] * size[2]), cells = [], seen = new Map(), off = 200;
  for (let z = 0, o = 0; z < size[2]; z++) for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++, o++) {
    const c = v[x + lo[0] + (y + lo[1]) * up + (z + lo[2]) * on];
    if (!c) continue;
    if (!seen.has(c)) { const [m, p] = clay.kinds[c]; seen.set(c, cells.push([m, home(p)])); }
    blocks[o] = seen.get(c);
  }
  const parts = clay.parts.filter((_, n) => keep[n]).map(([name, kind, parent, j, knee]) => [name, kind, parent < 0 ? -1 : home(parent), j && [j[0] + off, j[1], j[2]], knee]);
  return { id: plan.id, key: plan.id, size, lo: [lo[0] + clay.lo[0] + off, lo[1] + clay.lo[1], lo[2] + clay.lo[2]], mid: off, gait: body.gait, two: body.two, shiny: null, green: null, mats: clay.mats, parts, cells, blocks, alpha: look.alpha || 1, aura: look.aura || null, scale: plan.scale || 1, float: look.float || null, hover: !!look.hover };
};
