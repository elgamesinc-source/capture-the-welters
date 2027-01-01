// How a Welter moves: the game's own poses (src/shared/Modules/BlockMotion),
// worked out every frame from its pace, its gait and springs on its soft bits.
// Here the nose points along +Z and a block is 1, so a turn about X or Z is
// the game's the other way round.
const RAD = Math.PI / 180, TAU = Math.PI * 2, STUD = 5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RUNS = { bound: [30, 2.5], hop: [26, 2.4], trot: [24, 3.1], strut: [26, 3], waddle: [20, 3.4] };
export const topPace = (a) => (RUNS[a.gait] || RUNS.bound)[0];
const WALK = 7, BUCK = 1.15;

const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const keys = (list, t) => {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t <= list[i][0]) { const a = list[i - 1], b = list[i]; return a[1] + (b[1] - a[1]) * ease((t - a[0]) / (b[0] - a[0])); }
  return list[list.length - 1][1];
};
const spring = (s, target, dt, freq, damp) => {
  const w = freq * TAU, steps = clamp(Math.ceil(dt / 0.004), 1, 16), h = dt / steps;
  for (let i = 0; i < steps; i++) { s.v += (-w * w * (s.x - target) - 2 * damp * w * s.v) * h; s.x += s.v * h; }
  s.x = clamp(s.x, -70, 70);
  return s.x;
};
const bump = (phase, at, width) => { let d = (phase - at + Math.PI) % TAU; if (d < 0) d += TAU; d -= Math.PI; return Math.exp(-((d / width) ** 2)); };
const swing = (p, far, pow) => far * Math.max(0, Math.cos(p)) ** pow;
// A pose is one flat object: hp hy hr are the head, tp ty the tail.
const base = { squash: 0, lift: 0, pitch: 0, roll: 0, yaw: 0, fr: 0, fl: 0, hr: 0, hl: 0, frk: 0, flk: 0, hrk: 0, hlk: 0, r: 0, l: 0, rk: 0, lk: 0, wing: 0, hp: 0, hy: 0, ho: 0, tp: 0, ty: 0 };
const KEYS = Object.keys(base);

