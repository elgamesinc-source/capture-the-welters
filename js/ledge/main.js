// THE LEDGE in a browser: one page, one visitor, the real game's rules.
import * as R from "./rules.js";
import * as G from "./state.js";
import { Beast, PEN, Scene, TAU, add3, clamp, ease, len, mix, mix3, penAt, turnTo, warm } from "./scene.js";
import { COAT, Throw } from "./throw.js";
import * as UI from "./ui.js";
import { Events, Leap } from "./events.js";
import { Base } from "./base.js";
import { Bonus } from "./bonus.js";
import { Film, GIANT } from "./film.js";
import { Grown } from "./extras.js";
import { mash } from "../mash.js";
import { Stage } from "../gl.js";
import { loadPack } from "../models.js";
import { Actor } from "../world.js";
import { play } from "../sound.js";
import { save as site } from "../save.js";
const { D } = R, $ = (q) => document.querySelector(q), W = D.words, rgb = (c) => c.map((v) => v / 255);
const P = D.place, N = D.ranch;
const SPOT = { deck: [-5, 0], place: penAt(0, N.pad.d).filter((_, i) => i !== 1), ring: penAt(N.treadmill.a, N.treadmill.d).filter((_, i) => i !== 1), dummyPad: penAt(N.treadmillPad.a, N.treadmillPad.d).filter((_, i) => i !== 1), penPad: penAt(N.pads.pen.a, N.pads.pen.d).filter((_, i) => i !== 1), shop: [P.shop.t, P.shop.lateral], sell: [P.sell.t, P.sell.lateral], chest: [P.chest.t, P.chest.lateral], stump: [-8, -50.6], nest: penAt(D.egg.place.a, D.egg.place.d).filter((_, i) => i !== 1) };

let scene, base, thr, ev, bonus = null, leap = null, cut = null, held = null, heldBeast = null, go = null, menuPad = null, dt = 0.016, hudAt = 0, secondAt = 0, started = false, heat = 0, pullAt = 0, pinata = null, turnAt = null, learnedAt = 0;
let film = false;
const jobs = [];
const soon = (wait, f) => jobs.push({ t: wait, f });
const near = (at, r) => Math.hypot(scene.hunter.at[0] - at[0], scene.hunter.at[2] - at[1]) < r;
const inMyPen = (pad = 0) => { const [a, d] = R.inPen(PEN, scene.hunter.at[0], scene.hunter.at[2]); return d > pad && Math.abs(a) < 24.5; };
const inRing = () => { const [a, d] = R.inPen(PEN, scene.hunter.at[0], scene.hunter.at[2]); return Math.abs(a - N.treadmill.a) < N.treadmill.halfA + 0.3 && Math.abs(d - N.treadmill.d) < N.treadmill.halfD + 0.3; };
const showing = () => thr.on || !!bonus || !!leap || !!cut;
// Back to the view behind the hunter, at once.
const behind = (yaw) => { scene.cam.yaw = yaw; scene.cam.cut = true; scene.follow(0.016); };

const game = {
  day: null, soon, pullBy: 0,
  busy: () => showing() || UI.isOpen(),
  goDeck: (then) => run([[-5, clamp(scene.hunter.at[2], -30, 30)]], then),
  leap: () => { if (!showing()) { drop(); leap = new Leap(scene, game, ev); } },
  leapt: () => { leap = null; scene.cam.cut = true; scene.cam.yaw = Math.PI / 2; },
};

// --------------------------------------------------------------------- start
// The phone took the 3D away (too much open at once): the game waits for it, and
// offers a fresh start when it does not come back. Everything is saved.
const stuckCard = $("#stuck");
$("#view").addEventListener("webglcontextlost", () => { G.write(); setTimeout(() => { if (scene?.stage.lost) stuckCard.hidden = false; }, 2500); });
$("#view").addEventListener("webglcontextrestored", () => { stuckCard.hidden = true; });
stuckCard.querySelector("button").onclick = () => location.reload();
const canvas = $("#view"), bar = $("#load i u"), enter = $("#enter");
const load = async () => {
  scene = new Scene(canvas);
  game.day = scene.want;
  await scene.load((u) => { bar.style.width = `${Math.round(u * 100)}%`; });
  thr = new Throw(scene, UI.throwUI, caught);
  ev = new Events(scene, game); base = new Base(scene);
  if (G.S.theme) scene.theme(G.S.theme);
  dummy(); signs(); scene.syncPen(); scene.syncPets(); UI.onPic(photo);
  scene.landed = () => { scene.bits.burst(scene.hunter.at, 6, [[0.8, 0.7, 0.5], [0.6, 0.5, 0.35]], { speed: 7, s: 0.4, up: 4 }); };
  const first = G.S.catches === 0;
  // (The giant of the opening film: a slow line starts without it.)
  if (first && !G.S.film) await Promise.race([loadPack(String(R.zoneOf(GIANT)).padStart(2, "0")), new Promise((r) => setTimeout(r, 5000))]).then((p) => { film = !!p; }).catch(() => {});
  if (first) scene.put([-3.5, 0, 0], Math.PI / 2); else scene.put([...penAt(0, 8)], Math.PI / 2);
  scene.cam.cut = true; warm(1);
  if (site.mute !== G.S.set.mute) site.mute = G.S.set.mute;
  enter.hidden = false; $("#load").classList.add("ready"); enter.focus({ preventScroll: true });
  requestAnimationFrame(frame);
};
enter.onclick = () => {
  if (started) return;
  started = true; play("good"); $("#load").classList.add("gone"); setTimeout(() => $("#load").remove(), 600); UI.setMode("base");
  // (All six golden horseshoes found on the website: one throw with double luck.)
  try { if (!G.S.six && (JSON.parse(localStorage.getItem("welters-site-1") || "{}").shoes || []).length >= 6) { G.S.six = 1; G.S.party = Math.max(G.S.party, 2); G.save(); } } catch { /* a private window */ }
  if (film && !G.S.film && G.S.catches === 0) { G.S.film = true; G.save(); behind(Math.PI / 2); cut = new Film(scene, UI.throwUI, () => { cut = null; behind(Math.PI / 2); }); cut.still = G.S.set.calm; return; }
  const b = G.back(); scene.syncPen();
  const grown = () => { if (b.grew.length && !cut) { drop(); scene.put(penAt(0, 6), -Math.PI / 2); cut = new Grown(scene, b.grew, UI.throwUI, () => { cut = null; behind(-Math.PI / 2); }); if (!cut.list.length) { cut = null; UI.setMode("base"); UI.throwUI.skip(false); UI.throwUI.top(""); } } };
  if (b && b.pays) UI.big({ title: "WELCOME BACK!", sub: `+${R.dollars(b.pays)}`, lines: [`YOUR PEN EARNED IT IN ${R.clock(Math.min(b.away, D.awaySeconds))}`, ...(b.mega > 1 ? [`MEGA THROW READY: ${b.mega}X LUCK`] : []), ...(G.learning() ? [] : [G.tomorrow()])], art: '<img src="img/ui/i_coin.webp" alt="">', sound: "coin", after: grown });
  else if (b) grown();
  if (G.S.pick) offer();
  const go2 = new URLSearchParams(location.search).get("open"); if (go2 && !G.learning()) UI.show(go2, go2 === "events" ? ev.args() : {});
};
UI.when("eventArgs", () => ev.args());

