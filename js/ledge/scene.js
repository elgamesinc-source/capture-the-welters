// The 3D side of the web game: the base, the hunter, the camera, and every
// Welter in the pen, in the lane and on a rope.
import { Stage, Boxes, mat } from "../gl.js";
import { loadPack, meshOf } from "../models.js";
import { mash } from "../mash.js";
import { DAY, skyOf } from "../skies.js";
import { Actor, auras, Bits } from "../world.js";
import { Ground, Loose, Props, quat } from "./ground.js";
import * as R from "./rules.js";
import * as G from "./state.js";
const { D } = R;

export const PEN = 3, DROP = D.place.drop, TAU = Math.PI * 2;
export const clamp = R.clamp;
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (x) => { const u = clamp(x, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const turnTo = (a, b, by) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * clamp(by, 0, 1); };
// Lane points: `t` along, `l` across, `y` over the lane's floor.
export const lane = (t, l, y = 0) => [t, y - DROP, l];
export const penAt = (a, d, y = 0) => { const [t, l] = R.ranchAt(PEN, a, d); return [t, y, l]; };

// ------------------------------------------------------------ the day's look

export class Scene {
  constructor(canvas) {
    this.stage = new Stage(canvas, { alpha: false, most: 2 });
    this.ground = new Ground(this.stage);
    this.loose = new Loose(this.ground, 1400); this.glass = new Loose(this.ground, 80); this.more = [];
    this.solid = new Boxes(2600); this.glow = new Boxes(1600);
    this.bits = new Bits();
    this.now = 0; this.dt = 0.016;
    this.hunter = { at: [-90, 0, 0], v: [0, 0, 0], yaw: Math.PI / 2, run: 0, phase: 0, pose: "stand", since: 0, land: 1, lean: 0};
    this.cam = { yaw: Math.PI / 2, pitch: 0.3, far: 17, eye: [-110, 12, 0], at: [-90, 4, 0], fov: 70, own: false, shake: 0 };
    this.beasts = new Map(); this.making = []; this.herd = []; this.show = []; this.pens = new Map(); this.pets = [];
    this.sky = { ...DAY }; this.want = DAY; this.cloud = 1; this.slow = 0; this.low = false; this.frames = 0; this.spent = 0;
    this.view = null;
  }
  async load(progress) {
    const meta = await this.ground.load("models/world.bin");
    progress?.(0.5);
    this.props = await new Props().load();
    this.signs = meta.signs; this.solids = meta.solids;
    progress?.(0.8);
    await loadPack("01");
    await document.fonts?.load('40px "Luckiest Guy"').catch(() => {});
    meta.signs.forEach((s, i) => { s.key = `s${i}`; this.sign(s, s.text); });
    this.makeNest();
    progress?.(1);
  }
  sign(s, text, more = {}) { this.ground.setSign(s.key, { at: s.at, n: s.n, up: s.up, w: s.w, h: s.h, lines: text ? [{ text, color: `rgb(${s.color})`, size: 0.82, edge: s.color[0] + s.color[1] + s.color[2] > 520 ? "rgba(20,20,40,.8)" : "#fff", ...more }] : [], gone: !text }); }

  // ---------------------------------------------------------------- Welters
  // A Welter's body, made when it is first needed: one a frame, so nothing hitches.
  beast(species, zone, look = "plain", mut = "") {
    const b = new Beast(species, zone, look, mut);
    this.making.push(b);
    return b;
  }
  make() {
    const from = performance.now();
    while (this.making.length && performance.now() - from < 5) {
      // (Nearest to ready first: what is asked for last is often what is looked at.)
      const b = this.making.shift();
      if (b.gone || b.actor) continue;
      if (b.bad) continue;
      const pack = b.pack();
      if (pack === null) { this.making.push(b); if (this.making.every((x) => !x.actor && x.pack() === null)) break; continue; }
      b.build(pack);
    }
  }
  // --------------------------------------------------------------- my pen
  syncPen() {
    const have = new Set();
    for (const w of G.S.pen) {
      have.add(w.id);
      let p = this.pens.get(w.id);
      if (!p || p.look !== w.l || p.mut !== (w.m || "") || p.kind !== G.drawn(w)) {
        const spot = p ? p.at : penAt((Math.random() - 0.5) * 30, 10 + Math.random() * 24);
        p?.beast.drop();
        p = { w, look: w.l, mut: w.m || "", kind: G.drawn(w), at: spot, yaw: p?.yaw ?? Math.random() * TAU, goal: null, rest: Math.random() * 3, k: p?.k ?? G.scaleOf(w) * 0.6, beast: this.beast(G.drawn(w), w.z, w.l, w.m || "") };
        this.pens.set(w.id, p);
      }
      p.w = w;
    }
    for (const [id, p] of this.pens) if (!have.has(id)) { p.beast.drop(); this.pens.delete(id); }
  }
  stepPen(dt) {
    const list = [...this.pens.values()];
    for (const p of list) {
      const want = G.scaleOf(p.w), b = p.beast;
      p.k += (want - p.k) * Math.min(1, dt * 2.5);
      if (p.pop > 0) p.pop -= dt;
      const wide = Math.min(8, 1.6 * p.k + 1);
      if (!p.goal && (p.rest -= dt) <= 0) { const r = Math.max(4, 20 - wide * 1.1); p.goal = penAt((Math.random() * 2 - 1) * r, 6 + wide + Math.random() * Math.max(2, 34 - wide * 2)); }
      let speed = 0;
      if (p.goal) {
        const dx = p.goal[0] - p.at[0], dz = p.goal[2] - p.at[2], d = Math.hypot(dx, dz);
        if (d < 1.5) { p.goal = null; p.rest = 1.5 + Math.random() * 6; }
        else { speed = 4 + p.k * 1.4; p.yaw = turnTo(p.yaw, Math.atan2(dx, dz), dt * 2.4); p.at[0] += Math.sin(p.yaw) * speed * dt; p.at[2] += Math.cos(p.yaw) * speed * dt; }
      }
      for (const o of list) if (o !== p) { const dx = p.at[0] - o.at[0], dz = p.at[2] - o.at[2], d = Math.hypot(dx, dz) || 1, need = (p.k + o.k) * 1.9; if (d < need) { const by = (need - d) * dt * 1.2; p.at[0] += (dx / d) * by; p.at[2] += (dz / d) * by; } }
      const [a, dd] = R.inPen(PEN, p.at[0], p.at[2]); [p.at[0], , p.at[2]] = penAt(clamp(a, -20, 20), clamp(dd, 4, 40));
      b.set(p.at, p.yaw, p.k * (1 + (p.pop > 0 ? 0.25 * Math.sin(p.pop * 9) * p.pop : 0)), { speed: speed / Math.max(0.6, p.k), calm: G.S.set.calm });
      b.step(dt);
    }
  }
  // ---------------------------------------------------------------- my pets
  syncPets() {
    const out = G.S.out, now = this.pets.map((p) => p.id).join();
    if (now === out.join()) return;
    this.pets.forEach((p) => p.beast.drop());
    this.pets = out.map((id, i) => ({ id, at: add3(this.hunter.at, [-4 - i, 0, (i - 1) * 3]), yaw: 0, v: 0, beast: this.beast(id, D.zones.findIndex((z) => z.species.includes(id)) + 1) }));
  }
  stepPets(dt) {
    const h = this.hunter;
    this.pets.forEach((p, i) => {
      const side = (i - (this.pets.length - 1) / 2) * 3.4, back = 5 + (i % 2) * 1.5, want = [h.at[0] - Math.sin(h.yaw) * back + Math.cos(h.yaw) * side, 0, h.at[2] - Math.cos(h.yaw) * back - Math.sin(h.yaw) * side], d = Math.hypot(want[0] - p.at[0], want[2] - p.at[2]);
      if (d > 60) { p.at = [...want]; p.v = 0; }
      const speed = d > 2.2 ? Math.min(34, d * 3) : 0;
      p.v += (speed - p.v) * Math.min(1, dt * 6);
      if (d > 0.4 && p.v > 0.5) { p.yaw = turnTo(p.yaw, Math.atan2(want[0] - p.at[0], want[2] - p.at[2]), dt * 9); p.at[0] += ((want[0] - p.at[0]) / d) * Math.min(d, p.v * dt); p.at[2] += ((want[2] - p.at[2]) / d) * Math.min(d, p.v * dt); }
      const b = p.beast, k = b.actor ? Math.min(0.62, 3.6 / Math.max(b.actor.long, b.actor.tall)) : 0.5;
      b.set(p.at, p.yaw, k, { speed: p.v }); b.step(dt);
    });
  }
  makeNest() {
    const parts = [], [t, , l] = penAt(D.egg.place.a, D.egg.place.d);
    for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU; parts.push({ at: [t + Math.cos(g) * 4.6, 0.7, l + Math.sin(g) * 4.6], size: [1.4, 1, 2.8], q: [0, Math.sin((Math.PI / 2 - g + Math.PI / 2) / 2), 0], color: i % 2 ? [214, 164, 84] : [188, 136, 62] }); parts.push({ at: [t + Math.cos(g + 0.2) * 4.3, 1.35, l + Math.sin(g + 0.2) * 4.3], size: [1, 0.5, 2.4], q: [0, Math.sin(-g / 2), 0], color: [232, 190, 108] }); }
    parts.push({ at: [t, 0.35, l], size: [0.3, 8.6, 8.6], q: [0, 0, 0.7071], color: [150, 104, 48], kind: 2 });
    this.ground.put("nest", parts);
  }

  // ------------------------------------------------------------- the hunter
  // `move`: [across, ahead] on the stick, from the camera.
  walk(dt, move, jump, { moon = false, held = false } = {}) {
    const h = this.hunter, l = Math.hypot(...move), g = moon ? 46 : 150, top = 26;
    let vx = 0, vz = 0;
    if (l > 0.06 && !held) { const a = this.cam.yaw + Math.atan2(move[0], move[1]) * -1, s = top * Math.min(1, l); vx = Math.sin(a) * s; vz = Math.cos(a) * s; h.yaw = turnTo(h.yaw, a, dt * 13); }
    const grip = Math.min(1, dt * (h.at[1] > 0.01 ? 5 : 14));
    h.v[0] += (vx - h.v[0]) * grip; h.v[2] += (vz - h.v[2]) * grip;
    if (jump && h.at[1] <= this.floorAt(h.at) + 0.01 && !held) { h.v[1] = moon ? 52 : 44; this.jumped = true; }
    h.v[1] -= g * dt;
    const next = [h.at[0] + h.v[0] * dt, h.at[1] + h.v[1] * dt, h.at[2] + h.v[2] * dt];
    this.push(next, h);
    const floor = this.floorAt(next);
    if (next[1] <= floor) { if (h.v[1] < -30) { h.land = 0; this.landed?.(); } next[1] = floor; h.v[1] = 0; }
    h.at = next;
    const speed = Math.hypot(h.v[0], h.v[2]);
    h.run += (speed - h.run) * Math.min(1, dt * 12); h.phase += h.run * dt * 0.62; h.land = Math.min(1, h.land + dt * 4);
  }
  floorAt(p) { let y = 0; for (const [a, b, c, d, lo, hi] of this.solids) if (hi < 3.9 && p[0] > a - 0.5 && p[0] < b + 0.5 && p[2] > c - 0.5 && p[2] < d + 0.5 && p[1] >= hi - 0.7) y = Math.max(y, hi); return y; }
  push(p, h) {
    const r = 1.15;
    for (const [a, b, c, d, lo, hi] of this.solids) {
      if (p[1] >= hi - 0.7 || p[1] + 4.8 < lo || p[0] < a - r || p[0] > b + r || p[2] < c - r || p[2] > d + r) continue;
      const l = p[0] - (a - r), t = b + r - p[0], n = p[2] - (c - r), f = d + r - p[2], m = Math.min(l, t, n, f);
      if (m === l) { p[0] = a - r; h.v[0] = Math.min(0, h.v[0]); } else if (m === t) { p[0] = b + r; h.v[0] = Math.max(0, h.v[0]); } else if (m === n) { p[2] = c - r; h.v[2] = Math.min(0, h.v[2]); } else { p[2] = d + r; h.v[2] = Math.max(0, h.v[2]); }
    }
    p[0] = clamp(p[0], -126, -1.6); p[2] = clamp(p[2], -164, 164);
  }
  put(at, yaw) { const h = this.hunter; h.at = [...at]; h.v = [0, 0, 0]; if (yaw !== undefined) { h.yaw = yaw; this.cam.yaw = yaw; } this.pets.forEach((p) => { p.at = add3(at, [-4, 0, 0]); }); }
  // His body, out of the same parts as the base. -> where his right hand is
  drawHunter(more = {}) {
    const h = this.hunter, now = this.now, k = more.size || 1, pose = more.pose || h.pose, run = clamp(h.run / 20, 0, 1), s = Math.sin(h.phase * 1.55), air = h.at[1] > 0.6 && !more.at ? 1 : 0, c = (hex) => hex;
    const SKIN = [236, 200, 168], JACKET = [30, 31, 38], JACKET2 = [20, 21, 27], SHIRT = [28, 112, 226], JEAN = [34, 46, 42], JEAN2 = [26, 36, 33], SHOE = [246, 248, 252], SOLE = [196, 202, 212], HAIR = [112, 64, 26], HAIR2 = [190, 126, 44], HAIR3 = [150, 92, 34], INK = [26, 20, 26];
    let bob = Math.abs(Math.cos(h.phase * 1.55)) * 0.28 * run, lean = run * 0.14, twist = s * 0.12 * run, lr = [s * 0.95 * run, 0], ll = [-s * 0.95 * run, 0], ar = [-s * 0.9 * run, 0.1], al = [s * 0.9 * run, 0.1], head = [Math.sin(now * 1.3) * 0.03, Math.sin(now * 0.6) * 0.12 * (1 - run)], yaw = more.yaw ?? h.yaw, up = 0;
    const breathe = Math.sin(now * 2) * 0.04 * (1 - run);
    if (air) { lr = [0.5, 0.05]; ll = [-0.35, 0.05]; ar = [-0.6, 0.9]; al = [-0.6, 0.9]; }
    if (pose === "spin" || pose === "aim") { const g = now * 11; ar = [-2.9 + Math.sin(g) * 0.16, 0.18 + Math.cos(g) * 0.16]; al = [-0.5, 0.25]; twist += Math.sin(g) * 0.05; }
    if (pose === "throw") { ar = [-1.5, 0]; al = [0.5, 0.3]; lean = 0.35; lr = [0.5, 0]; ll = [-0.5, 0]; }
    if (pose === "pull") { const g = (more.pull ?? 0); ar = [-1.35 + g * 0.5, -0.12]; al = [-1.3 + g * 0.5, -0.12]; lean = -0.22 - g * 0.4; lr = [-0.45, 0.06]; ll = [0.35, 0.06]; bob = -0.25 * g; }
    if (pose === "crouch") { const g = more.g ?? 1; up = -0.75 * g; lr = [-0.7 * g, 0.1]; ll = [-0.7 * g, 0.1]; lean = 0.35 * g; ar = [0.7 * g, 0.3]; al = [0.7 * g, 0.3]; }
    if (pose === "hold") { ar = [-3, 0.12]; al = [-3, 0.12]; }
    if (pose === "cheer") { const g = Math.abs(Math.sin(now * 7)); ar = [-2.8 + g * 0.3, 0.35]; al = [-2.8 + g * 0.3, 0.35]; up = g * 0.9; }
    if (pose === "dance") { const g = now * 7.4, q = Math.sin(g); up = Math.abs(q) * 0.5; twist = q * 0.5; ar = [-1.9 + Math.sin(g * 0.5) * 1.1, 0.5]; al = [-1.9 - Math.sin(g * 0.5) * 1.1, 0.5]; lr = [q * 0.5, 0.12]; ll = [-q * 0.5, 0.12]; head[1] = -q * 0.4; }
    // (On their belly, sat down, on something's back, and thrown through the air.)
    let flat = null; const kick = more.kick || 0;
    if (pose === "drag") { flat = Math.PI / 2 - 0.06; ar = [-3.02, 0.06]; al = [-3.02, 0.06]; lr = [0.1 + kick * 0.4, 0.14]; ll = [0.1 - kick * 0.4, 0.14]; head = [-0.5, 0]; up = 0.62; }
    if (pose === "sat") { up = -1.5; lr = [-1.5, 0.24]; ll = [-1.5, 0.24]; ar = [0.4, 0.34]; al = [0.4, 0.34]; head = [0, (more.shake || 0) * 0.7]; lean = -0.1; }
    if (pose === "duck") { const g = more.g ?? 1; up = -0.7 * g; lr = [-0.8 * g, 0.12]; ll = [-0.6 * g, 0.12]; lean = 0.42 * g; ar = [-2.7 * g, 0.3]; al = [-2.7 * g, 0.3]; }
    if (pose === "ride") { const g = more.g ?? 0; lr = [-1.15 - g * 0.3, 0.72]; ll = [-1.15 - g * 0.3, 0.72]; lean = 0.25 - g * 0.6; ar = [-1.15 - g * 0.3, -0.1]; al = [-2.6 - g * 0.6, 0.5]; up = -0.6; }
    if (pose === "flail") { const g = Math.sin(now * 15); ar = [-2.2 + g, 0.7]; al = [-2.2 - g, 0.7]; lr = [-0.6 + g * 0.7, 0.3]; ll = [-0.6 - g * 0.7, 0.3]; }
    if (more.pitch !== undefined) flat = more.pitch;
    let at = more.at || h.at; const land = more.at ? 0 : Math.sin(h.land * Math.PI) * 0.35;
    if (flat !== null) { lean = flat; twist = 0; bob = 0; if (more.mid) { const f = frame([0, 0, 0], flat, yaw, more.roll || 0, k); at = [0, 1, 2].map((j) => more.at[j] - f.y[j] * 2.6 * k); } }
    const root = frame([at[0], at[1] + (bob + up + breathe - land) * k, at[2]], lean, yaw + twist, more.roll || 0, k);
    const hips = frame([at[0], at[1] + (bob + up - land) * k, at[2]], flat !== null ? flat : pose === "pull" ? lean * 0.3 : 0, yaw - twist * 0.5, more.roll || 0, k);
    const box = (f, x, y, z, sx, sy, sz, color, kind, glow) => this.piece(f, x, y, z, sx, sy, sz, color, kind, glow);
    for (const [side, [swing, out]] of [[-1, lr], [1, ll]]) {
      const leg = bone(hips, [side * 0.5, 2, 0], swing, 0, side * out);
      box(leg, 0, -0.78, 0, 0.98, 1.66, 1, side < 0 ? JEAN : JEAN2); box(leg, 0, -1.34, 0.01, 1.01, 0.1, 1.03, [60, 78, 70]); box(leg, 0, -1.76, 0.12, 1.02, 0.42, 1.28, SHOE); box(leg, 0, -1.95, 0.12, 1.06, 0.1, 1.34, SOLE);
    }
    const body = bone(root, [0, 2, 0], 0, 0, 0);
    box(body, 0, 1, 0, 2, 2, 1, SHIRT); box(body, 0, 1.02, -0.04, 2.08, 2.02, 1, JACKET); box(body, -0.74, 1, 0.1, 0.56, 2.02, 1.02, JACKET); box(body, 0.74, 1, 0.1, 0.56, 2.02, 1.02, JACKET); box(body, 0, 1.16, 0.51, 0.34, 0.34, 0.04, [14, 62, 150]); box(body, 0, 1.94, 0.08, 0.96, 0.16, 1, JACKET2); box(body, 0, 0.1, 0, 2.1, 0.22, 1.1, JACKET2);
    if (more.muddy || h.mud > 0) { const MUD = [96, 62, 34], MUD2 = [120, 80, 46]; box(body, 0.3, 1.3, 0.5, 0.9, 0.7, 0.14, MUD); box(body, -0.5, 0.5, 0.5, 0.7, 0.5, 0.14, MUD2); box(body, 0.5, 0.9, -0.5, 1, 0.8, 0.14, MUD); box(body, -0.9, 1.5, -0.3, 0.4, 0.4, 0.6, MUD2); }
    // The lasso at their side, in its own colors.
    if (pose === "stand" || pose === "hold" || pose === "cheer" || pose === "dance") { const c2 = this.lassoColors(); for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU; box(body, 1.2, -0.3 + Math.cos(g) * 0.78, Math.sin(g) * 0.62, 0.26, 0.28, 0.3, c2.bands[i % c2.bands.length], 0, c2.glow); } box(body, 1.12, 0.42, 0, 0.3, 0.3, 0.3, c2.bands[0]); }
    const arm = (side, [swing, out]) => { const a = bone(body, [side * 1.5, 1.78, 0], swing, 0, side * out); box(a, 0, -0.42, 0, 0.98, 1.2, 1, side < 0 ? JACKET : JACKET2); box(a, 0, -1.3, 0, 0.9, 0.62, 0.92, SKIN); box(a, 0, -1.62, 0, 0.82, 0.3, 0.84, SKIN.map((v) => v * 0.94)); return a; };
    const right = arm(-1, ar), left = arm(1, al);
    const skull = bone(body, [0, 2.05, 0], head[0] - (pose === "aim" || pose === "hold" ? 0.15 : 0) - lean * 0.6, head[1], 0);
    box(skull, 0, 0.6, 0, 1.2, 1.2, 1.2, SKIN); box(skull, 0, 0.6, 0, 1.3, 0.92, 1.1, SKIN); box(skull, -0.26, 0.7, 0.6, 0.15, 0.3, 0.04, INK); box(skull, 0.26, 0.7, 0.6, 0.15, 0.3, 0.04, INK); box(skull, 0, 0.3, 0.6, 0.46, 0.08, 0.04, INK); box(skull, -0.25, 0.35, 0.6, 0.1, 0.1, 0.04, INK); box(skull, 0.25, 0.35, 0.6, 0.1, 0.1, 0.04, INK);
    // Their hair: a cap of it, locks all round and a fringe.
    box(skull, 0, 1.22, -0.08, 1.46, 0.42, 1.42, HAIR); box(skull, 0, 0.84, -0.56, 1.44, 1.06, 0.42, HAIR);
    for (let i = 0; i < 7; i++) { const x = -0.6 + i * 0.2; box(skull, x, 1.42 + (i % 2) * 0.07, -0.06, 0.2, 0.16, 1.3, i % 2 ? HAIR2 : HAIR3); box(skull, x, 1.08 - (i % 3) * 0.08, 0.66, 0.19, 0.34 + (i % 3) * 0.13, 0.16, i % 2 ? HAIR2 : HAIR3); box(skull, x, 0.72 - (i % 2) * 0.12, -0.8, 0.19, 1, 0.14, i % 2 ? HAIR2 : HAIR3); }
    for (const x of [-0.74, 0.74]) for (let i = 0; i < 4; i++) box(skull, x, 0.92 - (i % 2) * 0.13, -0.5 + i * 0.3, 0.16, 0.74, 0.28, i % 2 ? HAIR2 : HAIR3);
    this.hand = go(right, [0, -1.85, 0]); this.handL = go(left, [0, -1.85, 0]); this.top = go(skull, [0, 1.6, 0]);
    return this.hand;
  }
  piece(f, x, y, z, sx, sy, sz, color, kind, glow) { this.loose.push({ at: go(f, [x, y, z]), size: [sx * f.k, sy * f.k, sz * f.k], q: quat([f.x, f.y, f.z]), color, kind, glow }); }

  // ---------------------------------------------------------------- the rope
  lassoColors(level = G.S.worn) { const r = D.ropes[level - 1] || {}; return { bands: r.stripes || [[222, 178, 104], [196, 146, 74]], aura: r.aura, glow: level >= 28 }; }
  // A ring of rope: its middle, size, and the way it faces (its axis).
  ring(at, size, axis, thick, c, spin = 0, flat = 1) {
    const n = size > 3 ? 26 : 18, z = unit(axis), x = unit(Math.abs(z[1]) > 0.9 ? cross([1, 0, 0], z) : cross([0, 1, 0], z)), y = cross(z, x), P = [];
    for (let i = 0; i <= n; i++) { const g = (i / n) * TAU + spin; P.push([0, 1, 2].map((j) => at[j] + x[j] * Math.cos(g) * size + y[j] * Math.sin(g) * size * flat)); }
    this.cord(P, thick, c);
    return P[0];
  }
  cord(points, thick, c) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
      if (l < 1e-3) continue;
      const z = d.map((v) => v / l), x = unit(Math.abs(z[1]) > 0.95 ? cross([1, 0, 0], z) : cross([0, 1, 0], z)), y = cross(z, x);
      this.loose.push({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], size: [l * 1.1, thick, thick], q: quat([z, y, [-x[0], -x[1], -x[2]]]), color: c.bands[i % c.bands.length], kind: 2, glow: c.glow });
    }
  }
  axesQ(axes) { return quat(axes); }
  // A rope from hand to neck, sagging by `sag`.
  line(a, b, sag, thick, c, n = 22) { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, p = mix3(a, b, u); p[1] -= Math.sin(u * Math.PI) * sag; P.push(p); } this.cord(P, thick, c); }

  // -------------------------------------------------------------- the camera
  follow(dt, { near = 1, high = 0 } = {}) {
    const c = this.cam, h = this.hunter, at = [h.at[0], h.at[1] * 0.7 + 4.6 + high, h.at[2]], far = c.far * near, cp = Math.cos(c.pitch);
    let eye = [at[0] - Math.sin(c.yaw) * cp * far, at[1] + Math.sin(c.pitch) * far, at[2] - Math.cos(c.yaw) * cp * far];
    eye[0] = clamp(eye[0], -126, 40); eye[2] = clamp(eye[2], -163, 163); eye[1] = Math.max(1, eye[1]);
    if (eye[0] > -0.5) eye[1] = Math.max(eye[1], 6);
    c.own = false; c.goal = { eye, at, fov: 70 };
    const by = c.cut ? 1 : 1 - Math.exp(-dt * 16);
    c.cut = false;
    c.eye = mix3(c.eye, eye, by); c.at = mix3(c.at, at, by); c.fov += (70 - c.fov) * by;
  }
  look(eye, at, fov = 60) { Object.assign(this.cam, { eye: [...eye], at: [...at], fov, own: true }); }

  // ------------------------------------------------------------------ a frame
  // `all`: what else to draw { beasts, lane, pens }.
  draw(dt) {
    const s = this.stage, g = this.ground, c = this.cam;
    s.fit();
    // (A weak phone draws fewer dots before it drops frames.)
    this.spent = this.spent * 0.95 + dt * 0.05; this.frames++;
    if (this.frames % 90 === 0) { if (this.spent > 1 / 38 && s.most > 0.8) s.most = Math.max(0.8, s.most - 0.25); else if (this.spent < 1 / 57 && s.most < 2 && this.slow < 3) { s.most = Math.min(2, s.most + 0.25); } if (this.spent > 1 / 38) this.slow++; this.low = this.slow > 2 || G.S.set.low; }
    if (G.S.set.low) s.most = Math.min(s.most, 1);
    const zone = c.eye[0] > 60 || c.at[0] > 60 ? R.bandAt(clamp(c.at[0], 10, R.laneLength - 30)) : 1, want = this.want !== DAY ? this.want : c.at[0] > 60 ? skyOf((zone || 1) - 1) : DAY, by = 1 - Math.exp(-dt * 2.5);
    for (const k of ["top", "low", "light"]) this.sky[k] = mix3(this.sky[k], want[k] || DAY[k], by);
    this.sky.stars += ((want.stars || 0) - this.sky.stars) * by;
    const long = innerWidth < innerHeight ? 560 : 520;
    g.fogColor = this.sky.low; g.fog = [long * 0.45, long]; g.light = this.sky.light;
    s.fogColor = this.sky.low; s.fog = [long * 0.45, long]; s.sun = [0.24, 0.9, 0.36]; s.sky = [0.98, 1, 1.06].map((v, i) => v * this.sky.light[i]); s.earth = [0.56, 0.56, 0.6]; s.sunColor = [0.34, 0.32, 0.26];
    let eye = c.eye;
    if (c.shake > 0.01 && !G.S.set.calm) { const k = c.shake; eye = [eye[0] + Math.sin(this.now * 67) * k * 0.5, eye[1] + Math.sin(this.now * 83) * k * 0.6, eye[2] + Math.sin(this.now * 71 + 2) * k * 0.5]; }
    c.shake *= Math.exp(-dt * 7);
    s.begin(eye, c.at, c.fov * (s.aspect < 1 ? 1 + (1 - s.aspect) * 0.22 : 1), 0.6, long + 260, [0, 0, 0, 1]);
    const fov = c.fov * (s.aspect < 1 ? 1 + (1 - s.aspect) * 0.22 : 1);
    this.cloud += ((want === DAY && !this.low ? 1 : 0.25) * (this.sky.stars > 0.3 ? 0 : 1) - this.cloud) * by;
    g.drawSky(this.sky.top, this.sky.low, fov, this.sky.stars, this.now, this.cloud);
    const back = c.at[0] < c.eye[0] ? long : 60, from = Math.min(c.eye[0], c.at[0]) - back, to = c.at[0] < c.eye[0] ? c.eye[0] + 60 : c.eye[0] + long;
    const hide = !c.own && (c.eye[0] < -70 || (this.hunter.at[0] < -73 && c.eye[0] < -45)) ? 0.16 : 1;
    g.draw(from, to, { pens: hide });
    for (const t of (this.things || []).concat(this.more)) if (Math.abs(t.at[0] - c.eye[0]) < long) g.drawThing(t.key, t);
    this.more.length = 0; this.loose.draw(); this.loose.clear();
    for (const b of this.drawn) b.draw(s);
    this.solid.count && s.drawBoxes(this.solid);
    g.drawSigns(320, hide < 1 && c.eye[0] < -58);
    g.draw(from, to, { clear: true, pens: hide });
    this.glass.draw(true); this.glass.clear();
    for (const b of this.drawn) if (b.actor?.muts.length) auras(this.glow, b.actor, this.now);
    if (this.fan) { g.fan(this.fan); this.fan = null; }
    this.flares = this.flares.filter((f) => { f.t += dt; if (f.t > f.long) return false; f.run(f.t / f.long); return true; });
    this.bits.step(dt, this.glow, this.cam.eye);
    s.drawBoxes(this.glow);
    this.after?.();
    this.solid.clear(); this.glow.clear(); this.drawn.length = 0;
  }
  drawn = [];
  add(b) { if (b?.actor && !this.drawn.includes(b)) this.drawn.push(b); }
  // A straight bar of light from one place to another.
  ray(a, b, color, thick, alpha = 0.6) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; this.glow.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, thick, thick, l, color, [-Math.asin(clamp(d[1] / l, -1, 1)), Math.atan2(d[0], d[2]), 0], 1, alpha); }
  // A picked catch effect, over the burst every catch has.
  finish(kind, mid, r) {
    if (!kind || G.S.set.calm) return;
    const jobs = { bolt: [0, 110, 220, 380], fireworks: [0, 260, 520, 800], dragon: [0, 90, 180, 270, 360, 450], hole: [0, 200, 400], crown: [0, 160, 320, 480], erupt: [0, 90, 180, 270, 360] }[kind] || [];
    jobs.forEach((wait, i) => setTimeout(() => {
      const side = (k) => [mid[0] - 2 - Math.random() * 3, mid[1] + (Math.random() - 0.3) * r * k, mid[2] + (Math.random() - 0.5) * r * 2.4 * k];
      if (kind === "bolt" || kind === "crown") { const c = kind === "bolt" ? [1, 0.92, 0.3] : [0.35, 0.68, 1]; let p = [mid[0] - r * 1.2, mid[1] + r * 4, mid[2] + (i - 1.5) * r]; this.flares.push({ t: 0, long: 0.3, run: (u) => { let a = p; for (let j = 1; j <= 7; j++) { const q = [p[0], p[1] - (r * 5 * j) / 7, p[2] + Math.sin(j * 7 + i) * r * 0.35]; this.ray(a, q, c, 0.8 * (1 - u) + 0.15, 1); a = q; } } }); this.bits.burst([p[0], mid[1] - r, p[2]], 20, [c, [1, 1, 1]], { speed: 18, s: 0.5, up: 12, glow: 1 }); }
      else if (kind === "fireworks") this.bits.burst(side(1.6), 46, [[[1, 0.3, 0.5], [1, 0.8, 0.2]], [[0.3, 0.7, 1], [1, 1, 1]], [[0.5, 1, 0.3], [1, 1, 0.5]], [[0.8, 0.4, 1], [1, 0.6, 0.9]]][i % 4], { speed: 26, s: 0.55, up: 6, fall: 14, glow: 1 });
      else if (kind === "dragon" || kind === "erupt") for (let j = 0; j < 26; j++) { const a = (j / 26) * TAU, up = kind === "erupt"; this.bits.add([mid[0] - 3, mid[1] - r, mid[2]], up ? [(Math.random() - 0.5) * 14, 26 + Math.random() * 20, (Math.random() - 0.5) * 24] : [-4, Math.sin(a) * 24, Math.cos(a) * 24], { c: [1, 0.25 + Math.random() * 0.6, 0.08], s: 0.9, life: 0.9, fall: up ? 40 : 0, glow: 1 }); }
      else if (kind === "hole") this.flares.push({ t: 0, long: 1.1, run: (u) => { for (let j = 0; j < 22; j++) { const a = (j / 22) * TAU + u * 9 + i, q = r * (2.6 - 1.9 * u); this.glow.push(mid[0] - 3, mid[1] + Math.sin(a) * q, mid[2] + Math.cos(a) * q, 0.6, 0.6, 2.4 * (1 - u) + 0.3, [0.63, 0.3, 1], [a, 0, 0], 1); } } });
    }, wait));
  }
  flares = [];
  // A pen in another look: its own parts, recolored.
  theme(id) {
    const g = this.ground, base = D.themes.base, to = D.themes[id];
    if (!g.raw) return;
    this.plain ||= g.raw.slice();
    g.raw.set(this.plain);
    if (to) { const v = new DataView(g.raw.buffer, g.raw.byteOffset, g.raw.byteLength), [t0, l0] = R.ranchAt(PEN, 0, 0), list = Object.entries(base); for (let i = 0; i < g.count; i++) { const o = i * 44; if (v.getFloat32(o, true) > t0 + 1.6 || Math.abs(v.getFloat32(o + 8, true) - l0) > 25.2 || v.getFloat32(o + 12, true) > 90) continue; const c = [g.raw[o + 36], g.raw[o + 37], g.raw[o + 38]]; let best = null, least = 46; for (const [k, b] of list) { const d = Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) + Math.abs(b[2] - c[2]); if (d < least) { least = d; best = k; } } if (best && to[best]) { const b = base[best]; for (let j = 0; j < 3; j++) g.raw[o + 36 + j] = clamp(Math.round(to[best][j] * ((c[j] + 20) / (b[j] + 20))), 0, 255); } } }
    g.chunks?.forEach((c) => { g.stage.gl.deleteBuffer(c.buffer); g.stage.gl.deleteVertexArray(c.vao); });
    g.build();
  }
  // Where a place is on the screen, or null behind the camera.
  at2d(p) { if (!this.stage.view) return null; const [x, y, w] = this.stage.onScreen(p); return w > 0.5 ? [x, y, w] : null; }
}

