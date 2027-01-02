// What a visitor has in the web game, and everything that may change it. This
// is the web's stand-in for the game's server: the page only ever asks.
// It stays in their own browser; nothing here touches the real game.
import * as R from "./rules.js";
const { D } = R;

const NAME = "welters-ledge-1", now = () => Date.now(), sec = () => Date.now() / 1000;
const fresh = () => ({
  v: 1, cash: 0, power: 0, lasso: 1, worn: 1, dummy: 1, room: 0, catches: 0, throws: 0, nextId: 1, seed: R.newSeed(), born: now(),
  pen: [], inv: [], found: {}, claimed: {}, tut: 1, trained: 0, rookie: D.machine.rookie.seconds, second: false, bonused: false, freeMiss: true,
  eggs: [], eggNext: null, gift: 0, pets: {}, out: [], crowns: {}, kingNext: null, bonusNext: null, bonus: null, mega: 1, last: now(),
  pick: null, seen: 1, streak: 0, pinata: 0, party: 1, rush: 0, chest: { day: 0, streak: 0 }, season: { xp: 0, got: [], hour: {}, day: {} }, titles: [], title: "",
  most: { pay: 0, name: "", odds: 0, oddsName: "" }, far: { studs: 0, said: 0 }, days: { step: 0, day: 0 }, mash: null, film: false, last1: "", zone: 0, earned: 0, set: { mute: false, calm: false, low: false }, used: {}, tips: {},
});
const load = () => { try { const got = JSON.parse(localStorage.getItem(NAME) || "null"); if (got && got.v === 1 && Array.isArray(got.pen)) return { ...fresh(), ...got, set: { ...fresh().set, ...got.set } }; } catch { /* a private window, or a broken save: start fresh */ } return fresh(); };
export const S = load();
const hear = new Map();
export const on = (kind, f) => { if (!hear.has(kind)) hear.set(kind, []); hear.get(kind).push(f); };
export const tell = (kind, data) => { (hear.get(kind) || []).forEach((f) => f(data)); };
export const write = () => { S.last = now(); try { localStorage.setItem(NAME, JSON.stringify(S)); } catch { /* full or private */ } };
let soon = 0;
export const save = () => { clearTimeout(soon); soon = setTimeout(write, 300); };
addEventListener("pagehide", write);
document.addEventListener("visibilitychange", () => { if (document.hidden) write(); });
export const wipe = () => { const keep = S.set; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, fresh(), { set: keep }); write(); };

// ------------------------------------------------------------------- facts
// What is on: { kind, from, to, goal, done }.
export const live = { event: null, weather: [] };
export const running = (kind) => (live.event?.kind === kind && sec() < live.event.to) || live.weather.some((w) => w.kind === kind && sec() < w.to);
export const learning = () => S.tut < D.tutorial.done;
export const step = () => D.tutorial.steps[S.tut - 1] || null;
export const best = () => Math.max(1, ...S.pen.concat(S.inv).filter((w) => !R.isSpecial(w.s)).map((w) => pay(w, 1)));
const as = (w) => ({ species: w.s, zone: w.z, look: w.l, size: w.k, mut: w.m, grow: w.g, fuse: w.f, plus: w.p, mash: w.h, days: w.d });
export const facts = as;
export const nameOf = (w) => (w.h ? R.mashName(w.h) : w.s.toUpperCase());
/** What it is drawn as: its species, or "body+head". */
export const drawn = (w) => w.h || w.s;
export const pay = (w, top) => R.payOf(as(w), R.isSpecial(w.s) ? top ?? best() : 0);
export const scaleOf = (w) => R.penScale(as(w));
export const shown = (w) => R.shownSize(as(w));
export const petBoost = () => R.petBoost(S.pets, S.out);
export const crownBoost = () => 1 + (R.kingCrowns(S.crowns) * D.king.percent) / 100;
export const perSecond = (all) => { const top = best(), sum = S.pen.reduce((t, w) => t + pay(w, top), 0) * petBoost() * crownBoost(); return all === "plain" ? sum : sum * (rushLeft() > 0 ? 2 : 1) * (doubled() > 0 ? 2 : 1) * (running("christmas") ? 2 : 1); };
// 2X DOLLARS: ten minutes every hour on the hour, or a SEASON tier's own five.
const RUSH = { every: 3600, seconds: 600 };
export const rushLeft = () => Math.max(0, S.rush - sec(), RUSH.seconds - (sec() % RUSH.every));
export const nextRush = () => RUSH.every - (sec() % RUSH.every);
/** A new hunter's ten minutes of 2X, from their first catch. */
export const doubled = () => (S.catches > 0 ? S.rookie : 0);
export const room = () => R.penRoom(S.room);
export const full = () => S.pen.length >= room();
export const slots = () => S.inv.slice(-5).reverse();
export const trainRate = () => D.dummies[S.dummy - 1].perSecond * (S.rookie > 0 ? D.machine.rookie.mult : 1) * (running("train") ? 5 : 1);
export const welter = (id) => S.pen.find((w) => w.id === id) || S.inv.find((w) => w.id === id);
export const rarity = (w) => (R.isDragon(w.s) ? "DRAGON" : R.isDay(w.s) ? D.day.rarity : D.zones[w.z - 1].rarities[R.pickOf(w.z, w.s) - 1]);
const spare = (w) => !R.isSpecial(w.s);
export const mashing = (w) => !!S.mash && (S.mash.body === w.id || S.mash.head === w.id);