// ------------------------------------------------------------- things to build
const dummy = () => { scene.ground.put("dummy", scene.props.dummy(G.S.dummy)); const [t, , l] = penAt(N.dummy.a, N.dummy.d); scene.things = [{ key: "dummy", at: [t, 0.2, l], turn: Math.PI }, { key: "nest", at: [0, 0, 0] }]; };
const signs = () => {
  const S = G.S, g = scene.ground, mine = (s) => s.at[2] > -25 && s.at[2] < 25 && s.at[0] < -70, [t] = R.ranchAt(PEN, 0, 0), one = (s, text, color) => scene.sign({ ...s, color: color || s.color }, text);
  for (const s of scene.signs.filter(mine)) {
    const left = s.at[2] < -3, right = s.at[2] > 3, y = s.at[1], kind = left ? "dummy" : "pen", cost = G.nextCost(kind);
    if (!left && !right) one(s, "YOUR PEN", [255, 255, 255]);
    else if (y < 4.5) one(s, cost == null ? "MAX" : R.dollars(cost));
    else if (y < 6.2) one(s, left ? (cost == null ? D.dummies[S.dummy - 1].name : `POWER +${R.cash(D.dummies[S.dummy - 1].perSecond)} → +${R.cash(D.dummies[S.dummy].perSecond)}`) : cost == null ? `${G.room()} SPOTS` : `${G.room()} → ${R.penRoom(S.room + 1)} SPOTS`);
  }
  // The boards hold this visitor's own bests.
  const rows = [["MOST CAUGHT", String(S.catches.toLocaleString("en-US")), "WELTERS"], ["TOP DOLLARS", R.dollars(S.earned), "EARNED"], ["BEST WELTER", S.most.name || "NONE YET", S.most.pay ? R.rate(S.most.pay) : "CATCH ONE"]];
  [112.7, 128.5, 144.3].forEach((z, i) => { const [a, b, c] = rows[i], at = (y) => ({ key: `board${i}${y}`, at: [-3.9, y, z], n: [-1, 0, 0], up: [0, 1, 0], w: 12.6 }); scene.sign({ ...at(15.2), h: 2.2, color: [255, 214, 70] }, a); scene.sign({ ...at(10.4), h: 3.4, color: [255, 255, 255] }, b); scene.sign({ ...at(6.6), h: 1.8, color: [150, 220, 255] }, c); });
  if (S.title) scene.sign({ key: "title", at: [t + 1.35, 7.9, 0], n: [1, 0, 0], up: [0, 1, 0], w: 9, h: 1.3, color: [255, 214, 70] }, S.title); else g.setSign("title", { at: [0, -50, 0], n: [1, 0, 0], w: 1, h: 1, gone: true });
};
// A picture of what has no painted one (dragons, mash-ups): photographed once.
let booth = null; const shot = new Set();
const packOf = (s) => loadPack(R.isSpecial(s) ? "extra" : String(R.zoneOf(s)).padStart(2, "0"));
const photo = (species) => {
  if (shot.has(species)) return; shot.add(species);
  (async () => {
    const names = species.split("+"), [one, two] = (await Promise.all(names.map(packOf))).map((p, i) => p.get(names[i].toUpperCase())), a = two ? mash(one, two) || one : one; if (!a) return;
    const c = (booth ||= (() => { const k = document.createElement("canvas"); k.width = k.height = 240; return { canvas: k, stage: new Stage(k, { alpha: true, most: 1 }) }; })()), b = new Actor(a, { coat: "plain", yaw: 0.7 }); for (let i = 0; i < 20; i++) b.step(0.05);
    const s = c.stage, far = Math.hypot(b.tall, b.long, b.wide) * 1.12; s.aspect = 1; s.fog = [900, 1000]; s.sky = [1, 1, 1.05]; s.earth = [0.56, 0.56, 0.6]; s.sun = [0.24, 0.9, 0.36]; s.sunColor = [0.34, 0.32, 0.26]; s.begin([0, b.tall * 0.7 + far * 0.2, far], [0, b.tall * 0.46, 0], 46, 0.3, 200, [0, 0, 0, 0]); b.draw(s, false); UI.keepPic(species, c.canvas.toDataURL("image/webp", 0.9));
  })().catch(() => shot.delete(species));
};

