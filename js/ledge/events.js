// What happens to everybody at once: LUCKY MINUTE on its clock, and the events
// the real game's owner starts. Here the visitor starts them.
import * as R from "./rules.js";
import * as G from "./state.js";
import { Beast, DROP, PEN, TAU, add3, clamp, ease, lane, len, mix, mix3, penAt, turnTo } from "./scene.js";
import { play } from "../sound.js";
import { quat } from "./ground.js";
import * as UI from "./ui.js";
const { D } = R, now = () => Date.now() / 1000, rnd = (a, b) => a + Math.random() * (b - a), c1 = (c) => c.map((v) => v / 255);
const FRONT = { t: [-64, -20], l: [-44, 44] }, MOST_WEATHER = 3, REST = 300;
const SKY = {
  lucky: { top: [1, 0.66, 0.12], low: [1, 0.93, 0.62], light: [1.12, 1.06, 0.9] }, rain: { top: [0.1, 0.5, 0.36], low: [0.62, 0.95, 0.7], light: [1, 1.08, 1] }, train: { top: [0.1, 0.34, 0.95], low: [0.5, 0.9, 1], light: [1.02, 1.06, 1.12] },
  meteor: { top: [0.24, 0.07, 0.16], low: [0.98, 0.46, 0.24], light: [1.05, 0.88, 0.8], stars: 0.6 }, growth: { top: [0.05, 0.5, 0.3], low: [0.74, 1, 0.5], light: [0.98, 1.1, 0.95] }, moon: { top: [0.04, 0.04, 0.2], low: [0.32, 0.28, 0.72], light: [0.82, 0.84, 1.1], stars: 1 },
  mutate: { top: [0.24, 0.05, 0.46], low: [0.86, 0.48, 1], light: [1, 0.9, 1.12] }, tug: { top: [0.5, 0.1, 0.16], low: [1, 0.66, 0.5], light: [1.08, 0.96, 0.92] }, disco: { top: [0.08, 0.02, 0.24], low: [0.5, 0.16, 0.62], light: [0.9, 0.82, 1.08], stars: 0.7 }, christmas: { top: [0.1, 0.26, 0.56], low: [0.8, 0.9, 1], light: [1.02, 1.04, 1.1] }, dragons: { top: [0.3, 0.1, 0.2], low: [1, 0.62, 0.36], light: [1.06, 0.96, 0.9] },
  acid: { top: [0.16, 0.3, 0.05], low: [0.74, 0.92, 0.3], light: [0.98, 1.06, 0.84] }, blackhole: { top: [0.05, 0.01, 0.13], low: [0.36, 0.12, 0.54], light: [0.86, 0.78, 1.02], stars: 0.9 }, blizzard: { top: [0.5, 0.7, 0.9], low: [0.9, 0.96, 1], light: [1, 1.05, 1.12] }, code: { top: [0.01, 0.08, 0.03], low: [0.08, 0.4, 0.14], light: [0.84, 1.06, 0.86] },
  eclipse: { top: [0.05, 0.02, 0.1], low: [0.4, 0.2, 0.42], light: [0.76, 0.7, 0.94], stars: 0.8 }, gold: { top: [0.84, 0.5, 0.06], low: [1, 0.9, 0.46], light: [1.14, 1.04, 0.82] }, lava: { top: [0.2, 0.03, 0.03], low: [0.96, 0.34, 0.12], light: [1.08, 0.84, 0.74] }, lightning: { top: [0.1, 0.12, 0.28], low: [0.42, 0.48, 0.72], light: [0.86, 0.9, 1.08] }, twister: { top: [0.32, 0.36, 0.42], low: [0.74, 0.78, 0.82], light: [0.94, 0.96, 1] },
};
export const KINDS = ["rain", "train", "meteor", "growth", "moon", "mutate", "tug", "dragons", "disco", "christmas", "lightning", "blizzard", "lava", "acid", "gold", "twister", "blackhole", "eclipse", "code"];
const bagOf = () => { const all = D.bags.reduce((t, b) => t + b.odds, 0); let u = Math.random() * all; for (const b of D.bags) if ((u -= b.odds) < 0) return b; return D.bags[0]; };

