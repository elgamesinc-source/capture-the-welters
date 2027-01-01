// The game's events, set off on the page: a 3D layer over everything that is
// there to read. Each one ends by itself, and the visitor can stop it.
import { Boxes, Stage, add, lerp3, loop, rgb } from "./gl.js";
import { Actor, Bits, PARTY, animalOf, auras, between, calm, pick, say, shade } from "./world.js";
import { keep, money, mutatePen, rate, save, store, titleOf } from "./save.js";
import { boost } from "./game.js";
import { play } from "./sound.js";

const PX = 0.1; // how big a pixel is up here
const GOLD = [1, 0.78, 0.14], LIT = [1, 0.92, 0.5];
let canvas, stage, veil, sign, running = null, run = null, w = 0, h = 0, boxes, bits, t = 0;

// The page's own things that an event may push about.
const pieces = () => [...document.querySelectorAll("main h2,main h3,main .lead,main img,main .btn,main .pack li,main .bars li,main .cards li,main .clock div,main .zones button,main .tools")].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width && !el.closest("#game,dialog") && !el.parentElement.closest(".cards li,.pack li,.bars li,.btn"); });
const undo = new Set();
const move = (el, css, time = 0.5) => { undo.add(el); el.style.transition = `transform ${time}s cubic-bezier(.5,0,.4,1),opacity ${time}s`; el.style.transform = css; };
const settle = () => { for (const el of undo) { el.style.transition = "transform .7s cubic-bezier(.2,1.6,.4,1),opacity .4s,filter .5s"; el.style.transform = ""; el.style.opacity = ""; el.style.filter = ""; setTimeout(() => { el.style.transition = ""; }, 800); } undo.clear(); };
const quake = (far = 8) => { if (calm.matches) return; document.querySelector("main").animate([0, 1, -0.8, 0.6, -0.4, 0.2, 0].map((k) => ({ transform: `translate(${k * far}px,${-k * far * 0.7}px)` })), { duration: 420 }); };
const wash = (css, blend = "normal", alpha = 1) => { veil.style.background = css; veil.style.mixBlendMode = blend; veil.style.opacity = alpha; };
const at = (x, y) => [(x - w / 2) * PX, (h / 2 - y) * PX, 0];
const edge = () => ({ x: w * PX / 2, y: h * PX / 2 });
const gain = (k, least) => { const d = Math.max(least, rate() * k); save.dollars += d; store(); return d; };
const gift = (id, words) => { const one = mutatePen(id); if (one) setTimeout(() => say("wow", `${words} ${titleOf(one)}.`, 7), 900); };
const herd = async (n, big = 9) => { const list = window.ZONES[Math.floor(Math.random() * (save.zone + 1))].list; return Promise.all([...Array(n)].map(async () => { const a = new Actor(await animalOf(pick(list)[0])); a.k = big / Math.max(a.tall, a.long * 0.8); return a; })); };