// ------------------------------------------------------- what the save tells us
G.on("moved", () => { scene.syncPen(); if (held && !G.S.inv.some((w) => w.id === held)) hold(null); UI.refresh(); });
G.on("placed", (w) => { scene.syncPen(); const p = scene.pens.get(w.id); if (p) { p.at = add3(scene.hunter.at, [-3, 0, 0]); p.pop = 0.8; } if (held === w.id) hold(null); play("good"); scene.bits.burst(add3(scene.hunter.at, [-3, 2, 0]), 22, [[1, 0.85, 0.3], [0.5, 0.95, 0.4], [1, 1, 1]], { speed: 14, s: 0.45, up: 12, glow: 1 }); });
G.on("struck", () => { scene.syncPen(); });
G.on("grew", (w) => { const p = scene.pens.get(w.id); if (p) { p.pop = 0.5; if (inMyPen(-20)) play("pop", Math.min(8, w.g)); } });
G.on("grown", (w) => { const p = scene.pens.get(w.id); if (p) { p.pop = 1; scene.bits.burst(add3(p.at, [0, 2, 0]), 20, [[1, 0.85, 0.3], [1, 1, 1]], { speed: 12, s: 0.4, up: 10, glow: 1 }); } if (w.k >= 1.65) UI.big({ title: `IT GREW UP ${R.sizeWord(w.k)}!`, sub: UI.nameOf(w), art: UI.picOf(w), lines: [R.rate(G.pay(w))], tone: COAT[w.l], loud: 4, seconds: 6 }); else if (!G.learning()) UI.line(`${UI.nameOf(w)} IS DONE GROWING`, "good"); });
G.on("bought", ({ kind }) => { play("win", 2); scene.cam.shake = 0.4; const at = add3(scene.hunter.at, [0, 3, 0]); scene.bits.burst(at, 30, [[1, 0.8, 0.25], [0.4, 1, 0.4], [1, 1, 1]], { speed: 16, s: 0.45, up: 14, glow: 1 }); if (kind === "dummy") { dummy(); UI.line(`${D.dummies[G.S.dummy - 1].name} IS YOURS!`, "good"); } else if (kind === "pen") UI.line(`${G.room()} PEN SPOTS NOW!`, "good"); else UI.line(`${D.lassos[G.S.lasso - 1].name} IS YOURS!`, "good"); signs(); });
G.on("worn", signs);
G.on("pets", () => scene.syncPets());
G.on("egg", (e) => { if (e.k !== "sunrise") UI.line(`YOU FOUND A ${R.eggOf(e.k).name}!`, "good"); });
G.on("eggReady", (e) => { UI.line(`${R.eggOf(e.k).name} IS READY!`, "good"); play("perfect"); });
G.on("quest", (q) => { UI.line(`QUEST DONE: ${q.text}`, "good"); });
G.on("tier", (n) => { UI.line(`SEASON TIER ${n}!`, "good"); });
G.on("zone", ({ zone }) => { warm(zone); play("win", 3); if (G.learning() && zone < 2) return; UI.line(`NEW ZONE: ${D.zones[zone - 1].name}!`, "good"); if (G.S.pick) offer(); });
G.on("goal", (e) => { play("win", 4); UI.line(e.kind === "lucky" ? D.teamWords.lucky : `${D.teamWords.done} ${D.teamWords.prize}`, "good"); });
G.on("line", ({ text }) => UI.line(text, "good"));
G.on("look", (group) => { if (group === "theme") scene.theme(G.S.theme); });
G.on("set", (id) => { if (id === "mute") import("../sound.js").then((m) => m.mute(G.S.set.mute)); });
const PRAISE = { catch: ["NICE CATCH!"], place: ["IT MAKES DOLLARS NOW!"], dummy: ["DUMMY 2 TRAINS YOU FASTER"], train: ["YOU ARE GETTING STRONGER!"], pen: ["MORE ROOM FOR WELTERS!"] };
G.on("step", ({ was }) => { go = null; if (PRAISE[was]) UI.line(PRAISE[was][0], "good"); stump.cheer = 2.2; look(was === "catch" ? null : undefined); });
G.on("learned", () => { learnedAt = scene.now; UI.big({ title: D.tutorial.words.done, sub: D.tutorial.words.free, art: '<div class="bigface"></div>', lines: ["MENUS, EVENTS, EGGS AND THE FREE CHEST ARE OPEN"], loud: 5, buttons: [["LET'S GO!", "popClose", "green"]] }); });
G.on("day", ({ w, step }) => { const M = D.day.words, name = UI.nameOf(w), last = step >= D.day.days; UI.big({ title: R.fill(step === 1 ? M.found : last ? M.giant : M.grew, name), sub: step === 1 ? M.foundLine : last ? M.giantLine : R.fill(M.grewLine, step), art: UI.picOf(w), lines: [R.rate(G.pay(w))], tone: "#ff7a2e", loud: 3 }); });
G.on("mash", (what) => { if (what === "ready") { UI.line(D.mash.words.signTitle, "good"); play("perfect"); } UI.refresh(); });
// Out of the machine: the two go up the pipes and one comes out.
UI.when("mashOpen", () => {
  const job = G.S.mash, one = (w) => ({ id: w.s, zone: w.z, look: w.l, mut: w.m || "" }); if (!job || G.mashLeft() > 0 || showing()) return;
  const two = [G.welter(job.body), G.welter(job.head)].map((w) => w && one(w)), got = G.mashOut(); UI.close(); if (!got) return;
  drop(); UI.throwUI.view("machine");
  const end = () => { base.closeShow(); cut = null; UI.setMode("base"); scene.put([base.pad[0], 0, base.pad[1]], Math.PI / 2); behind(Math.PI / 2); menuPad = "mash"; };
  base.open([...two, { ...one(got.w), id: got.w.h }], () => { const w = got.w; play("win", 4); soon(1.7, () => UI.big({ title: D.mash.words.done, sub: got.name, art: UI.picOf(w), lines: [R.rate(G.pay(w))], tone: "#c26bff", loud: 5, buttons: [["OK", "popClose", "green"]], after: end })); });
  cut = { step() { const v = base.view(innerWidth < innerHeight ? 1.7 : 1); scene.look(v.eye, v.at, v.fov); UI.stepNews(false); }, press() {} };
});
G.on("pinata", () => { pinata = { t: -2.2, hits: 0, swing: 0 }; });
// The view turns to where the next step is.
const look = () => { turnAt = 0.3; };