export class Events {
  constructor(scene, game) { Object.assign(this, { s: scene, g: game, bags: [], rocks: [], drops: [], bolts: [], next: now() + D.firstEvent, tug: null, sky: null, rest: {} }); }
  get main() { const e = G.live.event; return e && now() < e.to ? e : null; }
  weathers() { return G.live.weather.filter((w) => now() < w.to); }
  // What the EVENTS menu shows.
  list = () => KINDS.map((kind) => { const d = D.events[kind], on = d.weather ? this.weathers().find((w) => w.kind === kind) : this.main?.kind === kind ? this.main : null; return { kind, on: !!on, left: on ? on.to - now() : 0, rest: Math.max(0, (this.rest[kind] || 0) - now()) }; });
  args = () => ({ list: this.list });
  start(kind, own = true) {
    const d = D.events[kind];
    if (!d || G.learning()) return;
    if (own && (this.rest[kind] || 0) > now()) return;
    if (d.weather) { const live = this.weathers(); if (live.length >= MOST_WEATHER) live[0].to = 0; G.live.weather = G.live.weather.filter((w) => now() < w.to); G.live.weather.push({ kind, from: now(), to: now() + d.seconds, hits: 0, next: now() + D.strike.from }); } else { this.stop(); G.live.event = { kind, from: now(), to: now() + d.seconds, need: R.teamNeed(kind, 1, d.seconds), have: 0 }; }
    this.rest[kind] = now() + d.seconds + (kind === "lucky" ? 0 : REST);
    if (kind === "tug") { const s = D.zones[G.S.seen - 1]; this.tug = { n: 0, need: 120, beast: this.s.beast(s.species.at(-1), G.S.seen, "plain", ""), t: 0, x: 92 }; }
    if (kind === "dragons") this.got = 0;
    const pop = d.pop || [d.words.name.replace(/!$/, "") + "!", d.words.what], pics = { lucky: "lucky", rain: "rain", meteor: "meteor", growth: "growth", moon: "moon", mutate: "mutation", tug: "tug", disco: "disco", dragons: "dragons", blackhole: "hole", blizzard: "blizzard", eclipse: "eclipse", gold: "gold", lava: "lava", lightning: "lightning" };
    if (kind === "lucky") UI.line(d.words.start, "good"); else UI.big({ kind: "event", title: R.fill(pop[0], 5), sub: pop[1], art: pics[kind] ? `<img src="img/event-${pics[kind]}.webp" alt="">` : "", lines: d.words.how.map((h, i) => `<b>${i + 1}</b> ${h}`), tone: d.colors ? `rgb(${d.colors[0]})` : "#ff7a2a", buttons: [["LET'S GO!", "popClose", "green"]], sound: "roar", seconds: 9 });
  }
  stop() { const e = G.live.event; if (!e) return; if (!this.over) UI.line(D.events[e.kind].words.over); G.live.event = null; this.bags = []; this.rocks = []; this.tug?.beast.drop(); this.tug = null; }
  // The chip over the dollars: what is on, or what comes next.
  chip() { const w = this.weathers().at(-1), e = this.main || w; if (G.learning()) return null; if (e) return { on: true, name: D.events[e.kind].words.chip, time: R.clock(e.to - now()), tone: D.events[e.kind].colors ? `rgb(${D.events[e.kind].colors[0]})` : "#ffd23c" }; return { name: "LUCKY MINUTE", time: R.clock(this.next - now()), tone: "#ffd23c" }; }
  goal() { const e = this.main; if (e?.kind === "tug" && this.tug) return { text: this.tug.won ? "IT'S DOWN!" : `PULLS ${this.tug.n}/${this.tug.need}`, share: clamp(this.tug.n / this.tug.need, 0, 1), done: !!this.tug.won }; if (!e || !e.need) return null; return { text: e.done ? D.teamWords.full : `${D.teamWords[D.events[e.kind].goal.count] || ""} ${Math.min(e.have, e.need)}/${e.need}`, share: clamp(e.have / e.need, 0, 1), done: e.done }; }
  // Where the event wants somebody to go.
  place() { const e = this.main, w = this.weathers().at(-1), where = e ? D.events[e.kind].words.where : w ? "pen" : null; if (!where || (e && e.kind === "lucky")) return null; if (where === "front" && this.s.hunter.at[0] > FRONT.t[0] && this.s.hunter.at[0] < FRONT.t[1] && Math.abs(this.s.hunter.at[2]) < FRONT.l[1]) return null; return { key: "event", text: D.events[(e || w).kind].words.chip, sub: D.events[(e || w).kind].words.what, at: { deck: [-6, 0, 0], front: [-42, 0, 0], pen: penAt(0, 0), dummy: penAt(D.ranch.dummy.a, D.ranch.dummy.d) }[where], t: e?.from ?? w.from }; }
  // The round button, when an event has a use for it.
  action() {
    const e = this.main, deck = R.onDeck(this.s.hunter.at[0], this.s.hunter.at[2]);
    if (e?.kind === "tug" && this.tug && !this.tug.won && deck) return { text: "PULL!", sub: "TAP TAP TAP", kind: "pull", run: () => this.pull() };
    if (e?.kind === "dragons" && this.got < D.dragon.each) return { text: "LEAP!", sub: "TO THE DRAGONS", kind: "leap", run: () => (deck ? this.g.leap() : this.g.goDeck(() => this.g.leap())) };
    return null;
  }
  pull() { const t = this.tug; if (!t || t.won) return; t.n++; t.t = 1; G.goal("pull"); play("hop"); this.s.cam.shake = Math.max(this.s.cam.shake, 0.2); if (t.n >= t.need) { t.won = now(); play("boom"); play("win", 5); this.s.cam.shake = 2; this.g.soon(1.4, () => { G.earn(5e11, "tug"); UI.big({ title: "IT'S DOWN!", sub: `+${R.dollars(5e11)}`, tone: "#ff6c5c", loud: 5 }); this.main && (G.live.event.to = now() + 1.5); }); } }
  take(b, at) { const got = G.earn(b.money, "bag"); G.goal("bag"); play("coin"); UI.float(this.s.at2d(at), `+${R.dollars(got)}`, "cash"); this.s.bits.burst(at, 14, [c1(b.tint), [1, 0.85, 0.3], [1, 1, 1]], { speed: 12, s: 0.4, up: 10, glow: 1 }); }
  bag(b, at, spin, k = 1) { const s = this.s, g = (b.grow || 1) * k, q = [0, Math.sin(spin / 2), 0], L = s.loose, up = (y) => [at[0], at[1] + y * g, at[2]], glow = b.shine ? 1 : 0; L.push({ at: up(1.1), size: [2.7 * g, 2.3 * g, 2.7 * g], q, color: b.tint, kind: 1, glow: 0 }); L.push({ at: up(0.55), size: [2.1 * g, 1.1 * g, 2.1 * g], q, color: b.dark }); L.push({ at: up(2.35), size: [1 * g, 0.6 * g, 1 * g], q, color: b.dark }); L.push({ at: up(2.75), size: [1.5 * g, 0.5 * g, 1.5 * g], q, color: b.tint }); L.push({ at: [at[0] + Math.sin(spin) * 1.28 * g, at[1] + 1.15 * g, at[2] + Math.cos(spin) * 1.28 * g], size: [1.1 * g, 1.1 * g, 0.16], q, color: [255, 224, 90], glow: 1 }); if (glow) s.glow.push(at[0], at[1] + 1.2 * g, at[2], 3.4 * g, 0.12, 3.4 * g, c1(b.tint), [0, spin, 0], 1, 0.5); }