// Things to tap: { at, r, hit() }.
let targets = [];
const EVENTS = {
  rain: { name: "Money Rain!", how: "Tap the bags!", time: 16, make() {
    const bags = []; let next = 0, n = 0, sum = 0;
    const kinds = [[[0.62, 0.42, 0.22], 1], [[0.2, 0.62, 0.22], 2], [[0.16, 0.4, 0.9], 4], [[1, 0.76, 0.12], 12]];
    return { frame(dt) {
      next -= dt;
      if (next < 0 && t < 13.5) { next = calm.matches ? 0.5 : Math.max(0.12, 0.4 - w / 9000); const kind = kinds[Math.min(3, Math.floor(-Math.log2(Math.random()) * 0.8))], bag = { at: [between(-edge().x + 3, edge().x - 3), edge().y + 5, 0], v: between(-16, -10), turn: between(0, 6), spin: between(-2, 2), kind, r: 5, s: between(0.9, 1.25) }; bag.hit = () => { bag.gone = true; const d = gain(4 * kind[1], 5 * kind[1]); sum += d; play("coin", n++); bits.burst(bag.at, 14, [GOLD, LIT], { speed: 12, up: 16, s: 1, glow: 0.6 }); float(bag.at, `+${money(d)}`); }; bags.push(bag); targets.push(bag); }
      for (const b of bags) {
        if (b.gone) continue;
        const floor = -edge().y + 2;
        b.v -= 14 * dt; b.at[1] += b.v * dt; b.turn += b.spin * dt;
        if (b.at[1] < floor) { b.at[1] = floor; b.v = Math.abs(b.v) * 0.45; b.spin *= 0.5; b.old = (b.old || 0) + 1; if (b.old > 3) b.v = 0; }
        if (t > 14.5) b.at[1] -= dt * 20;
        const [x, y] = b.at, s = b.s * 1.5, turn = [0.2, Math.sin(b.turn) * 0.7, Math.sin(b.turn * 1.3) * 0.25], c = b.kind[0];
        boxes.push(x, y, 0, 3 * s, 2.7 * s, 2.3 * s, c, turn); boxes.push(x, y + 1.7 * s, 0, 1.5 * s, 0.9 * s, 1.3 * s, shade(c, 1.2), turn); boxes.push(x, y + 1.25 * s, 0, 1.9 * s, 0.35 * s, 1.7 * s, GOLD, turn, 0.4); boxes.push(x + Math.sin(turn[1]) * 1.2 * s, y - 0.1 * s, Math.cos(turn[1]) * 1.2 * s, 1.1 * s, 1.1 * s, 0.25 * s, LIT, turn, 0.6);
      }
    }, end() { if (n) say("grin", `${n} ${n === 1 ? "bag" : "bags"}! That is ${money(sum)} for your pen here.`, 6); } };
  } },
  meteor: { name: "Meteor Shower!", how: "Tap the rocks to break them!", time: 15, make() {
    const rocks = []; let next = 0.2, n = 0;
    wash("linear-gradient(#1a0a3a,#7a2a1a)", "multiply", 0.55);
    return { frame(dt) {
      next -= dt;
      if (next < 0 && t < 12.5) { next = between(0.5, 1); const side = Math.random() < 0.5 ? -1 : 1, rock = { at: [side * between(0.1, 0.9) * edge().x + side * 18, edge().y + 8, between(-2, 4)], v: [-side * between(14, 24), -between(22, 30), 0], r: 7, s: between(2.4, 4.6), turn: between(0, 6) }; rock.hit = () => { rock.gone = true; n++; const d = gain(8, 12); play("boom"); play("coin", n); bits.burst(rock.at, 34, [[0.36, 0.3, 0.36], [1, 0.5, 0.1], GOLD], { speed: 20, up: 18, s: 1.4, glow: 0.3 }); float(rock.at, `+${money(d)}`); quake(5); }; rocks.push(rock); targets.push(rock); }
      for (const r of rocks) {
        if (r.gone) continue;
        r.at = add(r.at, r.v.map((v) => v * dt)); r.turn += dt * 3;
        for (let i = 0; i < 7; i++) { const k = i / 7, s = r.s * (1.5 - k), q = add(r.at, r.v.map((v, j) => -v * k * 0.42 + (j < 2 ? Math.sin(t * 30 + i * 9 + j) * 0.5 : -1))); boxes.push(...q, s, s, s, k < 0.3 ? [1, 0.85, 0.3] : k < 0.65 ? [1, 0.45, 0.08] : [0.75, 0.15, 0.05], [r.turn + i, i, 0], 1); }
        boxes.push(...r.at, r.s * 1.8, r.s * 1.6, r.s * 1.7, [0.34, 0.28, 0.34], [r.turn, r.turn * 0.6, 0]); boxes.push(r.at[0] + 0.5, r.at[1] + 0.4, r.at[2] + 0.4, r.s * 1.35, r.s * 1.35, r.s * 1.35, [0.24, 0.19, 0.26], [r.turn + 0.8, r.turn * 0.6, 0.4]);
        if (r.at[1] < -edge().y + 1) { r.gone = true; play("boom"); quake(9); bits.burst(r.at, 30, [[0.4, 0.28, 0.2], [1, 0.5, 0.1]], { speed: 22, up: 26, s: 1.5, glow: 0.2 }); }
      }
    } };
  } },
  dragons: { name: "Dragons!", how: "Tap one to make it roar!", time: 15, async load() { return Promise.all(["TOXIFANG", "TEMPESTRA", "CINDERWRATH", "GLACIERFANG"].map(async (n) => new Actor(await animalOf(n)))); }, make(all) {
    const list = all.slice(0, w < 700 ? 2 : 4);
    wash("linear-gradient(#123a7a,#0000 70%)", "multiply", 0.5);
    play("roar", 0.6);
    list.forEach((a, i) => { a.k = (w < 700 ? 22 : 40) / a.long; a.r = a.long * a.k * 0.5; a.wait = i * 1.5; a.high = between(-0.35, 0.55); a.way = i % 2 ? -1 : 1; a.hit = () => { a.angry = 1; play("roar", 0.55 + i * 0.1); const d = gain(8, 15); float(a.at, `+${money(d)}`); bits.burst(a.at, 20, PARTY, { speed: 18, up: 14, s: 1.1, glow: 0.5 }); }; targets.push(a); });
    return { frame(dt) { for (const a of list) {
      const u = ((t - a.wait) / 7), far = edge().x + a.long * a.k;
      if (u < 0 || u > 1.9) { a.at = [999, 0, 0]; a.step(0); continue; }
      const leg = u < 0.95 ? u / 0.95 : (u - 0.95) / 0.95, way = u < 0.95 ? a.way : -a.way;
      a.at = [way * (leg * 2 - 1) * far, a.high * edge().y + Math.sin(t * 1.6 + a.wait) * 4 - a.tall * a.k * 0.5, -4];
      a.yaw = way * (Math.PI / 2 - 0.38); a.roll = Math.sin(t * 1.2 + a.wait) * 0.14; a.angry = Math.max(0, (a.angry || 0) - dt); a.input = { speed: 0, fly: 0.75, roar: a.angry ? Math.sin(a.angry * 3.14) : 0 };
      a.step(dt); a.draw(stage, false);
      if (!calm.matches && Math.random() < 0.3) bits.add(add(a.at, [0, 4, -2]), [-way * 6, between(-3, 3), 0], { c: [0.8, 0.95, 1], s: 1, life: 0.8, fall: 0, glow: 0.7 });
    } } };
  } },
  tug: { name: "Giant Tug!", how: "Tap as fast as you can!", time: 20, async load() { const list = window.ZONES[save.zone].list, name = list[Math.floor(list.length * between(0.5, 1))][0]; return [new Actor(await animalOf(name), { muts: [] })]; }, make([a]) {
    let pull = 0, hits = 0, won = 0; const need = 26;
    a.k = Math.min(edge().x * 1.25 / a.long, edge().y * 1.35 / a.tall); play("roar", 0.5);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn play pull"; btn.textContent = "Pull!"; document.body.append(btn);
    const tap = () => { if (won || t < 0.7) return; hits++; pull = Math.min(1, hits / need); play("yank", Math.floor(pull * 6)); a.flash = 0.25; if (hits >= need) { won = t; btn.remove(); play("win", 5); play("boom"); quake(14); bits.burst(a.at, 110, PARTY, { speed: 34, up: 36, s: 1.6, glow: 0.4 }); const one = { k: a.name, c: pick(["shiny", "emerald", "mutant", "alpha"]), m: ["colossal"] }; const gone = keep(one); say("cool", gone === one ? "You won! What a pull." : `You won! A ${titleOf(one)} is in your pen here.`, 8); } };
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); tap(); }); btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } });
    targets.push({ at: [0, 0, 0], r: 1e6, hit: tap });
    return { frame(dt) {
      if (!won) hits = Math.max(0, hits - dt * 1.4);
      const show = pull = pull + (hits / need - pull) * Math.min(1, dt * 7), x = edge().x, grow = a.long * a.k * 0.5;
      a.at = [won ? (x * 0.1 + (t - won) * 4) : x + grow * 0.35 - show * (x * 0.9 + grow * 0.3) + Math.max(0, 1 - t) * x + Math.sin(t * 9) * 0.5, -edge().y - 0.5, -6]; a.yaw = won ? 0.4 : Math.PI / 2 - 0.35; a.tilt = won ? 0 : -0.06;
      a.input = won ? { speed: 0, joy: (t * 1.4) % 1 } : { speed: 15, roar: Math.max(0, Math.sin(t * 2)) * 0.6 }; a.step(dt); a.draw(stage, false);
      if (!won) { const n = a.neck().at, hand = [-x - 2, -edge().y * 0.35 + Math.sin(t * 13) * 0.7, 2], pts = []; for (let i = 0; i <= 30; i++) { const p = lerp3(hand, n, i / 30); p[1] += Math.sin(i * 1.4 + t * 30) * 0.3; pts.push(p); } boxes.rope(pts, 1.5, [0.95, 0.76, 0.42], [0.74, 0.5, 0.22], 0.1); }
      const bw = Math.min(x * 1.2, 50); boxes.push(0, edge().y - 20, 3, bw + 1.4, 3.4, 1, [0.04, 0.1, 0.29]); boxes.push(-bw / 2 + bw * show / 2, edge().y - 20, 4, Math.max(0.1, bw * show), 2, 1, [0.25, 0.85, 0.12], null, 0.7);
      if (won && t - won > 2.6) finish();
    }, end() { btn.remove(); if (!won) say("grin", "It was too strong this time. Tap faster!", 5); } };
  } },
  moon: { name: "Moon Party!", how: "Nothing weighs anything. Tap a floater!", time: 14, load: () => herd(w < 700 ? 4 : 7, w < 700 ? 9 : 13), make(all) {
    wash("linear-gradient(#0b1240,#3a2f8b)", "multiply", 0.78);
    play("wind", 6);
    if (!calm.matches) pieces().forEach((el, i) => setTimeout(() => running && move(el, `translate(${between(-16, 16)}px,${between(-46, -12)}px) rotate(${between(-5, 5)}deg)`, 4), i * 40));
    all.forEach((a, i) => { a.at = [((i + 0.5) / all.length * 2 - 1) * edge().x, -edge().y - 20 - between(0, 20), -5]; a.v = [between(-2, 2), between(7, 11)]; a.r = 7; a.spin = between(-0.5, 0.5); a.hit = () => { a.v = [between(-16, 16), between(8, 16)]; a.spin = between(-3, 3); a.flash = 0.5; play("hop"); const d = gain(4, 8); float(a.at, `+${money(d)}`); }; targets.push(a); });
    return { frame(dt) { for (const a of all) { a.at[0] += a.v[0] * dt; a.at[1] += a.v[1] * dt; a.v[0] *= 1 - dt * 0.4; a.v[1] += (7 - a.v[1]) * dt * 0.5; a.roll += a.spin * dt; a.yaw += dt * 0.5; a.input = { speed: 5 }; a.step(dt); a.draw(stage, false); } const mr = w < 700 ? 6 : 10, up = Math.min(1, t / 1.5, Math.max(0, 14 - t)), mx = edge().x * 0.68, my = edge().y * (1.9 - 1.25 * up); for (let i = 0; i < 260; i++) { const v = Math.acos(1 - 2 * (i + 0.5) / 260), g = i * 2.4 + t * 0.12, dark = (i * 29) % 11 < 3; boxes.push(mx + Math.sin(v) * Math.cos(g) * mr, my + Math.cos(v) * mr, -22 + Math.sin(v) * Math.sin(g) * mr, mr * 0.24, mr * 0.24, mr * 0.24, dark ? [0.8, 0.78, 0.66] : [1, 0.97, 0.82], [0, -g, 0], 0.55); } for (let i = 0; i < 40; i++) { const s = 0.4 + (i % 3) * 0.25; boxes.push(((i * 37) % 100 / 50 - 1) * edge().x, ((i * 61) % 100 / 50 - 1) * edge().y, -14, s, s, s, [1, 1, 0.9], [0, 0, 0.78], 1, 1); } } };
  } },
  mutation: { name: "Mutation Storm!", how: "Your next catch here mutates!", time: 12, make() {
    wash("linear-gradient(120deg,#3cff5a,#a42bff)", "color", 0.55); play("wind", 5); boost.mutation = true;
    const els = calm.matches ? [] : pieces().filter((el) => el.matches("img,li,.btn")); let next = 0;
    return { frame(dt) { drops(46, [[0.3, 0.92, 0.18], [0.72, 0.33, 1], [0.85, 1, 0.7]], 0.9, 1.3); next -= dt; if (next < 0 && els.length && t < 10) { next = 0.55; const el = pick(els); undo.add(el); el.style.transition = "filter .4s,transform .4s"; el.style.filter = `hue-rotate(${between(60, 300)}deg) saturate(1.6)`; el.style.transform = `skew(${between(-5, 5)}deg) scale(${between(0.96, 1.07)})`; play("pop", Math.floor(between(0, 9))); } } };
  } },
  lightning: { name: "Lightning Storm!", how: "Bolts mutate the Welters in your pen", time: 12, make() {
    wash("linear-gradient(#0b1230,#33406b)", "multiply", 0.72); let next = 0.6, bolt = null, n = 0;
    return { frame(dt) {
      next -= dt; drops(60, [[0.62, 0.78, 1]], 0.3, 3.2, 2.6);
      if (next < 0 && t < 10.5) { next = between(1.3, 1.9); const els = pieces().filter((el) => el.matches("img,li,.btn,h2")), el = pick(els), r = el ? el.getBoundingClientRect() : { left: between(0, w), width: 0, top: h * 0.7, height: 0 }, end = at(r.left + r.width / 2, Math.min(h - 10, r.top + r.height * 0.3)), pts = []; for (let i = 0; i <= 12; i++) pts.push(lerp3([end[0] + between(-14, 14), edge().y + 4, 2], end, i / 12).map((v, j) => v + (i && i < 12 && j < 2 ? between(-3, 3) : 0))); bolt = { pts, life: 0.5, side: pts.slice(5, 9).map((p, i) => [p[0] + i * 3, p[1] - i * 2, 2]) }; play("thunder"); quake(6); bits.burst(end, 26, [[0.8, 0.95, 1], [0.3, 0.7, 1]], { speed: 20, up: 16, s: 1, glow: 1 }); if (el && !calm.matches) { undo.add(el); el.style.transition = "transform .08s"; el.style.transform = `rotate(${between(-4, 4)}deg) scale(1.05)`; setTimeout(() => { el.style.transition = "transform .5s cubic-bezier(.2,1.8,.4,1)"; el.style.transform = ""; }, 120); } if (++n === 3) gift("storm", "Zap! You now have a"); }
      if (bolt) { bolt.life -= dt; const k = bolt.life / 0.5; if (k > 0) { boxes.rope(bolt.pts, 1.5 * k, [0.85, 0.96, 1], [0.5, 0.8, 1], 1); boxes.rope(bolt.side, 0.9 * k, [0.85, 0.96, 1], [0.5, 0.8, 1], 1); } }
    } };
  } },
  hole: { name: "Black Hole!", how: "Hold on to something!", time: 13, make() {
    wash("radial-gradient(circle,#0a0018 0,#3a0f6b 60%,#12042e)", "multiply", 0.62); play("suck");
    let state = 0; const list = pieces().map((el) => ({ el, r: el.getBoundingClientRect() }));
    return { frame() {
      const size = Math.min(1, t / 1.5) * Math.min(1, Math.max(0, (this.end2 || 99) - t)), s = Math.min(edge().x, edge().y) * 0.34 * size;
      for (let i = 0; i < 150; i++) { const g = i * 2.4 + t * (2.2 - (i % 50) / 50), r = s * (1 + (i % 50) / 22), y = Math.sin(g) * r * 0.42, c = i % 3 === 0 ? [1, 0.75, 1] : i % 3 === 1 ? [0.66, 0.25, 1] : [0.3, 0.08, 0.6]; boxes.push(Math.cos(g) * r, y + Math.cos(g) * r * 0.16, Math.sin(g) * -8, 1.2, 1.2, 1.2, c, [g, g, 0], 1); }
      for (let i = 0; i < 26; i++) { const g = i * 2.4; boxes.push(Math.cos(g) * s * 0.34, Math.sin(g) * s * 0.34, 0, s * 0.95, s * 0.95, s * 0.95, [0.02, 0, 0.05], [0, 0, g]); }
      if (state === 0 && t > 1.3) { state = 1; if (!calm.matches) list.forEach(({ el, r }) => { const dx = w / 2 - r.left - r.width / 2, dy = h / 2 - r.top - r.height / 2, far = Math.hypot(dx, dy); setTimeout(() => { if (running) { move(el, `translate(${dx}px,${dy}px) rotate(${between(200, 540)}deg) scale(.02)`, 2.2); el.style.opacity = "0"; } }, far * 2); }); }
      if (state === 1 && t > 8.6) { state = 2; this.end2 = t + 1.6; }
      if (state === 2 && t > 10) { state = 3; play("boom"); quake(12); settle(); bits.burst([0, 0, 0], 100, [[0.72, 0.33, 1], [1, 1, 1], [0.3, 0.08, 0.6]], { speed: 50, up: 30, s: 1.6, glow: 0.8 }); gift("void", "The black hole left you a"); }
    } };
  } },
  growth: { name: "Growth Storm!", how: "Everything is growing!", time: 13, load: () => herd(w < 700 ? 3 : 5, 10), make(all) {
    wash("linear-gradient(#0000,#2bd51a)", "soft-light", 0.9);
    const els = calm.matches ? [] : pieces().filter((el) => el.matches("img,.btn,.cards li,.pack li")); all.forEach((a, i) => { a.full = a.k; a.at = [((i + 0.5) / all.length * 2 - 1) * edge().x * 0.92, -edge().y, -6]; a.yaw = between(-0.5, 0.5); a.r = 9; a.grown = 0.25; }); let step = 0;
    return { frame(dt) {
      drops(30, [[0.25, 0.85, 0.12], [0.75, 1, 0.3]], 1, -1.1);
      if (t > 0.8 + step * 1.4 && step < 6) { step++; play("yank", step); els.forEach((el) => move(el, `scale(${1 + step * 0.045}) rotate(${between(-1, 1) * step * 0.4}deg)`, 0.5)); for (const a of all) { a.grown = 0.25 + step * 0.38; a.flash = 0.5; } if (step === 6) gift("huge", "One of yours grew too. Meet"); }
      if (t > 11.3 && step === 6) { step = 7; settle(); }
      for (const a of all) { const want = t > 11.3 ? 0.01 : a.grown; a.k += (a.full * want * (w < 700 ? 0.9 : 1.15) - a.k) * Math.min(1, dt * 7); a.input = { speed: 0, joy: (t * 0.71 + a.motion.seed) % 1.4 < 1 ? (t * 0.71 + a.motion.seed) % 1.4 : undefined }; a.step(dt); a.draw(stage, false); }
    } };
  } },
  gold: { name: "Gold Rush!", how: "Tap the gold!", time: 15, make() {
    wash("#ffb400", "color", 0.85); const bars = []; let next = 0, n = 0, sum = 0;
    return { frame(dt) {
      next -= dt;
      if (next < 0 && t < 12.5) { next = calm.matches ? 0.45 : Math.max(0.09, 0.3 - w / 9000); const b = { at: [between(-1, 1) * edge().x, edge().y + 5, 0], v: -between(10, 20), turn: between(0, 6), r: 5 }; b.hit = () => { b.gone = true; const d = gain(5, 8); sum += d; play("coin", n++); bits.burst(b.at, 16, [GOLD, LIT], { speed: 14, up: 14, s: 0.9, glow: 0.8 }); float(b.at, `+${money(d)}`); }; bars.push(b); targets.push(b); }
      for (const b of bars) { if (b.gone) continue; b.v -= 16 * dt; b.at[1] += b.v * dt; b.turn += dt * 3; const f = -edge().y + 1.4; if (b.at[1] < f) { b.at[1] = f; b.v = Math.abs(b.v) * 0.4; } if (t > 13.5) b.at[1] -= dt * 30; const u = [b.turn, b.turn * 0.7, 0.3]; boxes.push(...b.at, 4.2, 1.5, 2, GOLD, u, 0.35); boxes.push(b.at[0], b.at[1], b.at[2], 3.4, 1.9, 1.5, LIT, u, 0.35); }
    }, end() { gift("golden", "Gold landed on one of yours. Say hi to"); if (n) void sum; } };
  } },
  disco: { name: "Disco Party!", how: "Tap a dancer!", time: 19, load: () => herd(w < 700 ? 4 : 7, w < 700 ? 11 : 19), make(all) {
    wash("linear-gradient(#12063a,#3a0f5b)", "multiply", 0.78); let beat = -1; const bpm = 0.5, tone = ["#ff3fa4", "#ffc21a", "#1ce4ff", "#8b3dff", "#35c61f"].map(rgb), y = -edge().y; const els = calm.matches ? [] : pieces().filter((el) => el.matches("h2,.btn,.cards li,.pack li,.zones button,img"));
    all.forEach((a, i) => { a.at = [((i + 0.5) / all.length * 2 - 1) * edge().x * 0.94, y + 1.2, -3 - (i % 2) * 6]; a.r = 7; a.coat = pick(["plain", "shiny", "mutant", "crimson", "alpha", "galaxy", "chrome"]); a.hit = () => { a.spun = 1; a.coat = pick(["shiny", "mutant", "magma", "alpha", "galaxy", "chrome", "voltage", "cyber", "celestial"]); a.flash = 0.6; play("pop", 5); }; targets.push(a); });
    return { frame(dt) {
      const b = Math.floor(t / bpm); if (b !== beat) { beat = b; play("beat", b); els.forEach((el, i) => move(el, `rotate(${((b + i) % 2 ? 1 : -1) * 1.6}deg) translateY(${(b + i) % 2 ? -6 : 0}px)`, 0.3)); }
      const wide = Math.ceil(edge().x / 5); for (let i = -wide; i <= wide; i++) for (let k = 0; k < 3; k++) boxes.push(i * 5, y, 2 - k * 5, 4.8, 1.4, 4.8, tone[(Math.abs(i) + k + Math.floor(b / 2)) % 5], null, 0.8);
      for (let i = 0; i < 5; i++) { const g = Math.sin(t * 0.7 + i * 1.3) * 0.5; beams.push(edge().x * (i - 2) * 0.42 + Math.sin(g) * edge().y, 0, -12, 7, edge().y * 2.6, 0.3, tone[(i + Math.floor(t / 2)) % 5], [0, 0, g], 1, 0.16); }
      const top = edge().y - (w < 700 ? 24 : 15), bx = w < 700 ? 0 : edge().x * 0.6; for (let i = 0; i < 90; i++) { const v = Math.acos(1 - 2 * (i + 0.5) / 90), g = i * 2.4 + t * 0.9, r = w < 700 ? 4.6 : 6.5, c = (i * 7 + Math.floor(t * 2)) % 9 ? [0.78, 0.82, 0.92] : tone[i % 5]; boxes.push(bx + Math.sin(v) * Math.cos(g) * r, top + Math.cos(v) * r, Math.sin(v) * Math.sin(g) * r, 1.9, 1.9, 1.9, c, [0, -g, 0], (i * 7 + Math.floor(t * 2)) % 9 ? 0.15 : 1); } boxes.push(bx, top + 21, 0, 0.5, 30, 0.5, [0.6, 0.6, 0.7]);
      all.forEach((a, i) => { a.spun = Math.max(0, (a.spun || 0) - dt); a.yaw = (b + i) % 2 ? 0.5 : -0.5; if (a.spun) a.yaw += a.spun * 12.566; a.roll = Math.sin(t / bpm * Math.PI + i) * 0.12; a.input = { speed: 0, joy: (t / bpm + (i % 2) * 0.5) % 1 }; a.step(dt); a.draw(stage, false); });
    } };
  } },
  lucky: { name: "Lucky Minute!", how: "Double luck in the lasso game for 60 seconds!", time: 9, make() {
    boost.luck = 2; boost.until = Date.now() + 60000; play("shoe"); wash("linear-gradient(#ffd23a,#35c61f)", "soft-light", 0.7);
    return { frame() { for (let i = 0; i < 16; i++) { const u = (t * 0.16 + i / 16) % 1, x = ((i * 47) % 100 / 50 - 1) * edge().x, y = (u * 2 - 1) * (edge().y + 8), g = t * 1.4 + i; for (let k = 0; k < 9; k++) { const q = 0.8 + k / 8 * 4.68, px = Math.sin(q) * 2.9, py = -Math.cos(q) * 3.7; boxes.push(x + px * Math.cos(g), y + py, px * Math.sin(g), 1.5, 1.5, 1, GOLD, [0, -g, 0], 0.45); } } }, end() { if (document.querySelector("#game")) say("grin", "Your luck in the lasso game is doubled. Go throw one, quick!", 6); } };
  } },
};
// Something that falls (or rises) all over, from the time alone.
const drops = (n, colors, size, fast, long = 1) => { const m = calm.matches ? n / 3 : n; for (let i = 0; i < m; i++) { const u = (((t * 0.3 * fast * (0.7 + (i % 5) * 0.14) + (i * 0.618) % 1) % 1) + 1) % 1, fade = Math.min(1, t, Math.max(0, running.time - t)); boxes.push((((i * 0.7548) % 1) * 2 - 1) * edge().x, (1 - 2 * u) * (edge().y + 4), (i % 7) - 3, size * fade, size * long * fade, size * fade, colors[i % colors.length], [t * 2 + i, long > 1 ? 0 : t + i, 0].map((v) => (long > 1 ? 0 : v)), 0.9); } };
let beams;
const float = (p, words) => { const b = document.createElement("b"); b.className = "gain"; b.textContent = words; b.style.left = `${p[0] / PX + w / 2}px`; b.style.top = `${h / 2 - p[1] / PX}px`; document.body.append(b); setTimeout(() => b.remove(), 1000); };