const offer = () => { const p = G.S.pick; if (!p) return; const cards = R.pickCards(p.zone, p.seed, R.bonusLuck(G.S.lasso, G.S.power, false)); UI.big({ kind: "choose", title: `${D.zones[p.zone - 1].name} IS OPEN!`, sub: "PICK ONE. IT'S FREE!", tone: `rgb(${D.zones[p.zone - 1].chip})`, cards: `<ul class="grid four">${cards.map((c, i) => `<li class="card${i < D.choose.faceUp ? "" : " back"}" style="--c:${i < D.choose.faceUp ? COAT[c.look] : "#7d5cff"}"><button data-do="choose:${i}">${i < D.choose.faceUp ? UI.pic(c.species) : '<i class="what">?</i>'}<h4>${i < D.choose.faceUp ? `${c.look === "plain" ? "" : `<em>${R.lookOf(c.look).name}</em> `}${c.species.toUpperCase()}` : "MYSTERY"}</h4></button></li>`).join("")}</ul>`, buttons: [] }); };
UI.when("choose", (i) => { const w = G.choose(+i); UI.popClose(); if (w) UI.big({ title: "IT'S YOURS!", sub: `${w.l === "plain" ? "" : R.lookOf(w.l).name + " "}${UI.nameOf(w)}`, art: UI.pic(w.s), lines: [R.rate(R.payOf({ species: w.s, zone: w.z, look: w.l, size: 1 }))], tone: COAT[w.l], loud: 3 }); });

// -------------------------------------------------------------------- holding
const hold = (id) => { if (held === id) return; held = id; heldBeast?.drop(); heldBeast = null; const w = id && G.S.inv.find((x) => x.id === id); if (w) heldBeast = scene.beast(G.drawn(w), w.z, w.l, w.m || ""); else { held = null; if (scene.hunter.pose === "hold") scene.hunter.pose = "stand"; } };
const drop = () => hold(null);
UI.when("slot", (id) => { id = +id; if (held === id) hold(null); else { hold(id); play("pop", 2); } });
UI.when("buy", (kind) => { const cost = G.nextCost(kind); if (cost == null) return; if (!G.buy(kind)) { play("miss"); UI.line(`YOU NEED ${R.dollars(cost - G.S.cash)} MORE`, "bad"); } UI.refresh(); });
UI.when("hatch", (id) => hatch(+id));
const hatch = (id) => { const got = G.hatch(id); if (!got) return; const e = R.eggOf(got.egg); play("perfect"); UI.big({ title: got.isNew ? "NEW PET!" : `LEVEL ${got.level}!`, sub: got.pet.toUpperCase(), art: UI.pic(got.pet), lines: [`+${Math.round(R.petShare(got.pet, G.S.pets[got.pet]) * 100)}% DOLLARS AND LUCK`, `FROM A ${e.name}`], tone: "#ffc81e", loud: 4 }); UI.refresh(); };
UI.when("chest", () => { const got = G.chest(); if (!got) return; play("win", 3); scene.bits.burst([P.chest.t + 6, 4, P.chest.lateral], 40, [[1, 0.84, 0.25], [1, 1, 1], [0.4, 0.9, 0.4]], { speed: 18, s: 0.5, up: 16, glow: 1 }); UI.big(got.w ? { title: "DAY 7!", sub: UI.nameOf(got.w), art: UI.picOf(got.w), tone: COAT[got.w.l], loud: 5 } : { title: `DAY ${got.day} OF 7`, sub: `+${R.dollars(got.dollars)}`, art: '<img src="img/ui/i_gift.webp" alt="">', lines: ["COME BACK TOMORROW FOR MORE"] }); });
UI.when("start", (kind) => { ev.start(kind); UI.close(); });

// ----------------------------------------------------------------- the throw
const startThrow = () => {
  if (showing()) return;
  drop(); go = null; UI.close();
  if (G.bonusReady()) { const h = scene.hunter; h.at = [-3.4, 0, clamp(h.at[2], -30, 30)]; h.yaw = Math.PI / 2; h.v = [0, 0, 0]; bonus = new Bonus(scene, () => { bonus = null; UI.setMode("base"); thr.start(); }); return; }
  thr.start();
};
const caught = (got, home) => {
  scene.hunter.pose = "stand";
  UI.setMode("base"); UI.throwUI.view("base");
  if (!got) { scene.cam.cut = false; return; }
  const w = got.w;
  // (THROW AGAIN: it waits in the INVENTORY, and the next throw begins.)
  if (got.again) { signs(); startThrow(); return; }
  if (home) { scene.put(penAt(0, 13), -Math.PI / 2); scene.cam.yaw = -Math.PI / 2; scene.cam.pitch = 0.42; scene.cam.cut = true; if (!G.full()) G.place(w.id); else hold(w.id); }
  else if (!G.full() || G.swapFor(w)) hold(w.id);
  if (got.crown?.isNew) UI.big({ title: R.fill(D.king.words.title, D.king.tiers[got.crown.tier - 1].word), sub: R.fill(D.king.words.line, R.kingCrowns(G.S.crowns) * D.king.percent), art: '<svg viewBox="0 0 64 52"><path d="M6 46V14l14 12L32 6l12 20 14-12v32z" fill="#ffc81e" stroke="#23130b" stroke-width="4" stroke-linejoin="round"/></svg>', tone: `rgb(${D.king.tiers[got.crown.tier - 1].color})`, loud: 5 });
  signs();
};

// ------------------------------------------------------------------- going there
// Runs by itself along open ground: out of a pen by its gate, in by its gate.
const run = (spots, then) => {
  const h = scene.hunter, out = [], last = spots.at(-1), inside = (p) => p[0] < -74.6, gateZ = (z) => Math.round(z / 56) * 56;
  if (inside([h.at[0]]) && !inside(last)) { const z = clamp(gateZ(h.at[2]), -112, 112); out.push([-78, z], [-67, z]); }
  if (!inside([h.at[0]]) && inside(last)) { if (h.at[0] > -67 || Math.abs(h.at[2]) > 4) out.push([-67, 0]); out.push([-78, 0]); }
  const from = out.at(-1) || [h.at[0], h.at[2]]; // round the fountain's place and the stalls, by the open middle
  if (Math.abs(from[1] - last[1]) > 30 && !inside(last) && !inside(from)) out.push([mix(from[0], -46, 0.7), from[1]], [-46, last[1] * 0.9]);
  go = { list: out.concat(spots), then, t: 0, was: [...h.at], stuck: 0 };
};
const goStep = () => {
  const h = scene.hunter, to = go.list[0], dx = to[0] - h.at[0], dz = to[1] - h.at[2], d = Math.hypot(dx, dz);
  go.t += dt; go.stuck = Math.hypot(h.v[0], h.v[2]) < 4 ? go.stuck + dt : 0;
  if (go.stuck > 0.9) { if (h.at[1] < 0.05 && !go.hop) { go.hop = true; go.side = 1; } go.stuck = 0; go.tries = (go.tries || 0) + 1; if (go.tries > 4) { const last = go.list.at(-1); scene.put([last[0], 0, last[1]]); go.list = [last]; } }
  if (d < (go.list.length > 1 ? 3.4 : 1.8)) { go.list.shift(); if (!go.list.length) { const f = go.then; go = null; f?.(); return [0, 0]; } return [0, 0.5]; }
  const a = Math.atan2(dx, dz) + (go.tries ? Math.sin(go.t * 5) * 0.9 : 0); scene.cam.yaw = turnTo(scene.cam.yaw, Math.atan2(dx, dz), dt * 3.2);
  const g = scene.cam.yaw - a; return [Math.sin(g), Math.cos(g)];
};

// The round button: what is right here to do, the nearest first.
const action = () => {
  const S = G.S, h = scene.hunter, learn = G.learning(), c = G.coach(), e = ev.action();
  if (e) return e;
  if (pinata && pinata.t > 1.5 && !pinata.done && near([D.pinata.t, 0], D.pinata.reach)) return { text: "WHIP IT!", sub: `${D.pinata.each - pinata.hits} LEFT`, kind: "pull", run: whip };
  const egg = S.eggs.find((x) => x.at <= Date.now()); if (egg && near(SPOT.nest, 9)) return { text: "HATCH", sub: R.eggOf(egg.k).name, kind: "gold", run: () => hatch(egg.id) };
  if (near(SPOT.stump, 8) && !learn) return { text: "TALK", sub: "TO STUMP", kind: "blue", run: talk };
  const away = learn && c?.goal && c.goal !== "deck" && SPOT[c.goal] && !near(SPOT[c.goal], 4);
  if (away && inRing()) return { text: "GO", sub: c.tag, kind: "blue", run: () => run([SPOT[c.goal]]) };
  if (inRing()) return { text: "PULL!", sub: heat > 0.05 ? `${(1 + heat).toFixed(1)}X POWER` : touch() ? "TAP TAP TAP" : "PRESS E FAST", kind: "pull", run: () => { if (performance.now() - pullAt > 75) { pullAt = performance.now(); heat = Math.min(1, heat + 0.16); scene.cam.shake = Math.max(scene.cam.shake, 0.1); play("hop"); UI.float(scene.at2d(scene.top || h.at), `+${R.cash(Math.max(1, Math.round(G.trainRate() * (1 + heat) * 0.2)))}`, "pow"); } } };
  const w = held && S.inv.find((x) => x.id === held);
  if (w && inMyPen(0)) { const low = G.swapFor(w); return G.full() ? (low ? { text: W.swap, sub: `OUT GOES ${UI.nameOf(low)}`, kind: "gold", run: () => say(G.swap(w.id)) } : { text: W.penFull, sub: W.penFullBuy, kind: "grey", run: () => UI.line(S.room < D.pen.cost.length ? W.penFullBuy : W.allBest, "bad") }) : { text: W.place, sub: UI.nameOf(w), kind: "gold", run: () => say(G.place(w.id)) }; }
  if (away) return { text: "GO", sub: c.tag, kind: "blue", run: () => run([SPOT[c.goal]]) };
  if (w && !G.full()) return { text: W.place, sub: "IN YOUR PEN", kind: "blue", run: () => run([SPOT.place], () => { if (held && !G.full()) say(G.place(held)); }) };
  if (learn && c?.goal === null && c.name !== "grow") return { text: "THROW", kind: "throw", sub: "", run: throwNow };
  const king = G.kingNow();
  return { text: "THROW", sub: G.bonusReady() ? "BONUS THROW!" : king ? "A KING IS HERE!" : S.mega > 1 ? `MEGA ${S.mega}X LUCK` : S.party > 1 ? "2X LUCK" : S.streak >= D.streak.from - 1 ? `HOT STREAK ${S.streak}` : "", kind: "throw", run: throwNow };
};
const say = (no) => { if (no) UI.line(no, "bad"); };
const touch = () => UI.touch;
const throwNow = () => { if (R.onDeck(scene.hunter.at[0], scene.hunter.at[2])) startThrow(); else { play("hop"); run([[-5, clamp(scene.hunter.at[2], -30, 30)]], startThrow); } };
const act = () => { if (!started || showing() || UI.isOpen()) return; const was = go; go = null; const a = action(); a.run?.(); if (was && go && String(was.list.at(-1)) === String(go.list.at(-1))) { was.then = go.then; go = was; } }; // (Tapping it again on the way there does not start the walk over.)
UI.when("act", () => act()); UI.when("back", () => thr.back());
UI.when("photo", () => thr.photo()); UI.when("again", () => { if (thr.phase === "show" && thr.t > thr.T.burst) thr.on1(true); }); UI.when("skip", () => cut?.press());
let jump = false; UI.when("jump", () => { jump = true; });

// -------------------------------------------------------------------- STUMP
const stump = { at: [-8, 0, -50.6], yaw: 0, t: 0, cheer: 0, said: null, sayTill: 0 };
const BESIDE = { deck: [-3.5, -7.5], place: [-70, -8.5], ring: [-50, -6], dummyPad: [-64, -17.5], penPad: [-64, 19], shop: [-17, 46] };
const LINES = ["FAR THROWS GET MORE LUCK!", "HIT THE GOLD PART FOR A PERFECT!", "THE KING SHOWS UP EVERY 8 CATCHES.", "ONE IN 100 GROWS UP HUGE.", "PUT YOUR BEST WELTERS IN THE PEN.", "START A MONEY RAIN. I LOVE THOSE.", "EACH NEW LASSO ROLLS MORE HORSESHOES.", "I'M A STUMP. I DON'T GET OUT MUCH.", "EGGS HATCH EVEN WHEN YOU'RE AWAY!", "PULL FASTER TO TRAIN FASTER!"];
const talk = () => { const all = LINES.filter((l) => l !== stump.said); stump.said = all[Math.floor(Math.random() * all.length)]; stump.sayTill = scene.now + 4; play("pop", 3); };
const stumpStep = () => {
  const c = G.coach(), to = c?.goal && BESIDE[c.goal] ? BESIDE[c.goal] : G.learning() ? null : SPOT.stump, h = scene.hunter; stump.t += dt; stump.cheer -= dt;
  let moving = false;
  if (to) { const dx = to[0] - stump.at[0], dz = to[1] - stump.at[2], d = Math.hypot(dx, dz); if (d > 1) { moving = true; const v = Math.min(d, (d > 40 ? 40 : 20) * dt); stump.at[0] += (dx / d) * v; stump.at[2] += (dz / d) * v; stump.yaw = turnTo(stump.yaw, Math.atan2(dx, dz), dt * 9); } }
  if (!moving) { const e = scene.cam.eye, x = mix(h.at[0], e[0], 0.6), z = mix(h.at[2], e[2], 0.6); stump.yaw = turnTo(stump.yaw, Math.atan2(x - stump.at[0], z - stump.at[2]), dt * 4); }
  const pose = stump.cheer > 0 ? "cheer" : moving ? "idle" : stump.sayTill > scene.now ? "talk" : c ? "point" : near(SPOT.stump, 18) ? "wave" : "idle";
  const at = [stump.at[0], moving ? Math.abs(Math.sin(stump.t * 11)) * 0.9 : 0, stump.at[2]];
  scene.props.stump_(pose, stump.t, at, stump.yaw + Math.PI, (p, size, axes, color, round) => scene.loose.push({ at: p, size, q: scene.axesQ(axes), color, kind: round ? 2 : 0 }));
};

// -------------------------------------------------------------- THE PIÑATA
const whip = () => { if (!pinata || pinata.t < 1.5 || pinata.done) return; if (performance.now() - (pinata.last || 0) < 1000 / D.pinata.most) return; pinata.last = performance.now(); pinata.hits++; pinata.swing = 1; play(pinata.hits % 3 ? "hop" : "yank", pinata.hits % 8); scene.cam.shake = Math.max(scene.cam.shake, 0.25); scene.bits.burst(pinata.at, 9, D.pinata.colors.map(rgb), { speed: 15, s: 0.45, up: 10, fall: 24 }); scene.hunter.yaw = Math.atan2(D.pinata.t - scene.hunter.at[0], -scene.hunter.at[2]); if (pinata.hits >= D.pinata.each) pop(); };
const pop = () => { if (pinata.done) return; pinata.done = scene.now; play("boom"); play("win", 4); scene.cam.shake = 1.4; for (let i = 0; i < 3; i++) scene.bits.burst(pinata.at, 46, D.pinata.colors.map(rgb), { speed: 26, s: 0.55, up: 16, fall: 24 }); const got = G.pinataPay(); UI.big({ title: "PIÑATA!", sub: `+${R.dollars(got)}`, lines: [`NEXT CATCH GETS ${D.pinata.luck}X LUCK`], art: '<img src="img/ui/i_gift.webp" alt="">', loud: 4, seconds: 6 }); };
const pinataStep = () => {
  const p = pinata; if (!p) return;
  if (p.t < 0 && (showing() || UI.waiting())) return;
  const was = p.t; p.t += dt; if (p.t < 0) return; if (was < 0) { UI.line("A PIÑATA!", "good"); play("roar", 1.5); }
  if (p.done) { if (scene.now - p.done > 1) pinata = null; return; }
  const u = clamp(p.t / D.pinata.times.fall, 0, 1), y = mix(D.pinata.low, D.pinata.down, ease(u)) + Math.sin(scene.now * 2) * 0.3; p.swing *= Math.exp(-dt * 3);
  const g = Math.sin(scene.now * 9) * p.swing * 0.5;
  p.at = base.pinata(y + 2, g, 1 + p.swing * 0.06);
  if (p.t > D.pinata.times.fall && !p.land) { p.land = true; scene.cam.shake = Math.max(scene.cam.shake, 0.5); play("boom"); }
  if (p.t > D.pinata.times.long) pop(); // (nobody can lose it)
};

// -------------------------------------------------------------------- training
const trainStep = () => {
  heat = Math.max(0, heat - dt * 0.55);
  const h = scene.hunter, on = !go && inRing() && !showing();
  if (!on) { if (h.pose === "pull" && !showing()) h.pose = "stand"; return 0; }
  const hard = 1 + heat, still = Math.hypot(h.v[0], h.v[2]) < 2, [t, , l] = penAt(N.dummy.a, N.dummy.d), info = scene.props.dummies[G.S.dummy - 1] || {}, beat = (Math.sin(scene.now * (5 + heat * 9)) + 1) / 2;
  if (still) {
    h.pose = "pull"; h.yaw = turnTo(h.yaw, Math.atan2(t - h.at[0], l - h.at[2]), dt * 10); game.pullBy = beat * (0.5 + heat * 0.5);
    const neck = [t, (info.neckY || 5) + 0.2, l], r = (info.neckRadius || 0.8) * 1.25, rope = scene.lassoColors(), knot = scene.ring(neck, r, [0.1, 1, 0.16], 0.3, rope); if (scene.hand) scene.line(scene.hand, knot, 0.7 * (1 - beat), 0.26, rope, 12);
    if ((h.pow = (h.pow || 0) + dt) > 0.7) { h.pow = 0; UI.float(scene.at2d([t, (info.high || 8) + 1, l]), `+${R.cash(Math.max(1, Math.round(G.trainRate() * hard * 0.7)))}`, "pow"); scene.bits.burst(neck, 5, [[1, 0.8, 0.2], [1, 1, 1]], { speed: 8, s: 0.28, up: 6, glow: 1 }); }
  }
  return hard;
};

// ---------------------------------------------------------- eggs in the nest
const nestStep = () => {
  const [x, z] = SPOT.nest, look2 = { spotted: [255, 243, 218], striped: [79, 195, 255], golden: [255, 210, 60], sunrise: [255, 140, 74], secret: [84, 44, 150] }, band = { spotted: [150, 98, 56], striped: [22, 96, 200], golden: [255, 246, 190], sunrise: [255, 226, 120], secret: [200, 120, 255] };
  G.S.eggs.forEach((e, i) => { const ready = e.at <= Date.now(), a = i * 2.1 + 0.6, r = G.S.eggs.length > 1 ? 1.9 : 0, k = e.k === "sunrise" ? 1.25 : 1, w = ready ? Math.sin(scene.now * 16) * 0.16 * Math.max(0, Math.sin(scene.now * 2.4)) : 0, at = [x + Math.cos(a) * r, 2.3 * k, z + Math.sin(a) * r], q = [w, 0, w * 0.6]; scene.loose.push({ at, size: [2.5 * k, 3.5 * k, 2.5 * k], q, color: look2[e.k], kind: 1 }); scene.loose.push({ at: [at[0], at[1] - 0.1, at[2]], size: [2.58 * k, 0.5, 2.58 * k], q, color: band[e.k], kind: 1 }); if (ready) for (let j = 0; j < 4; j++) { const g = scene.now * 2 + j * 1.57; scene.glow.push(at[0] + Math.cos(g) * 2.4, at[1] + Math.sin(scene.now * 3 + j), at[2] + Math.sin(g) * 2.4, 0.26, 0.26, 0.26, [1, 0.9, 0.4], [g, g, 0], 1); } });
};

// -------------------------------------------------------------- the gold arrows
const leadStep = () => {
  const c = G.coach(), e = G.learning() ? null : ev.place(), to = c ? c.goal && SPOT[c.goal] && (c.goal === "deck" ? [-5, clamp(scene.hunter.at[2], -30, 30)] : SPOT[c.goal]) : e && [e.at[0], e.at[2]];
  if (!to || held && !G.learning()) return null;
  const h = scene.hunter.at, d = Math.hypot(to[0] - h[0], to[1] - h[2]);
  if (d < (c ? 3 : 9) || (c?.goal === "deck" && R.onDeck(h[0], h[2]))) return null;
  if (c || Date.now() / 1000 - (e?.t || 0) < 25) {
    if (d > 7) { const wall = (h[0] < -74.5) !== (to[0] < -74.5), pts = wall ? [[h[0], h[2]], [-74, 0], to] : [[h[0], h[2]], to], n = Math.min(9, Math.floor(d / 5)); for (let i = 0; i < n; i++) { const s = ((i + (scene.now * 1.6) % 1) * 5 + 3), [p, a] = along(pts, s); if (!p || s > d - 3) continue; for (const side of [-1, 1]) { const g = a + side * 0.8; scene.loose.push({ at: [p[0] + Math.cos(a) * side * 0.72, 0.34, p[1] - Math.sin(a) * side * 0.72], size: [0.66, 0.16, 2.2], q: [0, Math.sin(-side * 0.4 + a / 2 + 0), 0].map((v, j) => (j === 1 ? Math.sin((a - side * 0.78) / 2) : 0)), color: [255, 204, 40], glow: 1 }); } } }
    const y = 7.5 + Math.sin(scene.now * 5) * 0.7, t = scene.now * 2; if (Math.hypot(to[0] - scene.cam.eye[0], to[1] - scene.cam.eye[2]) < 19) return null; for (let i = 0; i < 4; i++) scene.loose.push({ at: [to[0], y + i * 0.62, to[1]], size: [0.7 + i * 0.95, 0.64, 0.7 + i * 0.95], q: [0, Math.sin(t / 2), 0], color: i === 3 ? [255, 226, 110] : [255, 200, 30], glow: 1 }); scene.loose.push({ at: [to[0], y + 3.4, to[1]], size: [1.5, 2.4, 1.5], q: [0, Math.sin(t / 2), 0], color: [255, 200, 30], glow: 1 });
  }
  const p = scene.at2d([to[0], 12.5, to[1]]); return p && d > 5 && { key: c ? "goal" : "event", x: clamp(p[0], 70, innerWidth - 70), y: clamp(p[1], (c ? UI.el2.coach.getBoundingClientRect().bottom : 60) + 76, innerHeight - 160), text: c ? c.tag : e.text, sub: `${Math.round(d)} STUDS` };
};
const along = (pts, s) => { for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dz); if (s <= l) return [[pts[i - 1][0] + (dx / l) * s, pts[i - 1][1] + (dz / l) * s], Math.atan2(dx, dz)]; s -= l; } return [null, 0]; };

// -------------------------------------------------------------- pads and cards
const pads = () => {
  const learn = G.learning(), name = G.step(), buyCard = (kind, title, line) => { const cost = G.nextCost(kind); return cost == null ? { title, lines: ["YOU HAVE THE BEST ONE"] } : { title, lines: [line], price: R.dollars(cost), can: G.S.cash >= cost, doing: `buy:${kind}` }; };
  let d = null;
  if (near(SPOT.dummyPad, 4) && !inRing() && (!learn || name === "dummy")) d = buyCard("dummy", G.S.dummy < D.dummies.length ? D.dummies[G.S.dummy].name : "DUMMIES", `POWER +${R.cash(D.dummies[G.S.dummy - 1].perSecond)} → +${R.cash((D.dummies[G.S.dummy] || D.dummies.at(-1)).perSecond)} A SECOND`);
  else if (near(SPOT.penPad, 4) && (!learn || name === "pen")) d = buyCard("pen", "PEN SPOTS", `${G.room()} → ${R.penRoom(G.S.room + 1)} WELTERS`);
  else if (near(SPOT.chest, 6) && !learn) d = G.chestReady() ? { title: "FREE CHEST", lines: [`DAY ${(G.S.chest.streak % 7) + 1} OF 7`], doing: "chest", button: "OPEN" } : { title: "FREE CHEST", lines: [`OPENS AGAIN IN ${R.clock(G.chestWait())}`] };
  UI.dock(d);
  const pad = near(SPOT.shop, P.shop.radius) ? "shop" : learn ? null : near(SPOT.sell, P.sell.radius) ? "sell" : near(base.pad, D.masher.pad.radius) ? "mash" : base.stands.some((s) => near([base.f.t + 7.5, s.lateral], 3.2)) ? "store" : null;
  if (pad !== menuPad) { menuPad = pad; if (pad && !go && !UI.isOpen()) UI.show(pad); else if (pad && go) menuPad = null; }
};

// A Welter between the view and the hunter goes see-through.
const clearOf = (b, no) => {
  if (!b.actor || !b.pose) return;
  const e = scene.cam.eye, h = scene.hunter.at, at = b.pose[0], r = b.box.wide * 1.1 + 0.6, dx = h[0] - e[0], dz = h[2] - e[2], l = dx * dx + dz * dz || 1, u = clamp(((at[0] - e[0]) * dx + (at[2] - e[2]) * dz) / l, 0, 1), d = Math.hypot(e[0] + dx * u - at[0], e[2] + dz * u - at[2]), y = mix(e[1], h[1] + 4, u);
  const block = !no && d < Math.max(r, b.box.half * 0.9) && u < 0.93 && y < at[1] + b.box.high * 1.05;
  b.alpha = clamp(b.alpha + (block ? -dt : dt) * 5, 0.2, 1);
};
// ------------------------------------------------------------------- a frame
let last = 0;
const frame = (ms) => {
  requestAnimationFrame(frame);
  if (window.LEDGE?.freeze || scene.stage.lost) { last = ms; return; }
  const real = (ms - last) / 1000; last = ms; dt = clamp(real || 0.016, 0.001, 0.05);
  tick(dt, Math.min(real || 0.016, 0.25));
};
const tick = (d, real) => {
  dt = d; const s = scene, h = s.hunter; s.now += dt; s.dt = dt;
  for (let i = jobs.length - 1; i >= 0; i--) if ((jobs[i].t -= dt) <= 0) jobs.splice(i, 1)[0].f();
  s.make();
  const show1 = showing(); let training = 0; game.pullBy *= Math.exp(-dt * 8);
  if (!started) { const g = s.now * 0.06; s.look([-34 + Math.cos(g) * 8, 26, 62 + Math.sin(g) * 6], [-58, 3, -4], 62); s.drawHunter(); stumpStep(); }
  else if (cut) cut.step(dt);
  else if (leap) { if (leap.step(dt)) { /* (it puts itself away) */ } }
  else if (bonus) bonus.step(dt);
  else if (thr.on) { thr.step(dt); if (!["mud", "photo"].includes(thr.phase) && thr.on) if (s.cam.eye[0] < 90 || thr.phase === "fly" || thr.phase === "ring") s.drawHunter({ pull: thr.pull || 0.4 + 0.3 * Math.sin(s.now * 7) }); }
  else {
    training = trainStep();
    const stuck = UI.isOpen(); let move = stuck ? [0, 0] : stick();
    if (go) { if (Math.hypot(...move) > 0.3) go = null; else if (!stuck) move = goStep(); }
    if (turnAt !== null && (turnAt -= dt) < 0) { const c = G.coach(), to = c?.goal && SPOT[c.goal]; if (to && turnAt > -1.1 && !keys.size && !stickId) { s.cam.yaw = turnTo(s.cam.yaw, Math.atan2(to[0] - h.at[0], to[1] - h.at[2]), dt * 3); s.cam.pitch += (0.32 - s.cam.pitch) * Math.min(1, dt * 2); } else turnAt = null; }
    s.walk(dt, move, jump, { moon: ev.moon }); jump = false;
    if (held && heldBeast) { h.pose = "hold"; } else if (ev.dance) h.pose = "dance"; else if (!["pull"].includes(h.pose) || !training) h.pose = ev.tug && !ev.tug.won && R.onDeck(h.at[0], h.at[2]) ? "pull" : training && h.pose === "pull" ? "pull" : "stand";
    s.follow(dt);
    if (!thr.on) s.drawHunter({ pull: game.pullBy });
    if (held && heldBeast) { const w = G.S.inv.find((x) => x.id === held), b = heldBeast; if (w && s.top) { const k = b.actor ? Math.min(G.scaleOf(w), 5.2 / Math.max(b.actor.tall, b.actor.long)) : 0.6; b.set(add3(s.top, [0, 0.3 + Math.abs(Math.sin(h.phase * 1.55)) * 0.3, 0]), h.yaw, k, { speed: Math.min(6, h.run * 0.4) }); b.step(dt); s.add(b); } }
    pinataStep();
    pads();
    UI.stepNews(false);
  }
  UI.stepHints();
  if (started) { ev.step(dt, show1); G.tick(Math.min(real, 0.25), training); }
  if (s.now - secondAt > 1) { secondAt = s.now; if (started) G.second(); if (UI.isOpen() && ["events", "season", "bag", "mash"].includes(UI.menuName())) UI.refresh(); }
  // The base and its Welters, whenever the view can see them.
  const home = s.cam.eye[0] < 70 || s.cam.at[0] < 40;
  if (home) { if (!(cut instanceof Grown)) s.stepPen(dt); s.pens.forEach((p) => { clearOf(p.beast, show1); s.add(p.beast); }); if (!show1) { s.stepPets(dt); s.pets.forEach((p) => s.add(p.beast)); if (started) stumpStep(); nestStep(); } }
  if (home) base.step(dt, { learn: G.learning(), away: show1, held: !!pinata && pinata.t > 0 });
  if (!show1) thr.run(dt, 8, s.low ? 120 : 250, Math.max(1, Math.min(R.topZone(G.S.power), 3)));
  { // the dummy steps out of the way of the view
    const t = s.things[0], e = s.cam.eye, dx = h.at[0] - e[0], dz = h.at[2] - e[2], l = dx * dx + dz * dz || 1, u = clamp(((t.at[0] - e[0]) * dx + (t.at[2] - e[2]) * dz) / l, 0, 1), d = Math.hypot(e[0] + dx * u - t.at[0], e[2] + dz * u - t.at[2]);
    t.fade = clamp((t.fade ?? 1) + (d < 3.6 && u < 0.9 && !s.cam.own ? -dt : dt) * 6, 0.18, 1);
  }
  const lead = started && !show1 && !UI.isOpen() ? leadStep() : null;
  s.draw(dt);
  // ----- words
  if (!started) return;
  if (!show1) {
    const list = []; if (s.cam.eye[0] < 30 && !UI.isOpen()) for (const p of s.pens.values()) { const q = s.at2d([p.at[0], p.at[1] + p.beast.box.high + 0.9, p.at[2]]), side = innerWidth < 900 ? 72 : 104; if (q && q[2] < 74 && (q[0] > side && q[0] < innerWidth - side || q[1] > innerHeight * 0.62) && q[0] > -60 && q[0] < innerWidth + 60) list.push({ w: p.w, x: q[0], y: q[1], k: clamp(26 / q[2], 0.55, 1), far: q[2] }); }
    list.sort((a, b) => a.far - b.far); UI.labels(list.slice(0, innerWidth < 900 ? 7 : 16));
    const tags = []; if (lead) tags.push(lead); if (stump.sayTill > s.now) { const q = s.at2d([stump.at[0], 9, stump.at[2]]); if (q) tags.push({ key: "say", x: q[0], y: q[1], text: stump.said }); } UI.tags(tags);
  } else { UI.labels([]); UI.tags([]); }
  if (s.now - hudAt > 0.08) {
    hudAt = s.now; const c = G.coach();
    UI.hud({ training, held, action: show1 ? null : action(), event: ev.chip(), quiet: UI.isOpen() });
    UI.coach(show1 || UI.isOpen() ? null : c, R.onDeck(h.at[0], h.at[2]));
    const goal = show1 ? null : ev.goal(), t = UI.el2.team; t.hidden = !goal; if (goal) { const html = `<b>${goal.text}</b><i><u style="width:${goal.share * 100}%"></u></i>`; if (t.code !== html) { t.code = html; t.innerHTML = html; } }
  }
};

// ---------------------------------------------------------------- the controls
const keys = new Set(), stickEl = UI.el2.stick; let stickId = null, stickAt = [0, 0], stickBy = [0, 0];
const stick = () => { if (stickId !== null) return stickBy; const k = (...n) => n.some((c) => keys.has(c)), x = (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0), y = (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0), l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const fingers = new Map();
canvas.addEventListener("pointerdown", (e) => {
  if (!started) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already up */ } document.activeElement?.blur?.();
  const t = e.pointerType !== "mouse";
  if (thr.on) { if (thr.phase !== "aim" && thr.phase !== "rise") { thr.press(); return; } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, t, aim: true, v: 0, at: performance.now() }); return; }
  if (leap) { leap.tap(e.clientX, e.clientY); return; }
  if (bonus || cut) return;
  if (t && e.clientX < innerWidth * 0.45 && stickId === null) { stickId = e.pointerId; stickAt = [e.clientX, e.clientY]; stickBy = [0, 0]; stickEl.hidden = false; stickEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; stickEl.firstElementChild.style.transform = ""; go = null; return; }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t, far: 0 }); turnAt = null;
});
canvas.addEventListener("pointermove", (e) => {
  if (!started) return;
  if (e.pointerId === stickId) { let dx = e.clientX - stickAt[0], dy = e.clientY - stickAt[1]; const l = Math.hypot(dx, dy), most = 46; if (l > most) { dx *= most / l; dy *= most / l; } stickBy = l < 6 ? [0, 0] : [dx / most, -dy / most]; stickEl.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; return; }
  if (thr.on && e.pointerType === "mouse") thr.point = [e.clientX, e.clientY];
  const f = fingers.get(e.pointerId); if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.far += Math.hypot(dx, dy);
  if (f.aim) { if (f.far > (f.t ? 26 : 12)) { f.drag = true; thr.slide(dy * thr.perPixel); const now = performance.now(); f.v = mix(f.v, (dy * thr.perPixel) / Math.max(0.008, (now - f.at) / 1000), 0.4); f.at = now; thr.glide = 0; } return; }
  const k = f.t ? 0.0062 : 0.0048; scene.cam.yaw -= dx * k; scene.cam.pitch = clamp(scene.cam.pitch + dy * k * 0.8, -0.12, 1.25);
});
const up = (e) => {
  if (e.pointerId === stickId) { stickId = null; stickBy = [0, 0]; stickEl.hidden = true; return; }
  const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
  if (f.aim && thr.on) { if (!f.drag) { if (e.type === "pointerup") thr.tap(e.clientX, e.clientY, f.t); } else if (performance.now() - f.at < 70) thr.glide = clamp(f.v, -700, 700); }
};
canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("pointerleave", () => { if (thr) thr.point = null; });
canvas.addEventListener("wheel", (e) => { if (!started) return; e.preventDefault(); if (thr.on && (thr.phase === "aim")) thr.slide((e.deltaY > 0 ? -1 : 1) * Math.min(38, Math.abs(e.deltaY) * 0.5)); else if (!showing()) scene.cam.far = clamp(scene.cam.far * (1 + Math.sign(e.deltaY) * 0.08), 9, 34); }, { passive: false });
addEventListener("keydown", (e) => {
  if (!started || e.metaKey || e.ctrlKey || e.altKey) return;
  const c = e.code;
  if (c === "Escape") { if (!UI.el2.pop.hidden) UI.popClose(); else if (UI.isOpen()) UI.close(); else if (cut) cut.press(); else if (thr.on) { if (thr.phase === "photo") thr.snap?.close(); else thr.back(); } return; }
  const button = e.target.closest?.("button,a,input"); if (button && (c === "Space" || c === "Enter")) return;
  if (UI.isOpen()) return;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(c)) e.preventDefault();
  if (e.repeat) return;
  keys.add(c);
  if (cut) { if (["KeyE", "Space", "Enter"].includes(c)) cut.press(); return; }
  if (bonus) { if (["KeyE", "Space", "Enter"].includes(c)) bonus.press(); return; }
  if (leap) { if (["KeyE", "Space", "Enter"].includes(c)) leap.tap(innerWidth / 2, innerHeight / 2); return; }
  if (thr.on) { if (["KeyE", "Space", "Enter"].includes(c)) { if (thr.phase === "aim") { const p = thr.point || [innerWidth / 2, innerHeight / 2], h = thr.hover || [...thr.herd.values()].filter((x) => x.beast.actor && !thr.why(x)).sort((a, b) => { const q = (x) => { const o = scene.at2d(x.beast.pose[0]); return o ? Math.hypot(o[0] - p[0], o[1] - p[1]) : 1e9; }; return q(a) - q(b); })[0]; if (h && !thr.why(h)) thr.pick(h); } else thr.press(); } return; }
  if (c === "KeyE" || c === "Enter") act(); else if (c === "Space") jump = true; else if (/^Digit[1-5]$/.test(c)) { const w = G.slots()[+c[5] - 1]; if (w) (held === w.id ? hold(null) : hold(w.id)); }
});
addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => { keys.clear(); stickId = null; stickBy = [0, 0]; stickEl.hidden = true; fingers.clear(); });
// Held keys slide the aim too.
setInterval(() => { if (thr?.on && thr.phase === "aim") { const y = stick()[1]; if (y) thr.slide(y * 5.2); } }, 16);
document.addEventListener("gesturestart", (e) => e.preventDefault()); document.addEventListener("dblclick", (e) => e.preventDefault());

if (!document.documentElement.classList.contains("no3d")) load().catch((e) => { console.error(e); if (e.rest) { stuckCard.hidden = false; stuckCard.querySelector("p").textContent = "Wait a minute, then press RELOAD. Your Welters are saved."; return; } document.documentElement.classList.add("no3d"); });
if (["localhost", "127.0.0.1"].includes(location.hostname)) window.LEDGE = { get scene() { return scene; }, get thr() { return thr; }, get ev() { return ev; }, get base() { return base; }, get bonus() { return bonus; }, get leap() { return leap; }, get cut() { return cut; }, set cut(v) { cut = v; }, Film, Grown, behind, G, R, UI, game, act, hold, step: (n, by = 1 / 60) => { for (let i = 0; i < n; i++) tick(by, by); }, get held() { return held; }, run, SPOT, pin: () => (pinata = { t: 0, hits: 0, swing: 0 }) };
