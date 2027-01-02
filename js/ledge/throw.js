// A throw, from the press to the catch: the view glides out over the lane, you
// pick one, the rope flies, you stop the bar on the green, and it is hauled
// home and yanked until its coat bursts out. The times are the game's own.
import * as R from "./rules.js";
import * as G from "./state.js";
import { Beast, DROP, TAU, add3, clamp, ease, lane, len, mix, mix3, warm } from "./scene.js";
import { Pair, SMASH } from "./pair.js";
import { Mud, Photo } from "./extras.js";
import { mash } from "../mash.js";
import { play } from "../sound.js";
const { D } = R, P = D.place, RAD = Math.PI / 180;
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const rgb = (c) => c.map((v) => v / 255);
export const TONES = { COMMON: "#c8d3e6", UNCOMMON: "#5fe04a", RARE: "#3fa9ff", EPIC: "#b46bff", LEGENDARY: "#ffb31f", MYTHIC: "#ff4d6a", SECRET: "#ff3df0", DRAGON: "#ff6a2a" };
export const COAT = { plain: "#ffffff", rusted: "#e2894e", shiny: "#ffe27a", ironclad: "#c2ccd8", glacier: "#8fe4ff", mutant: "#7dff4f", emerald: "#36e68a", crimson: "#ff4a5c", shadow: "#9a84c8", alpha: "#ffc928", obsidian: "#8d7bd6", chrome: "#e6f1ff", magma: "#ff7a2a", voltage: "#ffe83a", legend: "#ffa21f", wraith: "#a6f5e4", radioactive: "#c4ff2e", diamond: "#a8f0ff", stormborn: "#6fb2ff", prism: "#ff8be6", galaxy: "#b58cff", inferno: "#ff5a1f", cyber: "#2ef0ff", eclipse: "#ffb867", void: "#a04bff", celestial: "#fff2b0" };

export class Throw {
  constructor(scene, ui, done) { Object.assign(this, { s: scene, ui, done, phase: null, t: 0, herd: new Map(), middle: 90, glide: 0, chosen: null, hover: null, point: null }); }
  get on() { return this.phase !== null; }
  go(phase) { this.phase = phase; this.t = 0; this.from = { eye: [...this.s.cam.eye], at: [...this.s.cam.at], fov: this.s.cam.fov }; }
  clock() { return (Date.now() - G.S.born) / 1000; }

  // ------------------------------------------------------------- the herd
  // Keeps what runs between `a` and `b` studs out, for the view and the base.
  run(dt, a, b, top) {
    const now = this.clock(), live = new Set(), boss = this.boss;
    if (!this.only) for (let i = Math.max(1, Math.floor((a - P.first) / P.band) + 1); i <= Math.min(22, top + 1) && R.band(i)[0] < b; i++) {
      warm(i);
      for (let k = 1; k <= R.bandCount(i, top); k++) {
        const lap = R.lapOf(G.S.seed, i, k, now), key = `${i}/${k}/${lap}`;
        let h = this.herd.get(key);
        if (!h) {
          const m = R.member(G.S.seed, i, k, lap);
          if (m.t < a || m.t > b) { continue; }
          if (boss && boss.zone === i && k === 1) { m.species = boss.species; m.pick = D.zones[i - 1].species.length; m.king = boss.tier; }
          h = { m, key, beast: this.s.beast(m.species, i, "plain", m.king ? "king" : ""), k: R.D.body[i - 1] * (m.king ? D.king.scale.herd : 1) };
          this.herd.set(key, h);
        }
        if (h.m.t < a - 20 || h.m.t > b + 20) continue;
        live.add(key);
        const [t, l, ft, fl] = R.memberAt(h.m, now);
        h.t = t; h.l = l;
        h.beast.set(lane(t, l), Math.atan2(ft, fl), h.k, { speed: h.m.speed * 1.9 });
        h.beast.step(dt);
        if (Math.abs(l) < P.laneHalf + 7) this.s.add(h.beast);
      }
    }
    for (const [key, h] of this.herd) if (!live.has(key) && h !== this.chosen) { h.beast.drop(); this.herd.delete(key); }
  }
  hide() {
    let best = null, near = Infinity;
    for (const h of this.herd.values()) { if (!h.beast.actor || this.why(h)) continue; const along = Math.abs(h.l) / (P.laneHalf * 2), off = Math.abs(0.5 - along - 0.25) - h.m.zone * 2; if (Math.abs(h.l) < P.laneHalf - 4 && off < near) { near = off; best = h; } }
    if (!best) return;
    const z = best.m.zone, Z = D.zones[z - 1]; let pick = best.m;
    for (let n = 0; n < D.mystery.tries; n++) { const m = R.member(G.S.seed, z, 1 + Math.floor(Math.random() * R.bandCount(z, this.top)), Math.floor(Math.random() * 4000)); if (!R.holds(G.S.power, z, m.species)) continue; pick = m; if (!G.S.found[`${m.species}:plain`]) break; }
    best.beast.drop(); best.m = { ...best.m, species: pick.species, pick: Z.species.indexOf(pick.species) + 1 }; best.k *= D.mystery.scale;
    best.beast = this.s.beast(pick.species, z, "plain", ""); best.beast.tint = [0.03, 0.03, 0.05, 1]; best.dark = true; this.dark = best;
  }
  clearHerd() { for (const h of this.herd.values()) if (h !== this.chosen) h.beast.drop(); this.herd.clear(); }

