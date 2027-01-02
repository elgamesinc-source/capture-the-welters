// Two on one rope, and THE SMASH they turn into one in: they slam together
// three times, whirl round each other, the rope winds them into a ball, and the
// new one springs out. Every place comes from the time alone (the game's own
// StampedeLedgePair, StampedeMashRules.show).
import { D } from "./rules.js";
export const SMASH = D.mash.show;
const TAU = Math.PI * 2, PEAKS = [1.2, 1.35, 1.5], BACK = 0.55, TOUCH = 0.8, TIP = { out: 0.36, into: 0.44 }, HOP = 1.3, TURNS = 2.5, WIND = 0.35, SMALL = 0.68, SWELL = 0.16, POKE = 0.16, SPRING = 0.5, LEAP = 0.5, FAR = 17, HIGH = 5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };

export const Pair = {
  goo: [[150, 62, 236], [44, 206, 255], [255, 138, 40]],
  /** How far each stands from the middle of the two. */
  gap: (a, b) => ((a + b) / 2 + 0.5) / 2,
  hits: (t) => { let n = 0, last = Infinity; SMASH.slams.forEach((at, i) => { if (t >= at) { n = i + 1; last = t - at; } }); return [n, last]; },
  apart(t, still) {
    if (t <= 0) return 1; if (t >= SMASH.ball) return 0; if (still) return 1 - smooth(t / SMASH.ball);
    let from = 0, was = 1;
    for (let i = 0; i < SMASH.slams.length; i++) {
      const at = SMASH.slams[i];
      if (t < at) { const u = (t - from) / (at - from), peak = PEAKS[i]; if (u < BACK) return was + (peak - was) * Math.sin((u / BACK) * Math.PI / 2); const v = (u - BACK) / (1 - BACK); return peak + (TOUCH - peak) * v * v; }
      from = at; was = TOUCH;
    }
    const v = (t - from) / (SMASH.ball - from);
    return TOUCH * (1 - v * v) + 0.3 * Math.sin(Math.PI * v);
  },
  round(t, still) { const from = SMASH.slams.at(-1); if (still || t <= from) return 0; const v = (t - from) / (SMASH.ball - from), whole = TURNS * TAU; return v <= 1 ? whole * v * v : whole * (1 + 2 * (v - 1)); },
  /** The ball's size: wound up, a swell, and gone. */
  ball: (t) => (t <= SMASH.ball - WIND || t >= SMASH.pop ? 0 : smooth((t - SMASH.ball + WIND) / WIND) + 0.28 * smooth((t - SMASH.pop + SWELL) / SWELL)),
  size(t, still) { const wound = smooth((t - SMASH.ball + WIND) / WIND), gone = smooth((t - SMASH.pop + SWELL) / SWELL), [n, last] = Pair.hits(t); let k = 1 - (1 - SMALL) * wound - (SMALL - 0.3) * gone; if (n && !still) k *= 1 - 0.15 * Math.exp(-9 * last) * (1 - wound); return k; },
  tip(t, still) {
    if (t <= 0 || still) return 0;
    let from = 0, was = 0;
    for (const at of SMASH.slams) { if (t < at) { const u = (t - from) / (at - from); if (u < BACK) return was + (-TIP.out - was) * smooth(u / BACK); const v = (u - BACK) / (1 - BACK); return -TIP.out + (TIP.into + TIP.out) * v * v; } from = at; was = TIP.into; }
    return was * (1 - smooth((t - from) / (SMASH.ball - from)));
  },
  /** One of them: { side, up, out, tip }. `who`: -1 the first, 1 the other. */
  at(t, who, gap, radius, still) {
    const apart = Pair.apart(t, still) * gap, round = Pair.round(t, still), o = { side: who * Math.cos(round) * apart, up: 0, out: who * Math.sin(round) * apart, tip: Pair.tip(t, still) };
    if (t <= 0 || still) return o;
    let from = 0;
    for (const at of SMASH.slams) { if (t < at) { const u = (t - from) / (at - from), v = clamp((u - BACK) / (1 - BACK), 0, 1); o.up = HOP * Math.sin(Math.PI * v) - 0.35 * Math.sin(Math.PI * clamp(u / BACK, 0, 1)); return o; } from = at; }
    o.up = who * 1.4 * Math.sin(Math.PI * clamp((t - from) / (SMASH.ball - from), 0, 1));
    if (t >= SMASH.ball) { const k = (t - SMASH.ball) / POKE, a = Math.floor(k) * 2.4 + (who > 0 ? Math.PI : 0), far = radius * 0.72 * Math.sin(Math.PI * (k % 1)); o.side = Math.cos(a) * far; o.up = Math.sin(a) * far; o.out = 0; }
    return o;
  },
  /** The new one springing out: [size, turn]. */
  made(t, still) { const x = clamp((t - SMASH.pop) / SPRING, 0, 1); if (still || x >= 1) return [1, 0]; const b = x - 1; return [0.3 + 0.7 * (1 + 2.9 * b ** 3 + 1.9 * b * b), TAU * (1 - (1 - x) ** 3)]; },
  /** The other one leaping in as the rope lands: [aside, up]. */
  leap(t) { const u = clamp(t / LEAP, 0, 1); return [FAR * (1 - u), 4 * HIGH * u * (1 - u)]; },
};