// ------------------------------------------------------------------- money
export const earn = (amount, why) => { const a = Math.max(0, Math.floor(amount)); S.cash += a; S.earned += a; tell("money", { amount: a, why }); save(); return a; };
const spend = (amount) => { if (S.cash < amount) return false; S.cash -= amount; save(); return true; };

// ------------------------------------------------------------------ season
const turnOf = (board) => Math.floor((sec() - new Date().getTimezoneOffset() * 60) / (board === "hour" ? 3600 : 86400));
export const quests = (board) => { const turn = turnOf(board), have = S.season[board]; if (have.turn !== turn) S.season[board] = { turn, n: {} }; return R.S.list(board, turn).map(([id, want, xp, text]) => ({ id, want, xp, text, n: Math.min(S.season[board].n[id] || 0, want) })); };
export const tier = () => Math.min(R.S.tiers, Math.floor(S.season.xp / R.S.tierXp));
const gainXp = (xp) => { const before = tier(); S.season.xp = Math.min(S.season.xp + xp, R.S.tiers * R.S.tierXp); if (tier() > before && !learning()) tell("tier", tier()); };
export const note = (id, n = 1) => { for (const [board] of R.S.boards) for (const q of quests(board)) if (q.id === id && q.n < q.want) { const have = S.season[board].n; have[id] = (have[id] || 0) + n; if (have[id] >= q.want) { gainXp(q.xp); if (!learning()) tell("quest", q); } } };
export const claimTier = (n) => {
  if (S.season.got.includes(n) || tier() < n) return null;
  S.season.got.push(n);
  const kind = R.S.kind(n);
  let got;
  if (kind === "title") { S.titles.push(R.S.titles[n]); S.title = R.S.titles[n]; got = { title: R.S.titles[n] }; }
  else if (kind === "rush") { S.rush = Math.max(S.rush, sec()) + R.S.rushSeconds; got = { rush: true }; }
  else got = { dollars: earn(R.S.free(n, perSecond("plain"), S.cash), "season") };
  save();
  return got;
};

