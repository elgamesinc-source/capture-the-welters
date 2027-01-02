// The lively base: strings of flags, the STORE's stands, the BEST WELTER on
// its gold block, the PIÑATA over the lawn, THE MASH MACHINE and the big
// floating names. The flags, blocks and stands are the game's own parts
// (models/props.bin); the machine is StampedeMasher's, moved by its clock.
import * as R from "./rules.js";
import * as G from "./state.js";
import { TAU, clamp, mix } from "./scene.js";
import { quat } from "./ground.js";
const { D } = R, M = D.masher, SPOT = [M.place.t, M.place.lateral], WHITE = [255, 255, 255];
const H = Math.SQRT1_2, FRONT = [0, -H, 0, H];
const full = (q) => [q[0], q[1], q[2], Math.sqrt(Math.max(0, 1 - q[0] * q[0] - q[1] * q[1] - q[2] * q[2]))];
const times = (a, b) => { const q = [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; return q[3] < 0 ? q.map((v) => -v) : q; };
// The game's rows -> parts, their fronts to the lane, stood at `t`, `l`.
const laid = (rows, t, l, more) => rows.map(([x, y, z, sx, sy, sz, color, glow, q]) => (q ? { at: [t - z, y, l + x], size: [sx, sy, sz], q: times(FRONT, full(q)).slice(0, 3), color, glow, ...more } : { at: [t - z, y, l + x], size: [sz, sy, sx], color, glow, ...more }));
const own = (rows) => rows.map(([x, y, z, sx, sy, sz, color, glow, q]) => ({ at: [x, y, z], size: [sx, sy, sz], q: q || [0, 0, 0], color, glow }));
const smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, part = (t, a, b) => clamp((t - a) / Math.max(b - a, 1e-3), 0, 1);

// ------------------------------------------------------- the machine's clock
const T = M.times;
const pipe = (side, u) => { const v = 1 - u, a = [side * M.tank.x, M.mouth, M.tank.z], b = [side * M.tank.x, M.mouth + 4.4, M.tank.z], c = [side * 2, M.ball.y + 7.4, M.ball.z], d = [side * 1.2, M.ball.y + M.ball.radius * 0.86, M.ball.z]; return [0, 1, 2].map((i) => a[i] * v ** 3 + b[i] * 3 * v * v * u + c[i] * 3 * v * u * u + d[i] * u ** 3); };
const tankAt = (side, t, held) => { const up = smooth(part(t, 0, T.rise)), go = held ? 0 : part(t, T.suck, T.bulge), pull = go * go; return { up: 1.5 * up + 0.22 * Math.sin(t * 2.1 + side) * up * (1 - go) + (M.mouth - M.tank.floor) * pull, size: up * (1 - 0.86 * smooth(go)), turn: side * 0.5 + t * 0.9 * side + 7 * pull * side, shown: t > 0 && (held || t < T.bulge) }; };
const bulgeAt = (side, t) => { const late = side > 0 ? 0.12 : 0, u = part(t, T.bulge - 0.12 + late, T.cook - 0.12 + late); return u <= 0 || u >= 1 ? null : [smooth(u), Math.min(Math.sin(Math.PI * u) * 2.4, 1)]; };
const cookAt = (t, held, ready) => {
  if (held) { const heat = (ready ? 1 : 0.5) * smooth(t / 1.5), w = (ready ? 0.07 : 0.035) * heat * Math.sin(t * 5); return [heat, 1 + w, 1 - w]; }
  const heat = smooth(part(t, T.cook - 0.3, T.pop - 0.35)) * (1 - smooth(part(t, T.pop, T.pop + 0.5))), gone = t - T.pop;
  const w = Math.sin((t - T.cook) * 10) * 0.1 * heat + (gone > 0 ? 0.16 * Math.exp(-5 * gone) * Math.sin(gone * 15) : 0);
  return [heat, 1 + w, 1 - w];
};
const outAt = (t) => {
  if (t <= T.pop || t >= T.over) return null;
  const u = part(t, T.pop, T.land), flat = smooth(u), from = [0, M.ball.y - 0.6, M.ball.z - M.ball.radius * 0.5], to = [0, M.stage.y, M.stage.z], at = from.map((v, i) => mix(v, to[i], flat)), after = t - T.land;
  at[1] += 3.2 * Math.sin(Math.PI * u) * (1 - 0.35 * u);
  let size = (0.15 + 0.85 * flat) * (after > 0 ? 1 + 0.1 * Math.exp(-6 * after) * Math.sin(after * 16) : 1) * (1 - smooth(part(t, T.sink, T.over))), turn = TAU * (1 - (1 - u) ** 2);
  if (after > 0) turn += 1.9 * (after - 0.9 * (1 - Math.exp(-after / 0.9)));
  return { at, size: Math.max(size, 0.02), turn };
};
const bubbleAt = (n, t) => { const u = (((t / (2.6 + n * 0.55) + n * 0.37) % 1) + 1) % 1, a = n * 2.4 + Math.sin(t * 1.3 + n) * 0.35, out = 1.1 + 0.35 * (n % 3); return [Math.cos(a) * out, Math.sin(a) * out, u, Math.sin(Math.PI * u) ** 0.6]; };
const puffAt = (n, t) => { const u = (t - T.cook - (n - 1) * 0.3) / 1.3; return u <= 0 || u >= 1 ? null : [5 * u * (1 - 0.35 * u), 0.5 + 1.9 * u, 0.1 + 0.9 * smooth(u)]; };
const UPRIGHT = [0, 0, H];
const pillar = (at, r, high, color, more) => ({ at: [SPOT[0] + at[2], at[1] + high / 2, SPOT[1] + at[0]], size: [high, r * 2, r * 2], q: UPRIGHT, color, kind: 2, ...more });
const egg = (at, [x, y, z], color, more) => ({ at: [SPOT[0] + at[2], at[1], SPOT[1] + at[0]], size: [z, y, x], color, kind: 1, ...more });

export class Base {
  constructor(scene) {
    this.s = scene; this.fire = 9; this.round = 0; this.t = 0; this.show = null; this.swing = 0;
    const f = (this.f = scene.props.fair), g = scene.ground;
    this.stands = f.stands.map((s) => ({ ...s, n: 0, things: s.things.map((x, i) => { const key = `stand-${s.key}-${i}`; g.put(key, own(x.rows)); return { ...x, model: key }; }) }));
    this.machine();
    this.names();
    this.build();
  }
  // Everything that stands still, in one piece.
  build(stands = true) {
    const f = this.f, parts = [], st = f.string;
    for (const l of st.poles) {
      const p = (y, w, h, color) => parts.push({ at: [st.t, y, l], size: [w, h, w], color });
      p(0.4, 1.5, 0.8, [86, 92, 128]); p(st.tall / 2, 0.6, st.tall, [255, 250, 240]); p(st.tall + 0.3, 1.1, 1.1, [255, 200, 66]);
    }
    for (const [l0, h0, l1, h1] of st.ropes) { const d = Math.hypot(l1 - l0, h1 - h0); parts.push({ at: [st.t, (h0 + h1) / 2, (l0 + l1) / 2], size: [0.14, 0.14, d + 0.05], q: [-Math.sin(Math.atan2(h1 - h0, l1 - l0) / 2), 0, 0], color: [255, 250, 240] }); }
    for (const [flag, l, h, color] of st.flags) if (flag) for (const [y, high, wide] of [[-0.75, 0.7, 1.7], [-1.4, 0.65, 1.1], [-1.95, 0.55, 0.5]]) parts.push({ at: [st.t, h + y, l], size: [0.16, high, wide], color });
    parts.push(...laid(f.statue.rows, f.t, f.statue.lateral));
    if (stands) for (const s of this.stands) parts.push(...laid(s.rows, f.t, s.lateral), ...laid(s.pad, f.t, s.lateral));
    this.withStands = stands;
    this.s.ground.put("fair", parts);
  }
  machine() {
    const C = M.colors, P = [], { tank, ball, stage } = M;
    const foot = (at, r, high, color) => P.push(pillar(at, r, high, color), egg([at[0], at[1] + high, at[2]], [r * 2 + 0.7, 0.9, r * 2 + 0.7], C.gold), egg([at[0], at[1] + 0.5, at[2]], [r * 2 + 1.5, 2, r * 2 + 1.5], color));
    P.push(egg([0, 0, -0.6], [20.6, 1, 11.6], C.gold), egg([0, 0, -0.6], [19.8, 2, 10.8], C.deep));
    foot([0, 0, ball.z], 2.5, ball.y - ball.radius * 0.88, C.body);
    P.push(egg([0, ball.y + ball.radius * 0.93, ball.z], [4.4, 1.1, 2.9], C.gold));
    foot([0, 0, stage.z], stage.radius, stage.y - 0.25, C.body);
    P.push(pillar([0, stage.y - 0.25, stage.z], stage.radius - 0.15, 0.27, C.white));
    for (const side of [-1, 1]) {
      foot([side * tank.x, 0, tank.z], 2.7, tank.floor + 0.5, C.body);
      P.push(egg([side * tank.x, M.mouth - 0.25, tank.z], [2.9, 1.2, 2.9], C.gold));
      let last = null;
      for (let j = 0; j <= 12; j++) {
        const at = pipe(side, j / 12);
        P.push(egg(at, [1.46, 1.46, 1.46], C.white));
        if (last) { const w = (q) => [SPOT[0] + q[2], q[1], SPOT[1] + q[0]], a = w(last), b = w(at), d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), x = d.map((v) => v / l), up = Math.abs(x[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], z = cross(x, up).map((v, _, all) => v / Math.hypot(...all)); P.push({ at: a.map((v, i) => (v + b[i]) / 2), size: [l, 1.46, 1.46], q: quat([x, cross(z, x), z]), color: C.white, kind: 2 }); }
        last = at;
      }
      P.push(pillar([side * 3.1, 0.5, 3.1], 0.65, 7, C.body), egg([side * 3.1, 7.5, 3.1], [1.9, 0.8, 1.9], C.gold));
    }
    P.push(pillar([0, 0.02, -M.pad.out], M.pad.radius, 0.24, C.gold), pillar([0, 0.03, -M.pad.out], M.pad.radius - 0.35, 0.28, C.body));
    this.s.ground.put("masher", P);
    for (const [x, z, r] of [[-tank.x, tank.z, 3.3], [tank.x, tank.z, 3.3], [0, ball.z, 3.6], [0, stage.z, stage.radius + 0.3]]) this.s.solids.push([SPOT[0] + z - r * 0.8, SPOT[0] + z + r * 0.8, SPOT[1] + x - r * 0.8, SPOT[1] + x + r * 0.8, 0, 9]);
  }
  // The big names in the air.
  names() {
    const P = D.place, W = M.words, INK = "rgba(20,16,34,.95)", g = this.s.ground;
    const name = (key, at, w, h, lines, far) => g.setSign(key, { at, w, h, lines: lines.map(([text, color, size, y]) => ({ text, color, size, y, edge: INK })), turns: true, far, pad: 0.02 });
    name("n-sell", [P.sell.t + 3, 15.6, P.sell.lateral], 13, 4.4, [["SELL", "#6fe84a", 0.72, 0.5]], 200);
    name("n-shop", [P.shop.t + 3, 15.8, P.shop.lateral], 19, 4.4, [["LASSO SHOP", "#f08cf0", 0.72, 0.5]], 200);
    name("n-chest", [P.chest.t + 3, 10.6, P.chest.lateral], 15, 3.8, [["FREE CHEST!", "#ffe14a", 0.72, 0.5]], 200);
    name("n-mash", [SPOT[0] + M.ball.z, 16.8, SPOT[1]], 19, 4.8, [[W.title, "#e296ff", 0.52, 0.3], [W.line, "#ffffff", 0.32, 0.77]], 170);
    for (const s of this.stands) name(`n-${s.key}`, [this.f.t, 12.4, s.lateral], 15, 3, [[s.words, `rgb(${s.color})`, 0.72, 0.5]], 110);
  }
  hide(keys, yes) { for (const k of keys) { const s = this.s.ground.signs.get(k); if (s) s.hide = yes; } }

  // How high it hangs with `n` of its catches in.
  hangs() { const p = D.pinata, need = G.pinataNeed; return mix(p.top, p.low, clamp(G.S.pinata / need, 0, 1)); }
  // It, its middle `y` up, swung `g` round its hook. -> where its middle is
  pinata(y, g, k = 1) {
    const s = this.s, { rows, hook } = s.props.pinata, t = D.pinata.t, c = Math.cos(g), d = Math.sin(g), q = [Math.sin(g / 2), 0, 0, Math.cos(g / 2)];
    const place = (px, py, pz) => { const u = py - hook; return [t - pz * k, y + (hook + u * c - px * d) * k, (px * c + u * d) * k]; };
    for (const [x, py, z, sx, sy, sz, color, , turn] of rows) s.loose.push({ at: place(x, py, z), size: [sx * k, sy * k, sz * k], q: times(q, times(FRONT, full(turn))).slice(0, 3), color });
    s.cord([place(0, hook, 0), [t, 64, 0]], 0.34, { bands: [[250, 240, 220]] });
    return place(0, 0, 0);
  }

  // ------------------------------------------------------------------ a frame
  // `learn`: the tutorial is on. `away`: a throw has the screen. `held`: the
  // piñata is down and main.js draws it.
  step(dt, { learn = false, away = false, held = false } = {}) {
    const s = this.s, now = s.now, eye = s.cam.eye, calm = G.S.set.calm;
    const names = ["n-sell", "n-shop", "n-chest", "n-mash", "n-statue", "n-pinata", ...this.stands.map((x) => `n-${x.key}`)];
    this.hide(names, away);
    if (learn) this.hide(["n-sell", "n-chest", "n-mash", "n-statue", "n-pinata", ...this.stands.map((x) => `n-${x.key}`)], true);
    if (this.withStands === learn) this.build(!learn);
    s.more.push({ key: "fair", at: [0, 0, 0] }, { key: "masher", at: [0, 0, 0] });
    // Lights between the flags, two colors taking turns.
    const turn = Math.floor(now / 0.9) % 2;
    this.f.string.flags.forEach(([flag, l, h], i) => { if (!flag) s.loose.push({ at: [this.f.string.t, h - 0.45, l], size: [0.5, 0.66, 0.5], color: (i + turn) % 2 ? [255, 226, 150] : [236, 164, 70], glow: 1 }); });
    // What the stands show, going slowly round, another every few seconds.
    if (!learn) for (const x of this.stands) { const i = Math.floor(now / this.f.turn + x.lateral) % x.things.length, one = x.things[(i + x.things.length) % x.things.length], u = (now / this.f.turn + x.lateral) % 1, k = Math.min(1, u * 6, (1 - u) * 6); if (k > 0.25) s.more.push({ key: one.model, at: [this.f.t, this.f.top + 0.1 + (calm ? 0 : Math.sin(now * 1.6) * 0.15), x.lateral], turn: now * 0.7 }); x.now = one; }
    this.statue(dt, learn);
    if (!held && !away) this.hang(dt, learn);
    this.mash(dt, learn, away);
    // Fireworks over the far wall now and then.
    if (!calm && !away && !learn && (this.fire -= dt) < 0) { this.fire = 9 + Math.random() * 8; const at = [-132, 38 + Math.random() * 16, (Math.floor(Math.random() * 6) - 2.5) * 44]; if (Math.abs(at[2] - eye[2]) < 150) s.bits.burst(at, 34, [[[1, 0.3, 0.5], [1, 0.8, 0.2]], [[0.3, 0.7, 1], [1, 1, 1]], [[0.5, 1, 0.3], [1, 1, 0.5]], [[0.8, 0.4, 1], [1, 0.6, 0.9]]][Math.floor(Math.random() * 4)], { speed: 20, s: 0.8, up: 6, fall: 8, glow: 1 }); }
  }
  // The best Welter they have, on its gold block.
  statue(dt, learn) {
    const s = this.s, top = learn ? null : G.S.pen.concat(G.S.inv).filter((w) => !R.isSpecial(w.s)).sort((a, b) => G.pay(b) - G.pay(a))[0], key = top ? `${G.drawn(top)}/${top.l}/${top.m || ""}` : "";
    if (this.code !== key) { this.code = key; this.best?.drop(); this.best = top ? s.beast(G.drawn(top), top.z, top.l, top.m || "") : null; }
    if (!top) { this.hide(["n-statue"], true); return; }
    const words = `${G.nameOf(top)} ${R.rate(G.pay(top))}`;
    if (this.said !== words) { this.said = words; s.ground.setSign("n-statue", { at: [this.f.t, 16.4, this.f.statue.lateral], w: 19, h: 4.6, lines: [{ text: "BEST WELTER", color: "#ffdc60", size: 0.52, y: 0.28, edge: "rgba(20,16,34,.95)" }, { text: words, color: "#ffffff", size: 0.34, y: 0.77, edge: "rgba(20,16,34,.95)" }], turns: true, far: 200, pad: 0.02 }); }
    const b = this.best, k = b.actor ? Math.min(7.6 / b.actor.tall, 9.4 / b.actor.long) : 1;
    b.set([this.f.t, this.f.statue.top, this.f.statue.lateral], -Math.PI / 2 - 0.35, k, { speed: 0 }); b.step(dt); s.add(b);
  }
  hang(dt, learn) {
    const s = this.s, n = G.S.pinata, need = G.pinataNeed, y = this.hangs();
    if (this.n !== undefined && n > this.n) this.swing = 1;
    this.n = n; this.swing *= Math.exp(-dt * 1.1); this.y = this.y === undefined ? y : mix(this.y, y, 1 - Math.exp(-dt * 2));
    this.pinata(this.y, Math.sin(s.now * 1.3) * 0.07 + Math.sin(s.now * 5) * this.swing * 0.3);
    if (learn) return;
    const words = need - n === 1 ? "1 MORE CATCH!" : `${n} / ${need} CATCHES`;
    if (this.hung !== words) { this.hung = words; const g = s.ground; g.setSign("n-pinata", { at: [D.pinata.t, 9, 0], w: 15, h: 4.2, lines: [{ text: "PIÑATA", color: "#ffd648", size: 0.54, y: 0.28, edge: "rgba(20,16,34,.95)" }, { text: words, color: "#ffffff", size: 0.36, y: 0.78, edge: "rgba(20,16,34,.95)" }], turns: true, far: 200, pad: 0.02 }); }
    const sign = s.ground.signs.get("n-pinata"), e = s.cam.eye; sign.at = [D.pinata.t, this.y - 8.2, 0];
    // (Close by, the words would hang over the hunter.)
    if (Math.hypot(e[0] - D.pinata.t, e[2]) < 46) sign.hide = true;
  }

  // ----------------------------------------------------------- the machine
  // The view of it from in front, in the world.
  view(back = 1) { const w = (p) => [SPOT[0] + p[2], p[1], SPOT[1] + p[0]]; return { eye: w([M.eye[0], M.eye[1], M.eye[2] * back]), at: w(M.look), fov: M.fov }; }
  get pad() { return [SPOT[0] - M.pad.out, SPOT[1]]; }
  /** Out of the lab: `two` go in and one comes out, in front of the view. */
  open(two, done) { this.show = { two, done, t: 0, from: T.suck - 0.9 }; this.dress(two); this.t = this.show.from; }
  dress([a, b, id]) {
    this.three?.forEach((x) => x?.drop());
    const s = this.s, one = (q) => s.beast(q.id, q.zone, q.look, q.mut);
    this.three = [one(a), one(b), one({ ...id })];
  }
  mash(dt, learn, away) {
    const s = this.s, eye = s.cam.eye, near = Math.hypot(eye[0] - SPOT[0], eye[2] - SPOT[1]) < 150, job = G.S.mash;
    if (away && !this.show) return;
    const held = !this.show && !!job;
    if (!this.show) {
      const code = job ? `job${job.at}` : `round${this.round}`;
      if (this.ran !== code && near && !learn) {
        this.ran = code; this.t = 0;
        if (job) { const a = G.welter(job.body), b = G.welter(job.head); if (a && b) this.dress([{ id: a.s, zone: a.z, look: a.l, mut: a.m || "" }, { id: b.s, zone: b.z, look: b.l, mut: b.m || "" }, { id: job.id, zone: a.z, look: "plain", mut: "" }]); }
        else { const [a, b] = M.shown[this.round % M.shown.length], z = (q) => D.zones.findIndex((x) => x.species.includes(q)) + 1; this.dress([{ id: a, zone: z(a), look: "plain", mut: "" }, { id: b, zone: z(b), look: "plain", mut: "" }, { id: `${a}+${b}`, zone: z(a), look: "plain", mut: "" }]); }
      }
    }
    if (!near) return;
    this.t += dt;
    const t = this.t, W = (p) => [SPOT[0] + p[2], p[1], SPOT[1] + p[0]], L = s.loose, C = M.colors, { tank, ball } = M, glass = s.glass;
    const ready = held && G.mashLeft() <= 0;
    [-1, 1].forEach((side, n) => {
      const color = n ? C.right : C.left, mid = [side * tank.x, tank.floor + tank.tall / 2, tank.z];
      glass.push({ at: W(mid), size: [tank.radius * 2, tank.tall, tank.radius * 2], color, kind: 1, alpha: 0.46 });
      L.push({ at: W([mid[0] - tank.radius * 0.5, mid[1] + tank.tall * 0.24, mid[2] - tank.radius * 0.72]), size: [0.3, 1.5, 0.5], color: WHITE, kind: 1, glow: 1 });
      for (let i = 1; i <= 5; i++) { const [x, z, u, k] = bubbleAt(i, t + side), high = 0.12 + 0.76 * u, out = Math.sqrt(Math.max(1 - (2 * high - 1) ** 2, 0)) * 0.8; L.push({ at: W([side * tank.x + x * out, tank.floor + tank.tall * high, tank.z + z * out]), size: [0.5 * k, 0.5 * k, 0.5 * k], color: WHITE, kind: 1, glow: 1 }); }
      const seen = tankAt(side, t, held), b = this.three?.[n];
      if (b && seen.shown && !learn) { const k = b.actor ? M.fit.tank / Math.max(b.actor.tall, b.actor.long, b.actor.wide) : 0.4; b.set(W([side * tank.x, tank.floor + seen.up, tank.z]), seen.turn, Math.max(k * seen.size, 0.01), { speed: 9 }); b.step(dt); s.add(b); }
      const fat = held ? null : bulgeAt(side, t);
      if (fat) { const r = 1.4 + 1.1 * fat[1]; L.push({ at: W(pipe(side, fat[0])), size: [r, r, r], color, kind: 1 }); }
      for (let i = 1; i <= 5; i++) { const p = puffAt(i, held ? T.cook + (t % 2.8) : t); if (p) glass.push({ at: W([side * (3.1 + p[0] * 0.14), 7.8 + p[0], 3.1]), size: [p[1], p[1], p[1]], color: WHITE, kind: 1, alpha: 1 - p[2] }); }
    });
    const [heat, wide, tall] = cookAt(t, held, ready), r = ball.radius * 2, fill = held ? heat : smooth((t - T.bulge) / (T.cook - T.bulge)) * (1 - smooth((t - T.pop) / 0.4)), goo = r * (0.6 + 0.24 * fill), mid = [0, ball.y, ball.z];
    L.push({ at: W(mid), size: [goo * wide, goo * tall, goo * wide], color: C.goo, kind: 1, glow: 1 });
    for (let i = 1; i <= 3; i++) { const a = t * 1.6 + 5 * heat * Math.sin(t * 1.2) + i * 2.1, out = goo * 0.36; L.push({ at: W([Math.cos(a) * out, ball.y + Math.sin(a * 0.7 + i) * goo * 0.24, ball.z + Math.sin(a) * out]), size: [2, 2, 2], color: [C.left, C.right, C.white][i - 1], kind: 1, glow: 1 }); }
    L.push({ at: W([-1.25, ball.y + 1.5, ball.z - 2.25]), size: [0.3, 0.5, 0.9], color: WHITE, kind: 1, glow: 1 });
    glass.push({ at: W(mid), size: [r * wide, r * tall, r * wide], color: C.glass, kind: 1, alpha: 0.34 });
    const out = held || learn ? null : outAt(t), b = this.three?.[2];
    if (out && b) {
      if (!this.popped) { this.popped = true; s.bits.burst(W([0, ball.y + 1, ball.z - 2]), 40, [[0.7, 0.2, 1], [0.1, 0.7, 1], [1, 0.5, 0.1], [1, 1, 1]], { speed: 16, s: 0.55, up: 12, glow: 1 }); this.show?.pop?.(); }
      const k = b.actor ? M.fit.stage / Math.max(b.actor.tall, b.actor.long, b.actor.wide) : 0.4; b.set(W(out.at), out.turn - Math.PI / 2, k * out.size, { speed: 0, joy: clamp(1 - (t - T.land), 0, 1) }); b.step(dt); s.add(b);
    } else this.popped = false;
    if (this.show) { if (t > T.land + 0.5 && !this.show.told) { this.show.told = true; this.show.done(); } if (t > T.over - 0.7) this.t = Math.min(this.t, T.sink - 0.01); }
    else if (!held && t > T.over + 1.6) this.round++;
    const words = job ? (ready ? [M.words.ready, M.words.come] : [M.words.cooking, R.clockWords(G.mashLeft())]) : [M.words.title, M.words.line];
    if (this.says !== words.join()) { this.says = words.join(); const sign = (text, color, size, y) => ({ text, color, size, y, edge: "rgba(20,16,34,.95)" }); s.ground.setSign("n-mash", { at: W([0, 16.8, ball.z]), w: 19, h: 4.8, lines: [sign(words[0], ready ? "#8cff5a" : "#e296ff", 0.52, 0.3), sign(words[1], "#ffffff", 0.32, 0.77)], turns: true, far: 170, pad: 0.02 }); }
  }
  closeShow() { this.show = null; this.ran = null; this.round++; }
}
