// The lasso game on the page: pick a Welter in the lane, tap on the green, pull
// it in, and it lives in the visitor's own pen here. A small taste of the real
// one; nothing in it is sold and nothing leaves this browser.
import { COATS, coatOf } from "./coats.js";
import { Boxes, Stage, add, lerp3, loop, rgb } from "./gl.js";
import { Actor, Bits, PARTY, animalOf, auras, between, calm, cloud, light, lookOf, pick, preload, prop, say, shade } from "./world.js";
import { MUTATIONS, ROOM, WELTERS, away, keep, money, nice, onSave, payOf, priceOf, rate, save, sizeOf, store, titleOf } from "./save.js";
import { play } from "./sound.js";
import { show } from "./viewer.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
// The three rows: how far, how much luck, and how hard the bar is there.
const ROWS = [
  { z: -6, luck: 1, word: "Near", period: 1.9, green: 0.34 },
  { z: -36, luck: 3, word: "Middle", period: 1.6, green: 0.27 },
  { z: -72, luck: 10, word: "Far", period: 1.35, green: 0.2 },
];
// One in how many throws gets each coat or better, before luck.
const ODDS = [1, 1.6, 2.6, 4, 6, 9, 14, 21, 32, 48, 70, 105, 155, 230, 340, 500, 750, 1100, 1600, 2400, 3600, 5400, 8000, 12000, 18000, 30000];
const HAND = [2.3, 9.4, 21.6];
// What other parts of the page may change: an event's gift.
export const boost = { luck: 1, until: 0, mutation: false, bags: 0 };
const TAN = [0.93, 0.72, 0.38], BROWN = [0.72, 0.48, 0.2], GOLD = [1, 0.8, 0.16], WHITE = [1, 1, 0.9];