const POSES = {
  idle(t) {
    const b = Math.sin(t * 2.2), paw = Math.max(0, Math.sin(t * 1.9)) ** 6 * (t % 6.6 < 3.3 ? 1 : 0);
    return { ...base, squash: 0.025 * b, lift: 0.03 * b - 0.03 * paw, pitch: 0.6 * b, roll: 1.5 * paw, hp: 2 * b + 3 * Math.sin(t * 1.3) - 6 * paw, hy: Math.sin(t * 0.7) * 14, ho: Math.sin(t * 0.9) * 4, fr: 16 * paw, frk: 55 * paw, r: 14 * paw, rk: 50 * paw, tp: 12, ty: 26 * Math.sin(t * 5.2), wing: 4 + 3 * b };
  },
  walk(p) {
    const s = Math.sin(p), c = Math.cos(p), h = p + 0.35, k = (q) => swing(q, 42, 1.3);
    return { ...base, squash: 0.035 * Math.sin(p * 2), lift: 0.07 * Math.abs(c) - 0.03, pitch: 1.5 * Math.sin(p * 2), roll: 2.2 * s, yaw: 2.5 * c, hp: -5 * Math.sin(p * 2 + 0.6), hy: -3 * c, ho: -2 * s, fr: 26 * s, hl: 26 * Math.sin(h), fl: -26 * s, hr: -26 * Math.sin(h), frk: k(p), hlk: k(h), flk: k(p + Math.PI), hrk: k(h + Math.PI), r: 28 * s, l: -28 * s, rk: k(p), lk: k(p + Math.PI), tp: 6, ty: 14 * Math.sin(p * 2), wing: 6 };
  },
  bound(p, hop) {
    const s = Math.sin(p), air = Math.max(0, s) ** 0.7, land = bump(p, Math.PI + 0.3, 0.5), coil = bump(p, 1.6 * Math.PI, 0.6), c = Math.cos(p);
    if (hop) {
      const f = 30 * Math.sin(p + 0.3), h = -72 * Math.sin(p - 0.2), fk = 46 * air + 44 * land, hk = 30 * land + 76 * coil;
      return { ...base, squash: 0.2 * air - 0.3 * land - 0.18 * coil, lift: 1.55 * air - 0.3 * land - 0.25 * coil, pitch: 8 * c, hp: -6 * c + 2 - 9 * land, fr: f, fl: f, hr: h, hl: h, frk: fk, flk: fk, hrk: hk, hlk: hk, r: h, l: h, rk: hk, lk: hk, tp: 30 + 40 * air, wing: 10 + 50 * air };
    }
    const f = 60 * Math.sin(p + 0.25), h = -64 * Math.sin(p - 0.2), hk = 26 * land + 62 * coil, lk = 22 * land + 66 * coil;
    return { ...base, squash: 0.16 * air - 0.24 * land - 0.13 * coil, lift: 1.15 * air - 0.28 * land - 0.2 * coil, pitch: 12 * c, hp: -8 * c + 2 - 8 * land, fr: f, fl: f * 0.92 + 6 * c, hr: h, hl: h * 0.92 - 6 * c, frk: 50 * land + 30 * coil, flk: 44 * land + 34 * coil, hrk: hk, hlk: lk, r: h, l: h * 0.92, rk: hk, lk, tp: 38 + 34 * air - 20 * land, wing: 10 + 40 * air };
  },
  hop: (p) => POSES.bound(p, true),
  trot(p) {
    const s = Math.sin(p), c = Math.cos(p), b = Math.abs(s), k = (q) => swing(q, 58, 1.2), a = k(p), o = k(p + Math.PI);
    return { ...base, squash: 0.13 * (b - 0.55), lift: 0.46 * b - 0.1, pitch: 3 * Math.sin(p * 2), roll: 4.5 * s, yaw: 3 * c, hp: -7 * Math.sin(p * 2 + 0.5), hy: -3 * c, ho: -3 * s, fr: 42 * s, hl: 42 * s, fl: -42 * s, hr: -42 * s, frk: a, hlk: a, flk: o, hrk: o, r: 42 * s, l: -42 * s, rk: a, lk: o, tp: 16 + 16 * b, ty: 20 * s, wing: 8 + 10 * b };
  },
  strut(p, w = 0) {
    const s = Math.sin(p), c = Math.cos(p), b = Math.abs(s), reach = (48 - 16 * w) * s, k = (q) => swing(q, 64, 1.2), a = k(p), o = k(p + Math.PI);
    return { ...base, squash: 0.11 * (b - 0.55), lift: 0.42 * b - 0.08, pitch: 5 + 3 * Math.sin(p * 2), roll: (4 + 9 * w) * s, yaw: (3 + 7 * w) * c, hp: -9 * Math.sin(p * 2 + 0.8) - 4, hy: -(3 + 5 * w) * c, ho: -(2 + 6 * w) * s, r: reach, l: -reach, rk: a, lk: o, fr: reach, hl: reach, fl: -reach, hr: -reach, frk: a, hlk: a, flk: o, hrk: o, tp: 8 + 12 * b, ty: -(14 + 12 * w) * s, wing: 14 + 34 * b };
  },
  waddle: (p) => POSES.strut(p, 1),
  buck(u, side) {
    const t = u * BUCK, k = (...l) => keys(l, t);
    const kick = k([0, 0], [0.16, 24], [0.3, -40], [0.4, -98], [0.5, -84], [0.74, 12], [0.9, -4], [BUCK, 0]);
    const kk = k([0, 0], [0.16, 55], [0.3, 78], [0.4, 0], [0.5, 6], [0.78, 52], [0.95, 8], [BUCK, 0]);
    const br = k([0, 0], [0.16, -14], [0.38, 36], [0.52, 32], [0.78, -8], [BUCK, 0]);
    const bk = k([0, 0], [0.16, 48], [0.38, 14], [0.52, 18], [0.78, 56], [0.95, 8], [BUCK, 0]);
    const tw = k([0, 0], [0.2, -6], [0.42, 20], [0.6, 14], [0.82, 0], [BUCK, 0]) * side, kl = kick + 6 * Math.sin(t * 20);
    return { ...base, squash: k([0, 0], [0.16, -0.26], [0.38, 0.2], [0.52, 0.12], [0.78, -0.28], [0.92, 0.07], [BUCK, 0]), lift: k([0, 0], [0.16, -0.55], [0.38, 1.3], [0.52, 1.15], [0.78, -0.45], [0.92, 0.1], [BUCK, 0]), pitch: k([0, 0], [0.16, 8], [0.38, -46], [0.52, -42], [0.78, 5], [0.92, -3], [BUCK, 0]), roll: tw * 0.5, yaw: tw, hp: k([0, 0], [0.16, 16], [0.36, -30], [0.5, 22], [0.78, -14], [0.95, 4], [BUCK, 0]), hy: -tw * 0.8, ho: tw * 0.4, fr: br, fl: br * 0.9, hr: kick, hl: kl * 0.94, frk: bk, flk: bk * 0.92, hrk: kk, hlk: kk * 0.95, r: kick * 0.8, l: kl * 0.76, rk: kk, lk: kk * 0.95, tp: k([0, 10], [0.36, 80], [0.6, 60], [0.9, 10], [BUCK, 10]), ty: tw, wing: k([0, 6], [0.16, 0], [0.38, 70], [0.6, 50], [0.9, 8], [BUCK, 6]) };
  },
  joy(u) {
    const up = Math.sin(clamp(u, 0, 1) * Math.PI), cr = bump(u * TAU, 0.2, 0.5) + bump(u * TAU, TAU - 0.2, 0.5), fk = 50 * up + 30 * cr, hk = 40 * up + 40 * cr;
    return { ...base, squash: 0.18 * up - 0.22 * cr, lift: 1.5 * up - 0.25 * cr, pitch: -6 * up, hp: -12 * up + 8 * cr, fr: 24 * up, fl: 24 * up, hr: -30 * up, hl: -30 * up, frk: fk, flk: fk, hrk: hk, hlk: hk, r: -20 * up, l: -20 * up, rk: 50 * up + 40 * cr, lk: 50 * up + 40 * cr, tp: 20 + 40 * up, ty: 30 * Math.sin(u * 12), wing: 10 + 60 * up };
  },
  fly(p, work) {
    const s = Math.sin(p), deep = 11 + 39 * work;
    return { ...base, squash: 0.03 * s * work, lift: (0.1 + 0.22 * work) * Math.max(0, -Math.cos(p)), pitch: -3 + 7 * work, hp: 3 - 5 * work + 2 * s, fr: 34, fl: 34, hr: -42, hl: -42, frk: 78, flk: 78, hrk: 36, hlk: 36, r: -48, l: -48, rk: 44, lk: 44, tp: 16 + 10 * work + 6 * s, wing: 14 + deep * s };
  },
};
const blend = (a, b, w) => { const o = {}; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * w; return o; };

