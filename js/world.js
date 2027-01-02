// What the 3D parts share: each zone's colors and scenery, Welters that walk
// about, and the effects round them.
import { Boxes, mat, rgb } from "./gl.js";
import { loadPack, meshOf } from "./models.js";
import { newMotion, step, topPace } from "./motion.js";
import { WELTERS, sizeOf } from "./save.js";

export const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const between = (a, b) => a + Math.random() * (b - a);

// Sky (top, low), ground, hills, the props that stand there, their colors.
const LOOK = [
  ["#0a7dfb", "#a9e4ff", "#4fd02a", "#37a51c", "tree", "#2f9e1c", "#8a5527"], ["#1487f0", "#b5eecb", "#3cae2a", "#1f7a24", "pine", "#1d7d33", "#6b4321"],
  ["#0aa5ff", "#c9f6ff", "#ffdf8a", "#f2b95a", "palm", "#35b83a", "#a86f35"], ["#4b8f6a", "#cfe6a0", "#6f9a3a", "#49702b", "tree", "#567f2d", "#4d3a26"],
  ["#ff9d2e", "#ffe6a3", "#e5b84a", "#bf8430", "tree", "#8da12e", "#7b4f27"], ["#7a54e8", "#ffc8ef", "#7bcf5c", "#9a63d8", "mushroom", "#f0322b", "#fff2dc"],
  ["#ff8a3c", "#ffe3b0", "#f0bf6b", "#d48a3e", "cactus", "#37a04a", "#37a04a"], ["#0f9f7a", "#c8f5b0", "#2fa334", "#14692c", "palm", "#1f9c3a", "#7a4a26"],
  ["#0468c9", "#5fe0e8", "#f2d79a", "#ff7a8a", "coral", "#ff5d7e", "#ffb13d"], ["#3f8ef0", "#d6eaff", "#8fa58a", "#77808f", "rock", "#8a93a3", "#6b7484"],
  ["#5aa9f5", "#eef9ff", "#eaf6ff", "#b9dcf5", "pine", "#dff1ff", "#6b4d38"], ["#ff8fd0", "#ffe6f6", "#ffb3dd", "#ff7fc4", "candy", "#f0322b", "#ffffff"],
  ["#2c9be8", "#ffe2a8", "#69b043", "#a8632f", "palm", "#3f9a35", "#8a5b33"], ["#5b8fc9", "#e8e1c0", "#a9ab7b", "#8c8468", "pillar", "#cfc6a4", "#a79d7d"],
  ["#27304f", "#6f8f5a", "#4f6a3d", "#33402c", "mushroom", "#39d6c0", "#d8f5e6"], ["#22164a", "#8a4fb5", "#46455f", "#2b2640", "tree", "#ff7a1a", "#2a1d2e"],
  ["#2b2a78", "#b58cff", "#6a5cc9", "#4a3da8", "crystal", "#6ff0ff", "#ff7af0"], ["#ff5f4a", "#ffe58f", "#3fa9f5", "#f5c22e", "blocks", "#f0322b", "#2fbf4a"],
  ["#4a1410", "#ff7a2e", "#4b3532", "#2e2020", "rock", "#39292a", "#ff6a18"], ["#1a2c4c", "#6fd0e8", "#6d7d92", "#46556b", "pillar", "#8fa2ba", "#1ce4ff"],
  ["#2b9bff", "#ffffff", "#f4faff", "#cfe6ff", "cloud", "#ffffff", "#ffe38a"], ["#0b0a2a", "#4a2b8c", "#6b6690", "#453f6b", "crystal", "#ffd23a", "#b854ff"],
].map(([top, low, ground, hill, prop, one, two]) => ({ top, low, ground: rgb(ground), hill: rgb(hill), prop, one: rgb(one), two: rgb(two), dark: ["#22164a", "#0b0a2a", "#27304f", "#2b2a78", "#4a1410", "#1a2c4c"].includes(top) }));
export const lookOf = (zone) => LOOK[zone] || LOOK[0];
export const light = (stage, look) => {
  stage.fogColor = rgb(look.low);
  stage.sky = look.dark ? [0.72, 0.74, 1] : [0.78, 0.86, 1];
  stage.sunColor = look.dark ? [0.62, 0.58, 0.72] : [0.78, 0.74, 0.62];
};
export const shade = (c, k) => c.map((v) => Math.min(1, v * k));