// -------------------------------------------------------------------- pen
const grownOn = (w) => { delete w.g; w.k = w.to || 1; delete w.to; delete w.b; delete w.pc; delete w.j; };
export const mark = (w, tellIt) => {
  // The INDEX: this Welter in this coat, and with each mutation.
  if (R.isSpecial(w.s)) return false;
  const look = R.lookOf(w.l).index, key = `${w.s}:${look}`, fresh1 = !S.found[key];
  S.found[key] = 1;
  for (const m of R.mutList(w.m)) S.found[`${w.s}:mut:${m.id}`] = 1;
  return fresh1 && tellIt !== false;
};
const settle = (w) => { const at = now(); w.b = at; w.to = w.to || R.rollSize(Math.random()); w.pc = w.pc || 1 + (Math.random() * 2 - 1) * D.growJitter; return at; };
export const place = (id) => {
  const w = S.inv.find((x) => x.id === id);
  if (!w) return "GONE";
  if (full()) return D.words.penFull;
  if (R.isDragon(w.s) && S.pen.filter((x) => R.isDragon(x.s)).length >= D.dragon.pen) return "4 DRAGONS A PEN";
  S.inv.splice(S.inv.indexOf(w), 1);
  if (w.g && !w.b) { settle(w); w.g = 1; note("place"); }
  S.pen.push(w);
  tell("placed", w); walk(); save();
  return null;
};
export const pickUp = (id) => { const w = S.pen.find((x) => x.id === id); if (!w) return "GONE"; if (w.g) return D.words.stillGrowing; if (S.inv.length >= D.inventoryMax) return D.words.full; S.pen.splice(S.pen.indexOf(w), 1); S.inv.push(w); tell("moved", w); save(); return null; };
export const worst = () => S.pen.filter((w) => !w.g && !w.fav && spare(w) && !mashing(w)).sort((a, b) => pay(a) - pay(b))[0] || null;
// A Welter in hand worth more than the pen's worst, once the pen is full.
export const swapFor = (w) => { const low = full() && w ? worst() : null; return low && pay({ ...w, g: 0, k: w.g ? 1 : w.k }) > pay(low) ? low : null; };
export const swap = (id) => { const w = S.inv.find((x) => x.id === id), low = swapFor(w); if (!low) return D.words.penFull; S.pen.splice(S.pen.indexOf(low), 1); S.inv.unshift(low); return place(id); };
export const equipBest = () => {
  // (What is growing or a favourite stays.)
  const stay = S.pen.filter((w) => w.g || w.fav), rest = S.pen.concat(S.inv).filter((w) => !stay.includes(w)), top = best(), dragons = { n: stay.filter((w) => R.isDragon(w.s)).length };
  rest.sort((a, b) => pay({ ...b, g: 0, k: b.g ? 1 : b.k }, top) - pay({ ...a, g: 0, k: a.g ? 1 : a.k }, top));
  const go = [];
  for (const w of rest) { if (stay.length + go.length >= room()) break; if (R.isDragon(w.s) && ++dragons.n > D.dragon.pen) continue; go.push(w); }
  const moved = go.filter((w) => !S.pen.includes(w)).length;
  S.inv = S.inv.concat(S.pen).filter((w) => !stay.includes(w) && !go.includes(w));
  for (const w of go) if (w.g && !w.b) { settle(w); w.g = 1; note("place"); }
  S.pen = stay.concat(go);
  tell("moved"); walk(); save();
  return moved;
};
export const sell = (id) => { const at = S.inv.findIndex((x) => x.id === id); if (at < 0 || mashing(S.inv[at]) || R.isDay(S.inv[at].s)) return 0; const [w] = S.inv.splice(at, 1), got = Math.max(1, Math.floor(pay(w) * D.sellSeconds)); note("sell"); tell("moved"); return earn(got, "sell"); };
export const fave = (id) => { const w = welter(id), was = w?.fav; S.pen.concat(S.inv).forEach((x) => { delete x.fav; }); if (w && !was && spare(w)) w.fav = 1; save(); return !!w?.fav; };
export const favorite = () => S.pen.concat(S.inv).find((w) => w.fav) || null;
// What may go into the favourite: grown, no dragon, from its zone or before.
export const fusers = (f) => (f ? S.inv.concat(S.pen).filter((w) => w !== f && spare(w) && !w.fav && !mashing(w) && w.z <= f.z && !(w.g && S.pen.includes(w))) : []);
export const dear = (w) => S.pen.includes(w) || R.lookOf(w.l).rank >= 5 || !!w.m || !!w.p;
export const fusePlan = (f, list) => R.fusePlan({ ...as(f), fuse: f.f }, list.map(as));
export const fuse = (ids) => { const f = favorite(), list = fusers(f).filter((w) => ids.includes(w.id)).slice(0, D.fuse.count); if (!f || !list.length) return null; const plan = fusePlan(f, list); f.f = plan.fuse; f.p = plan.plus; S.pen = S.pen.filter((w) => !list.includes(w)); S.inv = S.inv.filter((w) => !list.includes(w)); tell("moved"); save(); return plan; };

// -------------------------------------------------------------------- buys
export const nextCost = (kind) => R.costOf(kind, kind === "lasso" ? S.lasso : kind === "dummy" ? S.dummy : S.room);
export const buy = (kind) => {
  const cost = nextCost(kind);
  if (cost == null || !spend(cost)) return false;
  if (kind === "lasso") { S.lasso++; S.worn = S.lasso; } else if (kind === "dummy") S.dummy++; else S.room++;
  tell("bought", { kind, cost }); walk(); save();
  return true;
};

