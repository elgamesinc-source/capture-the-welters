// What this visitor has done on this site. It stays in their own browser and
// has nothing to do with the real game or anybody's Roblox account.
import { coatOf } from "./coats.js";

const NAME = "welters-site-1";
const fresh = () => ({ dollars: 0, pen: [], zone: 0, at: 0, caught: {}, shoes: [], catches: 0, last: Date.now(), mute: false });
let data = fresh();
try { data = { ...data, ...JSON.parse(localStorage.getItem(NAME) || "{}") }; } catch { /* a private window: start fresh */ }
export const save = data;
const hear = new Set();
export const onSave = (f) => hear.add(f);
let soon = 0;
export const store = () => {
  hear.forEach((f) => f());
  clearTimeout(soon);
  soon = setTimeout(write, 250);
};
const write = () => { if (window.ZONES) save.last = Date.now(); try { localStorage.setItem(NAME, JSON.stringify(save)); } catch { /* full or private */ } };
addEventListener("pagehide", write);

// ------------------------------------------------------------------ money
const UNITS = [[1e18, "Qi"], [1e15, "Qa"], [1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]];
export const money = (n) => {
  if (n < 10000) return "$" + Math.floor(n).toLocaleString("en-US");
  for (const [size, word] of UNITS) if (n >= size) { const v = n / size; return "$" + (v >= 100 ? Math.floor(v) : (Math.floor(v * 10) / 10)).toString() + word; }
  return "$" + Math.floor(n);
};
export const worth = (text) => { const m = /\$([\d.,]+)([A-Za-z]*)/.exec(text); return m ? parseFloat(m[1].replace(/,/g, "")) * (UNITS.find((u) => u[1] === m[2])?.[0] || 1) : 0; };

// A mutation: its name, what it multiplies, its color, and how big it makes one.
export const MUTATIONS = [
  ["colossal", "Colossal", 5, "#ff4040", 2.5], ["glitched", "Glitched", 4.5, "#4ae828"], ["void", "Void", 4, "#b854ff"], ["storm", "Storm", 3.5, "#4096ff"],
  ["golden", "Golden", 3.5, "#ffce32"], ["inferno", "Inferno", 3, "#ff821e"], ["toxic", "Toxic", 2.5, "#b8ea2a"], ["frost", "Frost", 2.5, "#9be8ff"],
  ["shadow", "Shadow", 2, "#7d62c4"], ["twister", "Twister", 2, "#c9d3de"], ["king", "King", 2, "#ffb000"], ["huge", "Huge", 1.5, "#ff9d9d", 1.6],
].map(([id, name, mult, tone, size]) => ({ id, name, mult, tone, size: size || 1 }));
export const mutationOf = (id) => MUTATIONS.find((m) => m.id === id);
export const sizeOf = (muts) => Math.max(1, ...muts.map((id) => mutationOf(id)?.size || 1));

// Every Welter by name: { name, rarity, base, zone, at }.
export const WELTERS = new Map();
(window.ZONES || []).forEach((z, zone) => z.list.forEach(([name, rarity, pay], at) => WELTERS.set(name, { name, rarity, base: worth(pay), zone, at })));
export const payOf = (name, coat = "plain", muts = []) => (WELTERS.get(name)?.base || 0) * coatOf(coat).mult * (1 + muts.reduce((n, id) => n + (mutationOf(id)?.mult || 1) - 1, 0));
export const nice = (name) => name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
export const titleOf = (w) => [...(w.m || []).map((id) => mutationOf(id).name), w.c && w.c !== "plain" ? coatOf(w.c).name : "", nice(w.k)].filter(Boolean).join(" ");

// The pen: the best dozen caught here. -> what was let go to make room
export const ROOM = 12;
export const rate = () => save.pen.reduce((n, w) => n + payOf(w.k, w.c, w.m), 0);
export const keep = (w) => {
  save.pen.push(w);
  save.caught[w.k] = Math.max(save.caught[w.k] || 0, coatOf(w.c).rung + 1);
  save.catches++;
  let gone = null;
  if (save.pen.length > ROOM) {
    gone = save.pen.reduce((low, one) => (payOf(one.k, one.c, one.m) < payOf(low.k, low.c, low.m) ? one : low));
    save.pen.splice(save.pen.indexOf(gone), 1);
    save.dollars += payOf(gone.k, gone.c, gone.m) * 20;
  }
  store();
  return gone;
};
// Gives one Welter of the pen a mutation it has not got. -> it, or nothing
export const mutatePen = (id) => {
  const open = save.pen.filter((w) => !w.m.includes(id));
  if (!open.length) return null;
  const w = open[Math.floor(Math.random() * open.length)];
  w.m.push(id);
  store();
  return w;
};
// What the next zone costs here.
export const priceOf = (zone) => { const list = window.ZONES[zone - 1].list, mid = worth(list[Math.floor(list.length * 0.4)][2]); const p = mid * 260 * (1 + zone * 0.9), unit = 10 ** Math.max(0, Math.floor(Math.log10(p)) - 1); return Math.round(p / unit) * unit; };
// Away: it pays for up to twelve hours.
export const away = Math.min(12 * 3600, Math.max(0, (Date.now() - save.last) / 1000));
