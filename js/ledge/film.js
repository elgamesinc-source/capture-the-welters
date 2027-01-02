// The opening film: ten seconds about you. Welters run at you and leap over
// your head, a giant smashes out of the wall, you rope it, are dragged down the
// lane, ride it, and are thrown all the way home. Times and places are the
// game's own (StampedeLedgeFilm); it is played once, and SKIP is there from
// the first moment.
import * as R from "./rules.js";
import { DROP, TAU, add3, clamp, mix, mix3 } from "./scene.js";
import { play } from "../sound.js";
const P = R.D.place, T = { smash: 1.5, stand: 2.25, roar: 2.3, hush: 2.95, cast: 2.9, caught: 3.35, bolt: 3.5, yank: 3.7, floor: 4.25, ride: 5.3, throw: 7, land: 8.2, home: 8.7, over: 10 };
const TALL = 40, OUT = 57, RUN = 100, BEHIND = 54, RUNNERS = 8, BITS = 20, BUCK = 0.56, FOV = 62;
export const GIANT = "bonerex";
const SAYS = [[0.25, T.smash, "WHAT IS THAT?!"], [T.stand - 0.1, T.cast - 0.1, "A GIANT!"], [T.cast - 0.1, T.yank, "ROPE IT!"], [T.yank, T.ride, "HOLD ON!"], [T.ride, T.throw, "YOU'RE RIDING IT!"], [T.throw, T.land, "WAAAAAH!"], [T.home, T.over, "NOW IT'S YOUR TURN!"]];
const HEARD = [[0, "boom"], [1.62, "boom"], [2.28, "roar", 0.6], [2.9, "throw"], [3.35, "hook"], [3.68, "yank", 2], [4.25, "boom"], [5.35, "roar", 0.8], [6.98, "throw"], [8.2, "boom"], [8.75, "good"]];
const smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1), frac = (v) => v - Math.floor(v);
const ran = (t) => { const s = Math.max(t - T.bolt, 0), up = 0.5; return RUN * (s < up ? (s * s) / (2 * up) : s - up / 2); };