// One thing that stands about in a zone, out of boxes.
export const prop = (b, look, x, y, z, s, n = 0) => {
  const { one, two } = look, at = (px, py, pz, sx, sy, sz, c, turn, glow) => b.push(x + px * s, y + py * s, z + pz * s, sx * s, sy * s, sz * s, c, turn, glow);
  switch (look.prop) {
    case "tree": at(0, 1.6, 0, 1, 3.2, 1, two); at(0, 4, 0, 4, 2.2, 4, one); at(0.3, 5.6, 0.2, 2.8, 1.6, 2.8, shade(one, 1.14)); break;
    case "pine": at(0, 1, 0, 1, 2, 1, two); at(0, 2.6, 0, 4.2, 1.6, 4.2, shade(one, 0.85)); at(0, 4.1, 0, 3, 1.6, 3, one); at(0, 5.6, 0, 1.8, 1.6, 1.8, shade(one, 1.15)); at(0, 6.8, 0, 0.8, 1, 0.8, shade(one, 1.25)); break;
    case "palm": for (let i = 0; i < 4; i++) at(i * 0.3, 0.8 + i * 1.5, 0, 0.9, 1.6, 0.9, shade(two, 1 + (i % 2) * 0.15)); for (let i = 0; i < 5; i++) { const a = i * 1.257 + n; at(1 + Math.cos(a) * 1.7, 6.3, Math.sin(a) * 1.7, 0.9, 0.5, 3.4, shade(one, 0.9 + (i % 2) * 0.2), [0.35, Math.PI / 2 - a, 0]); } break;
    case "cactus": at(0, 2.6, 0, 1.3, 5.2, 1.3, one); at(1.3, 2.6, 0, 1.6, 0.9, 0.9, one); at(1.8, 3.5, 0, 0.9, 1.8, 0.9, one); at(-1.2, 1.9, 0, 1.4, 0.9, 0.9, shade(one, 0.9)); at(-1.6, 2.6, 0, 0.9, 1.5, 0.9, shade(one, 0.9)); break;
    case "mushroom": at(0, 1.5, 0, 1.3, 3, 1.3, two); at(0, 3.5, 0, 4.4, 1.2, 4.4, one); at(0, 4.5, 0, 3, 1, 3, shade(one, 1.1)); at(1, 4.2, 2.1, 0.8, 0.5, 0.3, two); at(-1.1, 3.8, 2.2, 0.9, 0.5, 0.2, two); break;
    case "coral": for (let i = 0; i < 4; i++) { const h = 1.6 + ((n * 7 + i * 3) % 4); at(i * 1.1 - 1.6, h / 2, (i % 2) * 0.8, 0.8, h, 0.8, i % 2 ? one : two); at(i * 1.1 - 1.6, h, (i % 2) * 0.8, 1.2, 0.7, 1.2, shade(i % 2 ? one : two, 1.2)); } break;
    case "rock": at(0, 1, 0, 3.4, 2, 3, one, [0, n, 0]); at(0.5, 2.5, 0.2, 2.1, 1.4, 1.9, shade(one, 1.15), [0, n + 0.5, 0]); at(-1.5, 0.5, 1.4, 1.3, 1, 1.2, two, [0, n * 2, 0], two[0] > 0.9 ? 0.8 : 0); break;
    case "candy": at(0, 2.4, 0, 0.5, 4.8, 0.5, two); at(0, 5.6, 0, 2.9, 2.9, 0.9, one); at(0, 5.6, 0, 1.6, 1.6, 1.1, two); at(0, 5.6, 0, 0.7, 0.7, 1.3, one); break;
    case "pillar": { const h = 3 + (n * 5 % 4); at(0, 0.4, 0, 2.6, 0.8, 2.6, shade(one, 0.85)); at(0, h / 2, 0, 1.7, h, 1.7, one); at(0, h + 0.4, 0, 2.5, 0.8, 2.5, shade(one, 1.1)); at(0, h * 0.6, 0.86, 0.6, h * 0.5, 0.1, two, null, two[2] > 0.9 ? 1 : 0); break; }
    case "crystal": at(0, 2.4, 0, 1.3, 4.8, 1.3, one, [0.1, n, 0.14], 0.45); at(1.2, 1.4, 0.3, 0.9, 3, 0.9, two, [0, n, -0.34], 0.45); at(-1.1, 1.1, 0.5, 0.8, 2.4, 0.8, shade(one, 1.2), [0.2, n, 0.4], 0.45); break;
    case "blocks": at(0, 1, 0, 2, 2, 2, one, [0, n, 0]); at(2.1, 1, 0.3, 2, 2, 2, two, [0, n + 0.3, 0]); at(1, 3, 0.1, 2, 2, 2, [1, 0.78, 0.1], [0, n + 0.8, 0]); break;
    case "cloud": at(0, 1, 0, 4.4, 1.6, 2.6, one, null, 0.35); at(0.5, 2.1, 0, 2.5, 1.3, 2, one, null, 0.35); break;
  }
};
// The bit of its zone a Welter stands on, and that bit put down, turned with it.
export const island = (zone) => {
  const look = lookOf(zone), b = new Boxes(260);
  for (let i = 0; i < 3; i++) { const s = 26 - i * 1.6; b.push(0, -0.6 - i * 1.2, 0, s, 1.2, s, i === 0 ? look.ground : shade(i === 1 ? [0.55, 0.34, 0.18] : [0.42, 0.25, 0.13], 1), null, 0, 1, 2); }
  [[-10.5, -10.5], [10.5, -10.5]].forEach(([x, z], i) => prop(b, look, x, 0, z, 0.8, i + 1));
  return b;
};
export const setDown = (boxes, scene, turn, s) => {
  const c = Math.cos(turn), d = Math.sin(turn), v = scene.data;
  for (let i = 0; i < scene.count; i++) { const o = i * 15, x = v[o] * s, z = v[o + 2] * s; boxes.push(x * c + z * d, v[o + 1] * s, -x * d + z * c, v[o + 3] * s, v[o + 4] * s, v[o + 5] * s, [v[o + 9], v[o + 10], v[o + 11]], [v[o + 6], v[o + 7] + turn, v[o + 8]], v[o + 13], 1, 0); }
};
export const cloud = (b, x, y, z, s) => { const c = [1, 1, 1]; b.push(x, y, z, 9 * s, 2.4 * s, 5 * s, c, null, 0.7); b.push(x + 1.2 * s, y + 1.9 * s, z, 5 * s, 2 * s, 4 * s, c, null, 0.7); b.push(x - 3 * s, y + 1.1 * s, z + 0.6 * s, 3 * s, 1.8 * s, 3 * s, c, null, 0.7); };