// What a Welter keeps from frame to frame. `mesh` is models.js's.
export const newMotion = (animal, mesh, seed = Math.random() * 50) => {
  const legs = mesh.joints.filter((j) => j.kind === "leg"), hip = legs.reduce((n, j) => n + j.at[1], 0) / (legs.length || 1) / STUD;
  return { animal, joints: mesh.joints, k: clamp((legs.length ? hip : 2.1) / 2.1, 0.6, 2.2), seed, clock: seed % 17, phase: seed % 6, speed: 0, springs: mesh.joints.map(() => ({ x: 0, v: 0 })), jelly: { x: 0, v: 0 }, lastLift: 0, lastPitch: 0, flyW: 0, flyPhase: seed % 6, frames: mesh.joints.map(() => new Float32Array(12)), out: new Float32Array(mesh.joints.length * 16) };
};

// 3x4 frames, rows: r00 r01 r02 x r10 ...
const turnInto = (o, x, y, z, px, py, pz) => {
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  o[0] = c * e; o[1] = -c * f; o[2] = d; o[3] = px;
  o[4] = a * f + b * d * e; o[5] = a * e - b * d * f; o[6] = -b * c; o[7] = py;
  o[8] = b * f - a * d * e; o[9] = b * e + a * d * f; o[10] = a * c; o[11] = pz;
};
const T = new Float32Array(12);
const times = (o, a, b) => {
  for (let r = 0; r < 12; r += 4) {
    const x = a[r], y = a[r + 1], z = a[r + 2];
    for (let c = 0; c < 4; c++) o[r + c] = x * b[c] + y * b[4 + c] + z * b[8 + c] + (c === 3 ? a[r + 3] : 0);
  }
};

