// Every sound here is made on the spot, so there is nothing to download. None
// plays before the visitor presses something.
import { save, store } from "./save.js";

let ctx = null, out = null, hiss = null;
const ready = () => {
  if (save.mute) return false;
  if (!ctx) {
    const Kind = window.AudioContext || window.webkitAudioContext;
    if (!Kind) return false;
    ctx = new Kind();
    out = ctx.createGain(); out.gain.value = 0.32;
    const press = ctx.createDynamicsCompressor();
    out.connect(press); press.connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx.state !== "closed";
};
// One note: from `f` to `to` hertz over `t` seconds.
const note = (f, to, t, { kind = "triangle", loud = 0.5, wait = 0, soft = 0.005 } = {}) => {
  const at = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = kind; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + t);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + soft); g.gain.exponentialRampToValueAtTime(0.0001, at + t);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + t + 0.05);
};
const wash = (f, to, t, { loud = 0.5, wait = 0, q = 1, kind = "bandpass", soft = 0.02 } = {}) => {
  const at = ctx.currentTime + wait, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = hiss; s.loop = true; b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + t);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + soft); g.gain.exponentialRampToValueAtTime(0.0001, at + t);
  s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random()); s.stop(at + t + 0.05);
};
const TUNE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const SOUNDS = {
  tap: () => note(420, 620, 0.07, { loud: 0.25 }),
  pop: (n = 0) => note(300 + n * 40, 900 + n * 60, 0.09, { loud: 0.35 }),
  coin: (n = 0) => { note(TUNE[n % 10] * 1.5, TUNE[n % 10] * 1.5, 0.12, { loud: 0.22, kind: "square" }); note(TUNE[n % 10] * 2, TUNE[n % 10] * 2, 0.22, { loud: 0.2, wait: 0.05, kind: "square" }); },
  throw: () => { wash(500, 2600, 0.45, { loud: 0.6, q: 2 }); note(240, 700, 0.4, { loud: 0.12 }); },
  hook: () => { note(190, 90, 0.16, { loud: 0.7 }); wash(1800, 500, 0.12, { loud: 0.5 }); },
  miss: () => { note(330, 140, 0.3, { kind: "sawtooth", loud: 0.18 }); },
  good: () => { note(660, 660, 0.1, { loud: 0.4 }); note(990, 990, 0.22, { loud: 0.4, wait: 0.08 }); },
  perfect: () => [0, 2, 4, 7].forEach((n, i) => note(TUNE[n], TUNE[n], 0.2, { loud: 0.35, wait: i * 0.06 })),
  yank: (n = 0) => { note(150 + n * 45, 70 + n * 30, 0.2, { loud: 0.8 }); wash(900 + n * 300, 2500, 0.18, { loud: 0.4 }); note(TUNE[Math.min(9, n + 1)], TUNE[Math.min(9, n + 1)], 0.25, { loud: 0.22, wait: 0.04 }); },
  win: (n = 0) => { const k = Math.min(6, 3 + n); for (let i = 0; i < k; i++) note(TUNE[i + 1], TUNE[i + 1], 0.32, { loud: 0.32, wait: i * 0.075 }); wash(3000, 7000, 0.7, { loud: 0.16, wait: 0.1 }); note(98, 49, 0.6, { loud: 0.8 }); },
  roar: (deep = 1) => { note(150 * deep, 55 * deep, 0.9, { kind: "sawtooth", loud: 0.45, soft: 0.09 }); note(97 * deep, 42 * deep, 0.95, { kind: "square", loud: 0.25, soft: 0.1 }); wash(500 * deep, 160, 0.9, { loud: 0.7, q: 0.8, soft: 0.08 }); },
  hop: () => note(260, 540, 0.15, { loud: 0.3 }),
  thunder: () => { wash(4000, 200, 0.25, { loud: 0.7, kind: "lowpass" }); wash(300, 50, 1.7, { loud: 1, kind: "lowpass", wait: 0.06 }); },
  boom: () => { note(120, 32, 0.6, { loud: 1, kind: "sine" }); wash(900, 90, 0.5, { loud: 0.8, kind: "lowpass" }); },
  wind: (t = 4) => wash(300, 900, t, { loud: 0.35, q: 1.5, soft: t / 2 }),
  suck: () => { note(70, 420, 3, { loud: 0.25, kind: "sine", soft: 1.5 }); wash(150, 1500, 3, { loud: 0.4, soft: 2 }); },
  beat: (n) => { if (n % 2 === 0) note(130, 42, 0.2, { loud: 0.9, kind: "sine" }); wash(7000, 7000, 0.05, { loud: 0.16, kind: "highpass" }); const bass = [110, 110, 131, 110, 147, 131, 98, 98][n % 8]; note(bass, bass, 0.2, { loud: 0.28, kind: "sawtooth" }); if (n % 4 === 2) note(TUNE[[0, 3, 4, 2][(n >> 2) % 4]], TUNE[[0, 3, 4, 2][(n >> 2) % 4]], 0.28, { loud: 0.18, kind: "square" }); },
  shoe: () => [0, 4, 7, 9].forEach((n, i) => note(TUNE[n] * 1.5, TUNE[n] * 1.5, 0.3, { loud: 0.25, wait: i * 0.08 })),
};
export const play = (name, ...more) => { try { if (ready()) SOUNDS[name](...more); } catch { /* no sound is no reason to stop */ } };
export const mute = (on) => { save.mute = on; if (on && ctx) ctx.suspend(); store(); if (!on) play("good"); };