// ----------------------------------------------------------------- Welters
// A Welter in a scene. `at` is its place on the ground, `k` its size.
export class Actor {
  constructor(animal, { coat = "plain", muts = [], at = [0, 0, 0], yaw = 0, k = 1 } = {}) {
    Object.assign(this, { animal, coat, muts, at, yaw, k, mesh: meshOf(animal), flash: 0, input: { speed: 0 }, lift: 0, tilt: 0, roll: 0 });
    this.motion = newMotion(animal, this.mesh);
    this.name = animal.key;
    this.pace = topPace(animal);
    const [sx, sy, sz] = animal.size;
    this.middle = mat.place([-(animal.mid - animal.lo[0]), 0, -sz / 2]);
    this.tall = sy * 0.2; this.long = sz * 0.2; this.wide = sx * 0.2;
    // Where a rope or a crown goes: the head's own box.
    const d = this.mesh.data, n = this.mesh.joints.findIndex((j) => j.kind === "head"), lo = [255, 255, 255], hi = [0, 0, 0];
    for (let i = 0; i < d.length; i += 8) if (d[i + 4] === Math.max(0, n)) for (let k2 = 0; k2 < 3; k2++) { lo[k2] = Math.min(lo[k2], d[i + k2]); hi[k2] = Math.max(hi[k2], d[i + k2]); }
    this.head = { n: Math.max(0, n), lo, hi };
    // The neck: what there is of the head close to its joint.
    const j = this.mesh.joints[this.head.n].at, nlo = [255, 255], nhi = [0, 0];
    for (let i = 0; i < d.length; i += 8) if (d[i + 4] === this.head.n && Math.abs(d[i + 2] - j[2]) < 3.6 && Math.abs(d[i] - j[0]) < 11) for (let q = 0; q < 2; q++) { nlo[q] = Math.min(nlo[q], d[i + q]); nhi[q] = Math.max(nhi[q], d[i + q]); }
    const ok = n > 0 && nhi[0] > nlo[0], wide = ok ? nhi[0] - nlo[0] : 12, high = ok ? Math.min(nhi[1] - nlo[1], wide * 1.5) : 12;
    this.collar = { at: ok ? [j[0], Math.min((nlo[1] + nhi[1]) / 2, j[1] + 4), j[2] + 1] : [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] - 4], r: Math.min(13, Math.max(wide, high) / 2 + 1.5) };
  }
  get scale() { return this.k * sizeOf(this.muts); }
  step(dt) {
    this.flash = Math.max(0, this.flash - dt * 3.2);
    this.joints = step(this.motion, this.input, dt);
    this.model = mat.mul(mat.place([this.at[0], this.at[1] + this.lift, this.at[2]], this.yaw, 0.2 * this.scale, this.tilt, this.roll), this.middle);
  }
  // A place on joint `n` (in blocks) in the world, and how it is turned.
  spot(n, p) {
    const m = mat.mul(this.model, this.joints.subarray(n * 16, n * 16 + 16));
    const at = [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]), s = Math.hypot(m[0], m[1], m[2]) || 1, t = Math.hypot(m[8], m[9], m[10]) || 1, u = Math.hypot(m[4], m[5], m[6]) || 1;
    return { at, turn: [Math.asin(Math.max(-1, Math.min(1, -m[9] / t))), Math.atan2(m[8] / t, m[10] / t), Math.atan2(m[1] / s, m[5] / u)], k: u };
  }
  neck() { return { ...this.spot(this.head.n, this.collar.at), r: this.collar.r * 0.2 * this.scale }; }
  get centre() { return [this.at[0], this.at[1] + this.lift + this.tall * this.scale * 0.5, this.at[2]]; }
  draw(stage, shadow = true, more) {
    const look = { coat: this.coat, flash: this.flash, tint: tintOf(this.muts), ...more };
    if (shadow) stage.drawWelter(this.animal, this.joints, this.model, look, 0.3);
    stage.drawWelter(this.animal, this.joints, this.model, look);
  }
}
const packOf = (zone) => (zone === "extra" ? "extra" : String(zone + 1).padStart(2, "0"));
export const animalOf = async (name) => { const w = WELTERS.get(name), pack = await loadPack(packOf(w ? w.zone : "extra")); return pack.get(name) || [...pack.values()][0]; };
export const preload = (zone) => loadPack(packOf(zone));