  step(dt, showing) {
    const s = this.s, t = now(), h = s.hunter, e = this.main;
    if (G.live.event && !e) this.stop();
    G.live.weather = G.live.weather.filter((w) => { if (t < w.to) return true; UI.line(D.events[w.kind].words.over); return false; });
    if (G.learning()) this.next = Math.max(this.next, t + 60);
    if (t >= this.next) { if (!this.main) this.start("lucky", false); this.next = t + D.every; }
    const lead = e && (!this.weathers().length || e.from > this.weathers().at(-1).from) ? e : this.weathers().at(-1) || e;
    s.want = lead && SKY[lead.kind] ? SKY[lead.kind] : this.g.day;
    this.moon = e?.kind === "moon";
    if (e) this.run(e, t, dt, h, showing);
    for (const w of this.weathers()) this.weather(w, t, dt);
    this.fallen(dt);
    this.zap(dt);
  }
  run(e, t, dt, h, showing) {
    const s = this.s, age = t - e.from, k = e.kind;
    if (k === "rain" || k === "moon") {
      const most = k === "rain" ? 26 : 16;
      if (age > 1 && this.bags.length < most && Math.random() < dt * (k === "rain" ? 5 : 3)) { const x = rnd(...FRONT.t), z = rnd(...FRONT.l); this.bags.push({ b: bagOf(), at: [x, k === "rain" ? 50 : rnd(9, 25), z], v: k === "rain" ? -rnd(15, 22) : 0, life: k === "rain" ? 13 : 18, spin: rnd(0, 6) }); }
      this.bags = this.bags.filter((b) => { b.life -= dt; b.spin += dt * 2; if (b.v) { b.at[1] += b.v * dt; if (b.at[1] <= 0.15) { b.at[1] = 0.15; b.v = 0; } } const d = Math.hypot(b.at[0] - h.at[0], b.at[2] - h.at[2]), y = Math.abs(b.at[1] + 1.2 - h.at[1] - 2.6); if (!showing && d < 3.4 && y < 4.4) { this.take(b.b, b.at); return false; } if (b.life <= 0) return false; const bob = k === "moon" ? Math.sin(t * 2 + b.spin) * 0.5 : 0; this.bag(b.b, [b.at[0], b.at[1] + bob, b.at[2]], b.spin, Math.min(1, b.life * 2)); if (b.at[1] > 1) s.glow.push(b.at[0], 0.28, b.at[2], 2.2, 0.06, 2.2, c1(b.b.tint), [0, b.spin, 0], 1, 0.6); return true; });
      if (k === "moon") { const m = [150, 120, -90]; s.loose.push({ at: m, size: [44, 44, 44], color: [236, 236, 250], kind: 1, glow: 1 }); for (const [a, b2, r] of [[-12, 8, 9], [6, -10, 7], [10, 12, 5]]) s.loose.push({ at: [m[0] - 17, m[1] + b2, m[2] + a], size: [6, r, r], color: [196, 198, 222], kind: 1, glow: 1 }); }
      if (k === "rain") this.rainOf([c1([120, 236, 96]), c1([60, 180, 70])], 24, 40, 0.5, [0.9, 0.08, 1.6]);
    } else if (k === "meteor") {
      if (age > 1 && age < D.events.meteor.seconds - 4 && this.rocks.length < 5 && Math.random() < dt * 0.9) this.rocks.push({ at: [rnd(...FRONT.t), 90, rnd(...FRONT.l)], t: 0, hit: 0, spin: rnd(0, 6), b: bagOf() });
      this.rocks = this.rocks.filter((r) => {
        r.t += dt;
        const fall = clamp(r.t / 1.5, 0, 1), y = mix(90, 1.6, fall * fall), x = r.at[0] + (1 - fall) * 46, q = [Math.sin(r.spin + r.t) * 0.4, 0.3, 0.2], hurt = clamp(r.hit / 1.1, 0, 1), k2 = 4.4 * (1 + 0.1 * Math.sin(r.hit * 40) * hurt);
        s.loose.push({ at: [x, y, r.at[2]], size: [k2, k2, k2], q, color: [96, 62, 58], kind: 0, studs: 1 }); s.loose.push({ at: [x, y, r.at[2]], size: [k2 * 0.8, k2 * 1.12, k2 * 0.8], q, color: fall < 1 ? [255, 130, 40] : [255, 96, 30], glow: 1 });
        if (fall < 1) { s.glow.push(r.at[0], 0.3, r.at[2], 6 * fall, 0.08, 6 * fall, [1, 0.3, 0.1], null, 1, 0.8); s.bits.add([x, y, r.at[2]], [14, 12, rnd(-4, 4)], { c: [1, rnd(0.3, 0.8), 0.1], s: 1.3, life: 0.7, fall: 0, glow: 1 }); if (Math.hypot(h.at[0] - r.at[0], h.at[2] - r.at[2]) < 3 && fall > 0.96) h.v[1] = 26; return true; }
        if (!r.boom) { r.boom = true; play("boom"); s.cam.shake = Math.max(s.cam.shake, 0.9); s.bits.burst([r.at[0], 0.6, r.at[2]], 24, [[1, 0.5, 0.1], [0.4, 0.26, 0.24], [1, 0.8, 0.3]], { speed: 18, s: 0.7, up: 14, floor: 0 }); }
        if (!showing && Math.hypot(h.at[0] - r.at[0], h.at[2] - r.at[2]) < 7.5) { r.hit += dt; if (Math.random() < dt * 14) { s.bits.burst([r.at[0], 2.4, r.at[2]], 3, [[1, 0.7, 0.2]], { speed: 10, s: 0.35, up: 9, glow: 1 }); play("hop"); } }
        if (r.hit >= 1.1) { play("boom"); G.goal("rock"); this.take(r.b, [r.at[0], 2.5, r.at[2]]); s.bits.burst([r.at[0], 2, r.at[2]], 30, [[0.4, 0.26, 0.24], [1, 0.5, 0.1]], { speed: 20, s: 0.8, up: 14, floor: 0 }); return false; }
        return r.t < 16;
      });
    } else if (k === "train") { const [x, , z] = penAt(D.ranch.treadmill.a, D.ranch.treadmill.d); for (let i = 0; i < 10; i++) { const g = (i / 10) * TAU + t * 1.5, y = ((t * 9 + i * 3) % 14); s.glow.push(x + Math.cos(g) * 5, y, z + Math.sin(g) * 5, 0.3, 2.2, 0.3, c1(D.events.train.colors[0]), null, 1, 1 - y / 15); } }
    else if (k === "growth" || k === "mutate" || k === "lucky") { const c = k === "lucky" ? [[1, 0.84, 0.25], [1, 1, 0.8]] : D.events[k].colors.map(c1); this.rainOf(c, 22, -7, 0.35, [0.4, 0.4, 0.4]); if (showing) for (let i = 0; i < 12; i++) { const g = i * 2.4 + t * 0.3, e2 = s.cam.eye, a = s.cam.at; s.glow.push(mix(e2[0], a[0], 0.9) + Math.cos(g) * 30, a[1] + ((t * 6 + i * 5) % 40) - 12, a[2] + Math.sin(g) * 30, 0.4, 0.4, 0.4, c[i % 2], [g, t, 0], 1); } }
    else if (k === "disco") {
      const beat = Math.floor(t * 2), C = [[255, 80, 180], [70, 160, 255], [255, 200, 50], [90, 230, 120], [170, 90, 255]];
      if (!showing) { for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const c = C[(i * 3 + j * 2 + Math.floor((beat + i + j) / 2)) % 5]; s.loose.push({ at: [-58 + i * 6, 0.24, -24 + j * 6], size: [5.7, 0.16, 5.7], color: c, glow: 1 }); } const y = 24; s.loose.push({ at: [-40, y, 0], size: [6, 6, 6], q: [0, Math.sin(t * 0.4), 0], color: [226, 232, 246], kind: 1, glow: 1 }); for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU + t * 0.5, p = [-40 + Math.cos(g) * 22, 0.4, Math.sin(g) * 26], q = [-40, y, 0]; s.ray?.(q, p, c1(C[i % 5]), 0.5); } }
      const b2 = Math.floor(t * 4.4); if (b2 !== this.beat) { this.beat = b2; if (!showing) play("beat", b2); }
      const still = Math.hypot(h.v[0], h.v[2]) < 1; this.dance = !showing && still && h.at[0] < -D.place.deck; if (this.dance && (this.danced = (this.danced || 0) + dt) > 1) { this.danced = 0; G.goal("dance"); }
    } else if (k === "christmas") {
      this.rainOf([[1, 1, 1], [0.9, 0.95, 1]], 46, 9, 0.5, [0.34, 0.34, 0.34]);
      if (!showing) { const x = -42, z = 27, L = s.loose; L.push({ at: [x, 1.5, z], size: [2.4, 3, 2.4], color: [112, 68, 40] }); for (let i = 0; i < 6; i++) { const w = 13 - i * 2.1; L.push({ at: [x, 4 + i * 2.5, z], size: [w, 2.6, w], q: [0, Math.sin(i * 0.2), 0], color: i % 2 ? [24, 132, 62] : [18, 108, 52], studs: 1 }); for (let j = 0; j < 6; j++) { const g = (j / 6) * TAU + i, on = (Math.floor(t * 1.5) + i + j) % 2; L.push({ at: [x + Math.cos(g) * w * 0.52, 4 + i * 2.5, z + Math.sin(g) * w * 0.52], size: [0.9, 0.9, 0.9], color: [[255, 70, 60], [255, 210, 60], [70, 170, 255]][j % 3], kind: 1, glow: on }); } } L.push({ at: [x, 20.4, z], size: [2.6, 2.6, 0.6], q: [0, Math.sin(t), 0.38], color: [255, 214, 60], glow: 1 }); }
    } else if (k === "tug" && this.tug) {
      const T = this.tug, b = T.beast, u = clamp(T.n / T.need, 0, 1); T.t = Math.max(0, T.t - dt * 5); T.x += (mix(92, 36, u) - T.x) * Math.min(1, dt * 4);
      const k2 = b.actor ? 46 / Math.max(b.actor.tall, b.actor.long) : 7, down = T.won ? ease((t - T.won) / 0.9) : 0, at = [T.x - T.t * 2, -DROP + 6 * (1 - down) + Math.sin(t * 2) * 0.6, 0];
      b.set(at, Math.PI / 2 + Math.sin(t * 3) * 0.12 * (1 - down), k2, { speed: T.won ? 0 : 14 }, 0, down * 1.45); b.step(dt); s.add(b);
      if (!showing && !T.won) { const n = b.neck(), rope = s.lassoColors(); if (n) { s.ring(n.at, n.r * 1.3, [1, 0.3, 0], 1.1, rope); const deck = R.onDeck(h.at[0], h.at[2]); s.line(n.at, deck && s.hand ? s.hand : [-1, 2, 0], 5 * (1 - T.t), 0.5, rope, 24); if (deck) { h.pose = "pull"; h.yaw = Math.PI / 2; this.g.pullBy = T.t; } } }
    }
  }
  // Small things coming down round the camera: [colors], how many, how fast, sway, size.
  rainOf(colors, count, speed, sway, size) { const s = this.s, c = s.cam.eye, a = s.cam.at, n = s.low ? count * 0.5 : count, mx = mix(c[0], a[0], 1.2), mz = a[2], t = s.now; for (let i = 0; i < n; i++) { const f = i * 12.9898, x = mx + ((((f * 7.3) % 1 + 1) % 1) - 0.5) * 90, z = mz + ((((f * 3.7) % 1 + 1) % 1) - 0.5) * 90, tall = 46, y = ((((-t * speed + f * 31) % tall) + tall) % tall) + Math.max(0, c[1] - 22) - (a[0] > 20 ? DROP : 0); if (Math.hypot(x - c[0], y - c[1], z - c[2]) > 7) s.glow.push(x + Math.sin(t * 1.4 + i) * sway * 2, y, z + Math.cos(t * 1.1 + i) * sway * 2, ...size, colors[i % colors.length], [0, t + i, sway ? t * 0.7 + i : 0], 1); } }
  weather(w, t, dt) {
    const s = this.s, d = D.events[w.kind], c = d.colors.map(c1), spec = { lightning: [26, 70, 0, [0.1, 2.6, 0.1]], blizzard: [60, 12, 1, [0.36, 0.36, 0.36]], lava: [20, 30, 0.2, [0.8, 1.2, 0.8]], acid: [44, 60, 0, [0.16, 1.9, 0.16]], gold: [40, 9, 0.8, [0.5, 0.08, 0.5]], twister: [30, -6, 2, [1.2, 0.3, 0.3]], blackhole: [26, -16, 1, [0.5, 0.5, 0.5]], eclipse: [26, -4, 1, [0.5, 0.5, 0.5]], code: [46, 24, 0, [0.5, 0.9, 0.1]] }[w.kind];
    this.rainOf(c, ...spec);
    const far = [230, 118, 60];
    if (w.kind === "blackhole" || w.kind === "eclipse") { s.loose.push({ at: far, size: w.kind === "eclipse" ? [4, 64, 64] : [46, 46, 46], color: w.kind === "eclipse" ? [255, 224, 150] : [8, 2, 16], kind: 1, glow: 1 }); if (w.kind === "eclipse") s.loose.push({ at: [far[0] - 6, far[1], far[2]], size: [4, 56, 56], color: [18, 10, 30], kind: 1, glow: 1 }); else for (let i = 0; i < 26; i++) { const g = (i / 26) * TAU + t * 0.8, r = 40 + (i % 3) * 5; s.glow.push(far[0] + Math.cos(g) * r * 0.5, far[1] + Math.sin(g) * 9, far[2] + Math.sin(g + 0.5) * r, 3, 2, 9, c[0], [g, 0, 0.3], 1); } }
    if (w.kind === "twister") for (let i = 0; i < 26; i++) { const y = i * 2.3, r = 2 + i * 0.75, g = t * 7 - i * 0.5, x = 46 + Math.sin(t * 0.5) * 12 + Math.sin(t * 2 + i * 0.3) * 1.4, z = Math.sin(t * 0.33) * 30; for (let j = 0; j < 2; j++) s.glow.push(x + Math.cos(g + j * 3.14) * r, y - DROP, z + Math.sin(g + j * 3.14) * r, 1.3, 1, r * 1.3, i % 3 ? [0.72, 0.76, 0.82] : [0.5, 0.56, 0.64], [0, -g - j * 3.14, 0], 0, 0.9); }
    if (w.kind === "lightning" && Math.random() < dt * 0.28) this.bolts.push({ t: 0, a: [rnd(20, 160), 110, rnd(-90, 90)], b: null, c: [1, 0.96, 0.7] });
    // Now and then it takes one in the pen.
    if (t >= w.next && !this.g.busy()) {
      w.next = t + D.strike.every;
      const all = [...s.pens.values()].filter((p) => !R.isSpecial(p.w.s) && !R.mutHas(p.w.m, d.weather));
      if (!all.length) return;
      const p = all[Math.floor(Math.random() * all.length)]; w.hits++;
      const sure = w.hits >= D.strike.sure, hit = sure || Math.random() < D.strike.chance;
      this.bolts.push({ t: 0, a: [p.at[0] + rnd(-8, 8), 70, p.at[2] + rnd(-8, 8)], b: p, c: c[0], kind: w.kind });
      this.g.soon(0.16, () => { s.bits.burst([p.at[0], 2, p.at[2]], 26, [...c, [1, 1, 1]], { speed: 15, s: 0.5, up: 12, glow: 1 }); play(w.kind === "lightning" ? "thunder" : "boom"); if (hit) { w.hits = 0; if (G.strike(p.w.id, d.weather)) UI.line(`${G.nameOf(p.w)} IS ${R.MUT.get(d.weather).word} NOW!`, "good"); } });
    }
  }
  zap(dt) { const s = this.s; this.bolts = this.bolts.filter((b) => { b.t += dt; if (b.t > 0.42) return false; const end = b.b ? [b.b.at[0], 1, b.b.at[2]] : [b.a[0], -DROP, b.a[2]], n = 7, thin = 1 - b.t / 0.42; let p = b.a; for (let i = 1; i <= n; i++) { const q = mix3(b.a, end, i / n), w = i < n ? 3.4 : 0; q[0] += Math.sin(i * 7.7 + Math.floor(b.t * 9) + b.a[0]) * w; q[2] += Math.cos(i * 5.1 + Math.floor(b.t * 9) + b.a[2]) * w; s.ray(p, q, b.c, 0.7 * thin + 0.1, 1); p = q; } return true; }); }
  fallen() {}
}