// ------------------------------------------------------------------- catch
// The pieces of a throw's LUCK, all in one place.
export const luckNow = (boost = 1) => ({ each: running("lucky") || boost > 1 ? D.luckyBoost : 1, pets: petBoost(), mega: S.mega, pinata: S.party });
export const roll = (one, { shoes, studs, lasso, grade, each, pets, mega, pinata, king, mash }) => {
  const streak = R.streakLuck(S.streak + 1);
  S.streak++;
  const luck = Math.floor(R.throwLuck(lasso, studs, R.shoeTimes(shoes), each) * pets * mega * pinata * grade.luck * streak), rookie = S.catches < 3;
  const r = R.roll(R.newSeed(), luck, { rookie, first: S.catches === 0, second: S.catches === 1 }, R.speciesOdds(one.zone, one.species)), got = S.bonus;
  const lift = (rung) => { if (rung > r.rung) { r.rung = rung; r.look = R.lookAt(rung).id; r.value = D.looks[rung - 1].odds; r.oneIn = r.value * r.odds; } };
  if (got) lift(got.look);
  const prize = king ? R.kingPrize(king, R.bonusLuck(lasso, S.power, rookie)) : null;
  if (prize) lift(prize.rung);
  let mut = running("mutate") ? R.mutRoll(Math.random() * D.muts.reduce((t, m) => t + (m.oneIn ? 1 / m.oneIn : 0), 0)) : R.mutRoll(Math.random());
  if (got) mut = R.mutAdd(mut, got.mut);
  if (prize) mut = R.mutAdd(mut, "king");
  const w = { id: S.nextId++, s: one.species, z: one.zone, l: r.look, k: 1, g: 1, ...(mut ? { m: mut } : {}) };
  if (running("growth")) { w.to = 1.7; w.pc = 0.2; }
  if (mash) { const plus = R.mashCatch({ species: w.s, zone: w.z }, mash); w.h = plus.mash; w.f = plus.fuse; w.p = plus.plus; }
  const size = Math.max(got?.size || 0, prize?.size || 0);
  if (size > 1) w.to = Math.max(w.to || 0, size);
  const isNew = mark(w);
  S.catches++; S.mega = 1; S.party = 1; S.inv.push(w); if (S.inv.length > D.inventoryMax) S.inv.splice(Math.max(S.inv.findIndex((x) => spare(x) && !mashing(x)), 0), 1);
  const out = { w, roll: r, luck, isNew, grade, streak: S.streak, studs, lasso, shoes, bonus: got, more: [] };
  if (got) { S.bonus = null; S.bonusNext = R.bonusNext(S.catches); }
  if (king) out.crown = crown(one.zone, king);
  else if (S.kingNext === null && S.catches >= D.king.first) S.kingNext = S.catches;
  const worth = R.payOf({ ...as(w), grow: 0, size: 1 }), name = `${R.lookOf(w.l).name === "PLAIN" ? "" : R.lookOf(w.l).name + " "}${nameOf(w)}`, told = S.catches > 3;
  // Their rarest catch and their longest throw (the first three only set them).
  out.best = { odds: told && S.most.odds > 0 && r.oneIn > S.most.odds, studs: told && S.far.said > 0 && studs >= S.far.said * 1.1 };
  if (studs >= S.far.said * 1.1) S.far.said = studs;
  S.far.studs = Math.max(S.far.studs, studs);
  if (worth > S.most.pay) Object.assign(S.most, { pay: worth, name }); if (r.oneIn > S.most.odds) Object.assign(S.most, { odds: r.oneIn, oddsName: name });
  const rare = D.zones[one.zone - 1].rarities[R.pickOf(one.zone, one.species) - 1], order = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC", "SECRET"], at = Math.max(order.indexOf(rare), 0);
  note("catch"); gainXp(R.S.catchXp); if (at >= 1) note("uncommon"); if (at >= 2) note("rare"); if (R.lookOf(w.l).grade >= 2) note("coat");
  egg(); swingOne(); tell("caught", out); if (!learning()) dayStep(); goal("catch");
  if (S.tut === 1) { S.tut = 2; }
  save();
  return out;
};
export const missed = () => { S.streak = 0; save(); };
const egg = () => {
  const c = S.catches;
  if (S.eggNext === null) S.eggNext = D.egg.firstCatch;
  if (c < S.eggNext) return;
  if (S.eggs.filter((e) => e.k !== "sunrise").length >= D.egg.nest) { S.eggNext = c + 1; return; }
  const kind = c === D.egg.firstCatch ? "spotted" : R.rollEgg(Math.random());
  S.eggNext = c + D.egg.every.least + Math.floor(Math.random() * (D.egg.every.most - D.egg.every.least + 1));
  addEgg(kind);
};
export const addEgg = (kind, seconds) => { const e = { k: kind, at: now() + (seconds ?? R.eggOf(kind).seconds) * 1000, long: seconds ?? R.eggOf(kind).seconds, id: S.nextId++ }; S.eggs.push(e); tell("egg", e); save(); return e; };
export const hatch = (id) => {
  const at = S.eggs.findIndex((e) => e.id === id);
  if (at < 0 || S.eggs[at].at > now()) return null;
  const [e] = S.eggs.splice(at, 1), pet = R.rollPet(e.k, Math.random()), had = S.pets[pet] || 0;
  S.pets[pet] = had + 1;
  if (!S.out.includes(pet)) { if (S.out.length < D.egg.most) S.out.push(pet); else { const low = S.out.reduce((a, b) => (R.petShare(a, S.pets[a]) < R.petShare(b, S.pets[b]) ? a : b)); if (R.petShare(low, S.pets[low]) < R.petShare(pet, S.pets[pet])) S.out[S.out.indexOf(low)] = pet; } }
  tell("pets"); save();
  return { pet, level: R.petLevel(S.pets[pet]), isNew: !had, egg: e.k };
};
export const petOut = (id) => { if (S.out.includes(id)) S.out.splice(S.out.indexOf(id), 1); else { if (S.out.length >= D.egg.most) S.out.shift(); S.out.push(id); } tell("pets"); save(); };
// A SUNRISE EGG has its own place in the nest, one at a time.
export const sunrise = () => S.eggs.find((e) => e.k === "sunrise");