const TINTS = { golden: [1, 0.72, 0.08, 0.62], frost: [0.55, 0.88, 1, 0.42], void: [0.42, 0.12, 0.85, 0.5], shadow: [0.1, 0.07, 0.18, 0.72], toxic: [0.62, 0.92, 0.1, 0.42], inferno: [1, 0.32, 0.06, 0.4], glitched: [0.2, 0.95, 0.35, 0.3], storm: [0.3, 0.6, 1, 0.34] };
const tintOf = (muts) => { let t = null; for (const id of muts) if (TINTS[id]) t = t ? [...[0, 1, 2].map((i) => (t[i] + TINTS[id][i]) / 2), Math.max(t[3], TINTS[id][3])] : TINTS[id]; return t || [0, 0, 0, 0]; };

// What a Welter's mutations do round it, worked out from the time alone.
const fract = (v) => v - Math.floor(v), rnd = (i, s) => fract(Math.sin(i * 91.7 + s * 47.3) * 4375.85);
export const auras = (b, a, now) => {
  const [x, y, z] = [a.at[0], a.at[1] + a.lift, a.at[2]], s = a.scale, w = Math.max(a.wide, a.long) * s * 0.55, h = a.tall * s, seed = a.motion.seed, u = Math.max(0.28, 0.06 * h);
  for (const id of a.muts) {
    if (id === "inferno") for (let i = 0; i < 16; i++) { const t = fract(now * 0.75 + rnd(i, seed)), g = rnd(i, 2) * 6.28, r = w * (0.5 + 0.4 * rnd(i, 3)) * (1 - t * 0.5), c = u * 1.7 * (1 - t); b.push(x + Math.cos(g) * r, y + t * h * 1.15, z + Math.sin(g) * r, c, c * 1.3, c, t < 0.35 ? [1, 0.82, 0.2] : t < 0.7 ? [1, 0.42, 0.06] : [0.72, 0.12, 0.03], [t * 3, g, 0], 1); }
    else if (id === "frost") for (let i = 0; i < 14; i++) { const t = fract(now * 0.28 + rnd(i, seed)), g = rnd(i, 4) * 6.28 + now * 0.3, r = w * (0.5 + 0.6 * rnd(i, 5)), c = u * 0.8; b.push(x + Math.cos(g) * r, y + (1 - t) * h * 1.25, z + Math.sin(g) * r, c, c, c, i % 3 ? [1, 1, 1] : [0.6, 0.92, 1], [now + i, now * 0.7 + i, 0], 0.8); }
    else if (id === "toxic") for (let i = 0; i < 12; i++) { const t = fract(now * 0.42 + rnd(i, seed)), g = rnd(i, 6) * 6.28, r = w * (0.4 + 0.6 * rnd(i, 7)), c = u * (0.6 + 1.1 * t); b.push(x + Math.cos(g) * r, y + t * h * 1.1, z + Math.sin(g) * r, c, c, c, i % 2 ? [0.72, 0.95, 0.15] : [0.42, 0.72, 0.08], null, 0.9); }
    else if (id === "golden") for (let i = 0; i < 14; i++) { const t = fract(now * 0.6 + rnd(i, seed)), g = rnd(i, 8) * 6.28, r = w * (0.5 + 0.5 * rnd(i, 9)), c = u * Math.sin(t * Math.PI) * 1.1; b.push(x + Math.cos(g) * r, y + h * (0.1 + rnd(i, 10)), z + Math.sin(g) * r, c, c, c, i % 3 ? [1, 0.84, 0.22] : [1, 1, 0.86], [0.78, now * 2 + i, 0.78], 1); }
    else if (id === "void") for (let i = 0; i < 18; i++) { const t = fract(now * 0.36 + rnd(i, seed)), g = rnd(i, 11) * 6.28 + t * 5, r = w * 1.35 * (1 - t) + 0.2, c = u * 1.3 * (1 - t * 0.6); b.push(x + Math.cos(g) * r, y + h * (0.15 + 0.7 * rnd(i, 12)), z + Math.sin(g) * r, c, c, c, i % 2 ? [0.56, 0.16, 1] : [0.12, 0.03, 0.24], [g, now, 0], i % 2); }
    else if (id === "shadow") for (let i = 0; i < 12; i++) { const t = fract(now * 0.3 + rnd(i, seed)), g = rnd(i, 13) * 6.28 + now * 0.4, r = w * (0.6 + 0.4 * t), c = u * 2.2 * (1 - t); b.push(x + Math.cos(g) * r, y + t * h * 0.6, z + Math.sin(g) * r, c, c, c, i % 3 ? [0.1, 0.07, 0.16] : [0.3, 0.18, 0.5], [g, t, 0]); }
    else if (id === "twister") for (let i = 0; i < 34; i++) { const t = fract(i / 34 + now * 0.12), g = t * 22 + now * 5, r = w * (0.35 + 0.95 * t), c = u * 1.1; b.push(x + Math.cos(g) * r, y + t * h * 1.35, z + Math.sin(g) * r, c * 1.7, c * 0.6, c * 0.7, i % 2 ? [0.86, 0.9, 0.95] : [0.66, 0.71, 0.78], [0, -g, 0], 0.15); }
    else if (id === "storm") for (let i = 0; i < 4; i++) { const n = Math.floor(now * 2.4 + i * 0.25), g = rnd(n, i) * 6.28, r = w * 0.95; let px = x + Math.cos(g) * r, py = y + h * 1.25, pz = z + Math.sin(g) * r; const pts = [[px, py, pz]]; for (let k = 1; k < 6; k++) pts.push([px + (rnd(n + k, i) - 0.5) * u * 4, py - (k / 5) * h * 1.2, pz + (rnd(n + k, i + 9) - 0.5) * u * 4]); b.rope(pts, u * 0.26, [0.75, 0.93, 1], [0.35, 0.72, 1], 1); }
    else if (id === "glitched") for (let i = 0; i < 9; i++) { const n = Math.floor(now * 2.6 + i * 0.3), g = rnd(n, i) * 6.28, r = w * 0.8; b.push(x + Math.cos(g) * r, y + h * rnd(n, i + 20), z + Math.sin(g) * r, u * (1 + 4 * rnd(n, i + 3)), u * 0.45, u * 0.45, [[0.29, 0.91, 0.16], [0.04, 0.23, 0.03], [0.85, 1, 0.7]][i % 3], null, 1); }
    else if (id === "king" && a.joints) {
      const { n, lo, hi } = a.head, cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, r = Math.max(3, Math.min(hi[0] - lo[0], hi[2] - lo[2]) * 0.34), base = a.spot(n, [cx, hi[1] + 1, cz]), k = base.k;
      for (let i = 0; i < 8; i++) { const g = i / 8 * 6.283, p = a.spot(n, [cx + Math.cos(g) * r, hi[1] + 1, cz + Math.sin(g) * r]), q = a.spot(n, [cx + Math.cos(g) * r, hi[1] + 3.6, cz + Math.sin(g) * r]), turn = [base.turn[0], base.turn[1] - g, base.turn[2]]; b.push(...p.at, k * 1.2, k * 2.4, k * r * 0.85, [1, 0.75, 0.1], [0, base.turn[1] - g, 0], 0.25); if (i % 2 === 0) { b.push(...q.at, k * 1.2, k * 2.6, k * 1.5, [1, 0.8, 0.16], turn, 0.25); b.push(q.at[0], q.at[1] + k * 1.7, q.at[2], k * 1.4, k * 1.4, k * 1.4, [0.95, 0.16, 0.2], turn, 0.4); } }
    }
  }
};

