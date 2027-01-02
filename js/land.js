// A Welter somebody made, on the whole screen: it stands in the area they chose,
// the game's own (models/world.bin), or in a land of its own for "Somewhere new".
import { Boxes, Stage, loop, rgb } from "./gl.js";
import { Ground } from "./ledge/ground.js";
import { Actor, Bits, PARTY, calm } from "./world.js";
import { PALETTES } from "./mixer-words.js";
import { skyOf } from "./skies.js";
import { play } from "./sound.js";
import { round } from "./made.js";

const FLOOR = -17.9, FIRST = 10, LONG = 144, fract = (v) => v - Math.floor(v), rnd = (i, s = 1) => fract(Math.sin(i * 91.7 + s * 47.3) * 4375.85), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, t) => a + (b - a) * t;

// --------------------------------------------- the land nobody has been to
const SKY_NEW = { top: [0.3, 0.16, 0.72], low: [1, 0.66, 0.74], light: [1.02, 0.98, 1.02], stars: 0.35 };
const somewhere = () => {
  const P = [], put = (x, y, z, sx, sy, sz, color, more) => P.push({ at: [x, FLOOR + y, z], size: [sx, sy, sz], color, ...more });
  const [ground, rim, leaf, leaf2, trunk, gem, gem2] = [[58, 176, 168], [112, 66, 170], [255, 120, 180], [255, 176, 90], [92, 66, 150], [120, 255, 232], [255, 232, 110]];
  put(0, -3, 0, 260, 6, 260, ground, { studs: 2 }); put(0, -12, 0, 236, 14, 236, rim, { studs: 1 });
  for (let i = 0; i < 46; i++) {
    const a = rnd(i) * 6.283, r = 46 + 78 * rnd(i, 2), x = Math.cos(a) * r, z = Math.sin(a) * r, k = 0.8 + rnd(i, 3) * 1.3, one = i % 2 ? leaf : leaf2;
    if (i % 3 === 0) { put(x, 5 * k, z, 2.2 * k, 10 * k, 2.2 * k, trunk); put(x, 12 * k, z, 11 * k, 9 * k, 11 * k, one, { kind: 1 }); put(x + 4 * k, 9 * k, z + 2 * k, 6 * k, 5 * k, 6 * k, one, { kind: 1 }); }
    else if (i % 3 === 1) { const t = rnd(i, 4) * 0.5 - 0.25; put(x, 5 * k, z, 2.6 * k, 12 * k, 2.6 * k, i % 2 ? gem : gem2, { q: [t, 0, t * 0.6], glow: 1 }); put(x + 2.4 * k, 2.6 * k, z + k, 1.8 * k, 6.4 * k, 1.8 * k, i % 2 ? gem2 : gem, { q: [-t, 0, 0.18], glow: 1 }); }
    else { put(x, 2 * k, z, 9 * k, 4 * k, 9 * k, rim, { studs: 1 }); put(x, 5.5 * k, z, 6 * k, 3 * k, 6 * k, ground, { studs: 1 }); }
  }
  // Islands in the air, and two moons.
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + 0.3, r = 104 + 40 * rnd(i, 5), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 26 + 34 * rnd(i, 6), k = 9 + 10 * rnd(i, 7); put(x, y, z, 2 * k, 3, 2 * k, ground, { studs: 2 }); put(x, y - 3.6, z, 1.5 * k, 4.4, 1.5 * k, rim); put(x, y - 7.6, z, 0.9 * k, 4, 0.9 * k, rim); put(x, y + 5, z, 1.6, 8, 1.6, trunk); put(x, y + 11, z, 9, 8, 9, i % 2 ? leaf : leaf2, { kind: 1 }); }
  put(150, 110, -170, 46, 46, 46, [255, 236, 190], { kind: 1, glow: 1 }); put(-190, 84, -120, 24, 24, 24, [190, 240, 255], { kind: 1, glow: 1 });
  return P;
};