  // ------------------------------------------------------------ the press
  start() {
    const { s } = this, h = s.hunter;
    this.top = R.topZone(G.S.power); this.reach = R.reach(G.S.power); this.lasso = G.S.worn; this.rope = s.lassoColors(this.lasso);
    this.boss = G.kingNow();
    this.luck = G.luckNow();
    h.at = [-3.4, 0, clamp(h.at[2], -30, 30)]; h.v = [0, 0, 0]; h.yaw = Math.PI / 2; h.run = 0; h.pose = "aim";
    const low = R.band(1)[0] + 75;
    this.range = [low, Math.max(this.reach + D.pick.ahead - 75, low)];
    this.middle = this.boss ? clamp((R.band(this.boss.zone)[0] + R.band(this.boss.zone)[1]) / 2, ...this.range) : this.range[1];
    this.glide = 0; this.hover = null; this.only = false; this.chosen = null; this.mate = null; this.pair = null; this.adds = []; this.now1 = null; this.again = false; this.got = null;
    // (A black shape now and then, never two running, never beside a KING.)
    this.riddle = !this.boss && !G.learning() && (this.test === "mystery" || R.mysteryDue(G.S.catches, G.S.last1 === "mystery")); this.dark = null;
    this.ui.view("aim", { king: this.boss, mystery: this.riddle, top: this.top, first: G.S.catches === 0 });
    this.go("rise"); play("hop");
    for (let i = Math.max(1, this.top - 1); i <= Math.min(22, this.top + 1); i++) warm(i);
  }
  aimView(middle) {
    const a = this.s.stage.aspect || 1.6, half = Math.tan(26 * RAD), pitch = 44 * RAD, foot = Math.atan((1 - 0.48) * half), near = pitch + foot, far = pitch - Math.atan((1 - 0.2) * half), tall = 150 / (Math.sin(near) / Math.tan(far) - Math.cos(near)), wide = (P.laneHalf * (a < 1 ? 0.6 : 1)) / (Math.cos(foot) * half * a * 0.96), away = Math.max(tall, wide), eye = lane(middle - 75 - away * Math.cos(near), 0, away * Math.sin(near));
    return { eye, at: add3(eye, [Math.cos(pitch), -Math.sin(pitch), 0], 60), fov: 52 };
  }
  setCam(v) { this.s.look(v.eye, v.at, v.fov); }
  blend(to, u, rise = 0) { const k = ease(u), f = this.from, e = mix3(f.eye, to.eye, k); e[1] += rise * Math.sin(Math.PI * k); const fa = unit(add3(f.at, f.eye, -1)), ta = unit(add3(to.at, to.eye, -1)), d = unit(mix3(fa, ta, ease(u * 1.1))); this.setCam({ eye: e, at: add3(e, d, 40), fov: mix(f.fov, to.fov, k) }); }
  // How far a drag of one pixel slides the view.
  get perPixel() { return 190 / Math.max(innerHeight, 1); }
  slide(studs) { this.middle = clamp(this.middle + studs, ...this.range); }
  share() { const [a, b] = this.range; return b > a ? (this.middle - a) / (b - a) : 1; }
  // The Welter nearest a place on the screen.
  near(x, y, touch) {
    let best = null, least = touch ? 64 : 84;
    for (const h of this.herd.values()) {
      if (!h.beast.actor || Math.abs(h.l) > P.laneHalf + 1) continue;
      const p = this.s.at2d(add3(h.beast.pose[0], [0, 1, 0], h.beast.box.centre));
      if (!p) continue;
      const wide = (h.beast.box.radius / p[2]) * innerHeight, d = Math.max(0, Math.hypot(p[0] - x, p[1] - y) - wide * 0.5);
      if (d < least) { least = d; best = h; }
    }
    return best;
  }
  why(h) { return h.m.t > this.reach + 4 && h.m.zone > this.top ? D.words.tooFar : !R.holds(G.S.power, h.m.zone, h.m.species) ? D.words.tooFast : null; }
  tap(x, y, touch) {
    if (this.phase === "rise" && this.t > 0.7) { /* (a quick finger) */ } else if (this.phase !== "aim") return this.press();
    const h = this.near(x, y, touch);
    if (!h) return this.ui.hint(D.words.tapOne, 1.2);
    const no = this.why(h);
    if (no) { play("miss"); return this.ui.hint(no, 1.6); }
    this.pick(h);
  }
  pick(h) {
    const S = G.S;
    this.chosen = h; this.only = true; this.hover = null;
    h.l = clamp(h.l, -32, 32); h.beast.rim = 0;
    this.studs = R.studs(h.t);
    this.shoes = R.rollShoes(R.newSeed(), this.lasso);
    const r = R.ring(h.m.zone, h.m.pick, S.catches);
    this.meter = h.m.king ? R.kingRing(r, h.m.king, 0) : r; this.base = r;
    this.tries = r.tries; this.hits = 0; this.need = h.m.king ? D.king.tiers[h.m.king - 1].hits : 1;
    S.throws++;
    this.quick = S.throws > D.charge.fullThrows; this.long = this.quick ? D.charge.quick : D.charge.full; this.pumps = 0; this.beat = 0;
    this.tier = clamp(Math.ceil((this.studs / R.laneLength) * 8), 1, 8);
    this.home = [...this.s.hunter.at];
    this.mystery = !!h.dark;
    if (!h.m.king && !h.dark && !G.learning() && (this.test === "mash" || R.mashDue(S.catches, S.last1 === "mash"))) this.grab(h);
    const L = this.luck, start = D.lassos[this.lasso - 1].luck, made = (this.made = { start: 0, each: L.each, times: 1 }), part = (word, times) => { if (times > 1.004) this.add(times >= 2 ? `${word} X${Math.floor(times * 10 + 0.5) / 10}` : `${word} +${Math.floor((times - 1) * 100 + 0.5)}%`, "go", () => { made.times *= times; }); };
    this.adds = []; this.now1 = null;
    this.add(`LASSO +${R.cash(start)}`, "gold", () => { made.start = start; }); part("PETS", L.pets); part("MEGA THROW", L.mega); part("PIÑATA", L.pinata);
    this.ui.view("cut"); play("good");
    this.go("home"); this.noEdge();
  }
  // Another one of its zone, if the two can be joined.
  grab(h) {
    const Z = D.zones[h.m.zone - 1], pack = h.beast.pack();
    for (let n = 0; n < D.mash.tries; n++) {
      const other = Z.species[Math.floor(Math.random() * Z.species.length)];
      if (other === h.m.species) continue;
      const a = pack?.get(h.m.species.toUpperCase()), b = pack?.get(other.toUpperCase());
      if (!a || !b || !mash(a, b)) continue;
      this.mate = other; this.pair = { beast: this.s.beast(other, h.m.zone), made: this.s.beast(`${h.m.species}+${other}`, h.m.zone), k: h.k }; return;
    }
  }
  // ------------------------------------------- what the LUCK is made of
  // Each part is a pill of its own: read, then it flies into the number.
  add(words, tone, into, long) { this.adds.push({ words, tone, into, long }); }
  stepAdds(dt) {
    let a = this.now1;
    if (!a) { a = this.adds.shift(); if (!a) return; a.t = 0; this.now1 = a; this.ui.add(a.words, a.tone, 0, true); play("pop", 4); return; }
    a.t += dt; const read = a.long ? 0.72 : 0.42, u = (a.t - read) / 0.18;
    if (u > 0 && u < 1 && a.into) this.ui.add(a.words, a.tone, u); else if (u >= 1) { this.now1 = null; this.ui.add(null); if (a.into) { a.into(); play("pop", 7); } }
  }
  // (The next thing begins: what still waits goes in at once.)
  allIn() { for (const a of (this.now1 ? [this.now1] : []).concat(this.adds)) a.into?.(); this.adds = []; this.now1 = null; this.ui.add(null); }
  back() { if (this.phase !== "aim" && this.phase !== "rise") return; this.end(null); }

  // ------------------------------------------------------------- each frame
  step(dt) {
    this.t += dt;
    const s = this.s, h = s.hunter, c = this.chosen, now = s.now;
    if (this.phase === "rise") { this.run(dt, this.middle - 100, this.middle + 210, this.top); this.blend(this.aimView(this.middle), this.t / 1.15, 16); if (this.t >= 1.15) { this.phase = "aim"; this.t = 0; } this.edge(); }
    else if (this.phase === "aim") {
      this.slide(this.glide * dt); this.glide *= Math.exp(-3.4 * dt);
      this.run(dt, this.middle - 100, this.middle + 210, this.top);
      this.setCam(this.aimView(this.middle)); this.edge();
      const hot = this.point ? this.near(this.point[0], this.point[1], false) : null;
      if (this.riddle && (!this.dark || !this.herd.has(this.dark.key))) this.hide();
      if (this.hover && this.hover !== hot) this.hover.beast.rim = 0;
      this.hover = hot;
      const king = [...this.herd.values()].find((x) => x.m.king), show = hot || king || (this.dark?.beast.actor && this.herd.has(this.dark.key) ? this.dark : null);
      if (show?.beast.actor) { const no = this.why(show), rare = D.zones[show.m.zone - 1].rarities[show.m.pick - 1], p = s.at2d(add3(show.beast.pose[0], [0, 1, 0], show.beast.box.high * 1.12)); show.beast.rim = 1.1 + 0.3 * Math.sin(now * 8); show.beast.rimColor = no ? [1, 0.2, 0.2] : [1, 0.9, 0.4]; this.ui.tag(p && (show.dark ? { x: p[0], y: p[1], text: D.mystery.words.over, sub: no || "", tone: "#ffd23c" } : { x: p[0], y: p[1], text: no || (show.m.king ? "KING" : rare), tone: no ? "#ff6a5a" : show.m.king ? "#ffd23c" : TONES[rare] })); }
      else this.ui.tag(null);
      this.ui.aim({ zone: R.bandAt(clamp(this.middle + 10, 11, R.laneLength - 30)) || 1, share: this.share(), top: this.top });
    } else if (this.phase === "home") {
      this.stand(dt, 0);
      this.blend(this.windView(0), this.t / 0.95, 10);
      if (this.t >= 0.95) { this.go("wind"); this.ui.view("wind", { first: G.S.throws <= 3 }); }
    } else if (this.phase === "wind") this.wind(dt);
    else if (this.phase === "fly") this.fly(dt);
    else if (this.phase === "ring") this.ringing(dt);
    else if (this.phase === "orbit") {
      const u = this.t / 0.9, to = this.showCam(0);
      this.stand(dt, 1);
      this.orbit(this.from, to, c.at0, u); this.lineTo(0.6);
      if (u >= 1) { this.go("show"); play("yank", 0); }
    } else if (this.phase === "show") this.showing(dt);
    else if (this.phase === "photo") this.snap.step(dt, c.beast, c.k);
    else if (this.phase === "mud") { if (this.mud.step(dt)) { this.ui.says(null); this.mud = null; this.end(null); } }
    else if (this.phase === "back") { const g = this.behind(); this.blend(g, this.t / 0.7, 2); if (this.t >= 0.7) { s.cam.yaw = Math.PI / 2; s.cam.pitch = 0.32; const d = this.after; this.phase = null; this.done(d); } }
  }
  behind() { const c = this.s.cam, h = this.s.hunter, yaw = Math.PI / 2; return { eye: [h.at[0] - Math.sin(yaw) * 0.95 * c.far, h.at[1] + 4.6 + 0.3 * c.far, h.at[2]], at: [h.at[0], h.at[1] + 4.6, h.at[2]], fov: 70 }; }
  noEdge() { this.s.ground.setSign("max", { at: [0, -99, 0], n: [1, 0, 0], w: 1, h: 1, gone: true }); }
  // The end of this hunter's reach.
  edge() {
    const s = this.s, t = this.reach + 2, [x, y] = [t, 0.25 - DROP];
    s.glow.push(x, y, 0, 1.4, 0.4, P.laneHalf * 2, [1, 0.2, 0.16], null, 1);
    for (let i = -3; i <= 3; i++) s.glow.push(x, y + 2.2, i * 12, 0.7, 4.6, 0.7, [1, 0.3, 0.2], null, 0.8);
    if (this.top < 22) s.ground.setSign("max", { at: [x, 9 - DROP, 0], n: [-0.7, 0.7, 0], up: [0.7, 0.7, 0], w: 34, h: 6, lines: [{ text: "MAX RANGE", color: "#fff", size: 0.9, edge: "#c81e14" }] });
  }
  // The chosen one waits where it was pointed at.
  stand(dt, wild) {
    const h = this.chosen, at = lane(h.t, h.l);
    h.at0 ||= at;
    if (wild && !h.buck && Math.random() < dt * 0.9) h.buck = { u: 0, side: Math.random() < 0.5 ? 1 : -1 };
    if (h.buck) { h.buck.u += dt / 1.15; if (h.buck.u >= 1) h.buck = null; }
    h.yaw0 ??= h.beast.pose?.[1] ?? 0;
    h.beast.set(at, h.yaw0, h.k, { speed: 0, ...(h.buck ? { buck: h.buck } : {}) }); h.beast.step(dt); this.s.add(h.beast);
  }