export const start = (root) => {
  const $ = (s) => root.querySelector(s);
  const canvas = $("canvas"), stage = new Stage(canvas, { most: matchMedia("(pointer:coarse)").matches ? 1.5 : 2 });
  const boxes = new Boxes(1800), fixed = new Boxes(900), props = new Boxes(420), pen = new Boxes(700), bits = new Bits();
  const label = $(".label"), tip = $(".tip"), bar = $(".bar"), slider = $(".bar i"), card = $(".card");
  let zone = save.at, herd = [], penned = [], state = "load", t = 0, now = 0, aim = null, got = null, misses = 0, period = 1.9, green = 0.34, from = null, yanks = [], yank = 0, view = "lane", camera = { eye: [0, 24, 50], at: [0, 2, -26], fov: 40 }, shake = 0, streak = 0, spinning = 0, sign = 0, generation = 0;

  // ------------------------------------------------------------- the place
  const dress = () => {
    const look = lookOf(zone);
    light(stage, look);
    stage.fog = [110, 300];
    root.style.setProperty("--top", look.top); root.style.setProperty("--low", look.low);
    fixed.clear();
    const g = look.ground;
    // The lane: three strips where they run, darker ground between.
    fixed.push(0, -1, -60, 420, 2, 190, shade(g, 0.74), null, 0, 1, 2);
    for (const row of ROWS) { fixed.push(0, -0.9, row.z, 420, 2, 17, shade(g, 0.88), null, 0, 1, 2); for (const s of [-1, 1]) fixed.push(0, 0.15, row.z + s * 8.8, 420, 0.5, 0.7, shade(g, 0.5)); }
    // The deck it is thrown from.
    fixed.push(0, 1.5, 26, 420, 7, 16, [0.62, 0.4, 0.2], null, 0, 1, 2);
    fixed.push(0, 5.2, 18.6, 420, 0.7, 1.2, [0.44, 0.27, 0.13]);
    for (let x = -96; x <= 96; x += 12) if (Math.abs(x) > 4) { fixed.push(x, 6.4, 18.6, 0.9, 2.8, 0.9, [0.44, 0.27, 0.13]); fixed.push(x, 8, 18.6, 1.3, 0.6, 1.3, GOLD, null, 0.5); }
    // Hills behind, in steps, and clouds.
    for (let i = 0; i < 15; i++) { const x = (i - 7) * 27 + ((i * 37) % 11), h = 12 + ((i * 53) % 23), w = 30 + ((i * 29) % 17); for (let k = 0; k < 3; k++) fixed.push(x, h * (k + 0.5) / 3, -142 - (i % 3) * 9, w * (1 - k * 0.27), h / 3 + 0.1, 24 * (1 - k * 0.24), shade(look.hill, 0.86 + k * 0.13), null, 0, 1, 2); }
    if (!look.dark) for (let i = 0; i < 8; i++) cloud(fixed, (i - 3.5) * 46 + ((i * 31) % 17), 62 + ((i * 17) % 26), -175 + (i % 2) * 14, 1.5 + (i % 3) * 0.4);
    else for (let i = 0; i < 70; i++) fixed.push(((i * 97) % 380) - 190, 48 + ((i * 61) % 74), -190, 0.8 + (i % 3) * 0.3, 0.8 + (i % 3) * 0.3, 0.3, [1, 1, 0.92], [0, 0, 0.78], 1);
    // (Props stand between the rows, never where a Welter runs.)
    stand(0, 0);
    pen.clear();
    pen.push(0, -1, 0, 260, 2, 160, shade(g, 0.84), null, 0, 1, 2);
    const wood = [0.55, 0.34, 0.17];
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) { pen.push(i * 7.6, 1.7, s * 21, 1, 3.4, 1, wood); pen.push(s * 38, 1.7, i * 4.2, 1, 3.4, 1, wood); }
    for (const y of [1.2, 2.5]) { for (const s of [-1, 1]) { pen.push(0, y, s * 21, 76, 0.55, 0.5, shade(wood, 1.2)); pen.push(s * 38, y, 0, 0.5, 0.55, 42, shade(wood, 1.2)); } }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; if (Math.sin(a) > 0.3) continue; prop(pen, look, Math.cos(a) * (52 + (i % 3) * 8), 0, Math.sin(a) * (34 + (i % 4) * 6) - 6, 0.8 + (i % 3) * 0.25, i); }
    for (let i = 0; i < 9; i++) pen.push((i - 4) * 32, 10, -84 - (i % 2) * 9, 36, 20 + (i * 53) % 17, 20, shade(look.hill, 0.9 + (i % 3) * 0.08), null, 0, 1, 2);
  };

  // The props, but for any that stand within `room` of the middle of `back`.
  const stand = (room, back, side) => {
    props.clear();
    for (let i = 0; i < 30; i++) { const z = [-21, -54, -92, -106][i % 4] + ((i * 7) % 5) - 2, x = (i - 14.5) * 9.5 + ((i * 41) % 9); if (side === undefined ? Math.abs(x) < room && Math.abs(z - back) < room + 6 : z > back - 4 && Math.abs(x - side * (0.45 + 0.55 * (30 - z) / (30 - back))) < room) continue; prop(props, lookOf(zone), x, 0, z, 0.75 + ((i * 13) % 6) / 8, i); }
  };

  // ------------------------------------------------------------- the herd
  const wide = (row) => { const d = camera0().eye[2] - ROWS[row].z; return Math.tan(camera0().fov * Math.PI / 360) * d * stage.aspect + 13; };
  const camera0 = () => (stage.aspect > 1.15 ? { eye: [0, 25, 51], at: [0, -3.5, -25], fov: 41 } : { eye: [0, 31, 58], at: [0, 0, -23], fov: 50 });
  const member = async (row, spread) => {
    const list = window.ZONES[zone].list, n = list.length, mine = generation;
    // Near rows run the zone's plainer ones, far rows its rarer ones.
    const span = [[0, 0.5], [0.3, 0.8], [0.55, 1]][row], at = Math.min(n - 1, Math.floor((span[0] + Math.random() ** (row === 2 ? 1.5 : 1) * (span[1] - span[0])) * n));
    const a = new Actor(await animalOf(list[at][0]));
    if (mine !== generation) return null;
    const way = row === 1 ? -1 : 1;
    a.row = row; a.way = way; a.yaw = way * Math.PI / 2; a.run = between(11, 15) + row * 2.5;
    a.k = Math.min(1, 12 / a.tall);
    a.at = [spread === undefined ? -way * (wide(row) + a.long / 2) : spread, 0, ROWS[row].z + between(-2.5, 2.5)];
    a.input = { speed: a.run * 1.35 };
    return a;
  };
  const fill = async () => {
    const mine = ++generation;
    herd = [];
    const some = stage.aspect > 1.15 ? 4 : 3;
    try {
      await preload(zone);
      const made = [];
      for (let row = 0; row < 3; row++) for (let i = 0; i < some; i++) made.push(member(row, ((i + 0.5) / some * 2 - 1) * wide(row)));
      const all = await Promise.all(made);
      if (mine !== generation) return;
      herd = all.filter(Boolean);
      if (state === "load") state = "pick";
      root.classList.remove("loading");
    } catch { root.classList.add("broken"); }
  };
  const fillPen = async () => {
    const have = new Map(penned.map((a) => [a.of, a]));
    penned = await Promise.all(save.pen.map(async (w) => {
      let a = have.get(w);
      if (!a) { a = new Actor(await animalOf(w.k), { coat: w.c, muts: w.m, at: [between(-30, 30), 0, between(-15, 15)], yaw: between(0, 6), k: 1 }); a.of = w; a.wait = between(0, 3); a.to = null; }
      a.coat = w.c; a.muts = w.m; a.k = Math.min(1, 9 / a.tall);
      return a;
    }));
  };

  // -------------------------------------------------------------- a throw
  const roll = (row) => {
    const lucky = Date.now() < boost.until ? boost.luck : 1, gold = save.shoes.length >= 6 ? 2 : 1;
    const luck = ROWS[row].luck * lucky * gold * (1 + Math.min(streak, 5) * 0.1) * (got?.perfect ? 1.5 : 1);
    const value = luck / (1 - Math.random());
    let rung = 0;
    ODDS.forEach((odds, i) => { if (value >= odds) rung = i; });
    // (A visitor's first two are good ones, as in the game.)
    if (save.catches === 0) rung = Math.max(rung, 5); else if (save.catches === 1) rung = Math.max(rung, 9);
    const muts = [];
    if (boost.mutation || Math.random() < 1 / 9) { const all = MUTATIONS.filter((m) => m.id !== "colossal" || Math.random() < 0.3); muts.push(pick(all).id); boost.mutation = false; }
    return { rung: Math.min(rung, COATS.length - 1), muts };
  };
  const throwAt = (a) => {
    if (state !== "pick" || !a) return;
    aim = a; got = { k: a.name }; misses = 0; state = "fly"; t = 0;
    from = [...a.at];
    period = ROWS[a.row].period; green = save.catches < 2 ? 0.42 : ROWS[a.row].green;
    label.hidden = true; root.classList.add("out", "played");
    play("throw");
  };
  const nearest = (row) => herd.filter((a) => a.row === row && Math.abs(a.at[0]) < wide(row) - 16).sort((p, q) => Math.abs(p.at[0]) - Math.abs(q.at[0]))[0] || herd.find((a) => a.row === row);
  const place = () => { const u = (t / period) % 1; return u < 0.5 ? u * 2 : 2 - u * 2; };
  const tap = () => {
    if (state !== "bar" || t < 0.18) return;
    const off = Math.abs(place() - 0.5) * 2;
    if (off <= green) {
      got.perfect = off <= green * 0.34;
      Object.assign(got, roll(aim.row));
      const c = coatOf("plain"); void c;
      state = "pull"; t = 0; from = [...aim.at];
      bar.hidden = true; play(got.perfect ? "perfect" : "good"); flash(got.perfect ? "Perfect!" : "Got it!");
      // The coats it goes through on the way to its own.
      const n = calm.matches ? 1 : clamp(1 + Math.floor(got.rung / 5), 1, 5);
      yanks = [...Array(n).keys()].map((i) => Math.round(got.rung * (i + 1) / n)); yank = 0;
    } else {
      misses++; play("miss"); aim.input.buck = { u: 0, side: pick([1, -1]) }; aim.bucking = 0;
      bar.classList.remove("no"); void bar.offsetWidth; bar.classList.add("no");
      if (misses >= 3 && save.catches > 0) { state = "lost"; t = 0; streak = 0; bar.hidden = true; flash("It got away!"); } else { flash(misses === 1 ? "So close! Wait for the green" : "Try again!"); t = 0; }
    }
  };
  const flash = (words) => { tip.textContent = words; tip.classList.remove("on"); void tip.offsetWidth; tip.classList.add("on"); };
  const landed = () => {
    state = "card"; t = 0; streak++;
    const w = { k: got.k, c: COATS[got.rung].id, m: got.muts }, gone = keep(w), rich = Math.floor(got.rung / 4);
    got.kept = w;
    play("win", rich); if (rich > 2) setTimeout(() => play("roar", 0.9), 350);
    bits.burst(add(aim.centre, [0, 1, 0]), 60 + rich * 30, [...PARTY, rgb(coatOf(w.c).tone)], { speed: 20, up: 22, s: 0.9, glow: 0.4, floor: 0.2 });
    shake = calm.matches ? 0 : 0.4;
    card.querySelector("h3").textContent = titleOf(w);
    card.querySelector("p").textContent = `Pays ${money(payOf(w.k, w.c, w.m))} a second`;
    card.querySelector("small").textContent = gone ? (gone === w ? "Your pen is full of better ones, so it was sold." : `Your pen was full, so ${titleOf(gone)} was sold.`) : `In your pen: ${save.pen.length} of ${ROOM}`;
    card.style.setProperty("--c", coatOf(w.c).tone);
    card.hidden = false; card.querySelector("button").focus({ preventScroll: true });
    if (save.catches === 1) setTimeout(() => say("wow", "Your first catch! Throw at the far row for more luck.", 6), 1200);
    if (save.catches === 4) setTimeout(() => say("point", "Your pen earns dollars while you read. Use them to open the next zone.", 7), 1200);
  };
  const again = () => {
    if (state !== "card") return;
    card.hidden = true; root.classList.remove("out"); stand(0, 0);
    const gone = aim; aim = null; got = null; state = "pick"; t = 0;
    herd = herd.filter((a) => a !== gone);
    member(gone.row).then((a) => a && herd.push(a));
    fillPen();
  };

  // --------------------------------------------------------------- frames
  // The hunter: made of boxes, on the deck.
  const hunter = (pull, wind) => {
    const [x, y, z] = [0, 5, 23.4], lean = pull * 0.32, skin = [0.96, 0.76, 0.56], shirt = [0.94, 0.2, 0.17], jeans = [0.14, 0.26, 0.62], hat = [0.45, 0.28, 0.14];
    const body = (px, py, pz, sx, sy, sz, c, turn) => boxes.push(x + px, y + py * Math.cos(lean), z + pz + py * Math.sin(lean), sx, sy, sz, c, turn || [lean, 0, 0]);
    body(-0.62, 1, -pull * 0.5, 1.1, 2, 1.1, jeans); body(0.62, 1, pull * 0.3, 1.1, 2, 1.1, shade(jeans, 0.9));
    body(0, 3.1, 0, 2.5, 2.3, 1.2, shirt); body(0, 2.05, 0, 2.6, 0.35, 1.3, hat);
    body(0, 4.95, 0, 1.35, 1.35, 1.35, skin); body(0, 5.7, 0, 3, 0.3, 3, hat); body(0, 6.2, 0, 1.6, 0.9, 1.6, hat); body(0, 5.95, 0, 1.7, 0.3, 1.7, GOLD);
    const up = [HAND[0] - x, HAND[1] - y, HAND[2] - z];
    if (wind) { const a = [1.55, 3.9, 0], h = [up[0] - 0.2, up[1] - 0.3, 0.2]; boxes.push(x + (a[0] + h[0]) / 2, y + (a[1] + h[1]) / 2, z, 0.95, 2, 0.95, shirt, [0, 0, -0.42]); boxes.push(x + h[0], y + h[1] - 0.1, z, 0.95, 0.95, 0.95, skin); body(-1.75, 2.9, 0, 0.95, 2.4, 0.95, shirt); }
    else for (const s of [-1, 1]) { boxes.push(x + s * 1.45, y + 3.5, z - 1.1 + lean * 2, 0.95, 0.95, 2.6, shirt, [0.05, -s * 0.42, 0]); boxes.push(x + s * 0.75, y + 3.5, z - 2.3 + lean * 2, 0.95, 0.95, 0.95, skin); }
  };
  // A loop of rope of `r` round `at`, its axis turned.
  const ring = (at, r, yaw, tilt, one, two, thick, glow) => { const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r; pts.push([at[0] + x * Math.cos(yaw) + y * Math.sin(tilt) * Math.sin(yaw), at[1] + y * Math.cos(tilt), at[2] - x * Math.sin(yaw) + y * Math.sin(tilt) * Math.cos(yaw)]); } boxes.rope(pts, thick, one, two, glow); };
  const line = (a, b, sag, wave) => { const pts = [], n = 26; for (let i = 0; i <= n; i++) { const u = i / n, p = lerp3(a, b, u); p[1] += -Math.sin(u * Math.PI) * sag + Math.sin(u * 18 - now * 20) * wave * Math.sin(u * Math.PI); pts.push(p); } return pts; };

  const lane = (dt) => {
    const slow = state === "pick" || state === "load" ? 1 : 0.25;
    for (const a of herd) {
      if (a === aim) continue;
      a.at[0] += a.way * a.run * slow * dt; a.input.speed = a.run * 1.35 * (slow < 1 ? 0.5 : 1);
      if (a.way * a.at[0] > wide(a.row) + a.long) { a.at[0] = a.way * 9999; if (!a.going) { a.going = true; member(a.row).then((next) => { if (!next) return; const i = herd.indexOf(a); if (i >= 0) herd[i] = next; }); } }
    }
    const gold = save.shoes.length >= 6, one = gold ? GOLD : TAN, two = gold ? WHITE : BROWN, glow = gold ? 0.5 : 0.1;
    let want = camera0(), quick = 3.2;
    t += dt;
    if (aim) {
      const n = aim.joints ? aim.neck() : { at: aim.centre, r: 2 }, row = ROWS[aim.row];
      if (aim.bucking !== undefined) { aim.bucking += dt / 1.15; if (aim.bucking >= 1) { aim.bucking = undefined; aim.input = { speed: 0 }; } else aim.input = { speed: 0, buck: { u: aim.bucking, side: 1 } }; }
      if (state === "fly") {
        const far = 0.5 + aim.row * 0.16, u = clamp(t / far, 0, 1);
        aim.at[0] += aim.way * aim.run * dt * (1 - u); aim.input.speed = aim.run * 1.4;
        const at = lerp3([HAND[0], HAND[1] + 3, HAND[2]], n.at, out(u)); at[1] += Math.sin(u * Math.PI) * (8 + aim.row * 5);
        ring(at, lerp(2.4, n.r, u), aim.yaw * u, lerp(1.5, 0.1, u), one, two, 0.34, glow); boxes.rope(line(HAND, at, 2 * (1 - u) + 1, 0.5 * (1 - u)), 0.3, one, two, glow);
        want = { eye: [aim.at[0] * 0.35, 22, 40], at: lerp3([0, 2, -18], aim.at, 0.7), fov: 36 };
        if (u >= 1) { state = "bar"; t = 0; stand(aim.long * aim.k * 0.5 + 6, aim.at[2], aim.at[0]); play("hook"); bar.hidden = false; $(".tapper").focus({ preventScroll: true }); bar.style.setProperty("--g", `${green * 50}%`); aim.flash = 0.7; aim.input = { speed: 0 }; aim.bucking = 0; bits.burst(n.at, 16, [TAN, WHITE], { speed: 9, s: 0.5 }); flash(save.catches < 2 ? "Tap when it is on the green!" : "Tap on the green!"); }
      } else if (state === "bar") {
        slider.style.bottom = `${place() * 100}%`;
        aim.at[0] = from[0] * 0 + aim.at[0] + Math.sin(now * 7) * dt * 3;
        if (aim.bucking === undefined) aim.input = { speed: 16 };
        ring(n.at, n.r, aim.yaw, 0.1, one, two, 0.34, glow); boxes.rope(line(HAND, n.at, 0.4, 0.35), 0.3, one, two, glow);
        want = { eye: [aim.at[0] * 0.45, 19 - aim.row, 36 - aim.row * 7], at: [aim.at[0] * 0.85, 5, row.z + 4], fov: 34 };
      } else if (state === "lost") {
        aim.input = { speed: aim.run * 2 }; aim.at[0] += aim.way * aim.run * 2.4 * dt;
        if (t > 1.3) { const a = aim; aim = null; state = "pick"; root.classList.remove("out"); herd = herd.filter((o) => o !== a); member(a.row).then((o) => o && herd.push(o)); }
      } else {
        // Dragged home, then pulled again and again: each pull climbs its coat.
        const s = Math.max(1, aim.tall * big() / 11, aim.long * big() / 17), home = [0, 0, 13 - 27 * s], pullFor = calm.matches ? 0.5 : 0.9 + aim.row * 0.2;
        ring(n.at, n.r, aim.yaw, 0.1, one, two, 0.34, glow);
        if (state !== "card") boxes.rope(line(HAND, n.at, 0.15, 0.12), 0.3, one, two, glow);
        if (state === "pull") {
          const u = clamp(t / pullFor, 0, 1), e = ease(u);
          aim.at = lerp3(from, home, e); aim.at[1] = Math.abs(Math.sin(u * 9)) * 1.1 * (1 - u); aim.yaw = lerp(aim.way * Math.PI / 2, 0.5, e); aim.input = { speed: 24 };
          if (Math.random() < 0.5) bits.add(aim.at, [between(-4, 4), between(3, 8), between(-3, 3)], { c: shade(lookOf(zone).ground, 0.8), s: 0.8, life: 0.7 });
          if (u >= 1) { state = "yank"; t = 0; aim.at = [...home]; play("hook"); stand(13 * s, home[2]); }
        } else if (state === "yank") {
          aim.input = { speed: 0, joy: clamp(t / 0.5, 0, 1) };
          if (t > 0.5) {
            const rung = yanks[yank]; aim.coat = COATS[rung].id; aim.flash = 1; play("yank", yank); flash(yank < yanks.length - 1 ? `${COATS[rung].name}!` : `${COATS[rung].name}!`);
            bits.burst(aim.centre, 26, [rgb(COATS[rung].tone), [1, 1, 1]], { speed: 14, up: 14, s: 0.7, glow: 0.6, floor: 0.2 });
            shake = calm.matches ? 0 : 0.22; yank++; t = 0;
            if (yank >= yanks.length) { aim.muts = got.muts; landed(); }
          }
        } else { aim.input = { speed: 0, joy: t < 1.2 ? (t / 0.6) % 1 : undefined }; aim.yaw = 0.5 + Math.sin(now * 0.6) * 0.35; }
        want = { eye: [8 * s, 4 + 5 * s, home[2] + 27 * s], at: [0, aim.tall * big() * (stage.aspect > 1 ? 0.3 : 0.2), home[2]], fov: stage.aspect > 1 ? 42 : 56 }; quick = 4.5;
        if (state === "card") want.at[1] -= stage.aspect > 1 ? 2.2 * s : 3.5 * s;
      }
      hunter(state === "bar" || state === "pull" || state === "yank" ? 1 : 0, state === "fly");
    } else {
      // The loop going round over the hunter's head.
      spinning += dt * 7;
      const c = [HAND[0] - 1.2, HAND[1] + 2.3, HAND[2]];
      const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.2832 + spinning; pts.push([c[0] + Math.cos(a) * 3.3, c[1] + Math.sin(a * 1 - spinning * 0.4) * 0.35, c[2] + Math.sin(a) * 3.3]); }
      boxes.rope(pts, 0.34, one, two, glow); boxes.rope([HAND, lerp3(HAND, pts[0], 0.5), pts[0]], 0.3, one, two, glow);
      hunter(0, true);
    }
    return [want, quick];
  };
  const big = () => aim.k * sizeOf(got?.muts || []);
  const lerp = (a, b, u) => a + (b - a) * u;
  const field = (dt) => {
    for (const a of penned) {
      a.wait -= dt;
      if (a.joy !== undefined) { a.joy += dt * 1.6; if (a.joy >= 1) a.joy = undefined; }
      if (!a.to && a.wait <= 0) { a.to = [between(-31, 31), 0, between(-15, 15)]; }
      if (a.to && a.joy === undefined) {
        const dx = a.to[0] - a.at[0], dz = a.to[2] - a.at[2], far = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
        let d = (yaw - a.yaw) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832;
        a.yaw += d * Math.min(1, dt * 3.2);
        const v = 6.5 * Math.max(0.15, Math.cos(d)); a.at[0] += Math.sin(a.yaw) * v * dt; a.at[2] += Math.cos(a.yaw) * v * dt;
        a.input = { speed: 7 };
        if (far < 2.5) { a.to = null; a.wait = between(1, 5); }
      } else a.input = { speed: 0, joy: a.joy };
      // (They keep out of each other's way.)
      for (const o of penned) if (o !== a) { const dx = a.at[0] - o.at[0], dz = a.at[2] - o.at[2], r = (a.long * a.scale + o.long * o.scale) * 0.33, d = Math.hypot(dx, dz) || 1; if (d < r) { a.at[0] += dx / d * (r - d) * dt * 2; a.at[2] += dz / d * (r - d) * dt * 2; } }
      a.at[0] = clamp(a.at[0], -33, 33); a.at[2] = clamp(a.at[2], -17, 17);
    }
    return [{ eye: [Math.sin(now * 0.12) * 12, stage.aspect > 1 ? 27 : 46, stage.aspect > 1 ? 54 : 78], at: [0, 2, stage.aspect > 1 ? 0 : 8], fov: stage.aspect > 1 ? 38 : 44 }, 3];
  };
  let hover = null;
  const frame = (dt, time) => {
    now = time; stage.fit(); boxes.clear();
    const [want, quick] = view === "pen" ? field(dt) : lane(dt), u = Math.min(1, dt * quick);
    camera.eye = lerp3(camera.eye, want.eye, u); camera.at = lerp3(camera.at, want.at, u); camera.fov += (want.fov - camera.fov) * u;
    shake = Math.max(0, shake - dt);
    const s = shake * 2.2;
    stage.begin(s ? add(camera.eye, [between(-s, s), between(-s, s), 0]) : camera.eye, camera.at, camera.fov, 1, 700);
    const alone = aim && (state === "pull" || state === "yank" || state === "card"), all = view === "pen" ? penned : alone ? [aim] : herd.includes(aim) || !aim ? herd : [...herd, aim];
    for (const a of all) a.step(dt);
    stage.floor = 0.12;
    stage.drawBoxes(view === "pen" ? pen : fixed);
    if (view !== "pen") stage.drawBoxes(props);
    for (const a of all) a.draw(stage, true, a === hover && state === "pick" ? { rim: 1.5, rimColor: [1, 0.85, 0.3], flash: Math.max(a.flash, 0.1 + 0.06 * Math.sin(now * 8)) } : undefined);
    for (const a of all) if (a.muts.length) auras(boxes, a, now);
    bits.step(dt, boxes);
    stage.drawBoxes(boxes);
    if (hover && !label.hidden) put(hover);
    sign += dt; if (sign > 0.25) { sign = 0; purse(); }
  };
  const put = (a) => { const p = stage.onScreen([a.at[0], a.tall * a.scale + 2.5, a.at[2]]); label.style.transform = `translate(${clamp(p[0], 90, canvas.clientWidth - 90)}px,${Math.max(104, p[1])}px) translate(-50%,-100%)`; };
  const under = (x, y) => {
    const r = canvas.getBoundingClientRect(), px = x - r.left, py = y - r.top;
    let best = null, near = 1e9;
    for (const a of view === "pen" ? penned : herd) {
      const c = stage.onScreen(a.centre), e = stage.onScreen(add(a.centre, [0, Math.max(a.tall, a.long * 0.7) * a.scale * 0.5, 0])), reach = Math.max(34, Math.abs(c[1] - e[1]) * 1.25), d = Math.hypot(c[0] - px, c[1] - py);
      if (c[2] > 0 && d < reach && d / reach < near) { near = d / reach; best = a; }
    }
    return best;
  };
  const point = (a) => {
    hover = a; label.hidden = !a; canvas.style.cursor = a || state === "bar" ? "pointer" : "";
    if (!a) return;
    const w = WELTERS.get(a.name);
    label.innerHTML = ""; const b = document.createElement("b"), s = document.createElement("span");
    b.textContent = view === "pen" ? titleOf(a.of) : nice(a.name); s.textContent = view === "pen" ? `${money(payOf(a.of.k, a.of.c, a.of.m))} a second` : nice(w.rarity); s.className = view === "pen" ? "" : w.rarity;
    label.append(b, s); put(a);
  };
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; if (state === "pick" || view === "pen") point(under(e.clientX, e.clientY)); });
  canvas.addEventListener("pointerleave", () => point(null));
  // (A finger that scrolls the page is not a throw: a tap is a short press that stays put.)
  let press = null;
  canvas.addEventListener("pointerdown", (e) => { if (state === "bar" && view === "lane") { e.preventDefault(); tap(); press = null; return; } press = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener("pointerup", (e) => {
    if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 12 || performance.now() - press[2] > 600) return;
    press = null;
    const a = under(e.clientX, e.clientY);
    if (view === "pen") { if (a) { a.joy = 0; a.to = null; a.wait = 2.4; point(a); play("hop"); bits.burst(a.centre, 12, [[1, 0.4, 0.6], [1, 0.8, 0.9]], { speed: 7, up: 14, s: 0.6, glow: 0.5 }); } else point(null); return; }
    if (state === "pick") { point(null); if (a) throwAt(a); else flash("Tap a Welter to throw"); }
  });
  ROWS.forEach((row, i) => { const b = root.querySelectorAll(".rows button")[i]; b.onclick = () => throwAt(nearest(i)); });
  $(".tapper").addEventListener("pointerdown", (e) => { e.preventDefault(); tap(); });
  $(".tapper").addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } });
  addEventListener("keydown", (e) => { if (state === "bar" && view === "lane" && e.key === " " && !e.repeat && seen() && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); if (!e.target.closest?.(".tapper")) tap(); } });
  const seen = () => { const r = root.getBoundingClientRect(); return r.bottom > 120 && r.top < innerHeight - 120; };
  $("[data-again]").onclick = () => { play("tap"); again(); $(".rows .play").focus({ preventScroll: true }); };
  $("[data-spin]").onclick = () => show(got.kept.k, got.kept.c, got.kept.m);

  // ------------------------------------------------------ money and zones
  let shown = -1;
  const purse = () => {
    const have = save.dollars;
    if (shown !== Math.floor(have)) { shown = Math.floor(have); $(".cash b").textContent = money(have); }
    $(".cash span").textContent = `+${money(rate())} a second`;
    const next = save.zone + 1, open = $(".open");
    if (next < window.ZONES.length) { const price = priceOf(next); open.hidden = false; open.disabled = have < price; open.style.setProperty("--p", `${Math.min(100, have / price * 100)}%`); open.querySelector("b").textContent = `Open ${nice(window.ZONES[next].name)}`; open.querySelector("span").textContent = money(price); } else open.hidden = true;
    const left = Math.ceil((boost.until - Date.now()) / 1000), luck = $(".lucky"); luck.hidden = left <= 0; if (left > 0) luck.textContent = `Lucky Minute: ${left}`;
  };
  const go = (to) => {
    if (to < 0 || to > save.zone || to === zone || (state !== "pick" && state !== "load")) return;
    zone = save.at = to; store(); point(null); state = "load"; root.classList.add("loading"); dress(); names(); fill();
  };
  const names = () => { $(".where b").textContent = nice(window.ZONES[zone].name); $("[data-back]").disabled = zone === 0; $("[data-on]").disabled = zone >= save.zone; };
  $("[data-back]").onclick = () => { play("tap"); go(zone - 1); };
  $("[data-on]").onclick = () => { play("tap"); go(zone + 1); };
  $(".open").onclick = () => {
    const next = save.zone + 1, price = priceOf(next);
    if (save.dollars < price || (state !== "pick" && state !== "load")) return;
    save.dollars -= price; save.zone = next; play("win", 3); flash(`${nice(window.ZONES[next].name)} is open!`); if (view === "pen") look("lane"); go(next); purse();
    if (next === window.ZONES.length - 1) say("cool", "You made it to space. Now do it in the real game. It is way bigger.", 9);
  };
  const look = (to) => {
    if (state !== "pick" && state !== "load") return;
    view = to; root.dataset.view = to; point(null);
    $("[data-pen]").setAttribute("aria-pressed", String(to === "pen")); $("[data-pen] em").textContent = to === "pen" ? "Go catch" : "My pen";
    if (to === "pen") { fillPen(); if (!save.pen.length) flash("Nothing here yet. Catch one first!"); else flash("Tap one to pet it"); }
  };
  $("[data-pen]").onclick = () => { play("tap"); look(view === "pen" ? "lane" : "pen"); };
  let earned = 0;
  setInterval(() => { const r = rate(); if (!r || document.hidden) return; save.dollars += r * 0.25; earned += 0.25; if (earned >= 10) { earned = 0; store(); } }, 250);
  onSave(() => { purse(); if (view === "pen") fillPen(); $("[data-pen] i").textContent = save.pen.length; });
  const back = rate() * away;
  if (back > 0 && away > 60) { save.dollars += back; setTimeout(() => say("grin", `Welcome back! Your Welters made ${money(back)} while you were away.`, 7), 1800); }

  dress(); names(); purse(); $("[data-pen] i").textContent = save.pen.length;
  root.classList.add("loading");
  stage.fit(); camera = camera0();
  // Its models are fetched only once it is nearly on the screen.
  const first = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { first.disconnect(); fill(); fillPen(); } }, { rootMargin: "600px" });
  first.observe(root);
  loop(canvas, frame);
  // (For a look at one moment while building: see README.)
  root.game = { get state() { return state; }, throwAt: (row) => throwAt(nearest(row)), win: () => { if (state === "bar") { t = period * 0.25; tap(); } }, go, look, get herd() { return herd; }, get camera() { return camera; } };
};