// --------------------------------------------------------------- particles
export class Bits {
  constructor() { this.list = []; }
  add(at, v, { c = [1, 1, 1], s = 0.5, life = 1, fall = 30, glow = 0, floor = -1e9 } = {}) { if (this.list.length < 420) this.list.push({ at: [...at], v: [...v], c, s, life, full: life, fall, glow, floor, spin: between(-6, 6), turn: between(0, 6) }); }
  burst(at, n, colors, { speed = 16, s = 0.6, up = 10, ...more } = {}) { for (let i = 0; i < n; i++) { const g = between(0, 6.283), r = between(0.3, 1) * speed; this.add(at, [Math.cos(g) * r, between(0.2, 1) * up + up * 0.4, Math.sin(g) * r], { c: pick(colors), s: between(0.5, 1.2) * s, life: between(0.7, 1.5), ...more }); } }
  // `eye`: nothing is drawn right in front of it.
  step(dt, boxes, eye) {
    this.list = this.list.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.v[1] -= p.fall * dt;
      for (let i = 0; i < 3; i++) p.at[i] += p.v[i] * dt;
      if (p.at[1] < p.floor) { p.at[1] = p.floor; p.v[1] *= -0.4; p.v[0] *= 0.6; p.v[2] *= 0.6; }
      p.turn += p.spin * dt;
      const s = p.s * Math.min(1, p.life / p.full * 2.5);
      if (!eye || Math.hypot(p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]) > 4 + p.s * 5) boxes.push(...p.at, s, s, s, p.c, [p.turn, p.turn * 0.7, 0], p.glow);
      return true;
    });
  }
}
export const PARTY = ["#ffc21a", "#f0322b", "#35c61f", "#0a7dfb", "#ffffff", "#b854ff"].map(rgb);

// Words that come up over the page: STUMP says them.
let bubble = null, gone = 0;
export const say = (face, text, seconds = 5) => {
  if (!bubble) {
    bubble = document.createElement("div");
    bubble.className = "stump";
    bubble.setAttribute("role", "status");
    bubble.innerHTML = '<i></i><p></p><button type="button" aria-label="Close">×</button>';
    bubble.querySelector("button").onclick = () => bubble.classList.remove("on");
    document.body.append(bubble);
  }
  bubble.querySelector("i").style.backgroundPosition = { grin: "0 0", wow: "100% 0", point: "0 100%", cool: "100% 100%" }[face];
  bubble.querySelector("p").textContent = text;
  requestAnimationFrame(() => bubble.classList.add("on"));
  clearTimeout(gone);
  gone = setTimeout(() => bubble.classList.remove("on"), seconds * 1000);
};