// One frame. `input`: speed (studs a second), buck {u, side}, joy 0..1, fly
// 0..1, look (degrees), calm. Returns the joints' matrices, in blocks.
export const step = (m, input, dt) => {
  dt = clamp(dt, 0, 0.1);
  const a = m.animal, run = RUNS[a.gait] || RUNS.bound;
  m.speed += (Math.max(0, input.speed || 0) - m.speed) * Math.min(1, dt * 8);
  const v = m.speed, running = clamp((v - WALK) / (run[0] - WALK - 5), 0, 1), moving = clamp(v / 5, 0, 1);
  const stride = (1.5 + (run[1] - 1.5) * running) * clamp(v / run[0], 1, 1.35);
  m.clock += dt;
  m.phase = (m.phase + dt * stride * TAU * moving) % (TAU * 64);
  let p = moving <= 0 ? POSES.idle(m.clock) : moving >= 1 ? POSES.walk(m.phase) : blend(POSES.idle(m.clock), POSES.walk(m.phase), moving);
  if (running > 0) p = blend(p, (POSES[a.gait] || POSES.bound)(m.phase), running);
  if (input.buck) p = blend(p, POSES.buck(clamp(input.buck.u, 0, 1), input.buck.side || 1), clamp(input.buck.u * BUCK / 0.08, 0, 1));
  else if (input.joy !== undefined && input.joy !== null) p = POSES.joy(input.joy);
  m.flyW += ((input.fly !== undefined ? 1 : 0) - m.flyW) * Math.min(1, dt * 6);
  if (m.flyW > 0.02) { m.flyPhase += dt * TAU * (1.5 + 1.9 * (input.fly || 0)) * 0.6; p = blend(p, POSES.fly(m.flyPhase, input.fly || 0), m.flyW); }
  if (input.look) p.hy += input.look;
  if (input.roar) { p.hp += 22 * input.roar; p.hy += 5 * Math.sin(m.clock * 30) * input.roar; p.pitch += 4 * input.roar; }
  const lift = p.lift * m.k, q = 1 + clamp(spring(m.jelly, p.squash * 100, dt, 5, 0.38) / 100, -0.34, 0.3), wide = 1 / Math.sqrt(q);
  const liftV = dt > 0 ? (lift - m.lastLift) / dt : 0, pitchV = dt > 0 ? (p.pitch - m.lastPitch) / dt : 0;
  m.lastLift = lift; m.lastPitch = p.pitch;
  const flop = clamp(-liftV * 6 + pitchV * 0.1, -38, 38), lean = m.flyW > 0.5 ? 0 : -running * 7 * 0;
  m.joints.forEach((j, n) => {
    const f = m.frames[n];
    if (n === 0) turnInto(f, -p.pitch * RAD, p.yaw * RAD, -(p.roll + lean) * RAD, j.at[0] * 1, j.at[1] * q + lift * STUD, j.at[2]);
    else {
      let x = 0, y = 0, z = 0;
      const side = j.side, s = m.springs[n];
      switch (j.kind) {
        case "leg": x = p[j.name.slice(4)] || 0; break;
        case "shin": x = -(p[j.name.slice(5) + "k"] || 0); break;
        case "head": x = p.hp; y = p.hy; z = p.ho; break;
        case "ear": {
          const flick = !input.calm && moving < 0.2 && (m.clock + m.seed * 0.7) % 3.1 < 0.18 && side <= 0 ? 28 : 0;
          const e = spring(s, flop + flick, dt, 3.2 - 0.3 * Math.max(side, 0), 0.45);
          x = e * 0.5; z = -side * e; break;
        }
        case "horn": { const e = spring(s, flop * 0.18, dt, 4.5, 0.5); x = e; z = -side * e * 0.4; break; }
        case "tail": x = -(p.tp + spring(s, flop * 0.6, dt, 3.6, 0.3)); y = p.ty; break;
        case "wing": { let w = p.wing; if (m.flyW < 0.98) w = spring(s, p.wing + flop * 0.5, dt, 5, 0.5); else { s.x = w; s.v = 0; } z = side * w; break; }
        default: { const e = spring(s, flop * 0.8, dt, 2.6, 0.3); x = e; y = side === 0 ? 6 * Math.sin(m.clock * 1.7 + m.seed) * (1 - moving) : 0; z = -side * e * 0.4; }
      }
      const up = m.joints[j.parent];
      turnInto(T, -x * RAD, y * RAD, -z * RAD, (j.at[0] - up.at[0]) * wide, (j.at[1] - up.at[1]) * q, (j.at[2] - up.at[2]) * wide);
      times(f, m.frames[j.parent], T);
    }
    // Into a column-major matrix that takes the block's own place.
    const squashed = j.kind === "body" || j.kind === "head", sx = squashed ? wide : 1, sy = squashed ? q : 1, o = n * 16, [ax, ay, az] = j.at;
    for (let r = 0; r < 3; r++) {
      const c0 = f[r * 4] * sx, c1 = f[r * 4 + 1] * sy, c2 = f[r * 4 + 2] * sx;
      m.out[o + r] = c0; m.out[o + 4 + r] = c1; m.out[o + 8 + r] = c2;
      m.out[o + 12 + r] = f[r * 4 + 3] - c0 * ax - c1 * ay - c2 * az;
    }
    m.out[o + 3] = m.out[o + 7] = m.out[o + 11] = 0; m.out[o + 15] = 1;
  });
  return m.out;
};
export const BUCK_TIME = BUCK;