// ------------------------------------------------------------ the page's part
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let box = null, parts = null, stage, ground, boxes, bits, run, state = null, worldReady;
const close = () => {
  const s = state; state = null;
  if (box.open) box.close();
  if (!s) return;
  run?.hold(true); if (s.actor) stage.forget(s.actor.animal); document.documentElement.style.overflow = ""; s.closed(s.left);
};
const open = () => {
  if (box) return true;
  box = el("dialog", "land");
  const canvas = el("canvas"), top = el("div", "over"), low = el("div", "under"), shut = el("button", "shut", "×");
  parts = { canvas, place: el("p", "area"), name: el("h2"), text: el("p", "like"), said: el("p", "told"), go: el("button", "btn play"), again: el("button", "btn plain"), low, shut };
  canvas.setAttribute("aria-hidden", "true"); shut.type = parts.go.type = parts.again.type = "button"; shut.setAttribute("aria-label", "Close"); parts.said.setAttribute("role", "status");
  const row = el("div", "picks"); row.append(parts.go, parts.again);
  top.append(parts.place, parts.name); low.append(parts.text, parts.said, row);
  box.append(canvas, top, low, shut); document.body.append(box);
  try { stage = new Stage(canvas, { alpha: false, most: 2 }); ground = new Ground(stage); } catch { box.remove(); box = null; return false; }
  boxes = new Boxes(1600); bits = new Bits();
  shut.onclick = close;
  // (Esc and a phone's Back close it too. The event can come late, when the next one is already up.)
  box.addEventListener("close", () => { if (!box.open) close(); });
  let held = null;
  canvas.addEventListener("pointerdown", (e) => { held = { x: e.clientX, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!held || !state) return; const d = e.clientX - held.x; held.far += Math.abs(d); held.x = e.clientX; state.turn += d * 0.011; state.touched = true; });
  const end = () => { if (held && held.far < 8 && state?.actor && state.born > 1.2) { state.joy = 0; play("pop", 4); } held = null; };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", () => { held = null; });
  run = loop(canvas, frame); run.hold(true);
  return true;
};
// The tallest thing beside the lane in a zone: its landmark. The view looks towards it.
const marks = new Map();
const landmark = (zone) => {
  if (marks.has(zone)) return marks.get(zone);
  const raw = ground.raw, v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), from = FIRST + zone * LONG; let best = [0, from + 72, 80];
  for (let i = 0; i < ground.count; i++) { const o = i * 44, t = v.getFloat32(o, true), l = v.getFloat32(o + 8, true), y = v.getFloat32(o + 4, true) + v.getFloat32(o + 16, true) / 2; if (t > from + 8 && t < from + LONG - 8 && Math.abs(l) > 52 && y > best[0]) best = [y, t, l]; }
  marks.set(zone, best);
  return best;
};
const settle = (s) => {
  if (s.zone < 0) { s.spot = [0, FLOOR, 0]; s.way = 0.5; ground.extra.has("new") || ground.put("new", somewhere()); return; }
  // (In the middle of the lane, which is always clear, looking up it with the landmark ahead.)
  const [, t, l] = landmark(s.zone), from = FIRST + s.zone * LONG, side = Math.sign(l) || 1;
  s.spot = [clamp(t - 64, from + 24, from + 92), FLOOR, -side * 3];
  s.way = side * 0.13;
};