export class Film {
  constructor(scene, ui, done) {
    const at = scene.hunter.at, zone = R.zoneOf(GIANT);
    Object.assign(this, { s: scene, ui, done, t: 0, feet: [at[0], 0, at[2]], hand: at[2] > 0 ? 1 : -1, heard: 0, said: "", giant: scene.beast(GIANT, zone), seat: { up: TALL * 0.74, back: 0, tall: TALL } });
    this.run = Array.from({ length: RUNNERS }, (_, i) => scene.beast(R.D.zones[0].species[i], 1));
    this.home = { eye: [...scene.cam.eye], at: [...scene.cam.at], fov: scene.cam.fov };
    ui.view("film"); ui.skip(true);
  }
  press() { if (this.t > 0.3) this.end(); }
  place(along, lateral, up) { return [along, up - DROP, lateral]; }
  // (Down the middle of the lane once it runs.)
  beside(lateral, along) { return lateral * (1 - smooth((along - 10) / 80)); }
  giantAt(t) {
    const z0 = this.feet[2], u = part(t, T.smash, T.stand), aside = -(P.laneHalf + z0 * 0.5 * this.hand + 32) * (1 - u) ** 2 * this.hand, along = this.feet[0] + OUT + ran(t), lateral = this.beside(z0 * 0.5, along - this.feet[0] - OUT) + aside;
    const turn = Math.PI / 2 + (Math.PI / 2) * smooth(part(t, T.stand - 0.3, T.stand + 0.12)) + Math.PI * smooth(part(t, T.caught + 0.08, T.yank + 0.08)), fx = Math.cos(turn), fz = Math.sin(turn) * this.hand;
    let hop = 0, tilt = 0;
    if (t >= T.ride) { const beat = (t - T.ride) / BUCK, hard = (0.8 + 0.25 * beat) * (1 - smooth((t - T.throw) / 0.4)); hop = 5 * Math.sin(Math.PI * beat) ** 2 * hard; tilt = 0.17 * Math.sin(TAU * beat) * hard; } else tilt = 0.16 * smooth((t - T.roar) / 0.2) * (1 - smooth((t - T.hush) / 0.3));
    return { feet: this.place(along, lateral, hop), base: this.place(along, lateral, 0), face: [fx, 0, fz], yaw: Math.atan2(fx, fz), tilt, roar: smooth((t - T.roar) / 0.16) * (1 - smooth((t - T.hush + 0.1) / 0.25)), speed: t > T.bolt ? 30 : t < T.stand ? 24 : 0, shown: t > T.smash + 0.1 };
  }
  // Their body's middle on its back: off it at the top of every buck.
  rider(t) { const g = this.giantAt(t), beat = (t - T.ride) / BUCK, air = 1.6 * Math.max(Math.sin(TAU * (beat - 0.3)), 0), up = this.seat.up + 2.2 + air, back = this.seat.back; return [g.feet[0] - g.face[0] * back, g.feet[1] + up, g.feet[2] - g.face[2] * back]; }
  hunterAt(t) {
    const f = this.feet, chest = [f[0], 3, f[2]], yaw = Math.PI / 2;
    if (t < T.yank) { const duck = smooth(t / 0.5) * (1 - smooth((t - 1.55) / 0.4)); return t < T.cast - 0.35 ? { mid: chest, draw: { at: f, yaw, pose: "duck", g: duck } } : { mid: chest, draw: { at: f, yaw, pose: t < T.cast ? "spin" : t < T.caught ? "throw" : "pull", pull: 0.6 } }; }
    if (t < T.ride) {
      const long = T.floor - T.yank, u = part(t, T.yank, T.floor), goal = f[0] + OUT + ran(t) - BEHIND, last = f[0] + OUT + ran(T.floor) - BEHIND, along = u < 1 ? f[0] + (last - f[0]) * (u * u * (3 - 2 * u)) + RUN * long * (u * u * u - u * u) : goal, high = chest[1] + DROP, calm = Math.max(t - T.floor, 0), up = 1 + (high - 1) * (1 - u * u) + 7 * Math.sin(Math.PI * u) * (1 - u) + Math.abs(Math.sin(Math.PI * (calm / 0.27))) * 1.1 * smooth(calm / 0.1), swing = Math.sin(calm * 5.4) * 2.2 * smooth(calm / 0.3) * this.hand, mid = this.place(along, this.beside(f[2], along - f[0]) + swing, up), lie = smooth(u * 1.8);
      return { mid, draw: { at: mid, mid: true, yaw, pose: "drag", pitch: (Math.PI / 2 - 0.06) * lie, kick: Math.sin(t * 15) } };
    }
    if (t < T.throw) { const g = this.giantAt(t), mid = this.rider(t), beat = (t - T.ride) / BUCK, w = 0.5 - 0.5 * Math.cos(TAU * beat); return { mid, draw: { at: add3(mid, [0, -2.2, 0]), yaw: g.yaw, pose: "ride", g: w } }; }
    if (t < T.land) { const a = this.rider(T.throw), u = part(t, T.throw, T.land), flat = 1 - (1 - u) ** 1.7, mid = [mix(a[0], chest[0], flat), a[1] + (chest[1] - a[1]) * u + 4 * 95 * u * (1 - u), mix(a[2], chest[2], flat)]; return { mid, draw: { at: mid, mid: true, yaw, pose: "flail", pitch: -4 * Math.PI * (1 - (1 - u) ** 1.3) } }; }
    const s = t - T.land, rise = smooth((t - T.home - 0.35) / 0.5); return { mid: [f[0], 2.4, f[2]], draw: rise > 0.5 ? { at: f, yaw, pose: "stand" } : { at: f, yaw, pose: "sat", shake: Math.sin(s * 9) * Math.exp(-2 * s) * 1.4 } };
  }
  runner(i, t) {
    const spread = [-5, 8, -14, 15, 3, -21, 22, -9], leap = 0.42 + 0.14 * i, long = 0.72, z = clamp(this.feet[2] + spread[i], -36, 36), since = t - leap, x0 = this.feet[0] + 5;
    if (since >= long) return null;
    if (since < 0) return [this.place(x0 + 24 - since * 84, z, Math.abs(Math.sin(t * 13 + i)) * 1.2), 0];
    const u = since / long; return [this.place(x0 + 24 - 60 * u, z, 109 * u - 90 * u * u), Math.atan2((109 - 180 * u) / 109, 1) * 0.7];
  }
  view(t) {
    const g = this.giantAt(t), h = this.hunterAt(t).mid, f = this.feet, chest = [f[0], 3, f[2]], k = this.hand, calm = R.D && this.calm;
    let eye, at, fov = FOV;
    if (t < T.ride) {
      const chase = smooth(part(t, T.yank - 0.05, T.floor + 0.1)), push = smooth(t / T.yank); eye = [h[0] - (10.5 - 1.5 * push), h[1] + 1.4 + 2 * chase, h[2] + (6 - 1.6 * chase) * k];
      const least = 2.4 + (-DROP + 3.4 - 2.4) * smooth((eye[0] - 2) / 26); eye[1] = Math.max(eye[1], least);
      const face = [g.base[0], g.base[1] + TALL * 0.64, g.base[2]]; at = mix3(this.place(f[0] + 48, f[2] * 0.5, 13), face, smooth(part(t, T.smash - 0.1, T.stand))); at = mix3(at, [h[0] + 20, h[1] + 5, h[2]], chase * 0.55); fov += 11 * chase + 4 * smooth((t - T.roar) / 0.3) * (1 - chase);
    } else if (t < T.throw) {
      const u = smooth(part(t, T.ride + 0.3, T.throw)), b = [g.base[0] - g.face[0] * this.seat.back, g.base[1] + this.seat.up + 3, g.base[2]]; b[1] += (h[1] - b[1]) * (0.3 + 0.4 * u); eye = [b[0] + 2 - 8 * u, b[1] + 9 + 2 * u, b[2] + (26 - 10 * u) * k]; at = [h[0] + 7 * (1 - u), h[1] - 2.5 * (1 - u), h[2]]; fov += 6;
    } else if (t < T.home) {
      const u = part(t, T.throw, T.land), down = smooth(part(u, 0.45, 0.95)); eye = [h[0] + 13 - 2 * u, h[1] + 5, h[2] - 3 * k]; eye[1] = mix(eye[1], 9, down); const q = 0.5 * (1 - smooth(part(u, 0.55, 0.95))); at = mix3([h[0] - 16, h[1] - 9, h[2]], [chest[0] + (h[0] - chest[0]) * q, chest[1] + 1.5 + (h[1] - chest[1]) * q, chest[2] + (h[2] - chest[2]) * q], down); fov += 12 * (1 - smooth((t - T.land) / 0.4));
    } else { const u = smooth((t - T.home - 0.2) / (T.over - T.home - 0.5)), H = this.home; eye = mix3([chest[0] - 8.5, chest[1] + 1.2, chest[2] + 5 * k], H.eye, u); at = mix3([chest[0] + 12, chest[1] + 0.5, chest[2]], H.at, u); fov = mix(FOV, H.fov, u); }
    const hit = (from, by, fade) => (t > from ? by * Math.exp(-fade * (t - from)) : 0), shake = calm ? 0 : (t < T.smash ? 0.05 + 0.07 * smooth(t / 0.8) : 0) + hit(T.smash + 0.16, 0.5, 5) + (t < T.ride ? g.roar * 0.14 : 0) + hit(T.land, 0.5, 7) + (t > T.floor && t < T.ride ? 0.06 : 0);
    if (shake > 0.005) eye = [eye[0], eye[1] + Math.sin(t * 61 + 1) * shake, eye[2] + Math.sin(t * 47) * shake];
    return { eye, at, fov };
  }
  step(dt) {
    const s = this.s, t = (this.t += Math.min(dt, 0.05)), g = this.giantAt(t), a = this.giant.actor, rope = s.lassoColors(1);
    while (this.heard < HEARD.length && t >= HEARD[this.heard][0]) { const [, n, v] = HEARD[this.heard++]; play(n, v); }
    const say = SAYS.find(([from, to]) => t >= from && t < to)?.[2] || ""; if (say !== this.said) { this.said = say; this.ui.top(say); }
    this.run.forEach((b, i) => { const at = this.runner(i, t); if (!at || !b.actor) return; b.set(at[0], -Math.PI / 2, 1.5, { speed: 30 }, -at[1]); b.step(dt); s.add(b); });
    if (a) { const k = TALL / a.tall; this.seat.back = (a.long * k) * 0.17; if (g.shown && t < T.home) { this.giant.set(g.feet, g.yaw, k, { speed: g.speed, ...(g.roar > 0.2 ? { roar: g.roar } : {}) }, -g.tilt); this.giant.step(dt); s.add(this.giant); } }
    // The wall it came through.
    const since = t - T.smash - 0.14; if (since > 0 && since < 2.4) for (let i = 1; i <= BITS; i++) { const A = frac(i * 0.618), B = frac(i * 0.381), C = frac(i * 0.727), size = (2 + 3.4 * C) * (1 - smooth((since - 1.9) / 0.5)), x = this.feet[0] + OUT + (A - 0.5) * 30 + (A - 0.5) * 46 * since, z = this.feet[2] * 0.5 - (P.laneHalf + 4) * this.hand + this.hand * (38 + 40 * C) * since, y = Math.max(5 + 27 * B + (16 + 34 * A) * since - 46 * since * since, size / 2); s.loose.push({ at: [x, y - DROP, z], size: [size, size, size], q: [Math.sin(since * 3 + i) * 0.5, Math.sin(since * 2 + i) * 0.5, 0], color: i % 3 ? [150, 96, 58] : [84, 190, 70], studs: 1 }); }
    if (since > 0 && !this.broke) { this.broke = true; s.bits.burst(this.place(this.feet[0] + OUT, -(P.laneHalf - 6) * this.hand, 14), 50, [[0.8, 0.68, 0.5], [0.6, 0.45, 0.3], [1, 1, 1]], { speed: 34, s: 1.5, up: 18, floor: -DROP }); }
    if (t > T.floor && t < T.ride && Math.random() < 0.7) { const h = this.hunterAt(t).mid; s.bits.burst([h[0], 0.4 - DROP, h[2]], 3, [[0.8, 0.7, 0.45], [0.5, 0.75, 0.3]], { speed: 9, s: 0.5, up: 9, floor: -DROP }); }
    const h = this.hunterAt(t); s.hunter.run = 0; s.drawHunter(h.draw);
    // The rope: overhead, out to its neck, and half of it home again.
    const hand = s.hand, n = a && this.giant.neck();
    if (hand && t >= T.cast - 0.35 && t < T.cast) { const at = add3(h.mid, [0, 6.4, 0]), q = s.now * 11, knot = s.ring(at, 2.6, [Math.sin(q) * 0.16, 1, Math.cos(q) * 0.16], 0.32, rope, q); s.line(hand, knot, 0.4, 0.26, rope, 8); }
    else if (hand && n && t >= T.cast && t < T.throw) { const u = part(t, T.cast, T.caught), to = mix3(hand, n.at, u); to[1] += Math.sin(Math.PI * u) * 9; const size = mix(3, n.r * 1.12, u), knot = s.ring(to, size, u < 1 ? [0.2, 1, 0.1] : [g.face[0] * 0.8, 0.7, g.face[2] * 0.8], mix(0.34, 0.62, u), rope, u < 1 ? s.now * 9 : 0); s.line(knot, hand, t < T.bolt ? 2 : 0.3, 0.36, rope, 26); }
    else if (hand && t >= T.throw && t < T.over - 0.5) { const q = [0, 1, 2, 3, 4].map((i) => [hand[0] + (t < T.land ? i * 1.5 : i * 0.5), Math.max(hand[1] - i * (t < T.land ? 0.4 : 0.9), 0.2), hand[2] + Math.sin(i * 1.3 + t * 9) * 0.6]); s.cord(q, 0.28, rope); }
    this.calm = this.still; const v = this.view(t); s.look(v.eye, v.at, v.fov);
    if (t >= T.over) this.end();
  }
  end() { if (this.gone) return; this.gone = true; this.giant.drop(); this.run.forEach((b) => b.drop()); this.ui.top(""); this.ui.skip(false); this.ui.view("base"); this.s.hunter.at = [...this.feet]; this.s.hunter.yaw = Math.PI / 2; this.s.cam.cut = false; this.done(); }
}