// ------------------------------------------------------------------- kings
export const kingNow = () => { if (learning() || S.kingNext === null || S.catches < S.kingNext) return null; const [zone, level] = R.kingZone(S.crowns, R.topZone(S.power)); return { zone, tier: level || D.king.tiers.length, again: !level, species: D.zones[zone - 1].species.at(-1) }; };
const crown = (zone, level) => { const had = S.crowns[zone] || 0, isNew = had < level; if (isNew) S.crowns[zone] = level; S.kingNext = S.catches + D.king.every; return { zone, tier: level, isNew }; };
export const kingLost = () => { S.kingNext = S.catches + D.king.again; save(); };

// ------------------------------------------------- bonus, pick, mega, pinata
export const bonusReady = () => { if (S.bonus) return false; if (S.bonusNext === null) S.bonusNext = D.bonus.first; return S.catches >= S.bonusNext; };
export const giveBonus = () => { S.bonusNext = Math.min(S.bonusNext ?? 1e9, S.catches); save(); };
export const bonusWon = (got) => { S.bonus = got; S.bonusNext = null; save(); };
export const openedZone = () => { const top = R.topZone(S.power); if (top <= S.seen) return null; const from = S.seen; S.seen = top; if (!learning() || top > 1) S.pick = { zone: top, seed: R.newSeed() }; tell("zone", { zone: top, from }); save(); return top; };
export const choose = (index) => {
  const p = S.pick;
  if (!p) return null;
  const card = R.pickCards(p.zone, p.seed, R.bonusLuck(S.lasso, S.power, false))[index], w = { id: S.nextId++, s: card.species, z: p.zone, l: card.look, k: 1, g: 1 };
  S.pick = null; S.inv.push(w); mark(w); tell("moved"); save();
  return w;
};
export const pinataNeed = 7;
export const pinataLeft = () => Math.max(0, pinataNeed - S.pinata);
const swingOne = () => { if (learning()) return; S.pinata++; if (S.pinata >= pinataNeed) { S.pinata = 0; tell("pinata"); } };
export const pinataPay = () => { S.party = D.pinata.luck; return earn(R.pinataDollars(perSecond("plain")), "pinata"); };

// ---------------------------------------------------- the one that gets away
export const mudPay = () => earn(Math.max(20, Math.floor(perSecond("plain") * 5)), "mud");