// How far up or down to look from `far` studs away so that the Welter's front feet and its
// top sit evenly in the free part of the screen `gap`, and how much of that part it fills.
const aim = (far, up, tall, girth, half, gap) => {
  const near = Math.max(1, Math.cos(up) * far - girth * 0.5), high = Math.max(1.6, tall * 0.5 + Math.sin(up) * far), foot = Math.atan2(-high, near), top = Math.atan2(tall - high, near + girth * 0.1), want = (1 - gap[0] - gap[1]) * half;
  let p = (foot + top) / 2;
  for (let i = 0; i < 6; i++) p += ((Math.tan(foot - p) + Math.tan(top - p)) / 2 - want) * 0.9;
  return { p, full: (Math.tan(top - p) - Math.tan(foot - p)) / (2 * half * (gap[1] - gap[0])) };
};
const frame = (dt, now) => {
  const s = state;
  if (!s || stage.lost) return;
  stage.fit();
  // (A weak phone draws fewer dots before it drops frames.)
  s.spent = s.spent * 0.94 + dt * 0.06; if (++s.frames % 60 === 0 && s.spent > 1 / 34 && stage.most > 0.9) stage.most -= 0.3;
  if (!s.spot) { if (s.zone >= 0 && !ground.raw) { stage.begin([0, 9, 30], [0, 6, 0], 40, 0.5, 400, [0.25, 0.6, 0.95, 1]); return; } settle(s); }
  s.t += dt;
  const a = s.actor, ready = !!a, [x, y, z] = s.spot, sky = s.zone < 0 ? SKY_NEW : skyOf(s.zone), slim = stage.aspect < 1;
  if (ready) s.born += dt;
  const sway = calm.matches ? 0 : Math.sin(s.t * 0.3) * 0.1;
  // ---- where the view is: near enough that all of it fits between the words.
  const fov = slim ? 54 : 46, half = Math.tan((fov * Math.PI) / 360), k = ready ? s.k : 1, tall = ready ? (a.tall + (a.animal.hover ? 2 : 0)) * k : 9, girth = ready ? Math.hypot(a.wide, a.long) * k : 12;
  // (The free part of the screen: from under its name to over its words.)
  if (ready && (!s.gap || s.frames % 20 === 0)) { const all = innerHeight, a0 = parts.name.getBoundingClientRect().bottom / all, b0 = parts.low.getBoundingClientRect().top / all; s.gap = b0 - a0 > 0.2 ? [a0 + 0.012, b0 - 0.012] : [0.16, 0.8]; }
  const gap = s.gap || [0.2, 0.8]; let want = girth / (2 * half * stage.aspect * (slim ? 0.96 : 0.62)) + girth * 0.36;
  for (let i = 0; i < 90 && aim(want, 0.15, tall * 1.04, girth, half, gap).full > 0.98; i++) want *= 1.04;
  s.far = s.far ? mix(s.far, want, 1 - Math.exp(-dt * 4)) : want;
  // (The Farm starts at the fence: the view stays on its side of it.)
  if (ready && !s.stood) { s.stood = true; if (s.zone === 0) s.spot[0] = Math.max(s.spot[0], FIRST + 9 + want); s.far = want; if (!calm.matches) bits.burst([s.spot[0], y + tall * 0.5, z], 90, s.colors.concat(PARTY), { speed: 22 * k, up: 18 * k, s: 0.8 * k, glow: 0.4, floor: FLOOR + 0.2 }); return frame(0, now); }
  const swoop = calm.matches ? 1 : smooth(s.t / 1.9), g = s.way + sway + (1 - swoop) * 0.35, far = Math.min(s.far * mix(1.7, 1, swoop), s.zone === 0 ? x - FIRST - 3 : 1e3) * (ready && s.born < 0.5 && !calm.matches ? 1 - 0.14 * Math.sin(Math.min(1, s.born / 0.5) * Math.PI) : 1), up = mix(0.62, 0.15, swoop);
  const mid = [x, y + tall * 0.5, z], shake = ready && s.born < 0.5 && !calm.matches ? (0.5 - s.born) * 1.1 : 0;
  const eye = [mid[0] - Math.cos(g) * Math.cos(up) * far, Math.max(y + 1.6, mid[1] + Math.sin(up) * far + Math.sin(now * 71) * shake), clamp(mid[2] - Math.sin(g) * Math.cos(up) * far, s.zone < 0 ? -200 : -34, s.zone < 0 ? 200 : 34) + Math.sin(now * 83) * shake];
  const flat = Math.hypot(mid[0] - eye[0], mid[2] - eye[2]), look = [mid[0], eye[1] + Math.tan(aim(far, up, tall, girth, half, gap).p) * flat, mid[2]];
  const long = 420;
  ground.fogColor = stage.fogColor = sky.low; ground.fog = stage.fog = [long * 0.5, long]; ground.light = sky.light;
  stage.sun = [0.24, 0.9, 0.36]; stage.sky = sky.light.map((v, i) => v * [0.98, 1, 1.06][i]); stage.earth = [0.56, 0.56, 0.6]; stage.sunColor = [0.34, 0.32, 0.26]; stage.floor = FLOOR + 0.02;
  stage.begin(eye, look, fov, 0.5, long + 240, [0, 0, 0, 1]);
  ground.drawSky(sky.top, sky.low, fov, sky.stars, now, sky.stars > 0.3 ? 0.2 : 1);
  const back = FIRST + s.zone * LONG;
  if (s.zone < 0) ground.drawThing("new", {}); else ground.draw(back - LONG, back + LONG * 2.4);
  // ---- the Welter, or the blocks that come together
  boxes.clear();
  if (ready) {
    const u = Math.min(1, s.born / 0.55), pop = calm.matches ? 1 : u < 1 ? Math.max(0.04, 1 + 2.9 * (u - 1) ** 3 + 1.9 * (u - 1) ** 2) : 1;
    a.k = k * pop; a.at = [x, y, z];
    // It looks at the one who made it, and a drag turns it round.
    const to = Math.atan2(eye[0] - x, eye[2] - z) + 0.5 + (s.touched ? 0 : Math.sin(s.born * 0.5) * 0.35) + s.turn, d = ((to - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; a.yaw += d * (1 - Math.exp(-dt * (s.touched ? 14 : 3)));
    a.lift = a.animal.hover ? 2 + Math.sin(now * 1.7) * 0.5 : 0;
    a.input = { speed: 0, calm: calm.matches };
    if (s.joy !== undefined) { s.joy += dt * 1.6; if (s.joy >= 1) { s.joy = undefined; s.hops = (s.hops || 1) - 1; if (s.hops > 0) s.joy = 0; } else { a.input.joy = s.joy; a.lift += Math.sin(s.joy * Math.PI) * 2.4 * k; } }
    a.step(dt);
    a.draw(stage, true, { alpha: a.animal.alpha });
    round(boxes, a, now);
    if (!calm.matches) { s.next -= dt; if (s.next < 0) { s.next = 0.9 + Math.random() * 1.4; const b = Math.random() * 6.28; if (s.born < 9) bits.burst([x + Math.cos(b) * girth * 0.8, y + tall * (0.7 + Math.random() * 0.7), z + Math.sin(b) * girth * 0.8], 20, [PARTY[Math.floor(Math.random() * 6)], [1, 1, 1]], { speed: 9, up: 7, s: 0.4 * Math.max(1, k), fall: 14, glow: 1 }); } }
  } else if (!calm.matches || s.t > 0) {
    for (let i = 0; i < 64; i++) { const u = fract(rnd(i) + s.t * 0.8), b = rnd(i, 2) * 6.28 + u * 7 + s.t * 2, r = 15 * (1 - u) ** 1.5 + 1.6, q = 1 + 0.8 * rnd(i, 3); boxes.push(x + Math.cos(b) * r, y + 5 + (rnd(i, 4) - 0.5) * 12 * (1 - u * 0.75) + 1, z + Math.sin(b) * r, q, q, q, s.colors[i % s.colors.length], [b, u * 5, 0], 0.35); }
  }
  bits.step(dt, boxes, eye);
  stage.drawBoxes(boxes);
  if (s.zone >= 0) ground.draw(back - LONG, back + LONG * 2.4, { clear: true });
};

/** Fills the screen with somebody's Welter. `idea`: { name, zone, text }; `zone`: its area's number, -1 for
 * somewhere new; `body`: a promise of its animal; `sent`: a promise of the words to say once it is posted
 * (or null to take it all down again). -> what was pressed last: "go", "again" or "". */
export const present = ({ idea, place, zone, body, sent, go, again }) => new Promise((done) => {
  if (!open()) { done("no"); return; }
  worldReady ||= ground.load("models/world.bin").catch(() => { worldReady = null; });
  const s = (state = { zone, t: 0, born: 0, turn: 0, k: 1, next: 0.4, frames: 0, spent: 0.016, colors: (PALETTES[zone] || PALETTES[16]).flat().map(rgb), left: "", closed: done });
  stage.most = 2; bits.list.length = 0;
  parts.place.textContent = place; parts.name.textContent = ""; parts.name.setAttribute("aria-label", idea.name); parts.text.textContent = idea.text; parts.said.textContent = "";
  parts.go.textContent = go; parts.again.textContent = again; parts.again.hidden = !again;
  parts.go.onclick = () => { s.left = "go"; close(); }; parts.again.onclick = () => { s.left = "again"; close(); };
  box.classList.remove("out"); box.classList.add("making");
  document.documentElement.style.overflow = "hidden";
  box.showModal(); run.hold(false); play("suck");
  const wait = (ms) => new Promise((f) => setTimeout(f, ms));
  (async () => {
    const [animal, words] = await Promise.all([body, sent, wait(calm.matches ? 0 : 1500), zone < 0 ? null : Promise.race([worldReady, wait(6000)])]);
    if (state !== s) return;
    if (words === null) { close(); return; }
    if (!animal) { s.left = "no"; close(); return; }
    s.actor = new Actor(animal, { at: [0, FLOOR, 0] });
    // How big they said it is, next to everything round it.
    s.k = clamp((animal.scale || 1) * 1.15, 0.7, 2); s.hops = 2;
    s.actor.yaw = Math.PI;
    if (!calm.matches) { s.actor.flash = 1; setTimeout(() => { if (state === s) s.joy = 0; }, 700); }
    box.classList.remove("making"); box.classList.add("out"); play("win"); setTimeout(() => { if (state === s) play("roar"); }, 750);
    parts.said.textContent = words || "";
    parts.name.replaceChildren(...idea.name.split(" ").map((w, n) => { const b = el("span", "w"); b.ariaHidden = "true"; b.append(...[...w].map((c, i) => { const q = el("span", "", c); q.style.animationDelay = `${(n * 4 + i) * 0.045}s`; return q; })); return b; }).flatMap((b, n) => (n ? [" ", b] : [b])));
    parts.go.focus({ preventScroll: true });
  })();
});
