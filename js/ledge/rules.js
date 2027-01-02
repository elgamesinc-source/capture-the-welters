// The game's rules for the web: a copy of src/shared/Modules/StampedeLedgeRules
// and its neighbours, held to the real ones by tools/check_rules.mjs. Nothing
// here draws, and nothing here knows about the page. Zones and rungs count
// from 1, like the game's.
import D from "./data.js";

export { D };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (a, b) => ((a % b) + b) % b;

export const hash = (...values) => {
  let h = 2166136261;
  for (const v of values) h = Math.imul(h ^ (mod(Math.floor(v || 0), 4294967296) | 0), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const newSeed = () => Math.floor(Math.random() * 2147483647);

// ------------------------------------------------------------------ words
const UNITS = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp"];
export const cash = (amount) => {
  const v = Math.max(Math.floor(amount || 0), 0);
  if (v < 10000) return v >= 1000 ? `${Math.floor(v / 1000)},${String(v % 1000).padStart(3, "0")}` : String(v);
  const step = clamp(Math.floor(Math.log10(v) / 3 + 1e-9), 1, UNITS.length), share = v / 10 ** (step * 3);
  const text = share >= 100 ? String(Math.floor(share + 1e-9)) : String(Math.floor(share * 10 + 1e-6) / 10);
  return text + UNITS[step - 1];
};
export const dollars = (v) => "$" + cash(v);
export const rate = (v) => (v > 0 && v < 10 && v % 1 !== 0 ? `+$${Math.max(v, 0.1).toFixed(1).replace(/\.0$/, "")}/s` : `+$${cash(v)}/s`);
export const clock = (seconds) => { const s = Math.max(Math.ceil(seconds || 0), 0); return s >= 3600 ? `${Math.floor(s / 3600)}H ${Math.floor((s % 3600) / 60)}M` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
export const fill = (text, ...bits) => { let i = 0; return text.replace(/%%|%[ds]/g, (m) => (m === "%%" ? "%" : bits[i++])); };

// ------------------------------------------------------------------ places
export const P = D.place, ZONES = D.zones.length;
export const laneLength = P.first + P.band * ZONES + P.tail;
export const band = (i) => { const t = P.first + P.band * (clamp(Math.floor(i), 1, ZONES) - 1); return [t, t + P.band]; };
export const tunnel = (i, n) => { const [a, b] = band(i), step = (b - a) / P.tunnels, at = clamp(n, 1, P.tunnels); return [a + step * (at - 1), a + step * at]; };
export const bandAt = (t) => { const i = Math.floor((t - P.first) / P.band) + 1; return t < P.first || i < 1 || i > ZONES ? null : i; };
const R = D.ranch;
// Pen `n` (1 to 5): a place `a` across and `d` in from its gate -> [t, lateral].
export const ranchAt = (n, a, d) => [R.first - d, (n - (R.count + 1) / 2) * R.pitch + a];
export const inPen = (n, t, l) => { const d = R.first - t, a = l - (n - (R.count + 1) / 2) * R.pitch; return [a, d]; };
export const onDeck = (t, l, spare = 0) => t <= 1 + spare && t >= -P.deck - 1 - spare && Math.abs(l) <= P.deckHalf + spare;

// ------------------------------------------------------------------- power
export const need = (i, pick = 1) => D.zones[clamp(i, 1, ZONES) - 1].need[clamp(pick, 1, 99) - 1] ?? D.zones[i - 1].need.at(-1);
const homes = new Map(D.zones.flatMap((z, n) => z.species.map((s) => [s, n + 1])));
/** The zone a species lives in, 1 to 22, or null. */
export const zoneOf = (species) => homes.get(species) || null;
export const pickOf = (i, species) => D.zones[i - 1].species.indexOf(species) + 1;
export const topZone = (power) => { let best = 1; for (let i = 2; i <= ZONES && power >= need(i); i++) best = i; return best; };
export const holds = (power, i, species) => power >= need(i, pickOf(i, species) || 1);
export const reach = (power) => band(topZone(power))[1] - 4;
export const nextZone = (power) => { const top = topZone(power); if (top >= ZONES) return null; const from = need(top), want = need(top + 1); return { index: top + 1, name: D.zones[top].name, want, share: clamp((power - from) / Math.max(want - from, 1), 0, 1) }; };

// -------------------------------------------------------------------- herd
const H = D.herd, span = 2 * (P.laneHalf + P.margin);
export const bandCount = (i, top) => (i > top + 1 || i < 1 || i > ZONES ? 0 : i === top + 1 ? H.tease : H.full);
const runOf = (seed, i, k) => [H.speed[0] + (H.speed[1] - H.speed[0]) * hash(seed, i, 0, 0, 4), mod((((k - 1) * H.step) % H.full + hash(seed, i, 0, 0, 5) + H.loose * (hash(seed, i, k, 0, 5) - 0.5)) / H.full, 1)];
export const lapOf = (seed, i, k, now) => { const [speed, phase] = runOf(seed, i, k); return Math.floor(phase + (speed * now) / span); };
export const member = (seed, i, k, lap = 0) => {
  const zone = D.zones[i - 1], gen = 0, pass = Math.max(0, Math.floor(lap)), count = zone.species.length, roll = hash(seed, i, k, gen, pass, 1);
  let pick = count, passed = 0;
  for (let at = 0; at < zone.weights.length; at++) { passed += zone.weights[at]; if (roll < passed) { pick = at + 1; break; } }
  const [t0, t1] = tunnel(i, ((k - 1) % P.tunnels) + 1), z = H.zig, wide = hash(seed, i, k, gen, pass, 6), long = 0.6 * wide + 0.4 * hash(seed, i, k, gen, pass, 7);
  const amp = z.amp[0] + (z.amp[1] - z.amp[0]) * wide, length = z.length[0] + (z.length[1] - z.length[0]) * long, rare = count > 1 ? (pick - 1) / (count - 1) : 0.5;
  const share = 0.6 * rare + 0.4 * hash(seed, i, k, gen, pass, 2), inset = H.edge + amp, [speed, phase] = runOf(seed, i, k);
  return { zone: i, k, lap: pass, species: zone.species[pick - 1], pick, t: t0 + inset + share * Math.max(t1 - t0 - 2 * inset, 0), speed, phase, amp, length, turn: hash(seed, i, k, gen, pass, 8) };
};
const sharp = H.zig.sharp, full = Math.asin(sharp);
// Where it is at `now` -> [t, lateral, its heading's t, its heading's lateral].
export const memberAt = (m, now) => {
  const along = mod(m.phase + (m.speed * now) / span, 1), lat = along * span - span / 2, wave = (2 * Math.PI) / Math.max(m.length, 1), x = wave * lat + 2 * Math.PI * m.turn, s = Math.sin(x);
  const slope = (sharp * Math.cos(x)) / (Math.sqrt(1 - sharp * sharp * s * s) * full), ft = m.amp * slope * wave, l = Math.hypot(ft, 1);
  return [m.t + (m.amp * Math.asin(sharp * s)) / full, lat, ft / l, 1 / l];
};

// ------------------------------------------------------------------- throw
export const studs = (t) => Math.max(1, Math.floor(t + 0.5));
export const flightSeconds = (s) => D.throw.seconds + D.throw.far * clamp(s / laneLength, 0, 1) ** D.throw.ease;
export const flightShare = (u) => 1 - (1 - clamp(u, 0, 1)) ** 1.6;
export const startLuck = (lasso) => D.lassos[clamp(lasso, 1, D.lassos.length) - 1].luck;
export const throwLuck = (lasso, s, times, each = 1) => (startLuck(lasso) + Math.floor(s) * D.throw.luckStud * Math.max(each, 1)) * Math.max(Math.floor(times), 1);
export const shoesOf = (lasso) => D.shoes[clamp(lasso, 1, D.shoes.length) - 1];
export const rollShoes = (seed, lasso) => shoesOf(lasso).map((least, n) => clamp(Math.floor(hash(seed, 41, n + 1) * (7 - least)) + least, 1, 6));
export const shoeTimes = (list) => list.reduce((a, b) => a * b, 1);
export const luckTier = (luck) => D.tiers.reduce((best, from, n) => (luck >= from ? n + 1 : best), 1);
export const ring = (i, pick, catches) => {
  const r = D.ring;
  if (catches < r.rookie.catches) return { period: r.rookie.period, window: r.rookie.window, tries: r.tries };
  const count = D.zones[i - 1].species.length, rare = (clamp(pick, 1, count) - 1) / (count - 1), far = ((i - 1) * 11) / Math.max(ZONES - 1, 11);
  return { period: Math.max(r.periodLeast, r.period - r.periodRare * rare - r.periodZone * far), window: Math.max(r.windowLeast, r.window - r.windowRare * rare - r.windowZone * far), tries: r.tries };
};
export const ringOff = (t, period) => (Math.max(t, 0) % period) - D.ring.peak * period;
export const barHeight = (off, period) => clamp(1 - Math.abs(off) / (D.ring.peak * period), 0, 1);
export const barAt = (t, period) => barHeight(ringOff(t, period), period);
export const ringHit = (t, period, window) => { const off = ringOff(t, period); return t >= 0 && off >= -window && off <= window + D.ring.late; };
export const tapGrade = (t, period, window) => { const off = ringOff(t, period), share = (off > 0 ? Math.max(off - D.tapLag, 0) : -off) / Math.max(window, 1e-3); return D.taps.find((g) => share <= g.share) || D.taps[2]; };
export const streakLuck = (count) => 1 + clamp((count - D.streak.from + 1) * D.streak.each, 0, D.streak.most);

// ------------------------------------------------------------------- coats
export const lookAt = (rung) => D.looks[clamp(Math.floor(rung), 1, D.looks.length) - 1];
export const rungOf = (id) => Math.max(D.looks.findIndex((l) => l.id === id) + 1, 1);
export const lookOf = (id) => lookAt(rungOf(id));
export const rungAt = (value) => D.looks.reduce((best, l, n) => (value >= l.odds ? n + 1 : best), 1);
export const speciesOdds = (i, species) => { const z = D.zones[i - 1], at = z.species.indexOf(species); if (at < 0) return 1; const from = z.rarities.indexOf(z.rarities[at]); let share = 0; for (let n = from; n < z.species.length; n++) share += z.weights[n]; return Math.max(Math.floor(1 / Math.max(share, 1e-6) + 0.5), 1); };
export const roll = (seed, luck, { rookie, first, second } = {}, odds = 1) => {
  const have = Math.max(luck, 1) * (rookie ? D.rookieLuck : 1), u = Math.max(hash(seed, 61), 1e-9);
  let value = (have * (1 - u)) / u;
  if (first) value = Math.max(value, D.firstOdds * (1.1 + u)); else if (second) value = Math.max(value, D.secondOdds * (1.1 + u));
  value = clamp(Math.floor(value + 0.5), 1, D.valueMost);
  const rung = rungAt(value);
  return { value, rung, look: lookAt(rung).id, odds, oneIn: value * odds, luck };
};
export const yankCount = (rung, tier) => { const past = Math.max(rung - rungOf("prism"), 0); return 2 + lookAt(rung).grade + (tier >= 4 ? 1 : 0) + (past >= 4 ? 2 : past >= 1 ? 1 : 0); };
// Yank `at` of `count` -> [1 IN how many, the coat's rung it shows].
export const yank = (value, odds, at, count) => { const last = rungAt(value); if (at >= count) return [value * odds, last]; const share = clamp(at / Math.max(count, 1), 0, 1), now = value ** share; return [Math.max(Math.floor(now * odds ** share + 0.5), 1), Math.min(rungAt(now), Math.max(last - 1, 1))]; };
export const yankTimes = (count, quick) => {
  const r = quick === "first" ? D.yankFirst : D.yank, many = Math.max(count, 2), out = [];
  let at = r.first;
  for (let n = 1; n <= many; n++) { out.push(at); at += r.slow + (r.quick - r.slow) * clamp((n - 1) / Math.max(many - 2, 1), 0, 1); if (n === many - 1) at += r.breath; }
  return out;
};
export const shoePlan = (count, quick) => {
  const r = quick === "first" ? D.dicePlan.first : quick ? D.dicePlan.quick : D.dicePlan.full, quicker = Math.min((D.dicePlan.steps - 1) / Math.max(count - 1, 1), 1), each = r.each * quicker, gap = r.gap * Math.max(quicker, 0.8);
  const starts = [], lands = [], hits = [];
  for (let n = 0; n < count; n++) { starts.push(r.first + n * each); lands.push(starts[n] + r.roll + (n === count - 1 ? r.last : 0)); }
  const gather = lands[count - 1] + r.hold;
  for (let n = 0; n < count; n++) hits.push(gather + r.into + n * gap);
  return { starts, lands, hits, gather, into: r.into, rest: r.rest, total: hits[count - 1] + r.rest };
};
export const haulSeconds = (s) => D.show.haul + D.show.haulFar * clamp(s / laneLength, 0, 1) ** 0.7;
export const showPlan = (s, luck, rung, quick, shoes) => {
  const yanks = yankCount(rung, luckTier(luck)), first = quick === "first", times = yankTimes(yanks, quick);
  const plan = { haul: haulSeconds(s) * (first ? D.showFirst.haul : 1), float: first ? D.showFirst.float : D.show.float, dice: shoePlan(shoes, quick).total, build: times[yanks - 1], yanks, land: D.show.land + D.show.landRung * (lookAt(rung).grade - 1), quick };
  plan.total = plan.haul + plan.float + plan.dice + plan.build + plan.land;
  return plan;
};

// --------------------------------------------------------------- mutations
export const MUT = new Map(D.muts.map((m) => [m.id, m]));
export const mutList = (mut) => { const has = new Set((mut || "").split("+")); return D.muts.filter((m) => has.has(m.id)); };
export const mutAdd = (mut, id) => mutList(`${mut || ""}+${id || ""}`).map((m) => m.id).join("+") || null;
export const mutHas = (mut, id) => mutList(mut).some((m) => m.id === id);
export const mutRoll = (u) => { let passed = 0; for (const m of D.muts) if (m.oneIn) { passed += 1 / m.oneIn; if (u < passed) return m.id; } return null; };
export const mutPay = (mut) => 1 + mutList(mut).reduce((t, m) => t + (m.pay - 1), 0);
export const mutScale = (mut) => Math.max(1, ...mutList(mut).map((m) => m.scale));

// ------------------------------------------------------------------- money
export const sizePay = (size) => { let pay = D.rungs[3].pay; for (const r of D.rungs) if (size >= r.scale - 1e-3) pay = r.pay; return Math.max(pay, D.rungs[3].pay); };
export const isDragon = (species) => !!D.dragon.kinds[species];
export const isDay = (species) => species === D.day.species;
/** One that no zone holds: never mashed, fused, or counted as a hunter's best. */
export const isSpecial = (species) => isDragon(species) || isDay(species);
export const dayStep = (w) => clamp(Math.floor(w.days || 1), 1, D.day.days);
// A Welter: { id, species, zone, look, size, mut, grow (its rung while it grows), fuse, plus }.
export const payOf = (w, best = 0) => {
  if (isDragon(w.species)) return D.dragon.kinds[w.species].pay * Math.max(best, 1);
  if (isDay(w.species)) return (D.day.percent[dayStep(w) - 1] / 100) * Math.max(best, 1) * mutPay(w.mut);
  const base = D.zones[w.zone - 1].pay[Math.max(pickOf(w.zone, w.species), 1) - 1];
  const size = w.grow ? D.rungs[w.grow - 1].pay : sizePay(w.size);
  return base * lookOf(w.look).mult * size * mutPay(w.mut) * (w.fuse || 1);
};
const dayScale = (w) => Math.min(D.day.scale[dayStep(w) - 1] * Math.sqrt(mutScale(w.mut)), D.day.most);
export const shownSize = (w) => (isDragon(w.species) ? D.dragon.scale : isDay(w.species) ? dayScale(w) : (w.grow ? D.rungs[w.grow - 1].scale : w.size) * mutScale(w.mut));
// How big it stands in a pen.
const bodyScale = (i, size) => { const base = D.body[i - 1] * clamp(size, 0.5, 2); return size >= D.giants.from ? Math.max(base, Math.min(size, D.giants.special)) : base; };
const scaleOf = (i, size, mut) => {
  const scale = bodyScale(i, size);
  if (mutHas(mut, "colossal")) { const grown = size / MUT.get("colossal").scale; return Math.min(Math.max(scale, scaleOf(i, grown * MUT.get("huge").scale) * (D.colossal.over + D.colossal.grown * grown)), D.colossal.most); }
  return Math.min(scale, D.giants.pen);
};
export const penScale = (w) => (isSpecial(w.species) ? shownSize(w) : scaleOf(w.zone, shownSize(w), w.mut));
export const penRoom = (level) => D.pen.start + D.pen.step * clamp(level, 0, D.pen.cost.length);
export const costOf = (kind, level) => (kind === "lasso" ? D.lassos[level]?.cost : kind === "dummy" ? D.dummies[level]?.cost : D.pen.cost[level]) ?? null;
export const sizeWord = (size) => (size >= 7.9 ? "MEGA" : size >= 3.9 ? "GIANT" : size >= 1.65 ? "HUGE" : size >= 1.25 ? "BIG" : size < 0.95 ? "SMALL" : null);
export const sellFor = (w, best) => Math.floor(payOf(w, best) * D.sellSeconds);

// -------------------------------------------------------------------- grow
export const rollSize = (u) => { let passed = 0; for (const s of D.sizes) { passed += s.odds; if (u < passed) return s.scale; } return D.sizes.at(-1).scale; };
export const lastRung = (size) => Math.max(D.rungs.reduce((best, r, n) => (size >= r.scale - 1e-3 ? n + 1 : best), 1), 4);
export const growRung = (seconds, size, pace = 1) => { const last = lastRung(size); let at = 1; for (let n = 2; n <= last; n++) if (seconds >= D.rungs[n - 1].after * pace) at = n; return [at, at >= last]; };

// ------------------------------------------------------------------- index
export const indexReward = (i, species, look) => D.zones[i - 1].pay[pickOf(i, species) - 1] * D.indexSeconds * (1 + D.indexStep * SIX.indexOf(look));
export const SIX = D.looks.filter((l) => l.index === l.id).map((l) => l.id);

// --------------------------------------------------------------- eggs, pets
export const eggOf = (id) => D.eggs.find((e) => e.id === id);
export const petOf = (id) => D.pets.find((p) => p.id === id);
export const rollEgg = (u) => { let passed = 0; for (const e of D.eggs) { passed += e.odds; if (u < passed) return e.id; } return D.eggs[0].id; };
export const rollPet = (kind, u) => { const inside = D.pets.filter((p) => p.egg === kind); let passed = 0; for (const p of inside) { passed += p.odds; if (u < passed) return p.id; } return inside[0]?.id || null; };
export const petLevel = (count) => clamp(Math.floor(count || 1), 1, D.egg.levels);
export const petShare = (id, count) => (petOf(id)?.share || 0) * (1 + D.egg.levelStep * (petLevel(count) - 1));
export const petBoost = (pets, out) => out.slice(0, D.egg.most).reduce((t, id) => t + petShare(id, pets[id]), 1);

// ------------------------------------------------------------------- kings
export const kingZone = (crowns, top) => { let best = top, lowest = Infinity; for (let z = top; z >= 1; z--) { const have = crowns[z] || 0; if (have < lowest) { best = z; lowest = have; } } return [best, lowest < D.king.tiers.length ? lowest + 1 : null]; };
export const kingCrowns = (crowns) => Object.values(crowns).reduce((a, b) => a + b, 0);
export const kingRing = (r, level, hits) => ({ ...r, period: Math.max(r.period * D.king.bar.tier ** (level - 1) * D.king.bar.hit ** hits, D.ring.periodLeast * 0.8) });
export const kingPrize = (level, luck) => { const row = D.king.tiers[level - 1], [, middle, high] = coatRungs(luck); return { rung: row.top ? high : middle, size: row.size }; };

// ------------------------------------------------------------- bonus throw
const B = D.bonus;
export const coatRungs = (luck) => { const have = Math.max(luck, 1), low = Math.max(rungAt(have), 2); let high = rungAt(have * B.reach); high = Math.max(Math.min(Math.max(high, low + 1), D.looks.length - B.topKept), low); return [low, Math.floor((low + high) / 2 + 0.5), high]; };
export const bonusLuck = (lasso, power, rookie) => { const rolls = []; for (let s = 1; s <= 9; s++) rolls.push(shoeTimes(rollShoes(s * 101, lasso))); rolls.sort((a, b) => a - b); return throwLuck(lasso, studs(reach(power)), rolls[4]) * (rookie ? D.rookieLuck : 1); };
const SIZES = [["BIG", 1.3], ["HUGE", 1.7], ["GIANT", 4]], MUTS = [["shadow", "frost"], ["inferno", "storm"], ["void"]], GRADES = [[1, 2, 1, 2, 3], [2, 1, 2, 1, 3], [1, 2, 1, 3, 2], [2, 1, 3, 2, 1]];
export const bonusCards = (seed, row, luck, first) => {
  const order = GRADES[Math.floor(hash(seed, row, 5) * 4) % 4];
  let [low, middle, high] = coatRungs(luck);
  if (first) { const m = rungAt(D.secondOdds); low = Math.max(low, m); middle = Math.max(middle, m + 1); high = Math.max(high, m + 2); }
  return order.map((place, n) => {
    const grade = first && place === 1 ? 2 : place, index = n + 1;
    if (row === 1) { const rung = place === 3 ? high : place === 2 ? middle : low, look = lookAt(rung); return { row, index, id: look.id, word: look.name, grade, value: rung }; }
    if (row === 2) return { row, index, id: SIZES[grade - 1][0], word: SIZES[grade - 1][0], grade, value: SIZES[grade - 1][1] };
    const kinds = MUTS[grade - 1], id = kinds[Math.floor(hash(seed, row, index, 9) * kinds.length) % kinds.length];
    return { row, index, id, word: MUT.get(id).word, grade, value: id };
  });
};
export const bonusAt = (seed, card, t, first) => { const row = B.rows[card.row - 1], wide = B.cards * B.gap, start = hash(seed, card.row, 31) * B.gap + (card.index - 1) * B.gap, pace = row.pace * (card.grade === 3 ? B.fast : 1) * (first ? B.firstPace : 1); return (mod(start + pace * t, wide) - wide / 2) * row.way; };
export const bonusNext = (catches) => catches + B.every.least + Math.floor(Math.random() * (B.every.most - B.every.least + 1));

// ------------------------------------------------------------- pick of four
const anyOf = (zone, u) => { let passed = 0; for (let n = 0; n < zone.weights.length; n++) { passed += zone.weights[n]; if (u < passed) return zone.species[n]; } return zone.species[0]; };
export const pickCards = (i, seed, luck) => {
  const zone = D.zones[i - 1], used = new Set(), out = [];
  for (let at = 1; at <= D.choose.count; at++) {
    const rarity = D.choose.shown[at - 1], list = rarity ? zone.species.filter((_, n) => zone.rarities[n] === rarity) : [];
    let species;
    for (let tries = 1; tries <= 12; tries++) { const u = hash(seed, i, at, tries, 7); species = list.length ? list[Math.min(Math.floor(u * list.length), list.length - 1)] : anyOf(zone, u); if (!used.has(species)) break; }
    used.add(species);
    out.push({ species, look: roll(seed + at * 7919, luck).look });
  }
  return out;
};

// ------------------------------------------------------- the smaller things
export const megaTimes = (away) => (away < D.mega.first ? 1 : Math.min(2 + Math.floor((away - D.mega.first) / ((D.mega.full - D.mega.first) / (D.mega.most - 2)) + 1e-9), D.mega.most));
export const round2 = (v) => { const scale = 10 ** Math.max(Math.floor(Math.log10(v)) - 1, 0); return Math.floor(v / scale + 0.5) * scale; };
export const pinataDollars = (perSecond) => round2(Math.max(perSecond * 60, D.pinata.floor));
export const teamNeed = (kind, hunters, seconds) => { const g = D.events[kind]?.goal; if (!g || !(g.flat || g.each)) return null; const minutes = clamp(seconds / 60, 0.5, 3); return Math.max(Math.ceil((g.flat || g.each * minutes) * hunters - 1e-6), kind === "dragons" ? 1 : 2); };
export const fuseOwn = (w) => payOf({ ...w, fuse: 0 });
export const fuseAdds = (w) => payOf(w.grow ? { ...w, grow: 0, size: 1 } : w) * D.fuse.share;
export const fusePlan = (favorite, list) => { const own = Math.max(fuseOwn(favorite), 1e-9), times = favorite.fuse || 1, after = Math.min(times + list.reduce((t, w) => t + fuseAdds(w), 0) / own, D.fuse.most), plus = Math.min((favorite.plus || 0) + list.reduce((t, w) => t + 1 + (w.plus || 0), 0), D.fuse.plusMost); return { pay: own * times, after: own * after, fuse: after, plus }; };

// ------------------------------------------------------------------ season
export const S = {
  tiers: 20, tierXp: 150, catchXp: 5, rush: [3, 8, 13, 17], rushSeconds: 300, titles: { 5: "WRANGLER", 10: "TRACKER", 20: "SEASON 1 VETERAN" },
  quests: {
    hour: [["catch", 5, 20, "CATCH 5 WELTERS"], ["train", 60, 20, "TRAIN FOR 1 MINUTE"], ["place", 2, 20, "PLACE 2 WELTERS"], ["sell", 3, 20, "SELL 3 WELTERS"], ["uncommon", 2, 20, "CATCH 2 UNCOMMON+"], ["coat", 1, 20, "CATCH 1 SHINY+"]],
    day: [["catch", 25, 60, "CATCH 25 WELTERS"], ["train", 300, 60, "TRAIN FOR 5 MINUTES"], ["rare", 3, 60, "CATCH 3 RARE+"], ["coat", 5, 60, "CATCH 5 SHINY+"], ["sell", 12, 60, "SELL 12 WELTERS"], ["place", 6, 60, "PLACE 6 WELTERS"]],
  },
  boards: [["hour", "HOURLY", 3600], ["day", "DAILY", 86400]],
  kind: (tier) => (S.titles[tier] ? "title" : S.rush.includes(tier) ? "rush" : "dollars"),
  free: (tier, perSecond, balance) => round2(Math.max(500 * tier, perSecond * 60 * (4 + tier / 2), balance * (0.15 + 0.035 * tier))),
  list: (board, turn) => { const all = S.quests[board], others = all.length - 1; return [all[0], all[1 + ((turn * 2) % others)], all[1 + ((turn * 2 + 1) % others)]]; },
};

// ---------------------------------------------------------- the black shape
const Y = D.mystery;
export const mysteryDue = (catches, last) => catches >= Y.from && !last && Math.random() < Y.chance;
const shared = (a, b) => (b ? shared(b, a % b) : a);
export const letters = (name, share) => {
  const places = [...name].map((c, n) => (/[a-z]/i.test(c) ? n : -1)).filter((n) => n >= 0), count = places.length, open = new Set();
  let step = 3;
  while (count > 1 && shared(count, step) !== 1) step++;
  for (let n = 0; n < Math.floor(clamp(share, 0, 1) * count + 1e-6); n++) open.add(places[(1 + n * step) % count]);
  return [...name].map((c, n) => (/[a-z]/i.test(c) && !open.has(n) ? "?" : c)).join("");
};
export const mysteryAt = (species, at, yanks) => letters(species.toUpperCase(), Y.most * clamp(at / Math.max(yanks - 1, 1), 0, 1));

// --------------------------------------------------------------- mash-ups
const M = D.mash;
const cut = (name) => { const at = M.cuts[name] || Math.ceil(name.length / 2); return [name.slice(0, at), name.slice(at)]; };
export const mashParts = (id) => (id ? id.split("+") : null);
export const mashName = (id) => {
  const [body, head] = id.split("+"), front = cut(head)[0];
  let back = cut(body)[1];
  if (front.at(-1) === back[0] && back.length > 3) back = back.slice(1);
  let name = front + back;
  if (name === head) name = front + body; else if (name === body) name = cut(head)[1] + cut(body)[1];
  return name.toUpperCase();
};
export const nameOf = (w) => (w.mash ? mashName(w.mash) : w.species.toUpperCase());
export const mashDue = (catches, last) => catches >= M.from && !last && Math.random() < M.chance;
/** What is added to a catch that has `other` mashed into it. */
export const mashCatch = (w, other) => {
  const own = payOf({ species: w.species, zone: w.zone, look: "plain", size: 1 }), more = payOf({ species: other, zone: w.zone, look: "plain", size: 1 });
  return { mash: `${w.species}+${other}`, fuse: 1 + (D.fuse.share * more) / Math.max(own, 1e-9), plus: 1 };
};
const mashHalf = (w) => M.minutes[clamp(w.zone, 1, M.minutes.length) - 1] * 30 * (1 + M.coatMore * (lookOf(w.look).rank - 1) + (w.mut ? M.mutMore : 0));
export const mashSeconds = (a, b) => { const whole = mashHalf(a) + mashHalf(b), step = whole >= 3600 ? 300 : 60; return clamp(Math.floor(whole / step + 0.5) * step, 60, M.longest); };
export const timeWords = (seconds) => { let m = Math.max(Math.ceil(seconds / 60 - 1e-6), 1); const h = Math.floor(m / 60); m -= h * 60; return h === 0 ? `${m} MIN` : m === 0 ? (h === 1 ? "1 HOUR" : `${h} HOURS`) : `${h}H ${m}M`; };
export const clockWords = (seconds) => { const left = Math.max(Math.ceil(seconds - 1e-6), 0), h = Math.floor(left / 3600), rest = left % 3600, two = (v) => String(v).padStart(2, "0"); return h > 0 ? `${h}:${two(Math.floor(rest / 60))}:${two(rest % 60)}` : `${Math.floor(rest / 60)}:${two(rest % 60)}`; };
/** The one that keeps its place and the one that goes in, or null and why. `loose`: it is still in hand, where a baby may go in. */
export const mashPair = (a, b, looseA, looseB, out) => {
  if (!a || !b || a.mash || b.mash) return [null, M.words.already];
  if (isSpecial(a.species) || isSpecial(b.species) || a.species === b.species) return [null, M.words.cant];
  let keep = a, food = b, loose = looseB;
  const own = fuseAdds(a), others = fuseAdds(b);
  if (others > own || (others === own && a.grow)) [keep, food, loose] = [b, a, looseA];
  if (out && keep.grow && !food.grow) [keep, food] = [food, keep];
  if (keep.grow || (!out && !loose && food.grow)) return [null, M.words.grow];
  return [keep, food];
};
export const mashPlan = (body, head, looseBody, looseHead, out) => {
  const [keep, food] = mashPair(body, head, looseBody, looseHead, out);
  if (!keep) return { why: food };
  const id = `${body.species}+${head.species}`;
  return { ...fusePlan(keep, [food]), id, name: mashName(id), keep, food, seconds: mashSeconds(body, head) };
};