// ---------------------------------------------------------------- mash lab
const loose = (w) => S.inv.includes(w);
export const mashOpen = () => !!S.mash || (S.catches >= D.mash.lab && mashable().length >= 2);
const mayMash = (w) => spare(w) && !w.h && !mashing(w);
export const mashPlan = (body, head, out) => R.mashPlan(as(body), as(head), loose(body), loose(head), out);
/** Every Welter that can go with `first` (or with any), best payer first. */
export const mashable = (first) => {
  const all = S.pen.concat(S.inv).filter(mayMash), fits = (a, b) => a !== b && !mashPlan(a, b).why;
  return all.filter((w) => (first ? fits(first, w) : all.some((x) => fits(w, x)))).sort((a, b) => pay(b) - pay(a) || a.id - b.id);
};
export const mashLeft = () => (S.mash ? R.clamp((S.mash.at - now()) / 1000, 0, S.mash.seconds) : 0);
export const mashBegin = (body, head) => { if (S.mash) return D.mash.words.one; const plan = mashPlan(body, head); if (plan.why) return plan.why; S.mash = { body: body.id, head: head.id, id: plan.id, at: now() + plan.seconds * 1000, seconds: plan.seconds, told: 0 }; tell("mash", "begin"); write(); return null; };
export const mashCancel = () => { S.mash = null; tell("mash", "cancel"); write(); };
export const mashOut = () => {
  if (!S.mash || mashLeft() > 0) return null;
  const body = welter(S.mash.body), head = welter(S.mash.head), id = S.mash.id;
  S.mash = null;
  if (!body || !head) { tell("mash", "cancel"); write(); return null; }
  const a = as(body), b = as(head), plan = R.mashPlan(a, b, loose(body), loose(head), true);
  if (plan.why) return null;
  const keep = plan.keep === a ? body : head, food = keep === body ? head : body;
  keep.h = id; keep.f = plan.fuse; keep.p = plan.plus;
  if (food.fav) keep.fav = 1;
  S.pen = S.pen.filter((w) => w !== food); S.inv = S.inv.filter((w) => w !== food);
  tell("moved"); tell("mash", "out"); write();
  return { w: keep, name: plan.name };
};

// ------------------------------------------- the one that grows every day
/** What today brings: the baby, a step, or nothing. */
export const dayStep = (quiet) => {
  const d = S.days, rule = D.day, has = S.pen.concat(S.inv).find((w) => R.isDay(w.s));
  if (d.step === 0) {
    if (S.catches < rule.from || learning()) return null;
    const w = { id: S.nextId++, s: rule.species, z: 1, l: "plain", k: 1, d: 1 };
    (full() ? S.inv : S.pen).push(w); d.step = 1; d.day = today();
    tell("moved"); if (!quiet) tell("day", { w, step: 1 }); save();
    return w;
  }
  if (today() <= d.day || d.step >= rule.days || !has) return null;
  d.step++; d.day = today(); has.d = d.step;
  tell("moved"); if (!quiet) tell("day", { w: has, step: d.step }); save();
  return has;
};
/** "TOMORROW $4K • IN 9H 12M": tomorrow's chest. */
export const tomorrow = () => {
  const d = D.daily, next = chestReady() ? S.chest.streak + 1 : S.chest.streak, index = next % d.days, week = Math.floor(next / d.days);
  const prize = index === 6 ? "FREE WELTER" : R.dollars(Math.max(d.dollars[index] * d.growth ** Math.min(week, d.growthWeeks - 1), perSecond("plain") * 60 * d.penMinutes[index], S.cash * d.cashShare[index]));
  return `TOMORROW ${prize} • IN ${R.clock(chestWait())}`;
};