  // ------------------------------------------------------------ the wind-up
  windView(u) {
    // share, turn (0 in front, 1 behind), away, how high, what it looks at
    const K = [[0, -0.12, 8.6, 3.4, 3], [0.08, -0.04, 6.4, 1.5, 2.6], [0.15, 0.02, 7.8, 1.3, 3.4], [0.22, 0.05, 7.2, 1.5, 2.4], [0.31, 0.12, 5.9, 2.3, 3.5], [0.43, 0.32, 6.6, 2.1, 4], [0.6, 0.72, 8.4, 1.9, 5], [0.76, 0.92, 9.6, 2.4, 5.4], [0.92, 0.99, 9, 5.2, 4.6], [1, 1, 7.5, 5.6, 4.1]];
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], x = clamp((u - a[0]) / (b[0] - a[0]), 0, 1), k = x * x * (3 - 2 * x), [turn, away, high, see] = [1, 2, 3, 4].map((j) => mix(a[j], b[j], k)), g = turn * Math.PI, side = this.home[2] > 2 ? -1 : 1, h = this.home, wide = this.s.stage.aspect < 1 ? 1.35 : 1;
    const x1 = h[0] + Math.cos(g) * away * wide, over = ease((x1 + 2.6) / 2.4); // (past the rail it looks over the top of it)
    return { eye: [x1, h[1] + Math.max(high, 0.9, 5.6 * over), h[2] + Math.sin(g) * away * wide * side], at: [h[0], h[1] + see + 0.9 * over, h[2]], fov: 68 };
  }
  pulse(n, k = 1) { const s = this.s, c = this.rope.aura.map(rgb), at = [this.home[0], 2.5, this.home[2]]; this.rings = (this.rings || []).concat({ t: 0, size: 6 + this.tier * 1.2, c: c[n % 2] }); s.bits.burst(at, Math.round((10 + this.tier * 4) * k), [...c, [1, 1, 1]], { speed: 12 + this.tier * 2, s: 0.42, up: 12, glow: 1, fall: 14 }); s.cam.shake = Math.max(s.cam.shake, 0.25 + this.tier * 0.05); }
  press() {
    if (this.phase === "wind" && this.t / this.long < 0.86) { this.pumps++; this.t += 0.13; this.pulse(this.pumps, 0.6); play("pop", Math.min(9, this.pumps)); this.ui.pumped(this.pumps); return true; }
    if (this.phase === "ring") return this.hit();
    if (this.phase === "show") return this.skip();
    if (this.phase === "mud") this.mud.press();
    return this.phase === "mud" || this.phase === "photo";
  }
  wind(dt) {
    const s = this.s, h = s.hunter, u = Math.min(this.t / this.long, 1), c = this.rope.aura.map(rgb);
    this.stand(dt, 0);
    const leap = clamp((u - 0.075) / 0.145, 0, 1), fl = ease((u - 0.3) / 0.22) * (1 - ease((u - 0.88) / 0.075)), y = (u < 0.22 ? Math.sin(leap * Math.PI) * (3.8 + this.tier * 0.32) : 0) + fl * (0.8 + this.tier * 0.19 + 0.18 * Math.sin(s.now * 5));
    h.at = [this.home[0], y, this.home[2]];
    h.pose = u < 0.06 ? "crouch" : u < 0.22 ? "cheer" : u < 0.3 ? "crouch" : u > 0.955 ? "throw" : "spin";
    const marks = [[0.22, () => { play("boom"); s.cam.shake = 0.9; s.bits.burst([this.home[0], 0.3, this.home[2]], 26 + this.tier * 4, [[0.91, 0.82, 0.67], [0.73, 0.62, 0.5]], { speed: 20, s: 0.7, up: 8 }); this.pulse(0, 0.7); }], [0.32, () => { play("yank", 1); this.pulse(1); }], [0.41, () => { play("yank", 2); this.pulse(2); }], [0.5, () => { play("yank", 3); this.pulse(3, 1.3); }], [0.62, () => play("wind", this.long * 0.3)], [0.955, () => play("throw")]];
    while (this.beat < marks.length && u >= marks[this.beat][0]) marks[this.beat++][1]();
    if (u > 0.22) { // the loop over his head, growing, and the light round him
      const open = ease((u - 0.34) / 0.3), size = mix(2, 4.4 + this.tier * 0.35, open) * (1 - 0.35 * ease((u - 0.9) / 0.1)), spin = s.now * (9 + 9 * u), top = [this.home[0] + Math.sin(spin) * 0.35, y + 8 + Math.sin(spin * 0.7) * 0.2, this.home[2] + Math.cos(spin) * 0.35], tip = [Math.sin(spin) * 0.12, 1, Math.cos(spin) * 0.12];
      const knot = s.ring(top, size, tip, 0.34, this.rope, spin);
      if (s.hand) s.line(s.hand, knot, 0.4, 0.28, this.rope, 8);
      if (u > 0.4) for (let i = 0; i < 16; i++) { const g = spin * 1.1 + (i / 16) * TAU, a = top[0] + Math.cos(g) * (size + 0.7), b = top[2] + Math.sin(g) * (size + 0.7); s.glow.push(a, top[1] + Math.sin(g * 3) * 0.25, b, 0.34, 0.34, 0.34, c[i % 2], [g, g, 0], 1, 1); }
      const n = s.low ? 10 : 20; // stones and light lifted off the boards
      for (let i = 0; i < n; i++) { const g = i * 2.4 + s.now * 0.6, r = 3 + (i % 4) * 0.5, up = fl * (1 + ((i * 1.7) % 6)) + Math.sin(s.now * 3 + i) * 0.2, k = (0.3 + (i % 3) * 0.16) * fl; if (k > 0.03) s.glow.push(this.home[0] + Math.cos(g) * r, up, this.home[2] + Math.sin(g) * r, k, k, k, i % 3 ? c[i % 2] : [0.69, 0.46, 0.33], [g, s.now + i, 0], i % 3 ? 1 : 0); }
    }
    this.drawRings(dt);
    this.setCam(this.windView(u));
    s.cam.fov = 68 + 7 * Math.max(0, Math.sin((u - 0.86) * 12)) * (u > 0.86 ? 1 : 0);
    if (u >= 1) { h.at = [...this.home]; h.pose = "throw"; this.loop0 = s.hand ? [...s.hand] : add3(this.home, [1, 6, 0]); this.air = R.flightSeconds(this.studs); this.ui.view("fly"); this.go("fly"); s.cam.shake = 0.6; s.bits.burst(add3(this.home, [2, 7, 0]), 20 + this.tier * 5, this.rope.aura.map(rgb), { speed: 20, s: 0.5, up: 8, glow: 1, fall: 8 }); }
  }
  drawRings(dt) { this.rings = (this.rings || []).filter((r) => { r.t += dt; const u = r.t / 0.55; if (u >= 1) return false; const size = r.size * (0.3 + 0.9 * u), n = 20, k = 0.9 * (1 - u); for (let i = 0; i < n; i++) { const g = (i / n) * TAU; this.s.glow.push(this.home[0] + Math.cos(g) * size, (r.y ?? 0.3), this.home[2] + Math.sin(g) * size, k, k * 0.6, size * 0.34, r.c, [0, -g, 0], 1); } return true; }); }

  // --------------------------------------------------------------- the flight
  loopAt(u) { const to = add3(this.chosen.at0, [0, 1, 0], this.chosen.beast.box.high * 0.95), x = R.flightShare(u), p = mix3(this.loop0, to, x); p[1] += Math.sin(Math.PI * x) * Math.min(26, 5 + this.studs * 0.05); return p; }
  flyView(loop) { const eye = add3(loop, [-14, 4.6, 0]), t = eye[0], over = 7 - 26 * ease((t - 2) / 26), up = Math.max(over - eye[1], 0); eye[1] += up; return { eye, at: [loop[0] + 34 / (1 + up / 4), loop[1] - 4, loop[2]], fov: 60 }; }
  fly(dt) {
    const s = this.s, u = Math.min(this.t / this.air, 1), loop = this.loopAt(u), spin = s.now * 13, size = 3.6 + this.chosen.k * 0.5, v = this.flyView(loop);
    this.stand(dt, 1);
    s.hunter.pose = u < 0.25 ? "throw" : "pull";
    const knot = s.ring(loop, size, [0.16 + Math.sin(spin) * 0.06, 1, Math.cos(spin) * 0.06], 0.4, this.rope, spin), hand = s.hand || this.loop0, far = len(knot, hand);
    const near = far > 130 ? mix3(knot, hand, 130 / far) : hand;
    s.line(knot, near, Math.min(5, far * 0.03) + Math.sin(s.now * 9) * 0.5, 0.34, this.rope, 26); if (near !== hand) s.cord([near, hand], 0.5, this.rope);
    const c = this.rope.aura.map(rgb); // the trail it leaves
    if (!s.low || s.frames % 2) for (let i = 0; i < 2; i++) { const g = Math.random() * TAU; s.bits.add([loop[0] + Math.cos(g) * size, loop[1], loop[2] + Math.sin(g) * size], [-10, Math.random() * 3, 0], { c: c[i], s: 0.3 + this.tier * 0.05, life: 0.5, fall: 2, glow: 1 }); }
    for (let i = 0; i < 10; i++) { const t = (((i * 37 + s.now * 260) % 200) + 200) % 200, g = i * 2.4; s.glow.push(loop[0] + 90 - t, loop[1] + Math.sin(g) * 11 + 2, loop[2] + Math.cos(g) * 15, 9, 0.09, 0.09, [1, 1, 1], null, 1); }
    const b = ease(this.t / 0.4), f = this.from;
    this.setCam({ eye: mix3(f.eye, v.eye, b), at: mix3(f.at, v.at, b), fov: mix(f.fov, 60 + 24 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * Math.min(1, this.studs / 300), b) });
    const st = Math.round(this.studs * R.flightShare(u)), m = this.made; this.ui.fly({ studs: st, share: st / Math.max(this.reach, 1) }); this.stepAdds(dt); this.ui.luck((m.start + st * m.each) * m.times);
    if (u >= 1) { play("hook"); this.allIn(); this.ui.luck((m.start + this.studs * m.each) * m.times); this.go("ring"); this.wait = D.ring.lead; this.hold = 0; this.ui.view("ring", { king: this.chosen.m.king && { need: this.need, tier: this.chosen.m.king }, first: G.S.catches < 2 }); this.ui.meter({ period: this.meter.period, window: this.meter.window, tries: this.tries, all: this.base.tries, need: this.need, hits: 0 }); }
  }

  // ---------------------------------------------------------------- the bar
  ringView() { const c = this.chosen, t = c.t, back = clamp(t - 3, 0, 25), aside = Math.sqrt(625 - back * back), a = c.at0, b = c.beast.box, k = Math.max(1, b.radius / 6) * (this.s.stage.aspect < 1 ? 1.25 : 1); return { eye: [a[0] - back * k, a[1] + 15 * Math.sqrt(k), a[2] + (c.l >= 0 ? -aside : aside) * k], at: [a[0], a[1] + b.high * 0.5 + 1, a[2]], fov: 60 }; }
  lineTo(tight) {
    const s = this.s, c = this.chosen, n = c.beast.neck(), at = n ? n.at : add3(c.at0, [0, 3, 0]), r = n ? n.r * 1.25 : 2, hand = s.hand || this.loop0, far = len(at, hand), face = n ? unit([Math.sin(n.turn[1]) * 0.9, 0.5, Math.cos(n.turn[1]) * 0.9]) : [0, 1, 0];
    const knot = s.ring(at, r, face, Math.min(0.5, 0.2 + r * 0.06), this.rope, 0), near = far > 130 ? mix3(at, hand, 130 / far) : hand;
    s.line(knot, near, (1 - tight) * 6, 0.32, this.rope, 24); if (near !== hand) s.cord([near, hand], 0.5, this.rope);
  }
  ringing(dt) {
    const v = this.ringView(), b = ease(this.t / 0.6), f = this.from, m = this.meter, s = this.s;
    this.stand(dt, 1); s.hunter.pose = "pull"; this.lineTo(0.75 + 0.2 * Math.sin(s.now * 6)); if (this.got) this.stepAdds(dt);
    this.setCam({ eye: mix3(f.eye, v.eye, b), at: mix3(f.at, v.at, b), fov: mix(f.fov, v.fov, b) });
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) { if (this.tries <= 0) return this.lost(); this.wait = 0.25; this.ui.ringWord(null); } return; }
    if (this.wait > 0) { this.wait -= dt; this.clock0 = 0; if (this.wait <= 0) this.began = performance.now(); }
    else this.clock0 = (performance.now() - this.began) / 1000;
    const p = s.at2d(add3(this.chosen.at0, [0, 1, 0], this.chosen.beast.box.centre)), hot = this.wait <= 0 && R.ringHit(this.clock0, m.period, m.window);
    this.ui.slide(R.barAt(this.clock0, m.period), hot, p && { x: p[0], y: p[1], wide: (this.chosen.beast.box.radius / p[2]) * innerHeight });
    if (this.clock0 > (G.S.catches === 0 ? 40 : 18)) { this.tries = 0; this.lost(); }
  }
  hit() {
    if (this.wait > 0 || this.hold > 0) return true;
    const t = (performance.now() - this.began) / 1000, m = this.meter, s = this.s, c = this.chosen;
    if (!R.ringHit(t, m.period, m.window)) {
      const early = R.ringOff(t, m.period) < 0, free = G.S.catches === 0;
      if (!free) this.tries--;
      play("miss"); this.hold = D.ring.again; this.ui.tries(this.tries, this.base.tries); this.ui.ringWord(early ? D.words.early : D.words.late, "bad");
      c.buck = { u: 0, side: 1 }; if (this.tries <= 0) { this.ui.ringWord(c.m.king ? D.king.words.lost : D.words.away, "bad"); this.hold = 1.2; }
      return true;
    }
    const g = R.tapGrade(t, m.period, m.window);
    this.grade = !this.grade || g.luck > this.grade.luck ? g : this.grade; this.hits++;
    play(g.id === "perfect" ? "perfect" : "good"); s.cam.shake = g.id === "perfect" ? 0.7 : 0.35;
    s.bits.burst(add3(c.at0, [0, 1, 0], c.beast.box.centre), g.id === "perfect" ? 40 : 18, this.rope.aura.map(rgb).concat([[1, 1, 1]]), { speed: 16, s: 0.5, up: 12, glow: 1 });
    c.beast.flash = 0.8; setTimeout(() => { c.beast.flash = 0; }, 90);
    if (this.hits < this.need) { this.meter = R.kingRing(this.base, c.m.king, this.hits); this.hold = 0.55; const left = this.need - this.hits; this.ui.ringWord(left === 1 ? D.king.words.last : R.fill(D.king.words.left, left), "good"); this.ui.meter({ period: this.meter.period, window: this.meter.window, tries: this.tries, all: this.base.tries, need: this.need, hits: this.hits }); return true; }
    this.ui.ringWord(g.word, g.id);
    this.caught(); return true;
  }
  lost() { play("miss"); if (this.chosen.m.king) G.kingLost(); G.missed(); G.S.last1 = ""; this.ui.meter(null);
    // (A hunter's first can't be lost, and a KING only walks off.)
    if (this.chosen.m.king || G.S.catches === 0) { this.ui.hint(this.chosen.m.king ? R.fill(D.king.words.lostLine, D.king.again) : D.words.away, 2); return this.end(null); }
    if (this.dark) this.chosen.beast.tint = [0.03, 0.03, 0.05, 1];
    this.ui.view("mud"); this.mud = new Mud(this.s, this.chosen, this.ui); this.go("mud"); }

  // ------------------------------------------------------------ hauled home
  caught() {
    const c = this.chosen, s = this.s, S = G.S, L = this.luck;
    const before = S.catches;
    this.got = G.roll(c.m, { shoes: this.shoes, studs: this.studs, lasso: this.lasso, grade: this.grade, each: L.each, pets: L.pets, mega: L.mega, pinata: L.pinata, king: c.m.king, mash: this.mate });
    S.last1 = this.mystery ? "mystery" : this.mate ? "mash" : "";
    // What is added to the LUCK on the way home, each a pill of its own.
    const tapped = this.grade.luck, streak = R.streakLuck(this.got.streak), m = this.made; this.shown = (m.start + this.studs * m.each) * m.times; this.adds = []; this.now1 = null;
    const by = (times) => (times > 1 ? () => { this.shown *= times; } : null);
    if (this.got.bonus) this.add(D.bonus.words.home, "gold", null, true);
    if (this.pair) this.add(D.mash.words.two, "gold", null, true);
    this.add(tapped > 1 ? `${this.grade.word} +${Math.round((tapped - 1) * 100)}% LUCK` : this.grade.word, tapped > 1.2 ? "gold" : "go", by(tapped), tapped > 1);
    if (this.got.streak >= D.streak.from) this.add(R.fill(D.streak.words, this.got.streak, Math.round((streak - 1) * 100)), "red", by(streak), true);
    if (this.got.best.studs) this.add(D.words.farBest, "gold", null, true);
    this.grade = null;
    const quickNow = before === 0 ? "first" : S.throws > D.dicePlan.quickAfter, r = this.got.roll;
    this.plan = R.showPlan(this.studs, this.got.luck, r.rung, quickNow, this.shoes.length);
    this.dice = R.shoePlan(this.shoes.length, quickNow); this.yanks = R.yankTimes(this.plan.yanks, quickNow);
    const p = this.plan, two = this.pair ? SMASH.total : 0; this.T = { float: p.haul, mash: p.haul + p.float, dice: p.haul + p.float + two, build: p.haul + p.float + two + p.dice, burst: p.haul + p.float + two + p.dice + p.build };
    // (A giant King hangs at a size the view holds.)
    c.k = c.m.king ? R.D.body[c.m.zone - 1] * D.king.scale.rope : c.k;
    this.box = this.one = this.sizeOf(c.beast, c.k);
    if (this.pair) { const o = this.sizeOf(this.pair.beast, c.k), gap = Pair.gap(this.box.side * 2, o.side * 2), wide = gap + Math.max(this.box.side, o.side), half = Math.max(this.box.half, o.half); Object.assign(this.pair, { box: o, gap, hit: 0 }); this.box = { ...this.box, half, wide: Math.max(this.box.wide, o.wide, wide), high: half * 2, centre: half, radius: Math.hypot(half, wide) }; this.both = this.box; }
    const near = clamp(this.home[2], -24, 24);
    this.lip = lane(7, near); this.rest = [this.home[0] + 10 + this.box.wide, this.home[1] + 4.5 + this.box.half - this.box.centre, near]; this.side = this.home[2] > 2 ? -1 : 1;
    this.done1 = { bump: 0, hit: 0, yank: 0, burst: false, popped: false };
    setTimeout(() => { if (this.phase === "ring") { this.ui.view("show"); this.go("orbit"); } }, 620); this.hold = 99; this.tries = 9;
  }
  sizeOf(beast, k) { const a = beast.actor; if (!a) return { half: 2 * k, wide: 2 * k, side: 1.6 * k, radius: 3.2 * k, centre: 2 * k, high: 4 * k }; return { half: (a.tall * k) / 2, wide: (Math.max(a.long, a.wide) * k) / 2, side: (a.wide * k) / 2, radius: (Math.hypot(a.tall, a.long, a.wide) * k) / 2, centre: (a.tall * k) / 2, high: a.tall * k }; }
  heaves() { return Math.max(Math.floor((this.plan.haul - 0.55) / 0.62 + 0.5), 1); }
  homeShare(t) { const w = clamp((t - 0.55) / Math.max(this.plan.haul - 0.55, 0.1), 0, 1); return w * w * (3 - 2 * w); }
  last(list, from, t) { let n = 0, at = Infinity; for (const x of list) if (t - from >= x) { n++; at = t - from - x; } return [n, at]; }
  spring(x) { return x === Infinity ? 0 : Math.exp(-5.5 * x) * Math.cos(13 * x) * ease(x / 0.05); }
  // Where it is at `t`: [place, tilt, roll, turn, size]
  animal(t) {
    const T = this.T, p = this.plan, still = G.S.set.calm;
    if (t < T.float) {
      const w = clamp((t - 0.55) / Math.max(p.haul - 0.55, 0.1), 0, 1), at = mix3(this.chosen.at0, this.lip, this.homeShare(t)), b = this.heaves() * 1.5 * w, air = Math.abs(Math.sin(Math.PI * b)), wild = still ? 0 : Math.min(4 * w, 1) * Math.min(6 * (1 - w), 1);
      at[0] -= still ? 0 : 2.4 * Math.sin(TAU * this.heaves() * w) * 4 * w * (1 - w); at[1] += 2.3 * air * wild;
      return [at, -11 * RAD * ease((t - 0.12) / 0.2) - 7 * RAD * air * wild, 13 * RAD * air * (Math.floor(b) % 2 ? -1 : 1) * wild, 9 * RAD * Math.sin(t * 7.3) * wild, 1];
    }
    if (t < T.dice) { const u = (t - T.float) / p.float, up = ease(u / 0.86) + 0.05 * Math.sin(Math.PI * ease((u - 0.5) / 0.5)), f = ease(u); return [[mix(this.lip[0], this.rest[0], f), mix(this.lip[1], this.rest[1], up), mix(this.lip[2], this.rest[2], f)], -11 * RAD * (1 - u), 0, 0, 1]; }
    const at = [...this.rest], after = t - T.dice; let roll = 0, yaw = 0, size = 1;
    at[1] += still ? 0 : Math.sin(after * 0.9 * Math.PI) * 0.35 * ease(after / 0.6);
    if (t < T.build) { const [n, x] = this.last(this.dice.hits, T.dice, t), hit = still ? 0 : this.spring(x), f = n % 2 ? -1 : 1; at[0] -= 1.7 * hit; at[1] += 0.5 * Math.abs(hit); yaw = 22 * RAD * hit * f; roll = yaw / 2; size = n ? 1 + 0.15 * Math.exp(-9 * x) : 1; }
    else if (t < T.burst) {
      const [n, x] = this.last(this.yanks, T.build, t), strain = this.strain(t), left = T.burst - t, breath = left < D.yank.breath && n >= p.yanks - 1, j = still ? 0 : this.spring(x) * (0.65 + 0.35 * strain), f = n % 2 ? -1 : 1;
      at[0] -= 2.4 * j; at[1] -= 0.9 * Math.abs(j); roll = 17 * RAD * j * f; yaw = -17 * RAD * 0.6 * j * f;
      if (!breath && !still) { const by = strain * strain * [0.08, 0.12, 0.17, 0.23, 0.3, 0.38][R.lookAt(this.got.roll.rung).grade - 1]; at[2] += Math.sin(t * 71) * by; at[1] += Math.sin(t * 93 + 1) * by * 0.7; }
      size = breath ? 1 + 0.1 * strain - 0.24 * ease(1 - left / D.yank.breath) : 1 + 0.1 * strain + (n ? 0.17 * Math.exp(-8 * x) : 0);
    } else { const x = clamp((t - T.burst) / 0.42, 0, 1); size = x >= 1 ? 1 : 1 + 0.24 * Math.sin(Math.PI * x) - 0.14 * (1 - x) ** 4; }
    return [at, 0, roll, yaw, size];
  }
  strain(t) { return clamp((t - this.T.build) / Math.max(this.plan.build, 0.1), 0, 1); }
  chase(t) { const a = mix3(this.chosen.at0, this.lip, this.homeShare(t)), b = this.box, w = clamp((t - 0.55) / Math.max(this.plan.haul - 0.55, 0.1), 0, 1); const eye = [a[0] + 8.5 + b.radius * 1.4, a[1] + 4.2 + b.radius * 0.5, a[2] + this.side * 4 * Math.sin(w * Math.PI * 1.5)]; return { eye, at: [a[0] - 12, a[1] + b.centre + 1.5 + 3 * ease((w - 0.55) / 0.45), a[2]], fov: 60 }; }
  // The hanging Welter, whole, between the top words and the horseshoes.
  boxAt(t) { if (!this.pair) return this.box; const u = ease((t - this.T.mash - SMASH.ball) / (SMASH.total - SMASH.ball)), a = this.both, b = this.one, o = {}; for (const k of Object.keys(b)) o[k] = mix(a[k], b[k], u); return o; }
  floatCam(t) {
    const T = this.T, b = this.boxAt(t), mid = add3(this.rest, [0, 1, 0], b.centre), long = Math.max(T.burst - T.float, 0.1), aside = 0.42 + 0.16 * (Math.min(Math.max(t - T.float, 0) / long, 1) - 0.5) * 2, way = unit([Math.cos(aside), -0.2, Math.sin(aside) * this.side]);
    const H = innerHeight, half = Math.tan(30 * RAD), row = 1 - ease((t - T.dice - this.dice.hits.at(-1)) / 0.7), words = ease((t - T.burst) / 0.6), top = clamp((this.ui.under() + 10) / H, 0, 0.6), foot = 1 - 0.07 - 0.2 * row - 0.17 * words, hi = Math.atan((2 * top - 1) * half), lo = Math.atan((2 * foot - 1) * half), under = (hi + lo) / 2, tall = Math.max(((lo - hi) / 2) * 0.9, 2 * RAD);
    const flat = Math.atan(half * this.s.stage.aspect * 0.94), need = Math.max(Math.max(b.radius, 0.5) / Math.sin(tall), b.radius / Math.sin(flat)), close = ease((t - T.build) / this.plan.build), wide = mix(1.32, 1, close) + (t >= T.burst ? 0.04 * ease((t - T.burst) / 0.5) : 0), eye = add3(mid, way, need * wide), f = way.map((v) => -v), r = unit([-f[2], 0, f[0]]), up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { eye, at: [0, 1, 2].map((i) => eye[i] + (f[i] * Math.cos(under) + up[i] * Math.sin(under)) * 40), fov: 60 };
  }
  showCam(t) {
    const T = this.T, still = G.S.set.calm;
    if (t < T.float) { const w = clamp((t - 0.55) / Math.max(this.plan.haul - 0.55, 0.1), 0, 1), far = len(this.chosen.at0, this.lip) / Math.max(this.plan.haul, 0.1), v = this.chase(t); v.fov += still ? 0 : clamp(far / 18, 4, 20) * Math.sin(Math.PI * w); return v; }
    const goal = this.floatCam(t);
    if (t < T.dice) { const u = ease((t - T.float) / this.plan.float), from = this.chase(T.float), eye = mix3(from.eye, goal.eye, u), mid = add3(this.animal(t)[0], [0, 1, 0], this.box.centre), d = (a, e) => unit(add3(a, e, -1)), look = mix3(mix3(d(from.at, from.eye), d(mid, eye), ease(u * 2.6)), d(goal.at, goal.eye), ease(u * 1.6 - 0.6)); return { eye, at: add3(eye, unit(look), 40), fov: 60 }; }
    if (still) return goal;
    if (t >= T.burst) goal.fov += (5 + 2.2 * R.lookAt(this.got.roll.rung).grade) * Math.exp(-4.2 * (t - T.burst));
    else if (t < T.build) { const [n, x] = this.last(this.dice.hits, T.dice, t); if (n) goal.fov -= 5 * ease(x / 0.05) * Math.exp(-8 * x); }
    else { const [n, x] = this.last(this.yanks, T.build, t); goal.fov -= 5 * this.strain(t); if (n) goal.fov -= 6 * ease(x / 0.06) * Math.exp(-6 * x); }
    return goal;
  }
  orbit(f, to, pivot, u) {
    const k = ease(u), P2 = (v) => [Math.atan2(v[2], v[0]), Math.hypot(v[0], v[2])], round = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; }, a = add3(f.eye, pivot, -1), b = add3(to.eye, pivot, -1), [ga, ra] = P2(a), [gb, rb] = P2(b), g = round(ga, gb), r = mix(ra, rb, k), eye = [pivot[0] + Math.cos(g) * r, pivot[1] + mix(a[1], b[1], k), clamp(pivot[2] + Math.sin(g) * r, -40, 40)], la = unit(add3(f.at, f.eye, -1)), lb = unit(add3(to.at, to.eye, -1)), [ya, fa] = P2(la), [yb, fb] = P2(lb), y = round(ya, yb), fl = mix(fa, fb, k);
    this.setCam({ eye, at: add3(eye, [Math.cos(y) * fl, mix(la[1], lb[1], k), Math.sin(y) * fl], 40), fov: mix(f.fov, to.fov, k) });
  }
  skip() {
    const t = this.t, T = this.T;
    this.allIn();
    if (t >= T.burst) { if (t >= T.burst + 0.5) this.on1(); return true; }
    if (G.S.throws > 1) { // a tap hurries the show along
      if (this.pair && t < T.mash) this.t = T.mash - 0.01; else if (t < T.dice) this.t = Math.max(t, T.dice - 0.01); else if (t < T.build) { this.t = T.build - 0.01; } else this.t = T.burst - 0.01;
    }
    return true;
  }
  // The two as the one they are now.
  pop1() {
    const c = this.chosen, p = this.pair, D1 = this.done1, s = this.s; if (D1.popped) return;
    D1.popped = true; c.beast.drop(); p.beast.drop(); c.beast = p.made; this.one = this.sizeOf(c.beast, c.k); if (c.beast.actor) c.beast.set(this.rest, Math.PI / 2, c.k, { speed: 0 });
    const mid = add3(this.rest, [0, 1, 0], this.one.centre); play("boom"); play("win", 2); s.cam.shake = 1.1;
    for (let i = 0; i < 2; i++) s.bits.burst(mid, 40, Pair.goo.map(rgb).concat([[1, 1, 1]]), { speed: 24 + i * 6, s: 0.6, up: 14, glow: 1, fall: 20 }); c.beast.flash = 0.9;
    this.ui.add(null);
  }
  // Two on the rope: side by side home, then THE SMASH. -> where the first is
  twoStep(dt, t, at) {
    const s = this.s, c = this.chosen, p = this.pair, T = this.T, since = t - T.mash, still = G.S.set.calm, r = Math.max(this.one.radius, p.box.radius) * 0.95, mid = add3(at, [0, 1, 0], this.both.centre), [aside, high] = Pair.leap(t), k = c.k * Pair.size(since, still), run = t < T.float ? 20 : 0;
    const place = (beast, who, box) => { const o = Pair.at(since, who, p.gap, r, still); beast.set([at[0] + o.out, at[1] + o.up + (who > 0 ? high : 0) + (since > SMASH.ball - 0.35 ? (this.both.centre - box.centre * Pair.size(since, still)) * ease((since - SMASH.ball + 0.35) / 0.35) : 0), at[2] + (o.side + (who > 0 ? aside : 0)) * -this.side], Math.PI / 2, k, { speed: run }, t < T.float ? -0.19 : 0, o.tip * who * this.side); beast.step(dt); return o; };
    place(c.beast, -1, this.one); place(p.beast, 1, p.box); s.add(p.beast);
    const [n, last] = Pair.hits(since);
    if (since > 0 && !p.said) { p.said = true; this.allIn(); this.ui.add(D.mash.words.merge, "gold", 0, true); }
    if (n > p.hit) { p.hit = n; this.ui.add(D.mash.words.hits[n - 1], "gold", 0, true); play("boom"); play("hop"); s.cam.shake = 0.5 + n * 0.25; s.bits.burst(mid, 16 + n * 8, [[1, 0.9, 0.3], [1, 1, 1], ...Pair.goo.map(rgb)], { speed: 16 + n * 4, s: 0.5, up: 10, glow: 1 }); }
    if (n && last < 0.3) { const u = last / 0.3, q = this.both.radius * (0.35 + u * 0.9); for (let i = 0; i < 16; i++) { const g = (i / 16) * TAU; s.glow.push(mid[0] + 2, mid[1] + Math.sin(g) * q, mid[2] + Math.cos(g) * q, 0.3, 0.9 * (1 - u), 0.9 * (1 - u), [1, 1, 1], [g, 0, 0], 1); } }
    // The rope winding them in, and the ball.
    const full = Pair.ball(since), wound = ease((since - SMASH.ball + 0.6) / 0.6);
    if (wound > 0) for (let i = 0; i < 4; i++) { const g = i * 0.8 + since * 9, q = this.both.radius * mix(1.5, 0.95, wound); s.ring(mid, q, [Math.sin(g) * 0.9, Math.cos(i * 1.9), Math.cos(g) * 0.9], 0.34, this.rope, since * 12); }
    if (full > 0) { const q = r * 1.7 * full, j = Math.sin(since * 60) * 0.12; Pair.goo.forEach((color, i) => { const g = since * 7 + i * 2.1, o = q * 0.2; s.loose.push({ at: [mid[0] + Math.cos(g) * o, mid[1] + Math.sin(g * 1.3) * o + j, mid[2] + Math.sin(g) * o], size: [q, q * (1 + j), q], color, kind: 1 }); }); if (Math.random() < 0.6) s.bits.burst(mid, 3, Pair.goo.map(rgb), { speed: 14, s: 0.4, up: 6, glow: 1 }); }
  }
  showing(dt) {
    if (this.pair && this.t >= this.T.mash + SMASH.pop) this.pop1();
    this.shownLuck(dt);
    const s = this.s, c = this.chosen, T = this.T, r = this.got.roll, D1 = this.done1, t = this.t, [at, tilt, roll, yaw, size] = this.animal(t), b = c.beast, look = R.lookAt(r.rung), aura = this.rope.aura.map(rgb), still = G.S.set.calm;
    // (Its nose points out over the lane: it is pulled home backwards.)
    if (this.pair && !D1.popped) this.twoStep(dt, t, at);
    else b.set(at, Math.PI / 2 + yaw + (this.pair ? Pair.made(t - T.mash, still)[1] : 0), c.k * size * (this.pair ? Pair.made(t - T.mash, still)[0] : 1), t < T.float ? { speed: 20 } : t >= T.burst ? { speed: 0, joy: clamp((t - T.burst) / 1.2, 0, 1) < 1 ? clamp((t - T.burst) / 1.2, 0, 1) : undefined } : { speed: 0 }, tilt, roll);
    b.step(dt); s.add(b);
    const mid = add3(at, [0, 1, 0], this.boxAt(t).centre);
    // Hauling: the pull in his arms, dirt under it.
    s.hunter.pose = t < T.burst ? "pull" : "cheer"; this.pull = t < T.float ? Math.max(0, Math.sin(TAU * this.heaves() * clamp((t - 0.55) / Math.max(this.plan.haul - 0.55, 0.1), 0, 1))) : t > T.build && t < T.burst ? Math.max(0, this.spring(this.last(this.yanks, T.build, t)[1])) : 0;
    if (t < T.float) { const w = clamp((t - 0.55) / Math.max(this.plan.haul - 0.55, 0.1), 0, 1), bump = Math.floor(this.heaves() * 1.5 * w); if (bump > D1.bump) { D1.bump = bump; s.bits.burst([at[0], at[1] + 0.4, at[2]], 12, [[0.8, 0.66, 0.44], [0.6, 0.46, 0.3], [0.5, 0.78, 0.3]], { speed: 12, s: 0.7, up: 9, floor: -DROP }); s.cam.shake = Math.max(s.cam.shake, 0.22); play("hop"); } }
    // The rope: to his hand, and wound round it while it is yanked.
    if (t < T.burst) {
      const n = b.neck(), neck = n ? n.at : mid, face = n ? unit([Math.sin(n.turn[1]), 0.45, Math.cos(n.turn[1])]) : [1, 0, 0], knot = s.ring(neck, (n ? n.r : 1.5) * 1.25, face, Math.min(0.5, 0.2 + c.k * 0.1), this.rope), hand = s.hand || this.home, far = len(knot, hand), near = far > 130 ? mix3(knot, hand, 130 / far) : hand;
      s.line(knot, near, t < 0.5 ? 4 * (1 - t / 0.5) : 0.3, 0.3, this.rope, 20); if (near !== hand) s.cord([near, hand], 0.5, this.rope);
      for (const [i, [off, lean]] of [[-0.3, 14], [0.02, -30], [0.02, 30], [0.31, -12]].entries()) { const u = clamp((t - (T.build - 0.3) - i * 0.085) / 0.3, 0, 1); if (u > 0) { const big = 1 + 1.7 * (1 - u * u) - 0.1 * Math.sin(Math.PI * u) * u, g = lean * RAD + roll; s.ring(add3(mid, [off * this.box.wide * 1.6, 0, 0]), Math.max(this.box.half, this.box.wide * 0.62) * 0.92 * big, [Math.cos(g), Math.sin(g), 0], 0.34, this.rope); } }
    }
    // The horseshoes' luck, then the yanks.
    if (t >= T.dice && t < T.build) { const [n] = this.last(this.dice.hits, T.dice, t); this.ui.shoes(this.shoes, this.dice, t - T.dice); if (n > D1.hit) { D1.hit = n; play("yank", n); this.allIn(); this.ui.add(`LUCK X${this.shoes[n - 1]}`, "gold", 0, true); s.cam.shake = Math.max(s.cam.shake, 0.3 + n * 0.04); s.bits.burst(mid, 10, [[1, 0.85, 0.3], [1, 1, 1]], { speed: 14, s: 0.4, up: 9, glow: 1 }); b.flash = 0.55; } }
    else this.ui.shoes(null);
    const cover = this.mystery ? (t < T.burst ? 1.06 : 0) : ease((t - T.build + 0.3) / 0.5) * (t < T.burst ? 1 : 0);
    b.tint = cover > 0 ? [0.06, 0.05, 0.12, cover * 0.94] : null;
    b.flash = Math.max(0, b.flash - dt * 5);
    if (t >= T.build - 0.1 && t < T.burst) {
      const [n] = this.last(this.yanks, T.build, t);
      if (n > D1.yank) { D1.yank = n; const [odds, rung] = R.yank(r.value, r.odds, n, this.plan.yanks), tone = COAT[R.lookAt(rung).id]; this.ui.add(this.mystery ? R.mysteryAt(this.pair ? "" : c.m.species, n, this.plan.yanks) : `1 IN ${R.cash(odds)}`, this.mystery ? "#ffd23c" : tone, 0, true); play("yank", Math.min(9, n + 1)); s.cam.shake = Math.max(s.cam.shake, 0.4 + 0.12 * n); b.flash = 0.35; s.bits.burst(mid, 14 + n * 5, [...aura, [1, 1, 1]], { speed: 15 + n * 2, s: 0.45, up: 10, glow: 1 }); }
      // light leaking out between the ropes, more each yank
      const k = this.strain(t); for (let i = 0; i < 8 + k * 10; i++) { const g = i * 2.4 + t * 0.7, e = (i * 1.7) % 3 - 1.5, d = unit([Math.cos(g), e * 0.6, Math.sin(g)]), q = this.box.radius * (0.8 + k * 0.9 + 0.2 * Math.sin(t * 9 + i)); s.glow.push(mid[0] + d[0] * q * 0.8, mid[1] + d[1] * q * 0.8, mid[2] + d[2] * q * 0.8, 0.16 + k * 0.1, 0.16 + k * 0.1, q * 0.7, aura[i % 2], [-Math.asin(d[1]), Math.atan2(d[0], d[2]), 0], 1); }
    }
    if (t >= T.burst && !D1.burst) this.burst(mid, look);
    if (t >= T.burst) this.glory(t - T.burst, mid, look);
    this.setCam(this.showCam(t));
    if (t > T.burst + 30 && !this.held) this.on1();
  }
  // The number over it: its parts fly in, then the horseshoes one by one.
  shownLuck(dt) {
    const t = this.t, T = this.T; if (t >= T.burst) return;
    if (t < T.mash || (!this.pair && t < T.dice)) this.stepAdds(dt);
    let times = 1, last = Infinity; if (t >= T.dice) { const [n, x] = this.last(this.dice.hits, T.dice, t); for (let i = 0; i < n; i++) times *= this.shoes[i]; last = x; }
    this.ui.luck(Math.min(this.shown * times, Math.max(this.got.luck, this.shown)), t < T.build && last < 0.5);
  }
  burst(mid, look) {
    const s = this.s, c = this.chosen, g = this.got, grade = look.grade, tone = rgb([1, 3, 5].map((i) => parseInt(COAT[look.id].slice(i, i + 2), 16)));
    this.done1.burst = true; c.beast.tint = null; c.beast.coat(g.w.l, g.w.m || ""); c.beast.flash = 1;
    if (c.beast.actor?.muts.includes("king") === false && c.m.king) c.beast.coat(g.w.l, g.w.m);
    play("win", grade); if (grade >= 3) play("boom"); if (grade >= 4) setTimeout(() => play("roar", 1.3 - grade * 0.1), 260);
    s.cam.shake = 0.9 + grade * 0.22;
    const party = [tone, [1, 1, 1], [1, 0.84, 0.25]];
    for (let i = 0; i < (s.low ? 1 : 2) + (grade >= 4 ? 1 : 0); i++) setTimeout(() => s.bits.burst(mid, 34 + grade * 16, party, { speed: 20 + grade * 3, s: 0.55 + grade * 0.05, up: 16, glow: 1, fall: 22 }), i * 170);
    for (let i = 0; i < 20; i++) { const a = Math.random() * TAU; s.bits.add(mid, [Math.cos(a) * 24, 8 + Math.random() * 10, Math.sin(a) * 24], { c: rgb(this.rope.bands[i % this.rope.bands.length]), s: 0.5, life: 1, fall: 34 }); }
    s.finish(G.S.finish, mid, this.box.radius);
    this.ui.add(null); this.ui.luck(null);
    this.ui.prize(g, { tone: COAT[look.id] });
  }
  // What goes on behind it once it is out: rays by its coat's grade.
  glory(x, mid, look) {
    const s = this.s, tone = rgb([1, 3, 5].map((i) => parseInt(COAT[look.id].slice(i, i + 2), 16))), n = 10 + look.grade * 2, eye = s.cam.eye, d = unit(add3(mid, eye, -1)), r = unit([-d[2], 0, d[0]]), u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], o = add3(mid, d, this.box.radius * 1.3), grow = ease(x / 0.35) * (1 - 0.35 * ease((x - 2.5) / 2));
    if (G.S.set.calm) return;
    s.fan = { at: o, r: this.box.radius * (2.7 + look.grade * 0.22) * (0.2 + 0.8 * grow), color: tone, turn: s.now * 1.1, rays: n / 2 + 1, show: Math.min(1, x * 5) * (0.72 + look.grade * 0.06) };
    if (s.frames % (s.low ? 8 : 4) === 0) { const a = Math.random() * TAU, q = this.box.radius; s.bits.add(add3(mid, [Math.cos(a) * q, Math.random() * q - q / 2, Math.sin(a) * q]), [0, 3, 0], { c: tone, s: 0.35, life: 1.1, fall: -2, glow: 1 }); }
  }
  on1(again) { if (this.phase !== "show") return; play("tap"); this.ui.prize(null); this.again = !!again; this.end(this.got); }
  /** PHOTO: both on the deck, a picture in a frame, and back to the prize. */
  photo() {
    if (this.phase !== "show" || this.t < this.T.burst) return;
    const t = this.t; this.ui.prize(null); this.ui.view("photo"); this.snap = new Photo(this.s, this.got, this.home, this.ui, () => { this.snap = null; this.ui.view("show"); this.ui.prize(this.got, { tone: COAT[this.got.w.l] }); this.phase = "show"; this.t = Math.max(t, this.T.burst + 1); }); this.go("photo");
  }
  // Whatever happened, the view, the herd and the hunter come back.
  end(got) {
    const s = this.s, S = G.S;
    this.ui.tag(null); this.ui.meter(null); this.ui.fly(null); this.ui.shoes(null); this.ui.add(null); this.ui.luck(null); this.ui.says(null); this.ui.ringWord(null); this.adds = []; this.now1 = null; this.pair?.beast.drop(); this.pair = null; this.mate = null; this.mystery = false; this.test = null;
    this.noEdge();
    if (this.chosen) { this.chosen.beast.drop(); this.chosen = null; }
    this.only = false; this.clearHerd(); this.grade = null; this.held = false;
    s.hunter.pose = "stand"; s.hunter.at = [-3.4, 0, s.hunter.at[2]]; s.hunter.yaw = Math.PI / 2;
    this.after = got;
    if (got) got.again = this.again; this.got = null;
    if (this.again) { this.phase = null; this.done(got); return; }
    if (got && S.catches <= 3) { const d = this.after; this.phase = null; this.done(d, true); return; }
    this.ui.view("base"); this.go("back");
  }
}
// Two axes -> the quaternion of a flat bar lying along the first.
import { quat } from "./ground.js";
const axes = (x, y) => quat([x, y, [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]]);
export { Beast };