// ------------------------------------------------- DRAGONS!: up, catch, ride down
export class Leap {
  constructor(scene, game, event) { Object.assign(this, { s: scene, g: game, e: event, phase: "up", t: 0, list: [], from: [...scene.hunter.at], pick: null }); const all = D.dragon.common.reduce((a, d) => a + d.odds, 0); for (let i = 0; i < 4; i++) { let u = Math.random() * all, kind = D.dragon.common[0].species; for (const d of D.dragon.common) if ((u -= d.odds) < 0) { kind = d.species; break; } if (i === 3) { let v = Math.random() * 100; for (const d of D.dragon.rare) if ((v -= d.chance * 4) < 0) { kind = d.species; break; } } UI.pic(kind); this.list.push({ kind, i, beast: scene.beast(kind, 1, "plain", ""), way: i % 2 ? 1 : -1, off: i * 1.7 }); } play("hop"); play("wind", 2); UI.throwUI.view("leap"); this.cam0 = { eye: [...scene.cam.eye], at: [...scene.cam.at] }; }
  top = [0, 150, 0];
  spot(d, t) { const g = t * 0.5 * d.way + d.off; return [[46 + d.i * 11 + Math.cos(g * 1.3) * 7, 151 + d.i * 3.4 + Math.sin(g * 2) * 3, Math.sin(g) * (34 + d.i * 9)], Math.atan2(-Math.sin(g * 1.3) * 9.1 * d.way, Math.cos(g) * (34 + d.i * 9) * d.way)]; }
  tap(x, y) { if (this.phase !== "sky") return; let best = null, least = 110; for (const d of this.list) { const p = d.beast.actor && this.s.at2d(add3(d.beast.pose[0], [0, 1, 0], d.beast.box.centre)); if (!p) continue; const r = (d.beast.box.radius / p[2]) * innerHeight, n = Math.max(0, Math.hypot(p[0] - x, p[1] - y) - r * 0.8); if (n < least) { least = n; best = d; } } if (best) { this.pick = best; this.go("rope"); play("throw"); UI.throwUI.view("rope"); } }
  go(p) { this.phase = p; this.t = 0; }
  step(dt) {
    this.t += dt; this.clock = (this.clock || 0) + dt;
    const s = this.s, h = s.hunter, t = this.t, home = [-44, 0, 0];
    for (const d of this.list) { if (d === this.pick && this.phase !== "sky") continue; const [at, yaw] = this.spot(d, this.clock); d.beast.set(at, yaw, D.dragon.scale, { speed: 16, fly: 0.8 }); d.beast.step(dt); if (this.phase !== "ride" || t < 1) s.add(d.beast); }
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 8 + (i * 37) % 150, k = 9 + (i * 13) % 14; if (s.cam.eye[1] > 90) s.loose.push({ at: [Math.cos(a) * r + 30, 141 - (i % 5) * 2.4, Math.sin(a) * r], size: [k, k * 0.36, k * 0.9], color: i % 3 ? [255, 255, 255] : [226, 236, 252], kind: i % 2 }); }
    if (this.phase === "up") { const u = ease(t / 1.5); h.at = mix3(this.from, this.top, u); s.drawHunter({ at: h.at, yaw: Math.PI / 2, pose: "cheer" }); const eye = [h.at[0] - 15, h.at[1] + 5 - 9 * Math.sin(Math.PI * u), h.at[2]]; s.look(mix3(this.cam0.eye, eye, ease(t / 0.5)), mix3(this.cam0.at, [h.at[0] + 14, h.at[1] + 5, h.at[2]], ease(t / 0.5)), 66 + 16 * Math.sin(Math.PI * u)); if (t > 1.5) { this.go("sky"); UI.throwUI.view("sky"); UI.throwUI.hint("TAP A DRAGON!", 3); } }
    else if (this.phase === "sky") { h.at = [...this.top]; h.at[1] += Math.sin(t * 2) * 0.4; s.loose.push({ at: [0, 149, 0], size: [9, 2, 9], color: [255, 255, 255], kind: 1 }); s.drawHunter({ at: h.at, yaw: Math.PI / 2, pose: "aim" }); this.spin(s.now); s.look([-15, 157, 0], [40, 156, 0], 66); if (t > 22) { const d = this.list[0], p = s.at2d(d.beast.pose[0]); if (p) this.tap(p[0], p[1]); } }
    else {
      const d = this.pick, b = d.beast, rope = s.lassoColors();
      if (this.phase === "rope") { const [at, yaw] = this.spot(d, this.clock); this.hold = [at, yaw]; b.set(at, yaw, D.dragon.scale, { speed: 10, fly: 1 }); b.step(dt); s.add(b); s.drawHunter({ at: this.top, yaw: Math.PI / 2, pose: "throw" }); const n = b.neck(), to = n ? n.at : at, u = clamp(t / 0.45, 0, 1), tip = mix3(s.hand, to, u); s.line(s.hand, tip, 3 * (1 - u), 0.3, rope); s.ring(tip, n ? n.r * 1.3 : 2, [0.3, 1, 0], 0.32, rope, t * 14); if (u >= 1 && !this.bit) { this.bit = true; play("hook"); s.cam.shake = 0.8; } s.look([-15, 157, 0], mix3([40, 156, 0], at, ease(t / 0.8)), 62); if (t > 0.85) { this.go("sling"); play("throw"); } }
      else if (this.phase === "sling") { const [at, yaw] = this.hold, u = ease(t / 0.75); b.set(at, yaw, D.dragon.scale, { speed: 10, fly: 1 }); b.step(dt); s.add(b); const back = add3(at, [0, 1, 0], b.box.high * 0.5), p = mix3(this.top, back, u); p[1] += Math.sin(Math.PI * u) * 12; s.drawHunter({ at: p, yaw: yaw, pose: "cheer", roll: u < 1 ? u * TAU : 0 }); const eye = mix3([-15, 157, 0], add3(at, [-Math.sin(yaw) * 24, 9, -Math.cos(yaw) * 24]), u); s.look(eye, mix3(at, p, 0.5), 66); if (t > 0.75) { this.go("ride"); play("roar", 0.8); this.eye = eye; this.was = at; } }
      else if (this.phase === "ride") {
        const long = 4.4, u = clamp(t / long, 0, 1), P = [this.hold[0], [150, 130, 40], [60, 42, 46], [-10, 14, 34], home], x = ease(u) * 3.999, i = Math.floor(x), f = x - i, g = (a, b2, c, d2) => [0, 1, 2].map((j) => 0.5 * (2 * b2[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b2[j] + 4 * c[j] - d2[j]) * f * f + (3 * b2[j] - a[j] - 3 * c[j] + d2[j]) * f ** 3)), at = g(P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(4, i + 2)]), dir = add3(at, this.was, -1), yaw = Math.hypot(dir[0], dir[2]) > 1e-3 ? Math.atan2(dir[0], dir[2]) : this.yaw || 0;
        this.yaw = turnTo(this.yaw ?? this.hold[1], yaw, dt * 5); this.was = at; b.set(at, this.yaw, D.dragon.scale, { speed: 14, fly: 1 - ease((u - 0.86) / 0.14) }, clamp(-dir[1] * 0.2, -0.5, 0.5)); b.step(dt); s.add(b); const seat = add3(at, [0, 1, 0], b.box.high * 0.5); s.drawHunter({ at: seat, yaw: this.yaw, pose: "hold" }); h.at = [at[0], 0, at[2]];
        const eye = add3(at, [-Math.sin(this.yaw) * 27, 10, -Math.cos(this.yaw) * 27]); this.eye = mix3(this.eye, eye, 1 - Math.exp(-dt * 5)); this.eye[1] = Math.max(this.eye[1], 3); s.look(this.eye, add3(at, [0, 5, 0]), 70); if (Math.random() < 0.5) s.bits.add(at, [rnd(-4, 4), 2, rnd(-4, 4)], { c: [1, 0.6, 0.2], s: 0.6, life: 0.6, fall: 0, glow: 1 });
        if (u >= 1) { this.go("end"); play("boom"); s.cam.shake = 1.4; s.bits.burst(home, 40, [[0.5, 0.85, 0.3], [1, 0.7, 0.3], [1, 1, 1]], { speed: 20, s: 0.7, up: 14 }); }
      } else if (this.phase === "end") { b.set(home, this.yaw, D.dragon.scale, { speed: 0, joy: clamp(t / 1.2, 0, 1) }); b.step(dt); s.add(b); h.at = [home[0] + 9, 0, 8]; s.drawHunter({ at: h.at, yaw: -2, pose: "cheer" }); s.look(mix3(this.eye, [-16, 11, 16], ease(t / 0.9)), [home[0], 5, 0], 66); if (t > 1.5) { this.list.forEach((d2) => d2.beast.drop()); const w = G.addDragon(d.kind), pay = R.payOf({ species: d.kind }, G.best()); UI.throwUI.view("base"); this.e.got++; UI.big({ title: `${d.kind.toUpperCase()}!`, sub: "YOUR DRAGON", art: UI.pic(d.kind), lines: [`PAYS ${Math.round(D.dragon.kinds[d.kind].pay * 100)}% OF YOUR BEST WELTER`, R.rate(pay)], tone: "#ff6a2a", loud: 5 }); this.g.leapt(w); return true; } }
    }
    return false;
  }
  spin(t) { const s = this.s; if (!s.hand) return; const at = add3(s.hunter.at, [0, 9, 0]); const knot = s.ring(at, 3, [Math.sin(t * 9) * 0.15, 1, Math.cos(t * 9) * 0.15], 0.3, s.lassoColors(), t * 11); s.line(s.hand, knot, 0.4, 0.26, s.lassoColors(), 8); }
}