// --------------------------------------------------------------- free chest
const today = () => Math.floor((now() - new Date().getTimezoneOffset() * 60000) / 864e5);
export const chestReady = () => !learning() && S.chest.day < today();
export const chestWait = () => ((today() + 1) * 864e5 + new Date().getTimezoneOffset() * 60000 - now()) / 1000;
export const chest = () => {
  if (!chestReady()) return null;
  const d = D.daily, index = S.chest.streak % d.days, week = Math.floor(S.chest.streak / d.days), old = S.chest.day;
  S.chest = { day: today(), streak: old && today() - old > 2 ? 0 : S.chest.streak + 1 };
  if (index === 6) { const zone = D.zones[S.seen - 1], at = Math.max(0, zone.rarities.findIndex((r) => r === "RARE")), w = { id: S.nextId++, s: zone.species[at], z: S.seen, l: ["plain", "shiny", "mutant", "alpha", "legend", "prism"][Math.min(1 + Math.floor((S.seen - 1) / 2), 5)], k: d.sizes[Math.min(week, 2)] }; S.inv.push(w); mark(w); tell("moved"); save(); return { w, day: 7 }; }
  const dollars = Math.max(d.dollars[index] * d.growth ** Math.min(week, d.growthWeeks - 1), perSecond("plain") * 60 * d.penMinutes[index], S.cash * d.cashShare[index]);
  return { dollars: earn(dollars, "chest"), day: index + 1 };
};

// ------------------------------------------------------------------- index
export const claimable = () => { const out = []; for (const key of Object.keys(S.found)) { const [s, look, m] = key.split(":"); if (!m && !S.claimed[key]) { const z = D.zones.findIndex((x) => x.species.includes(s)) + 1; if (z) out.push({ key, species: s, look, zone: z, pay: R.indexReward(z, s, look) }); } } return out; };
export const claimIndex = (keys) => { let sum = 0; for (const c of claimable()) if (!keys || keys.includes(c.key)) { S.claimed[c.key] = 1; sum += c.pay; } return sum ? earn(sum, "index") : 0; };

// ------------------------------------------------------------------ events
export const goal = (count, n = 1) => { const e = live.event, g = e && D.events[e.kind]?.goal; if (!e || !e.need || g?.count !== count || e.done || sec() > e.to) return; e.have = Math.min(e.need, (e.have || 0) + n); if (e.have >= e.need) { e.done = true; if (e.kind === "lucky") e.to += 30; else giveBonus(); tell("goal", e); } };
export const strike = (id, mut) => { const w = S.pen.find((x) => x.id === id); if (!w || !spare(w) || R.mutHas(w.m, mut)) return false; w.m = R.mutAdd(w.m, mut); mark(w, false); tell("struck", { w, mut }); save(); return true; };
export const addDragon = (species) => { const w = { id: S.nextId++, s: species, z: 1, l: "plain", k: 1 }; S.inv.push(w); tell("moved"); note("catch"); goal("dragon"); save(); return w; };

// ---------------------------------------------------------------- tutorial
let told = false, toldAt = 0;
const stepDone = (name) => ({ catch: S.catches >= 1, place: S.pen.length > 0, grow: told, dummy: S.dummy >= 2, train: S.trained >= D.tutorial.train, pen: S.room >= 1, lasso: S.lasso >= 2 })[name];
export const walk = () => {
  while (S.tut < D.tutorial.done && stepDone(step())) {
    const was = step(); S.tut++; if (step() === "train") S.trained = 0;
    tell("step", { was, step: step() });
    if (S.tut >= D.tutorial.done) { S.gift = now() + D.egg.gift.after * 1000; S.kingNext = Math.max(S.catches, D.king.first); S.seen = R.topZone(S.power); tell("learned"); }
  }
  if (step() === "dummy" && !S.bonused) { S.bonused = true; earn(R.costOf("lasso", 1), "first"); tell("line", { text: R.fill(D.tutorial.words.bonus, R.dollars(R.costOf("lasso", 1))) }); }
  if (step() === "lasso" && !S.second && S.catches >= 2 && !S.inv.length && S.lasso < 2) { S.second = true; earn(R.costOf("lasso", 1), "first"); tell("line", { text: R.fill(D.tutorial.words.second, R.dollars(R.costOf("lasso", 1))) }); }
};
// The step card: { n, title, how, goal: the place to lead to, price }.
export const coach = () => {
  const name = step();
  if (!name) return null;
  const n = Math.min(S.tut, 7), order = { catch: 1, place: 2, grow: 2, dummy: 3, train: 4, pen: 5, lasso: 6 };
  const buyStep = (kind, title, how, goal, tag) => {
    const cost = nextCost(kind), rate = perSecond();
    if (S.cash >= cost) return { title, how, goal, price: R.dollars(cost), tag };
    if (S.inv.length) return { title: "RUN INTO YOUR PEN", how: "IT MAKES DOLLARS IN THERE", goal: "place", tag: "YOUR PEN", price: R.dollars(cost) };
    if (rate > 0 && (cost - S.cash) / rate < 12) return { title: "ALMOST ENOUGH DOLLARS", how: "YOUR WELTERS ARE EARNING IT", goal: null, price: R.dollars(cost) };
    return { title: "CATCH ANOTHER WELTER", how: "MORE WELTERS MAKE MORE DOLLARS", goal: "deck", tag: "THROW HERE", price: R.dollars(cost) };
  };
  const c = { catch: () => ({ title: "THROW YOUR LASSO", goal: "deck", tag: "THROW HERE", button: true }), place: () => (S.inv.length ? { title: "RUN INTO YOUR PEN", how: "IT MAKES DOLLARS IN THERE", goal: "place", tag: "YOUR PEN" } : { title: "CATCH A WELTER", goal: "deck", tag: "THROW HERE", button: true }), grow: () => ({ title: "WATCH IT GROW", how: "BIGGER WELTERS PAY MORE", goal: null }), dummy: () => buyStep("dummy", "BUY DUMMY 2", "STAND ON THE BLUE PAD", "dummyPad", "BUY HERE"), train: () => ({ title: `TRAIN FOR ${D.tutorial.train} SECONDS`, how: "STAND IN THE WHITE RING", goal: "ring", tag: "TRAIN HERE", count: [Math.floor(S.trained), D.tutorial.train] }), pen: () => buyStep("pen", "BUY PEN SPOTS", "STAND ON THE GREEN PAD", "penPad", "BUY HERE"), lasso: () => buyStep("lasso", "BUY A NEW LASSO", "GO TO THE LASSO SHOP", "shop", "LASSO SHOP") }[name]();
  return { n: order[name], name, ...c };
};

