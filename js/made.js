// The bodies of the Welters on ideas.html, invented or typed by a visitor: the one
// that spins on the inventor's card, and the small pictures on the ideas. mixer.js
// makes them; land.js puts one on the whole screen.
import { Boxes, Stage, loop, rgb } from "./gl.js";
import { PALETTES, ours } from "./mixer-words.js";
import { Actor, Bits, auras, calm, island, light, lookOf, setDown } from "./world.js";

export const able = (() => { try { return "DecompressionStream" in window && !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();

// ------------------------------------------------------------ making one
const first = (text) => text.replace("T. rex", "T rex").split(/\.\s/)[0];
/** What a body is made from: an idea's area (-1: somewhere new), its name and all its words.
 * A line of the inventor's counts only up to its first full stop: the rest is habits. */
export const madeFrom = ({ name, zone, text }) => { const z = typeof zone === "number" ? zone : ZONES.findIndex((one) => one.name === zone); return ours(text) ? { zone: z, text: first(text) + ". ", name: "" } : { zone: z, text: text.trim().replace(/\s+/g, " "), name: name.trim() }; };

const made = new Map(), asked = new Map();
let helper, number = 0;
const ask = async (zone, text, name) => {
  if (helper === undefined) {
    try {
      helper = new Worker(new URL("./made-worker.js", import.meta.url), { type: "module" });
      helper.onmessage = ({ data }) => { const f = asked.get(data.id); asked.delete(data.id); f?.(data); };
      // (An old browser without module workers: it is made here instead.)
      helper.onerror = () => { helper = null; for (const f of asked.values()) f({ gone: true }); asked.clear(); };
    } catch { helper = null; }
  }
  if (helper) {
    const got = await new Promise((done) => { const id = ++number; asked.set(id, done); helper.postMessage({ id, zone, text, name }); });
    if (got.no) throw new Error(got.no);
    if (!got.gone) return got.a;
  }
  return (await import("./made-worker.js")).make(zone, text, name);
};
/** -> the body of an idea, or null. The same words always get the same one. */
export const bodyOf = (idea) => {
  const { zone, text, name } = madeFrom(idea), key = `${zone}/${name}/${text}`;
  if (!made.has(key)) {
    made.set(key, ask(zone, text, name).catch((e) => { made.delete(key); throw e; }));
    if (made.size > 40) made.delete(made.keys().next().value);
  }
  return made.get(key);
};

// ------------------------------------------------------- what goes on round it
const fract = (v) => v - Math.floor(v), rnd = (i, s = 1) => fract(Math.sin(i * 91.7 + s * 47.3) * 4375.85);
// What comes out of its mouth: [its colors, how fast, how it falls, how much it glows].
const BREATHS = { fire: [[[1, 0.86, 0.24], [1, 0.5, 0.08], [0.9, 0.16, 0.04]], 1, 0.6, 1], ice: [[[1, 1, 1], [0.7, 0.94, 1], [0.4, 0.8, 1]], 1, -0.3, 0.8], water: [[[0.5, 0.86, 1], [0.2, 0.6, 1], [0.85, 0.97, 1]], 1, -2.2, 0.3], zap: [[[1, 1, 0.5], [0.7, 0.95, 1], [1, 1, 1]], 1.7, 0, 1], goo: [[[0.66, 0.95, 0.2], [0.42, 0.75, 0.1], [0.85, 1, 0.5]], 0.8, -2, 0.5], dark: [[[0.35, 0.16, 0.6], [0.14, 0.08, 0.26], [0.7, 0.4, 1]], 0.8, 0.4, 0.5], candy: [[[1, 0.35, 0.6], [0.35, 0.8, 1], [1, 0.9, 0.3], [0.45, 0.95, 0.4]], 1, -1, 0.3], laser: [[[1, 0.2, 0.25]], 1, 0, 1] };
const breathe = (boxes, actor, t, kind) => {
  const { lo, hi, n } = actor.head, k = actor.k, [colors, fast, fall, glow] = BREATHS[kind] || BREATHS.fire, at = actor.spot(n, [(lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * (kind === "laser" ? 0.66 : 0.3), hi[2] + 1]).at, dx = Math.sin(actor.yaw), dz = Math.cos(actor.yaw), u0 = fract(t / 3.4);
  // (A breath, then a rest.)
  if (u0 > 0.62) return;
  const on = Math.min(1, u0 * 9, (0.62 - u0) * 7);
  if (kind === "laser") { for (const s of [1, -1]) { const w = (hi[0] - lo[0]) * 0.05 * k; boxes.push(at[0] + dz * s * w + dx * 9 * k, at[1], at[2] - dx * s * w + dz * 9 * k, 0.42 * k * on, 0.42 * k * on, 18 * k, [1, 0.3, 0.34], [0, actor.yaw, 0], 1); } return; }
  for (let i = 0; i < 44; i++) { const u = fract(t * 1.5 * fast + rnd(i)), far = u * 9 * k, wide = (0.3 + u * 2.2) * k, a = rnd(i, 2) * 6.28, s = (0.4 + 0.85 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * k * on * (0.6 + 0.6 * rnd(i, 3)), c = colors[Math.min(colors.length - 1, Math.floor(u * colors.length + rnd(i, 4) * 0.8))]; boxes.push(at[0] + dx * far + dz * Math.cos(a) * wide * 0.6, at[1] + Math.sin(a) * wide * 0.5 + fall * u * u * 3 * k, at[2] + dz * far - dx * Math.cos(a) * wide * 0.6, s, s, s, c, [u * 5 + i, a, 0], glow); }
};
export const round = (boxes, actor, t) => {
  const a = actor.animal, w = Math.max(actor.wide, actor.long) * 0.5 * actor.k, h = actor.tall * actor.k, [x, y, z] = [actor.at[0], actor.at[1] + actor.lift, actor.at[2]];
  if (actor.k < 0.3) return;
  if (a.float?.startsWith("breath:")) breathe(boxes, actor, t, a.float.slice(7));
  if (a.aura) auras(boxes, Object.create(actor, { muts: { value: [a.aura] } }), t);
  if (a.float === "bubbles") for (let i = 0; i < 26; i++) { const u = fract(t * 0.14 + rnd(i)), g = rnd(i, 2) * 6.28 + t * 0.4, r = w * (0.7 + 0.5 * rnd(i, 3)), s = (0.35 + 0.6 * rnd(i, 4)) * Math.min(1, (1 - u) * 5); boxes.push(x + Math.cos(g) * r, y + u * h * 1.25, z + Math.sin(g) * r, s, s, s, i % 3 ? [0.62, 0.92, 1] : [1, 1, 1], [t + i, t * 0.6 + i, 0], 0.5); }
  if (a.float === "planet") { const g = t * 0.9, r = w * 1.15, px = x + Math.cos(g) * r, pz = z + Math.sin(g) * r, py = y + h * 0.72; for (let i = -2; i <= 2; i++) { const s = 2.2 * Math.sqrt(1 - (i / 2.9) ** 2); boxes.push(px, py + i * 0.44, pz, s, 0.44, s, i % 2 ? [1, 0.72, 0.3] : [1, 0.52, 0.24], [0, t, 0], 0.15); } for (let i = 0; i < 14; i++) { const c = (i / 14) * 6.28 + t; boxes.push(px + Math.cos(c) * 1.9, py + Math.sin(c) * 0.5, pz + Math.sin(c) * 1.9, 0.5, 0.18, 0.5, [0.8, 0.94, 1], [0, -c, 0], 0.4); } }
  if (a.float === "smoke") for (const side of [1, -1]) for (let i = 0; i < 7; i++) { const u = fract(t * 0.5 + i / 7), s = 0.5 + u * 1.3, p = actor.spot(actor.head.n, [side > 0 ? actor.head.hi[0] : actor.head.lo[0], actor.head.hi[1] - 3, (actor.head.lo[2] + actor.head.hi[2]) / 2]).at, out = actor.yaw; boxes.push(p[0] + Math.cos(out) * side * u * 3, p[1] + u * 3.4, p[2] - Math.sin(out) * side * u * 3, s * (1 - u * 0.4), s * (1 - u * 0.4), s * (1 - u * 0.4), [0.5 - u * 0.1, 0.48 - u * 0.1, 0.52 - u * 0.1], [u * 3, i, 0]); }
};
const framed = (stage, actor, fov, tip, room = 1) => {
  const tall = actor.tall, girth = Math.hypot(actor.wide, actor.long) * 0.92;
  const far = Math.max(tall * 1.22, girth / Math.max(0.6, stage.aspect)) * room / (2 * Math.tan(fov * Math.PI / 360)) + girth * 0.42;
  stage.begin([0, tall * 0.48 + Math.sin(tip) * far, Math.cos(tip) * far], [0, tall * 0.48, 0], fov, 0.5, 600);
};

// ------------------------------------------------------- the one that spins
/** `box`: the place for it on the page. -> { mix(zone), show(animal, zone, quiet) } */
export const spinner = (box) => {
  const canvas = document.createElement("canvas"), hint = document.createElement("p");
  canvas.tabIndex = 0; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "The new Welter in 3D. Drag or use the arrow keys to turn it.");
  hint.textContent = "Drag to spin"; hint.className = "hint";
  box.classList.add("solid"); box.replaceChildren(canvas, hint);
  const stage = new Stage(canvas), boxes = new Boxes(900), bits = new Bits();
  let actor = null, scene, turn = 0.6, tip = 0.2, spin = 0, held = null, mixing = 0, colors = [], born = 9;
  const hop = () => { if (actor && born > 1) actor.joy = 0; };
  canvas.addEventListener("pointerdown", (e) => { held = { x: e.clientX, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!held) return; const dx = e.clientX - held.x; held.far += Math.abs(dx); turn += dx * 0.012; spin = dx * 0.5; held.x = e.clientX; if (held.far > 20) hint.classList.add("off"); });
  canvas.addEventListener("pointerup", () => { if (held && held.far < 8) hop(); held = null; }); canvas.addEventListener("pointercancel", () => { held = null; });
  canvas.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") turn -= 0.3; else if (e.key === "ArrowRight") turn += 0.3; else if (e.key === " " || e.key === "Enter") hop(); else return; e.preventDefault(); });
  loop(canvas, (dt, t) => {
    stage.fit();
    if (!scene || stage.lost) return;
    if (!held) { turn += spin * dt; spin += ((calm.matches ? 0 : 0.5) - spin) * Math.min(1, dt * 1.5); }
    boxes.clear();
    if (mixing) {
      // Blocks in its zone's colors fly together until it is ready.
      mixing += dt;
      stage.begin([0, 9, 30], [0, 5, 0], 34, 0.5, 600);
      setDown(boxes, scene, turn, 1);
      for (let i = 0; i < 46; i++) { const u = fract(rnd(i) + mixing * 0.9), g = rnd(i, 2) * 6.28 + u * 7 + mixing * 2, r = 9 * (1 - u) ** 1.5 + 1.1, s = 0.9 + 0.7 * rnd(i, 3); boxes.push(Math.cos(g) * r, 5 + (rnd(i, 4) - 0.5) * 9 * (1 - u * 0.75), Math.sin(g) * r, s, s, s, colors[i % colors.length], [g, u * 5, 0], 0.15); }
      stage.drawBoxes(boxes);
      return;
    }
    if (!actor) return;
    born += dt;
    const u = Math.min(1, born / 0.5), a = actor.animal;
    actor.k = calm.matches ? 1 : u < 1 ? Math.max(0.05, 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2) : 1;
    actor.input = { speed: 0 };
    if (actor.joy !== undefined) { actor.joy += dt * 1.7; if (actor.joy >= 1) actor.joy = undefined; else actor.input.joy = actor.joy; }
    framed(stage, actor, 32, tip, 0.86);
    actor.yaw = turn;
    actor.lift = a.hover ? 2 + Math.sin(t * 1.7) * 0.5 : 0;
    actor.step(dt);
    setDown(boxes, scene, turn, Math.max(0.8, Math.min(2.4, Math.hypot(actor.wide, actor.long) / 20)));
    stage.drawBoxes(boxes);
    actor.draw(stage, true, { alpha: a.alpha });
    boxes.clear();
    round(boxes, actor, t);
    bits.step(dt, boxes);
    stage.drawBoxes(boxes);
  });
  const dress = (zone) => { const look = lookOf(zone); box.style.background = `linear-gradient(${look.top},${look.low} 80%)`; scene = island(zone); colors = PALETTES[zone].flat().map(rgb); light(stage, look); };
  return {
    mix(zone) { dress(zone); mixing = 0.01; },
    show(animal, zone, quiet) {
      if (actor && actor.animal !== animal) stage.forget(actor.animal);
      dress(zone); mixing = 0; born = quiet ? 9 : 0; turn = 0.6;
      actor = new Actor(animal, { yaw: turn });
      if (!quiet && !calm.matches) { actor.flash = 1; bits.burst([0, actor.tall * 0.5, 0], 40, colors, { speed: 14, up: 13, s: 0.7, glow: 0.4, floor: 0.2 }); }
    },
  };
};

// --------------------------------------------------- the small pictures
const SIDE = 224, pictures = new Map();
let booth = null, turnOf = Promise.resolve();
const zoneOf = (one) => madeFrom(one).zone;
const picture = async (one) => {
  const animal = await bodyOf(one);
  if (!animal) return null;
  if (!booth) { const c = document.createElement("canvas"); c.width = c.height = SIDE; booth = new Stage(c); }
  if (booth.lost) return null;
  booth.aspect = 1;
  const actor = new Actor(animal, { yaw: 0.62 });
  actor.lift = animal.hover ? 2 : 0;
  actor.step(0);
  light(booth, lookOf(zoneOf(one)));
  framed(booth, actor, 28, 0.2, 0.8);
  actor.draw(booth, false, { alpha: animal.alpha });
  const src = booth.canvas.toDataURL("image/png");
  booth.forget(animal);
  return src;
};
/** Puts a Welter's own picture over its black shape `i`, once it is made. */
export const colorIn = (i, one) => {
  const own = madeFrom(one), key = `${own.zone}/${own.name}/${own.text}`, wear = (src) => { if (src) { i.className = "own"; i.style.cssText = `background:url(${src}) center/contain no-repeat`; } };
  const ready = pictures.get(key);
  if (typeof ready === "string") { wear(ready); return; }
  if (!ready) pictures.set(key, turnOf = turnOf.then(() => picture(one)).then((src) => { pictures.set(key, src || ""); return src; }, () => { pictures.delete(key); return null; }));
  return pictures.get(key)?.then?.(wear);
};
