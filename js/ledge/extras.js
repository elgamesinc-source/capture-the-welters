// What a catch can bring besides itself: the mud when one gets away, a PHOTO
// with the new one, and THEY GREW UP! for somebody who comes back.
import * as R from "./rules.js";
import * as G from "./state.js";
import { DROP, TAU, add3, clamp, lane, mix, mix3, penAt } from "./scene.js";
import { play } from "../sound.js";
const { D } = R, P = D.place, smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- THE MUD
// The one that got away drags them down the lane on their belly, they let go,
// roll, and sit up in it (StampedeLedgeMud's times and places).
const M = { caught: 0.22, go: 1.5, stop: 2.05, sit: 2.25, over: 3.1, speed: 44, off: 62, gap: 9, slide: 9 };
const PUDDLE = [[0, 0, 6], [2.9, 1, 3.6], [-2.6, 1.9, 3.2], [0.8, -3, 3.4], [-2.8, -1.6, 2.6], [1.4, 3.1, 2.4], [4.9, -0.9, 1.3], [-4.6, 0.3, 1.1], [-1.6, -4.7, 1.2]];
const ran = (t) => { const up = 0.15, roll = M.speed * (t < up ? (t * t) / (2 * up) : t - up / 2); return t <= M.go ? roll : M.speed * (M.go - up / 2) + M.off * (t - M.go); };
export class Mud {
  constructor(scene, beast, ui) {
    const at = beast.beast.pose[0];
    Object.assign(this, { s: scene, h: beast, ui, t: 0, from: { eye: [...scene.cam.eye], at: [...scene.cam.at], fov: scene.cam.fov }, along: at[0], long: Math.max(beast.beast.box.wide, 1), way: at[0] + 180 > R.laneLength ? -1 : 1, trail: [], bump: -1 });
    play("yank", 2); ui.says("WAAAH!", "mid");
  }
  press() { if (this.t > 0.6) this.t = Math.max(this.t, M.over); }
  step(dt) {
    const s = this.s, t = (this.t += dt), w = this.way, calm = 1 - smooth((t - M.go) / 0.35), side = (q) => Math.sin(q * 3.4) * 2.4 * smooth(q / 0.5), rope = s.lassoColors();
    const a = ran(t), b = this.h.beast, face = Math.atan2(w, side(t + 0.04) - side(t));
    b.set(lane(this.along + w * a, side(t)), face, this.h.k, { speed: 30 }); b.step(dt); if (t < M.stop + 0.6) s.add(b);
    const held = Math.min(t, M.go), slid = t > M.go ? M.slide * (1 - (1 - Math.min((t - M.go) / (M.stop - M.go), 1)) ** 2) : 0, late = 1 - smooth(t / M.caught), at = ran(held) + slid - this.long - M.gap - 26 * late, swing = Math.sin(t * 5.2) * 1.7 * smooth(t / 0.4) * calm, beat = Math.max(t - M.caught, 0) / 0.36, hop = Math.abs(Math.sin(Math.PI * beat)) * 0.8 * calm * smooth(t / M.caught), sat = smooth((t - M.stop) / (M.sit - M.stop)), feet = lane(this.along + w * at, swing, 0.1 + hop + 5 * late);
    const roll = t > M.go && t < M.stop ? TAU * 2 * smooth((t - M.go) / (M.stop - M.go)) : 0, yaw = w > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (t < M.stop) s.drawHunter({ at: feet, yaw, pose: "drag", roll, kick: Math.sin(t * 17) * calm, hold: t < M.go }); else s.drawHunter({ at: feet, yaw: yaw + Math.PI, pose: "sat", muddy: 1, shake: t > M.sit ? Math.sin((t - M.sit) * 21) * Math.exp(-3.2 * (t - M.sit)) : 0 });
    if (t < M.go) { const n = b.neck(); if (n && s.hand) { s.ring(n.at, n.r * 1.2, [w * 0.6, 0.7, 0], 0.3, rope); s.line(n.at, s.hand, 0.4, 0.3, rope, 14); } }
    // Mud: a track behind them, thrown up at each bump, and a puddle at the end.
    if (t > M.caught && t < M.stop && (!this.trail.length || Math.abs(this.trail.at(-1)[0] - feet[0]) > 2.6)) this.trail.push([feet[0], feet[2], 2.4 + Math.random() * 1.6]);
    for (const [x, z, r] of this.trail.slice(-34)) s.loose.push({ at: [x, 0.07 - DROP, z], size: [r * 1.5, 0.12, r], color: [96, 62, 34], kind: 1 });
    const grow = smooth((t - M.go - 0.1) / 0.5); if (grow > 0) for (const [x, z, r] of PUDDLE) s.loose.push({ at: [feet[0] + x * grow, 0.1 - DROP, feet[2] + z * grow], size: [r * 1.7 * grow, 0.2, r * 1.7 * grow], color: [104, 68, 38], kind: 1 });
    const n = Math.floor(beat); if (n !== this.bump && t < M.go) { this.bump = n; play("hop"); s.cam.shake = Math.max(s.cam.shake, 0.35); s.bits.burst(add3(feet, [0, 0.6, 0]), 12, [[0.38, 0.24, 0.13], [0.5, 0.34, 0.2]], { speed: 12, s: 0.6, up: 10, floor: -DROP }); }
    if (t >= M.stop && !this.sat) { this.sat = true; play("boom"); s.cam.shake = 0.7; s.bits.burst(add3(feet, [0, 1, 0]), 40, [[0.38, 0.24, 0.13], [0.5, 0.34, 0.2]], { speed: 17, s: 0.8, up: 15, floor: -DROP }); const got = G.mudPay(); this.ui.says(`YOU FOUND ${R.dollars(got)} IN THE MUD!`, "mid gold"); play("coin"); }
    const gap = this.long + M.gap, near = smooth((t - M.go - 0.2) / 0.75), base = ran(held) + M.slide * smooth((t - M.go) / (M.stop - M.go)) - gap, back = 15 + Math.min(this.long, 8) * 0.6;
    const eye = lane(this.along + w * (base - (back + (8.5 - back) * near)), 3.4 - 1.6 * near, 8.5 - 5 * near), look = lane(this.along + w * (base + 6 * (1 - near)), 0, 1.6 + 1.2 * near), in1 = smooth(t / 0.35), f = this.from;
    s.look(mix3(f.eye, eye, in1), mix3(f.at, look, in1), mix(f.fov, 62, in1));
    return t >= M.over;
  }
}