// -------------------------------------------------------------------- time
// `training`: 0, or how many times as hard the hunter pulls (1 to 2).
export const tick = (dt, training) => {
  const rate = perSecond();
  if (rate > 0) { const a = rate * dt; S.cash += a; S.earned += a; }
  if (S.catches > 0) S.rookie = Math.max(0, S.rookie - dt);
  if (training) {
    const p = trainRate() * training * dt; S.power += p; S.trained += dt; S.spun = (S.spun || 0) + dt;
    while (S.spun >= 1) { S.spun--; note("train"); goal("train"); }
    if (S.tut < D.tutorial.done) walk();
    openedZone();
  }
};
export const second = () => {
  const at = now();
  for (const w of S.pen) if (w.g && w.b) {
    const [rung, done] = R.growRung((at - w.b) / 1000, w.to, w.pc || 1);
    if (rung !== w.g || done) { const was = w.g; w.g = rung; if (done) { grownOn(w); tell("grown", w); } else if (rung !== was) tell("grew", w); save(); }
  }
  if (step() === "grow") { if (!toldAt) toldAt = at; if (at - toldAt > 5500) { told = true; walk(); } }
  else if (learning()) walk();
  if (S.gift && at > S.gift) { S.gift = 0; addEgg("spotted", D.egg.gift.seconds); }
  if (!learning()) dayStep();
  if (S.mash && !S.mash.told && mashLeft() <= 0) { S.mash.told = 1; tell("mash", "ready"); save(); }
  for (const e of S.eggs) if (!e.rung && e.at <= at) { e.rung = 1; tell("eggReady", e); }
};
// Coming back: pay for the time away (12 hours at most), growth, MEGA THROW.
export const back = () => {
  const away = Math.max(0, (now() - S.last) / 1000);
  if (S.catches === 0) return null;
  const rate = S.pen.reduce((t, w) => t + pay(w), 0) * petBoost() * crownBoost(), pays = Math.floor(rate * Math.min(away, D.awaySeconds)), mega = learning() ? 1 : R.megaTimes(away);
  if (mega > 1) S.mega = Math.max(S.mega, mega);
  // (What grew up while they were away jumps up one by one: main.js.)
  const grew = [];
  for (const w of S.pen) if (w.g && w.b) { const [rung, done] = R.growRung((now() - w.b) / 1000, w.to, w.pc || 1); w.g = rung; if (done) { grownOn(w); grew.push(w); } }
  const day = learning() ? null : dayStep(true);
  if (day && S.pen.includes(day) && S.days.step > 1) grew.push(day);
  S.last = now();
  return { away, pays: away > 60 && pays > 0 ? earn(pays, "away") : 0, mega: S.mega, grew: away > 60 ? grew : [], day };
};