const build = () => {
  canvas = document.createElement("canvas"); canvas.className = "sky"; canvas.setAttribute("aria-hidden", "true");
  veil = document.createElement("div"); veil.className = "veil"; veil.setAttribute("aria-hidden", "true");
  sign = document.createElement("div"); sign.className = "sign"; sign.setAttribute("role", "status"); sign.innerHTML = '<div><b></b><span></span></div><button type="button">Stop</button>'; sign.querySelector("button").onclick = (e) => { e.stopPropagation(); finish(); };
  document.body.append(veil, canvas, sign);
  stage = new Stage(canvas, { most: 1.5 }); boxes = new Boxes(1400); beams = new Boxes(20); bits = new Bits();
  stage.sun = [0.35, 0.72, 0.6];
  const hit = (e) => {
    if (!running || e.target.closest?.(".sign,.stump,dialog,.pull")) return;
    const p = at(e.clientX, e.clientY); let best = null, near = 1e9;
    for (const o of targets) { if (o.gone) continue; const c = o.centre || o.at, d = Math.hypot(c[0] - p[0], c[1] - p[1]) / o.r; if (d < 1 && d < near) { near = d; best = o; } }
    if (best) { best.hit(); caught = performance.now(); }
  };
  let caught = 0;
  addEventListener("pointerdown", hit, true);
  // (A tap that hit something does not also press the page under it.)
  addEventListener("click", (e) => { if (running && performance.now() - caught < 500 && !e.target.closest?.(".sign,.stump,.pull")) { e.preventDefault(); e.stopPropagation(); } }, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && running) finish(); });
};
const frame = (dt) => {
  if (!running || !run) return;
  w = innerWidth; h = innerHeight; stage.fit(); t += dt;
  const d = 130, fov = 2 * Math.atan(h * PX / 2 / d) * 180 / Math.PI;
  boxes.clear(); beams.clear();
  stage.begin([0, 0, d], [0, 0, 0], fov, 10, 400);
  run.frame(dt);
  if (!running) { stage.begin([0, 0, d], [0, 0, 0], fov, 10, 400); return; }
  bits.step(dt, boxes);
  stage.drawBoxes(boxes); stage.drawBoxes(beams, { clear: true });
  if (t > running.time) finish();
};
export const finish = () => {
  if (!running) return;
  const was = run; running = null; run = null; targets = []; was?.end?.(); settle(); bits.list = [];
  veil.style.opacity = 0; sign.classList.remove("on"); canvas.hidden = true; turning.hold(true);
  document.querySelectorAll("[data-event]").forEach((b) => b.removeAttribute("aria-pressed"));
};
let turning;
export const begin = async (id) => {
  const e = EVENTS[id];
  if (!canvas) { build(); turning = loop(canvas, frame); }
  finish();
  running = e; targets = []; t = 0; w = innerWidth; h = innerHeight; canvas.hidden = false; veil.style.opacity = 0;
  let all; try { all = await e.load?.(); } catch { finish(); return; }
  if (running !== e) return;
  t = 0; run = e.make(all);
  sign.querySelector("b").textContent = e.name; sign.querySelector("span").textContent = e.how; sign.classList.add("on");
  turning.hold(false);
};
export const start = () => {
  document.querySelectorAll("[data-event]").forEach((b) => { b.onclick = () => { play("pop"); begin(b.dataset.event); b.setAttribute("aria-pressed", "true"); }; });
};
void auras;