// ------------------------------------------------------------------- PHOTO
// Both on the deck, looking into the lens; the picture is this page's own and
// never leaves the device unless they send it.
const SHOT = { clear: 0.95, click: 1.1 };
export class Photo {
  constructor(scene, got, home, ui, done) {
    Object.assign(this, { s: scene, got, ui, done, t: 0, home: [...home], side: home[2] > 0 ? -1 : 1, view0: { eye: [...scene.cam.eye], at: [...scene.cam.at], fov: scene.cam.fov } });
    this.frame = document.createElement("div"); this.frame.id = "snap"; this.frame.innerHTML = "<b>SMILE!</b>"; document.querySelector("#ui").append(this.frame); play("pop", 3);
  }
  step(dt, beast, k) {
    const t = (this.t += dt), s = this.s, box = beast.box, turn = 0.49, tall = box.high, wide = box.wide * 1.02, beside = wide + 3, away = Math.max(tall * 1.35, (beside + wide) * 1.02, 9), x = this.home[0] - 2, z = this.home[2];
    const k2 = Math.min(1, 11 / Math.max(tall, 1)); // (A giant comes down to the picture's size.)
    beast.set([x - 1, 0, z + this.side * beside * k2], Math.PI / 2 - this.side * turn, k * k2, { speed: 0, joy: 0 }); beast.step(dt); s.add(beast);
    s.drawHunter({ at: [x, 0, z], yaw: Math.PI / 2, pose: "cheer" });
    const half = beside * k2 * 0.5 + 1, d = Math.max(away * k2, 12), goal = { eye: [x + d + 3, 5.4 + tall * k2 * 0.18, z + this.side * half], at: [x, 3.4 + tall * k2 * 0.16, z + this.side * half], fov: innerWidth < innerHeight ? 84 : 46 };
    // (The picture is 1020 by 590: a screen narrower than that stands further back, so nobody is cut off.)
    const back = Math.max(1, (0.68 * Math.tan((23 * Math.PI) / 180) * 1.73) / (Math.tan((goal.fov * Math.PI) / 360) * (innerWidth / innerHeight)));
    s.look(goal.eye.map((v, i) => goal.at[i] + (v - goal.at[i]) * back + (i === 1 ? (back - 1) * 6 : 0)), goal.at, goal.fov);
    if (t > SHOT.clear) this.frame.firstElementChild.hidden = true;
    if (t > SHOT.click && !this.shot) { this.shot = true; s.after = () => { s.after = null; this.keep(s.stage.gl.canvas); }; }
  }
  // What was drawn, in a white frame with its name.
  keep(from) {
    play("win", 1);
    const w = this.got.w, W = 1080, H = 760, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H;
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    const iw = W - 60, ih = H - 170, scale = Math.max(iw / from.width, ih / from.height), sw = iw / scale, sh = ih / scale;
    g.drawImage(from, (from.width - sw) / 2, (from.height - sh) / 2, sw, sh, 30, 30, iw, ih);
    const look = R.lookOf(w.l), name = `${w.l === "plain" ? "" : look.name + " "}${G.nameOf(w)}!`; g.textAlign = "center"; g.fillStyle = "#1a1020"; g.font = '58px "Luckiest Guy", Impact, sans-serif'; g.fillText(name, W / 2, H - 68, W - 80); g.font = '28px "Luckiest Guy", Impact, sans-serif'; g.fillStyle = "#5b6480"; g.fillText(`1 IN ${R.cash(this.got.roll.oneIn)} • CAPTURE THE WELTERS`, W / 2, H - 26, W - 80);
    this.name = name; this.canvas = c;
    const can = typeof navigator.canShare === "function" && navigator.canShare({ files: [new File(["x"], "welter.jpg", { type: "image/jpeg" })] });
    this.frame.className = "card"; this.frame.innerHTML = `<i class="flash"></i><div class="paper"></div><div class="row"><button class="btn3 green" data-p="save">SAVE</button>${can ? '<button class="btn3 green" data-p="share">SHARE</button>' : ""}<button class="btn3 red" data-p="done">DONE</button></div>`; this.frame.querySelector(".paper").append(c);
    this.frame.onclick = (e) => { const b = e.target.closest("[data-p]")?.dataset.p; if (b === "done") this.close(); else if (b === "save") this.save(); else if (b === "share") this.share(); };
  }
  blob() { return new Promise((r) => this.canvas.toBlob(r, "image/jpeg", 0.92)); }
  async save() { const a = document.createElement("a"), b = await this.blob(); a.href = URL.createObjectURL(b); a.download = `${this.name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); const e = this.frame.querySelector('[data-p="save"]'); if (e) e.textContent = "SAVED!"; play("good"); }
  async share() { try { await navigator.share({ files: [new File([await this.blob()], "welter.jpg", { type: "image/jpeg" })], title: this.name }); } catch { /* they changed their mind */ } }
  close() { this.frame.remove(); this.s.after = null; play("tap"); this.done(); }
}

// ------------------------------------------------------------ THEY GREW UP!
const B = { most: 6, first: 0.45, each: 1.15, last: 0.7, move: 0.4, at: 0.34, long: 0.5, high: 3.2, baby: 0.42, fov: 50 };
export class Grown {
  constructor(scene, list, ui, done) {
    const pay = (w) => G.pay(w);
    this.list = list.map((w) => scene.pens.get(w.id)).filter((p) => p).sort((a, b) => pay(a.w) - pay(b.w)).slice(-B.most);
    Object.assign(this, { s: scene, ui, done, t: 0, was: -1, over: B.first + this.list.length * B.each + B.last });
    // Each has the middle to itself; the ones before it stand at the back.
    this.list.forEach((p) => { p.at = penAt(0, 30); p.goal = null; p.rest = 99; p.k = G.scaleOf(p.w); p.yaw = Math.PI / 2; });
    ui.view("grown"); ui.skip(true); ui.top(this.list.length > 1 ? "THEY GREW UP!" : "IT GREW UP!");
  }
  words(w) { const size = R.isDay(w.s) ? `DAY ${w.d || 1} OF 7` : R.sizeWord(w.k); return `${size ? size + " " : ""}${G.nameOf(w)} ${R.rate(G.pay(w))}`; }
  press() { if (this.t > 0.3) this.t = Math.max(this.t, this.over); }
  scene0(i) { for (const q of this.s.pens.values()) if (!this.list.includes(q)) { q.goal = null; q.rest = 1; q.beast.set([0, -60, 0], 0, q.k, { speed: 0 }); } if (i !== this.was) this.list.forEach((p, j) => { if (j < i) p.at = penAt([-15, 15, -8, 8, -20][j] ?? 0, 40); }); }
  // Where one of them is in its own moment: [size, high].
  step(dt) {
    const t = (this.t += dt), s = this.s, n = this.list.length; if (!n) { this.end(); return true; }
    const since = Math.max(t - B.first, 0), i = clamp(Math.floor(since / B.each), 0, n - 1), u = since - i * B.each;
    this.scene0(i); this.list.forEach((p, j) => { const x = j < i ? 9 : j > i ? -1 : u, a = (x - B.at) / B.long, full = G.scaleOf(p.w), grown = smooth(a * 1.6), up = a > 0 && a < 1 ? 4 * B.high * a * (1 - a) : 0, sq = a >= 1 ? 1 + 0.14 * Math.exp(-7 * (x - B.at - B.long)) * Math.sin((x - B.at - B.long) * 20) : 1; p.rest = 99; p.goal = null; p.beast.set([p.at[0], j > i ? -60 : up, p.at[2]], p.yaw, full * mix(B.baby, 1, grown) * sq, { speed: 0, joy: a > 0 && a < 1 ? a : undefined }); p.beast.step(dt); s.add(p.beast);
      if (j === i && a > 0 && p.hop !== this) { p.hop = this; play("hop"); } if (j === i && a >= 1 && p.down !== this) { p.down = this; play("win", 1 + Math.min(4, i)); s.cam.shake = Math.max(s.cam.shake, 0.5 + full * 0.05); s.bits.burst([p.at[0], 1.5, p.at[2]], 34, [[1, 0.85, 0.3], [1, 1, 1], [0.5, 0.95, 0.4]], { speed: 15, s: 0.5, up: 13, glow: 1 }); this.ui.add(this.words(p.w), "gold", 0, true); } });
    if (i !== this.was) { this.was = i; if (i > 0) this.ui.add(null); }
    const spot = (p) => { const b = p.beast.actor, k = G.scaleOf(p.w), tall = Math.max((b?.tall || 4) * k, 2), wide = Math.max((b?.long || 4) * k, 2), r = Math.max((tall + B.high) / 2, wide / 2), away = clamp((r / Math.tan((B.fov * Math.PI) / 360)) * (innerWidth < innerHeight ? 1.9 : 1.45), 8, 27); return { eye: [p.at[0] + away, tall * 0.5 + 3.4, p.at[2] + away * 0.16], at: [p.at[0], (tall + B.high) / 2, p.at[2]] }; };
    const now = spot(this.list[i]), from = i ? spot(this.list[i - 1]) : { eye: add3(now.eye, [7, 4, 0]), at: now.at }, k = smooth(i ? u / B.move : t / B.first);
    s.look(mix3(from.eye, now.eye, k), mix3(from.at, now.at, k), B.fov);
    if (t >= this.over) { this.end(); return true; }
    return false;
  }
  end() { this.list.forEach((p) => { p.rest = Math.random() * 2; }); this.ui.add(null); this.ui.skip(false); this.ui.view("base"); this.done(); }
}