// --------------------------------------------------------------- small frames
// A turned place: three axes, a middle and a size.
export const frame = (at, rx = 0, ry = 0, rz = 0, k = 1) => {
  const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
  return { at, k, x: [a * e + b * d * f, c * f, -b * e + a * d * f], y: [-a * f + b * d * e, c * e, b * f + a * d * e], z: [b * c, -d, a * c] };
};
export const go = (f, p) => [0, 1, 2].map((j) => f.at[j] + (f.x[j] * p[0] + f.y[j] * p[1] + f.z[j] * p[2]) * f.k);
const bone = (f, p, rx, ry, rz) => { const l = frame([0, 0, 0], rx, ry, rz), t = (v) => [0, 1, 2].map((j) => f.x[j] * v[0] + f.y[j] * v[1] + f.z[j] * v[2]); return { at: go(f, p), k: f.k, x: t(l.x), y: t(l.y), z: t(l.z) }; };

// ------------------------------------------------------------------- a beast
class Body extends Actor { get scale() { return this.k; } }
const packs = new Map();
const packFor = (name) => { if (!packs.has(name)) { packs.set(name, null); loadPack(name).then((p) => packs.set(name, p)).catch(() => { setTimeout(() => packs.delete(name), 3000); }); } return packs.get(name); };
export const warm = (zone) => { if (zone >= 1 && zone <= 22) packFor(String(zone).padStart(2, "0")); };
export class Beast {
  constructor(species, zone, look, mut) { Object.assign(this, { species, zone, look, mut, actor: null, gone: false, flash: 0, alpha: 1, rim: 0, rimColor: [1, 1, 1], pose: null }); }
  // (A mash-up, "body+head", is made from the two: each in its own zone's pack.)
  pack() {
    const two = this.species.split("+");
    if (two.length < 2) return packFor(R.isSpecial(this.species) ? "extra" : String(this.zone).padStart(2, "0"));
    const all = two.map((s) => packFor(String(R.zoneOf(s) || this.zone).padStart(2, "0")));
    return all.some((p) => !p) ? null : { get: () => { const [a, b] = all.map((p, i) => p.get(two[i].toUpperCase())); return a && b ? mash(a, b) || a : a; } };
  }
  build(pack) { const a = pack.get(this.species.toUpperCase()); if (!a) { this.bad = true; return; } this.actor = new Body(a, { coat: this.look, muts: (this.mut || "").split("+").filter((m) => m && m !== "huge" && m !== "colossal") }); if (this.pose) this.set(...this.pose); this.actor.step(0.016); }
  coat(look, mut) { this.look = look; if (mut !== undefined) this.mut = mut; if (this.actor) { this.actor.coat = look; this.actor.muts = (this.mut || "").split("+").filter((m) => m && m !== "huge" && m !== "colossal"); } }
  set(at, yaw, k, input = { speed: 0 }, tilt = 0, roll = 0) { this.pose = [at, yaw, k, input, tilt, roll]; const a = this.actor; if (a) { a.at = at; a.yaw = yaw; a.k = k; a.input = input; a.tilt = tilt; a.roll = roll; } }
  step(dt) { this.actor?.step(dt); }
  draw(stage) { const a = this.actor; if (!a?.joints) return; a.flash = this.flash; a.draw(stage, false, { alpha: this.alpha, rim: this.rim, rimColor: this.rimColor, ...(this.tint ? { tint: this.tint } : {}) }); }
  drop() { this.gone = true; }
  // How big it is: { high, wide (half its breadth), long, radius, centre }.
  get box() { const a = this.actor, k = this.pose?.[2] || 1; return a ? { high: a.tall * k, half: (a.tall * k) / 2, wide: (Math.max(a.long, a.wide) * k) / 2, radius: (Math.hypot(a.tall, a.long, a.wide) * k) / 2, centre: (a.tall * k) / 2 } : { high: 4 * k, half: 2 * k, wide: 2 * k, radius: 3.2 * k, centre: 2 * k }; }
  neck() { const a = this.actor; return a?.joints ? a.neck() : null; }
}
