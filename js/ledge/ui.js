// Everything on the glass: the buttons, the step card, the menus and the words
// of a throw. It only shows what the save and the throw say, and asks.
import * as R from "./rules.js";
import * as G from "./state.js";
import { COAT, TONES } from "./throw.js";
import { play } from "../sound.js";
const { D, clock, clamp, fill } = R, W = D.words;
const $ = (q, from = document) => from.querySelector(q);
export const touch = matchMedia("(pointer: coarse)").matches;
const rgb = (c) => `rgb(${c})`;

// ------------------------------------------------------------------ pictures
const where = new Map();
window.ZONES.forEach((z, zi) => z.list.forEach(([name], i) => where.set(name.toLowerCase(), [zi + 1, i, z.rows])));
const drawn = new Map(); // what has no painted picture is photographed here
export const keepPic = (id, url) => { drawn.set(id, url); document.querySelectorAll(`[data-pic="${id}"]`).forEach((e) => { e.style.cssText = `background:center/contain no-repeat url(${url})`; }); };
export let wantPic = null; export const onPic = (f) => { wantPic = f; };
export const pic = (species, cls = "") => {
  const w = where.get(species);
  if (!w) { const url = drawn.get(species); if (!url) wantPic?.(species); return `<i class="pic ${cls}" data-pic="${species}"${url ? ` style="background:center/contain no-repeat url(${url})"` : ""}></i>`; }
  const [z, i, rows] = w, col = i % 6, row = Math.floor(i / 6);
  return `<i class="pic ${cls}" style="background:url(img/zones/${String(z).padStart(2, "0")}.webp) ${col * 20}% ${rows > 1 ? (row / (rows - 1)) * 100 : 0}%/600% ${rows * 100}%"></i>`;
};
const icon = (n) => `<img class="ic" src="img/ui/i_${n}.webp" alt="" draggable="false">`;
const METAL = ["#8f9bb0", "#dc8c4c", "#e4ecf6", "#ffc81e", "#86ecff", "url(#rain)"];
const shoe = (m, hot) => `<svg viewBox="0 0 64 68"><path d="M14 8C2 34 10 62 32 62S62 34 50 8" fill="none" stroke="#23130b" stroke-width="21" stroke-linecap="round"/><path d="M14 8C2 34 10 62 32 62S62 34 50 8" fill="none" stroke="${hot ? "#ff7a1f" : METAL[m - 1]}" stroke-width="14" stroke-linecap="round"/><g fill="#23130b"><circle cx="11" cy="22" r="2.4"/><circle cx="13" cy="38" r="2.4"/><circle cx="24" cy="52" r="2.4"/><circle cx="40" cy="52" r="2.4"/><circle cx="51" cy="38" r="2.4"/><circle cx="53" cy="22" r="2.4"/></g></svg>`;
const ropeRing = (level) => { const r = D.ropes[level - 1] || {}, c = r.stripes || [[222, 178, 104], [196, 146, 74]], n = 18, out = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1.08) / n) * 6.283; out.push(`<path d="M${50 + 34 * Math.cos(a)} ${50 + 26 * Math.sin(a)}A34 26 0 0 1 ${50 + 34 * Math.cos(b)} ${50 + 26 * Math.sin(b)}" stroke="${rgb(c[i % c.length])}"/>`); } const g = r.aura || c; return `<svg class="rope" viewBox="0 0 100 100" fill="none" stroke-width="11"><ellipse cx="50" cy="50" rx="34" ry="26" stroke="${rgb(g[0])}" stroke-width="20" opacity=".28"/><ellipse cx="50" cy="50" rx="34" ry="26" stroke="#1a1020" stroke-width="15"/>${out.join("")}</svg>`; };
export const eggPic = (kind, cls = "") => { const c = { spotted: ["#fff3da", "#8a5a34"], striped: ["#4fc3ff", "#1660c8"], golden: ["#ffd84a", "#d88a0a"], sunrise: ["#ff9d4a", "#ff4f78"], secret: ["#3a1f6e", "#c26bff"] }[kind], marks = kind === "striped" ? '<path d="M8 34q24 12 48 0M6 48q26 13 52 0M14 21q18 8 36 0" stroke-width="6"/>' : kind === "golden" ? '<path d="M32 22l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" stroke-width="3"/>' : kind === "sunrise" ? '<path d="M14 48a18 18 0 0 1 36 0M32 18v8M14 28l5 5M50 28l-5 5" stroke-width="5"/>' : kind === "secret" ? '<path d="M25 28q0-9 8-9t8 8q0 6-8 9v5M33 52v1" stroke-width="6"/>' : '<path d="M20 30v.1M40 24v.1M46 42v.1M28 48v.1M14 46v.1M33 36v.1" stroke-width="9"/>'; return `<svg class="egg ${cls}" viewBox="0 0 64 72"><path d="M32 4C48 4 60 28 60 44S48 69 32 69 4 60 4 44 16 4 32 4z" fill="${c[0]}" stroke="#23130b" stroke-width="5"/><g fill="none" stroke="${c[1]}" stroke-linecap="round">${marks}</g><path d="M18 18q5-7 11-8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/></svg>`; };
// A Welter's words: coat and name, then its mutations each in its own color.
export const nameOf = G.nameOf;
/** Its picture: a mash-up has one of its own. */
export const picOf = (w, cls) => pic(G.drawn(w), cls);
const coatWord = (w) => (w.l === "plain" ? "" : R.lookOf(w.l).name);
const mutLine = (w) => R.mutList(w.m).map((m) => `<b style="color:${rgb(m.color)}">${m.word}</b>`).join(" ");
const sizeOf = (w) => (R.isDay(w.s) ? `DAY ${w.d || 1} OF 7` : w.g ? `GROWING ${Math.round(G.shown(w) * 100)}%` : R.sizeWord(w.k) || "");
const payLine = (w) => R.rate(G.pay(w, undefined));
export const say = (key, ...bits) => fill(W[key] || key, ...bits);

// --------------------------------------------------------------------- shape
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="rain" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff4d4d"/><stop offset=".25" stop-color="#ffc02e"/><stop offset=".5" stop-color="#4ee04a"/><stop offset=".75" stop-color="#39b0ff"/><stop offset="1" stop-color="#c05bff"/></linearGradient></svg>`);
const root = $("#ui");
root.innerHTML = `
<div id="labels" aria-hidden="true"></div>
<div id="hud">
  <div class="side left"><button class="tile" data-do="open:bag">${icon("backpack")}<b>INVENTORY</b></button><button class="tile" data-do="open:index">${icon("book")}<b>INDEX</b><em id="dIndex"></em></button></div>
  <div class="side right"><button class="tile" data-do="open:events">${icon("clover")}<b>EVENTS</b></button><button class="tile" data-do="open:season">${icon("trophy")}<b>SEASON</b><em id="dSeason"></em></button><button class="tile paw" data-do="open:welters" aria-label="Your Welters">${icon("paw")}<em id="dMash"></em></button></div>
  <button id="cog" class="cog" data-do="open:settings" aria-label="Settings"><svg viewBox="0 0 24 24"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zm9 5.2v-2.8l-2.5-.5a7 7 0 0 0-.7-1.7l1.4-2.1-2-2-2.1 1.4a7 7 0 0 0-1.7-.7L13.4 2.5h-2.8l-.5 2.5a7 7 0 0 0-1.7.7L6.3 4.3l-2 2 1.4 2.1a7 7 0 0 0-.7 1.7l-2.5.5v2.8l2.5.5a7 7 0 0 0 .7 1.7l-1.4 2.1 2 2 2.1-1.4a7 7 0 0 0 1.7.7l.5 2.5h2.8l.5-2.5a7 7 0 0 0 1.7-.7l2.1 1.4 2-2-1.4-2.1a7 7 0 0 0 .7-1.7z"/></svg></button>
  <div class="stats"><div class="clocks"><button id="event" class="clock" data-do="open:events"></button><button id="rush" class="clock" data-do="open:events"></button></div><div class="stat power"><img src="img/ui/i_bolt.webp" alt="Power"><b id="power">0</b><small id="train"></small><span id="pill" hidden><u></u><i></i></span></div><div class="stat money"><img src="img/ui/i_coin.webp" alt=""><b id="cash">$0</b><small id="rate"></small></div></div>
  <div id="slots"></div>
  <div class="acts"><button id="jump" class="round small" data-do="jump">JUMP</button><button id="act" class="round" data-do="act"><span>THROW</span><small></small><kbd>E</kbd></button></div>
</div>
<div id="coach" hidden></div>
<div id="tags" aria-hidden="true"></div>
<div id="line" role="status"></div>
<div id="team" hidden></div>
<div id="stick" hidden><i></i></div>
<div id="show">
  <button id="back" class="btn3 red" data-do="back">BACK</button>
  <div id="top"><h2></h2><p></p></div>
  <div id="aimbar"><i></i></div>
  <div id="aimword">${W.aim}</div>
  <div id="tapone"><i></i>${touch ? W.catchTouch : W.catchClick}</div>
  <div id="tag"><b></b><small></small></div>
  <div id="luck"><div id="flybar"><i></i><u></u><b></b></div><h2></h2></div>
  <div id="add" class="plaque"></div>
  <div id="meter"><div class="tries"></div><div class="bar"><span class="dont"></span><u></u></div></div>
  <div id="word"></div>
  <div id="shoes"></div>
  <div id="prize"><div class="up"></div><div class="next"></div><button class="btn3 green photo" data-do="photo">PHOTO</button><div class="tapon">${touch ? W.on : W.onClick}</div><button class="btn3 green again" data-do="again">${W.again2}</button></div>
  <button id="skip" class="btn3 green" data-do="skip">SKIP</button>
  <div id="says"></div>
  <div id="hint"></div>
</div>
<div id="bonus" hidden></div>
<div id="pop" hidden></div>
<div id="dock" hidden></div>
<div id="menu" hidden></div>`;
const el = Object.fromEntries(["hud", "coach", "tags", "line", "team", "stick", "show", "back", "top", "tag", "flybar", "luck", "add", "aimbar", "aimword", "tapone", "meter", "word", "shoes", "prize", "skip", "says", "hint", "rush", "pill", "dMash", "bonus", "pop", "dock", "menu", "slots", "act", "jump", "cash", "rate", "power", "train", "event", "labels", "dIndex", "dSeason"].map((id) => [id, document.getElementById(id)]));
const put = (e, html) => { if (e.code !== html) { e.code = html; e.innerHTML = html; } };
const text = (e, t) => { if (e.code !== t) { e.code = t; e.textContent = t; } };
const bounce = (e) => { e.classList.remove("in"); void e.offsetWidth; e.classList.add("in"); };

// ------------------------------------------------------------------- presses
const does = new Map();
export const when = (name, f) => does.set(name, f);
let guard = 0;
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (!b || b.getAttribute("aria-disabled") === "true") { if (e.target === el.menu) close(); return; }
  // (A card that has just come up does not take the tap that was meant for what was under it.)
  if (performance.now() < guard && b.closest("#menu,#pop")) return;
  const [name, ...bits] = b.dataset.do.split(":");
  if (name !== "act" && name !== "jump") play("tap");
  does.get(name)?.(...bits, b);
});
root.addEventListener("contextmenu", (e) => e.preventDefault());

// --------------------------------------------------------------------- lines
const queue = []; let lineTill = 0;
// One thing said at a time. `kind`: good, bad or nothing.
export const line = (t, kind = "") => { if (queue.some((q) => q.t === t) || (el.line.code === t && performance.now() < lineTill)) return; if (queue.length > 3) queue.shift(); queue.push({ t, kind }); };
const stepLine = (now, busy) => {
  if (now > lineTill && el.line.classList.contains("in")) { el.line.className = ""; lineTill = now + 220; return; }
  // (A no to a press in a menu is said at once, over it.)
  const at = busy ? (mode === "base" ? queue.findIndex((q) => q.kind === "bad") : -1) : 0;
  if (now > lineTill && at >= 0 && queue[at]) { const [q] = queue.splice(at, 1); el.line.code = q.t; el.line.textContent = q.t; el.line.className = q.kind; bounce(el.line); lineTill = now + 1700 + q.t.length * 28; }
};

// ----------------------------------------------------------------------- HUD
export let mode = "base";
const setMode = (m) => { mode = m; document.body.dataset.mode = m; };
setMode("load");
let cashAt = 0, bump = 0;
export const hud = (f) => {
  const now = performance.now(), S = G.S, learn = G.learning();
  stepLine(now, mode !== "base" || f.quiet);
  if (mode !== "base") return;
  document.body.classList.toggle("bare", learn);
  const c = Math.floor(S.cash); text(el.cash, R.dollars(c)); const rate = G.perSecond(); text(el.rate, rate > 0 ? R.rate(rate) : "");
  if (c > cashAt * 1.02 + 20 && now > bump) { bump = now + 300; el.cash.parentNode.classList.remove("hit"); void el.cash.offsetWidth; el.cash.parentNode.classList.add("hit"); }
  cashAt = c;
  text(el.power, R.cash(Math.floor(S.power))); text(el.train, f.training ? `+${R.cash(Math.round(G.trainRate() * f.training))}/s` : "");
  // The pill beside POWER: a new hunter's ten minutes of 2X.
  const two = G.doubled(); el.pill.hidden = !two; if (two) { text(el.pill.lastElementChild, `2X $ AND POWER ${clock(two)}`); el.pill.firstElementChild.style.width = `${(two / D.machine.rookie.seconds) * 100}%`; el.pill.classList.toggle("last", two < 15); }
  // Slots: the newest five, the chosen one lit.
  const list = G.slots();
  put(el.slots, list.length ? [0, 1, 2, 3, 4].map((i) => { const w = list[i]; return w ? `<button class="slot${w.id === f.held ? " on" : ""}" data-do="slot:${w.id}" aria-label="${nameOf(w)}" style="--c:${COAT[w.l]}">${picOf(w)}<em>${i + 1}</em><b>${payLine(w)}</b></button>` : '<i class="slot"></i>'; }).join("") : "");
  const a = f.action || {}; text(el.act.firstElementChild, a.text || "THROW"); text(el.act.children[1], a.sub || ""); el.act.dataset.kind = a.kind || "throw"; el.act.disabled = !!a.off;
  const tile = (box, on, icon1, name, time) => { put(box, `<img src="img/ui/i_${icon1}.webp" alt=""><small>${name}</small><b>${time}</b>`); box.classList.toggle("on", !!on); };
  const e = f.event; el.event.hidden = el.rush.hidden = !e; if (e) { const r = G.rushLeft(); tile(el.event, e.on, "clover", e.on ? e.name : "NEXT", e.time); tile(el.rush, r > 0, "coin", r > 0 ? "2X $" : "NEXT", clock(r > 0 ? r : G.nextRush())); }
  const mash = G.S.mash && G.mashLeft() <= 0; text(el.dMash, mash ? "!" : "");
  text(el.dIndex, String(G.claimable().length || "")); const s = S.season; let n = 0; for (let t = 1; t <= G.tier(); t++) if (!s.got.includes(t)) n++; text(el.dSeason, String(n || ""));
};

// The tutorial's card, in the real one's words.
export const coach = (c, near) => {
  el.act.classList.toggle("point", !!(c?.button && near && mode === "base"));
  if (!c) { el.coach.hidden = true; el.coach.code = ""; return; }
  el.coach.hidden = mode !== "base";
  const button = c.button && near ? (touch ? "TAP THE GREEN BUTTON" : "PRESS E OR CLICK THROW") : c.how || W.goDeck;
  const html = `<div class="face"></div><div class="body"><span class="step">STEP ${c.n} OF 6</span><h3>${c.title}</h3><p>${button}${c.price ? ` <b class="price">${c.price}</b>` : ""}</p><div class="dots">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i < c.n ? "done" : i === c.n ? "now" : ""}"></i>`).join("")}</div>${c.count ? `<div class="count"><u style="width:${(c.count[0] / c.count[1]) * 100}%"></u></div>` : ""}</div>`;
  if (el.coach.code !== html) { const step = el.coach.dataset.n !== String(c.n); el.coach.code = html; el.coach.innerHTML = html; el.coach.dataset.n = c.n; if (step) bounce(el.coach); }
};
// Words that stand on a place: [{ x, y, text, sub }].
export const tags = (list) => { put(el.tags, list.map((t) => `<div class="place" data-k="${t.key}"><b>${t.text}</b>${t.sub ? `<small>${t.sub}</small>` : ""}</div>`).join("")); list.forEach((t, i) => { el.tags.children[i].style.transform = `translate(${Math.round(t.x)}px,${Math.round(t.y)}px) translate(-50%,-100%)`; }); };
// Names over the Welters in the pen.
const labelOf = new Map();
export const labels = (list) => {
  const seen = new Set();
  for (const { w, x, y, k } of list) {
    seen.add(w.id);
    let d = labelOf.get(w.id);
    if (!d) { d = document.createElement("div"); d.className = "who"; el.labels.append(d); labelOf.set(w.id, d); }
    const size = sizeOf(w), html = `<b style="color:${COAT[w.l]}">${coatWord(w) ? coatWord(w) + " " : ""}${nameOf(w)}</b><span>${payLine(w)}</span>${w.g ? `<i><u style="width:${clamp((w.g / D.rungs.length) * 100, 6, 100)}%"></u></i>` : size ? `<small>${size}</small>` : ""}${w.m ? `<small>${mutLine(w)}</small>` : ""}`;
    put(d, html); d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`;
  }
  for (const [id, d] of labelOf) if (!seen.has(id)) { d.remove(); labelOf.delete(id); }
};
// Dollars, POWER and words that jump off a place.
export const float = (p, t, cls = "") => { if (!p) return; const d = document.createElement("div"); d.className = `fly ${cls}`; d.textContent = t; d.style.left = `${p[0]}px`; d.style.top = `${p[1]}px`; el.tags.after(d); setTimeout(() => d.remove(), 1100); };

// ------------------------------------------------------------- a throw's words
let zoneSaid = 0, zoneTill = 0, hintTill = 0, luckSaid = 0;
const head = (a, b = "") => { text(el.top.firstElementChild, a); text(el.top.lastElementChild, b); el.top.classList.toggle("on", !!(a || b)); el.top.classList.toggle("line", !a && !!b); };
const show1 = (e, on) => e.classList.toggle("on", !!on);
const CROWN = '<svg viewBox="0 0 64 52"><path d="M6 46V14l14 12L32 6l12 20 14-12v32z" fill="#ffc81e" stroke="#23130b" stroke-width="5" stroke-linejoin="round"/><g fill="#ff4b3e" stroke="#23130b" stroke-width="2"><circle cx="32" cy="36" r="4"/><circle cx="17" cy="38" r="3"/><circle cx="47" cy="38" r="3"/></g></svg>';
export const throwUI = {
  view(m, o = {}) {
    setMode(m);
    const aim = m === "aim"; show1(el.aimbar, aim && o.top > 0); show1(el.aimword, aim); show1(el.tapone, aim);
    if (aim) { zoneSaid = 0; if (o.king) head("", fill(D.king.words.aim, D.zones[o.king.zone - 1].name)); else if (o.mystery) head("", D.mystery.words.aim); else head("", o.first ? W.tapOne : ""); }
    else if (m === "wind") head("");
    else if (m === "ring") head("", o.king ? fill(D.king.words.ring, o.king.need) : o.first ? "HIT THE GREEN!" : "");
    else head("");
    text(el.says, m === "wind" ? (touch ? W.pump : W.pumpClick) : ""); show1(el.says, m === "wind");
    if (m !== "ring") this.meter(null);
    if (!aim) this.tag(null);
    if (!["fly", "ring", "show"].includes(m)) this.luck(null);
    if (!["fly"].includes(m)) this.fly(null);
    if (m === "base") { this.prize(null); this.add(null); this.skip(false); }
  },
  /** Big words at the top, for a film. */
  top(t) { head(t || ""); if (t) bounce(el.top); },
  hint(t, seconds = 1.5) { text(el.hint, t); bounce(el.hint); hintTill = performance.now() + seconds * 1000; },
  says(t, cls = "") { text(el.says, t || ""); el.says.className = `${t ? "on" : ""} ${cls}`; if (t) bounce(el.says); },
  skip(on) { show1(el.skip, on); },
  tag(t) { show1(el.tag, t); if (!t) return; text(el.tag.firstElementChild, t.text); text(el.tag.lastElementChild, t.sub || ""); el.tag.style.setProperty("--c", t.tone || "#fff"); el.tag.style.transform = `translate(${clamp(t.x, 90, innerWidth - 90)}px,${Math.max(t.y, 120)}px) translate(-50%,-100%)`; },
  aim({ zone, share }) { const now = performance.now(); el.aimbar.firstElementChild.style.bottom = `${clamp(share, 0, 1) * 100}%`; if (zone !== zoneSaid) { const first = !zoneSaid; zoneSaid = zone; if (!first) { zoneTill = now + 1300; head(D.zones[zone - 1].name); } } else if (now > zoneTill && zoneTill) { zoneTill = 0; head(""); } },
  pumped() { el.says.classList.remove("in"); void el.says.offsetWidth; el.says.classList.add("in"); },
  // The bar over a rope in the air: how far it is of how far it can go.
  fly(f) { show1(el.flybar, f); if (!f) return; text(el.flybar.lastElementChild, `${f.studs} STUDS`); el.flybar.children[1].style.left = `${clamp(f.share, 0, 1) * 100}%`; },
  // The big number. `big`: a horseshoe has just gone in, and it jumps out.
  luck(n, big) { show1(el.luck, n !== null); if (n === null) { luckSaid = 0; el.luck.classList.remove("huge", "up"); return; } const h = el.luck.lastElementChild, v = Math.floor(n); text(h, `${v < 100000 ? v.toLocaleString("en-US") : R.cash(v)} ${W.luck}`); el.luck.classList.toggle("huge", !!big); if (v > luckSaid * 1.04 + 1) { h.classList.remove("hit"); void h.offsetWidth; h.classList.add("hit"); } luckSaid = v; },
  // A plaque under it. `go`: flying into the number, 0 to 1.
  add(words, tone = "", go = 0, fresh) { show1(el.add, words); if (!words) { el.add.style.transform = ""; return; } text(el.add, words); el.add.dataset.tone = tone; el.add.style.setProperty("--c", tone.startsWith("#") ? tone : ""); const u = go * go; el.add.style.transform = go > 0 ? `translate(-50%,${-3.4 * u}em) scale(${1 - 0.65 * u})` : ""; el.add.style.opacity = go > 0 ? 1 - u * 0.7 : ""; if (fresh) bounce(el.add); },
  meter(m) {
    el.meter.classList.toggle("on", !!m);
    if (!m) { el.word.className = ""; return; }
    const g = (share) => (1 - R.barHeight(Math.min(share, 1) * m.window, m.period)) * 100, gold = g(D.taps[0].share), great = g(D.taps[1].share), good = g(1);
    $(".bar", el.meter).style.background = `linear-gradient(#ffdc4a 0 ${gold}%,#8dff4d ${gold}% ${great}%,#2fce3d ${great}% ${good}%,#ffb02e ${good}%,#ff5a36 ${(good + 100) / 2}%,#b3182c)`;
    const dont = $(".dont", el.meter); dont.style.top = `${good}%`; text(dont, touch ? W.dontTouch : W.dontClick);
    this.tries(m.tries, m.all); this.hits(m.hits, m.need);
  },
  hits(n, need) { if (need > 1) head("", `${fill(D.king.words.ring, need)} ${Array.from({ length: need }, (_, i) => (i < n ? "★" : "☆")).join("")}`); },
  tries(n, all) { put($(".tries", el.meter), Array.from({ length: all }, (_, i) => `<i class="${i < n ? "" : "gone"}"></i>`).join("")); },
  slide(h, hot, at) {
    const bar = $(".bar", el.meter), u = bar.lastElementChild; u.style.top = `${(1 - h) * 100}%`; el.meter.classList.toggle("hot", hot);
    if (!el.word.dataset.hold) { text(el.word, hot ? (touch ? W.nowTouch : W.nowClick) : W.wait); el.word.className = `on ${hot ? "hot" : ""}`; }
    if (at) { const wide = el.meter.offsetWidth; el.meter.style.left = `${clamp(at.x - at.wide - wide - 34, 14, innerWidth * 0.42)}px`; }
  },
  ringWord(t, kind = "") { if (!t) { delete el.word.dataset.hold; el.word.className = ""; return; } el.word.dataset.hold = 1; text(el.word, t); el.word.className = `on big ${kind}`; bounce(el.word); },
  // The horseshoes, one at a time: hot from the forge, its metal as it lands,
  // its number, and into the Welter.
  shoes(list, plan, t) {
    el.shoes.classList.toggle("on", !!list);
    if (!list) { el.shoes.key = null; el.shoes.innerHTML = ""; delete el.word.dataset.hold; return; }
    if (el.shoes.key !== list) { el.shoes.key = list; el.shoes.innerHTML = list.map((m) => `<span><b>X${m}</b><em>${shoe(m, true)}</em><em>${shoe(m)}</em></span>`).join(""); }
    const now1 = t < plan.gather ? plan.starts.filter((s) => t >= s).length - 1 : plan.hits.findIndex((h) => t < h - plan.into + 0.04);
    list.forEach((m, i) => { const s = el.shoes.children[i], on = t >= plan.starts[i], down = t >= plan.lands[i], gone = t >= plan.hits[i] - plan.into, c = `${on ? "on" : ""} ${down ? "down" : ""} ${gone ? "gone" : ""} ${i === now1 ? "now" : ""}`; if (s.className !== c) { s.className = c; if (down && !gone) play("pop", m + 1); } });
  },
  // The prize: what it is, how rare, what it pays, one after another.
  prize(g, o = {}) {
    show1(el.prize, g);
    if (!g) return;
    this.luck(null); this.add(null);
    const w = g.w, rare = G.rarity(w), look = R.lookOf(w.l), S = G.S, learn = G.learning(), bits = [], line = (html, cls = "", c = "") => bits.push(`<p class="plaque ${cls}"${c ? ` style="--c:${c}"` : ""}>${html}</p>`);
    line(`${coatWord(w) ? `<em>${look.name}</em> ` : ""}${nameOf(w)}!`, "name", o.tone);
    line(`<em style="--c:${TONES[rare]}">${rare}</em> • 1 IN ${R.cash(g.roll.oneIn)}${g.best?.odds ? ` • <em style="--c:#ffdc3a">${W.best}</em>` : ""}`);
    line(`<em style="--c:#8dff6a">${R.rate(R.payOf({ ...G.facts(w), grow: 0, size: 1 }))}</em>${g.isNew ? " • NEW!" : ""}`);
    if (w.m) line(mutLine(w), "muts");
    if (g.crown) line(g.crown.isNew ? `${fill(D.king.words.title, D.king.tiers[g.crown.tier - 1].word)} ${fill(D.king.words.pays, D.king.percent)}` : D.king.words.againLine, "gold", rgb(D.king.tiers[g.crown.tier - 1].color));
    $(".up", el.prize).innerHTML = bits.join("");
    // What is coming: the real counts, never anything else.
    const next = [], tile = (art, word, to, every) => { const n = to - S.catches; next.push(`<span>${art}<b>${word}</b><small>${n <= 0 ? "NEXT!" : `IN ${n}`}</small><i><u style="width:${clamp(100 - (n / every) * 100, 6, 100)}%"></u></i></span>`); };
    if (!learn || S.catches > 1) {
      tile(ropeRing(S.lasso), "BONUS", S.bonus ? S.catches : S.bonusNext ?? D.bonus.first, D.bonus.every.most);
      if (S.kingNext !== null && !learn) tile(CROWN, "KING", S.kingNext, D.king.every);
      tile(eggPic("spotted"), "EGG", S.eggNext ?? D.egg.firstCatch, D.egg.every.most);
    }
    $(".next", el.prize).innerHTML = next.join("");
    el.prize.classList.toggle("learn", learn);
    bounce(el.prize);
  },
  under() { const r = (el.prize.classList.contains("on") ? $(".up", el.prize) : el.add.classList.contains("on") ? el.add : el.luck).getBoundingClientRect(); return clamp(r.bottom || 0, innerHeight * 0.14, innerHeight * 0.46); },
};
export const stepHints = () => { if (hintTill && performance.now() > hintTill) { hintTill = 0; el.hint.classList.remove("in"); } };

// --------------------------------------------------------------------- cards
let open = null, args = null, tab = {}, sure = null;
export const isOpen = () => !!open || !el.pop.hidden;
export const close = () => { if (!open) return; open = null; el.menu.hidden = true; el.menu.innerHTML = ""; sure = null; };
const head2 = (title, sub = "") => `<header><h2>${title}</h2>${sub ? `<span>${sub}</span>` : ""}<button class="x" data-do="close" aria-label="Close"></button></header>`;
// Pictures for the events that have no painted one.
const K = 'stroke="#1a1020" stroke-width="3" stroke-linejoin="round"', box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${K}/>`;
const EV_ART = {
  train: box(74, 62, 12, 24, "#7a4a24") + box(48, 30, 64, 12, "#c98a4a") + box(60, 24, 40, 42, "#d9a05a") + box(66, 4, 28, 22, "#e6b878") + `<circle cx="80" cy="46" r="13" fill="#fff" ${K}/><circle cx="80" cy="46" r="6" fill="#ee2b2b"/><path d="M124 14l-14 22h10l-6 20 20-26h-11l7-16zM26 30L14 50h9l-5 17 17-23h-9l6-14z" fill="#ffe14a" ${K}/>`,
  christmas: box(73, 70, 14, 14, "#7a4a24") + box(44, 54, 72, 17, "#1c8a44") + box(54, 38, 52, 17, "#23a552") + box(64, 22, 32, 17, "#1c8a44") + `<path d="M80 3l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffd23c" ${K}/><g ${K}><circle cx="58" cy="63" r="5" fill="#ff4b3e"/><circle cx="82" cy="62" r="5" fill="#4aa8ff"/><circle cx="103" cy="63" r="5" fill="#ffd23c"/><circle cx="70" cy="46" r="5" fill="#ffd23c"/><circle cx="92" cy="47" r="5" fill="#ff4b3e"/></g><g fill="#fff"><circle cx="20" cy="20" r="4"/><circle cx="36" cy="50" r="3"/><circle cx="130" cy="16" r="4"/><circle cx="142" cy="48" r="3"/><circle cx="122" cy="74" r="3"/></g>`,
  acid: `<g fill="#b9ff3a" ${K}><path d="M80 6c12 20 20 30 20 42a20 20 0 0 1-40 0c0-12 8-22 20-42zM32 20c7 12 11 17 11 24a11 11 0 0 1-22 0c0-7 4-12 11-24zM130 26c7 12 11 17 11 24a11 11 0 0 1-22 0c0-7 4-12 11-24z"/></g>` + box(10, 76, 140, 8, "#6fae12"),
  twister: [[24, 8, 112, "#e8eef4"], [38, 23, 88, "#c6d0da"], [50, 38, 66, "#e8eef4"], [60, 53, 44, "#aab6c2"], [68, 68, 24, "#e8eef4"]].map(([x, y, w, c]) => box(x, y, w, 13, c)).join("") + box(12, 54, 14, 14, "#b4783c") + box(128, 42, 14, 14, "#5fb83a"),
  code: `<rect width="160" height="90" fill="#04140a"/><g fill="#39ff6a" font-family="monospace" font-weight="700" font-size="17">${Array.from({ length: 9 }, (_, x) => Array.from({ length: 5 }, (_, y) => `<text x="${6 + x * 17}" y="${17 + y * 17}" opacity="${(0.25 + (((x * 7 + y * 3) % 5) / 5) * 0.75).toFixed(2)}">${(x * 3 + y * 5) % 2}</text>`).join("")).join("")}</g>`,
};
const tabsOf = (name, list) => `<nav class="tabs" role="tablist">${list.map(([id, t, dot]) => `<button role="tab" aria-selected="${tab[name] === id}" data-do="tab:${name}:${id}">${t}${dot ? `<em>${dot}</em>` : ""}</button>`).join("")}</nav>`;
const btn = (t, doing, kind = "green", off) => `<button class="btn3 ${kind}" data-do="${doing}"${off ? ' aria-disabled="true"' : ""}>${t}</button>`;
const card = (w, buttons, more = "") => `<li class="card${w.fav ? " fav" : ""}" style="--c:${COAT[w.l]}">${picOf(w)}<h4>${coatWord(w) ? `<em>${coatWord(w)}</em> ` : ""}${nameOf(w)}</h4><p class="tone" style="--t:${TONES[G.rarity(w)]}">${G.rarity(w)}</p>${w.m ? `<p class="muts">${mutLine(w)}</p>` : ""}<p class="pay">${payLine(w)}${sizeOf(w) ? ` <small>${sizeOf(w)}</small>` : ""}${w.f > 1 ? ` <small>+${w.p} FUSED</small>` : ""}</p>${more}<div class="row">${buttons}</div></li>`;
const sellBtn = (w) => (G.mashing(w) ? btn(D.mash.words.locked, "", "grey", true) : R.isDay(w.s) ? btn("YOURS TO KEEP", "", "grey", true) : btn(sure === w.id ? W.sure : `${W.sell} ${R.dollars(Math.max(1, Math.floor(G.pay(w) * D.sellSeconds)))}`, `sell:${w.id}`, "red"));
const star = (w) => `<button class="star${w.fav ? " on" : ""}" data-do="fave:${w.id}" aria-label="Favorite" aria-pressed="${!!w.fav}"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.5l-5.9 3.3 1.3-6.7L2.5 9.5l6.6-.8z"/></svg></button>`;
export const isTouch = touch;
const nothing = (t, sub = "") => `<div class="none"><h3>${t}</h3><p>${sub}</p></div>`;
const PLAY = "https://www.roblox.com/games/110198467878210/Capture-the-Welters";

const MENUS = {
  welters() {
    const S = G.S, t = (tab.welters ||= "pen"), nav = tabsOf("welters", [["pen", `YOUR PEN ${S.pen.length}/${G.room()}`], ["inv", `INVENTORY ${S.inv.length}`], ["fuse", "FUSE"]]), order = (l) => [...l].sort((a, b) => (b.fav || 0) - (a.fav || 0) || G.pay(b) - G.pay(a));
    let body;
    if (t === "pen") body = S.pen.length ? `<ul class="grid">${order(S.pen).map((w) => card(w, (w.g ? btn(W.growing, "", "grey", true) : btn(W.pickUp, `pick:${w.id}`, "blue")) + (R.isSpecial(w.s) ? "" : star(w)))).join("")}</ul>` : nothing("YOUR PEN IS EMPTY", W.nothingYet);
    else if (t === "inv") body = S.inv.length ? `<ul class="grid">${order(S.inv).map((w) => { const low = G.swapFor(w); return card(w, (G.full() ? (low ? btn(W.swap, `swap:${w.id}`, "gold") : btn(W.penFull, "", "grey", true)) : btn(W.equip, `equip:${w.id}`)) + sellBtn(w) + (R.isSpecial(w.s) ? "" : star(w))); }).join("")}</ul>` : nothing("NOTHING TO PLACE", W.nothingYet);
    else {
      const f = G.favorite();
      if (!f) body = nothing("PICK A FAVORITE FIRST", "PRESS THE STAR ON THE WELTER YOU LOVE MOST");
      else { const list = G.fusers(f).sort((a, b) => G.pay(a) - G.pay(b)), on = (args.fuse ||= new Set(list.filter((w) => !G.dear(w)).map((w) => w.id))), have = list.filter((w) => on.has(w.id)), plan = G.fusePlan(f, have); body = `<div class="fuse"><ul class="grid one">${card(f, star(f))}</ul><div class="plan"><p>IT KEEPS HALF OF WHAT EACH ONE PAYS, FOREVER</p><h3>${R.rate(plan.pay)} <i>›</i> <b>${R.rate(plan.after)}</b></h3>${btn(have.length ? `FUSE ${have.length}` : "PICK SOME BELOW", "fuse", have.length ? "green" : "grey", !have.length)}</div></div>${list.length ? `<ul class="grid small">${list.map((w) => `<li class="card pickable${on.has(w.id) ? " on" : ""}" style="--c:${COAT[w.l]}"><button data-do="fusePick:${w.id}" aria-pressed="${on.has(w.id)}">${picOf(w)}<h4>${nameOf(w)}</h4><p class="pay">${payLine(w)}</p></button></li>`).join("")}</ul>` : nothing("NO SPARE WELTERS YET", "CATCH MORE FROM THE SAME ZONE OR BEFORE")}`; }
    }
    return { html: head2("WELTERS", `${R.rate(G.perSecond())}`) + nav + `<div class="body">${body}</div>` + (t !== "fuse" && S.pen.length + S.inv.length ? `<footer>${btn(W.equipBest, "best")}${btn(S.mash && G.mashLeft() <= 0 ? D.mash.words.readyButton : D.mash.words.button, "open:mash", "blue")}</footer>` : "") };
  },
  // THE MASH LAB: one's body, the other's head.
  mash() {
    const S = G.S, M = D.mash.words, job = S.mash, slot = (w, word, gone) => `<div class="mslot">${w ? `<h5>${word}</h5>${picOf(w)}<b>${nameOf(w)}</b>${gone ? `<button class="off" data-do="${gone}" aria-label="Take out"></button>` : ""}` : `<h5>${word}</h5><i class="what">?</i>`}</div>`;
    const strip = (a, b, made, off) => `<div class="mstrip">${slot(a, M.body, off && "mashOff:body")}<i>+</i>${slot(b, M.head, off && "mashOff:head")}<i>=</i><div class="mslot made">${made ? `${pic(made.id)}<div><b>${made.name}</b><p class="pay">${R.rate(made.pay)} › ${R.rate(made.after)}</p><h5>${M.time}</h5><strong>${R.timeWords(made.seconds)}</strong></div>` : `<i class="what">?</i>`}</div></div>`;
    if (job) {
      const a = G.welter(job.body), b = G.welter(job.head), left = G.mashLeft(), plan = a && b && G.mashPlan(a, b, true);
      return { html: head2(left > 0 ? M.cooking : M.signTitle) + `<div class="body">${plan ? strip(a, b, { ...plan, seconds: job.seconds }) : ""}<h3 class="mbig${left > 0 ? "" : " ok"}">${left > 0 ? R.clockWords(left) : M.ready}</h3><div class="mbar"><u style="width:${(1 - left / job.seconds) * 100}%"></u></div><p class="mline">${left > 0 ? M.keep : M.done}</p></div><footer>${left > 0 ? btn(sure === "mashOut" ? W.sure : M.out, "mashStop", "grey") : btn(M.open, "mashOpen")}</footer>` };
    }
    if (!G.mashOpen()) return { html: head2(M.title) + `<div class="body">${nothing(S.catches < D.mash.lab ? D.masher.words.early : D.masher.words.none, "TWO GO IN, ONE COMES OUT")}</div>` };
    const a = args.body && G.welter(args.body), b = args.head && G.welter(args.head), plan = a && b && G.mashPlan(a, b), list = G.mashable(a || b || null).filter((w) => w !== a && w !== b).slice(0, 40);
    return { html: head2(!a ? M.pickBody : !b ? M.pickHead : M.title) + `<div class="body">${strip(a, b, plan && !plan.why ? plan : null, true)}<ul class="grid small">${list.map((w) => `<li class="card pickable on" style="--c:${COAT[w.l]}"><button data-do="mashPick:${w.id}">${picOf(w)}<h4>${nameOf(w)}</h4><p class="pay">${payLine(w)}</p></button></li>`).join("")}</ul></div><footer>${a && b ? btn(M.swap, "mashSwap", "red") : ""}${btn(sure === "mash" ? W.sure : M.go, "mashGo", plan && !plan.why ? "green" : "grey", !plan || !!plan.why)}</footer>` };
  },
  sell() { const list = [...G.S.inv].reverse(); return { html: head2(W.sellTitle, R.dollars(G.S.cash)) + `<div class="body">${list.length ? `<ul class="grid">${list.map((w) => card(w, sellBtn(w))).join("")}</ul>` : nothing(W.sellNone, W.nothingYet)}</div>` }; },
  shop() {
    const S = G.S;
    return { at: S.lasso, html: head2(W.shop, R.dollars(S.cash)) + `<div class="body"><ul class="grid">${D.lassos.map((l, i) => { const n = i + 1, own = n <= S.lasso, next = n === S.lasso + 1, least = D.shoes[i]; return `<li class="card lasso${S.worn === n ? " fav" : ""}" data-n="${n}" style="--c:${own ? "#ffc81e" : "#9fb0cc"}">${ropeRing(n)}<h4>${l.name}</h4><p class="tone" style="--t:${TONES[l.rarity] || "#ffb31f"}">${l.rarity}</p><p class="shoes">${least.map((m) => shoe(m)).join("")}</p><p class="pay">${W.luck} ${R.cash(l.luck)}</p><div class="row">${S.worn === n ? btn(W.equipped, "", "grey", true) : own ? btn(W.wear, `wear:${n}`, "blue") : next ? btn(R.dollars(l.cost), "buy:lasso", S.cash >= l.cost ? "green" : "grey") : btn(R.dollars(l.cost), "", "grey", true)}</div></li>`; }).join("")}</ul></div>` };
  },
  index() {
    const S = G.S, t = (tab.index ||= "all"), z = Number((tab.zone ||= String(Math.max(1, R.topZone(S.power))))), zone = D.zones[z - 1], claims = G.claimable(), page = t === "all" ? null : t, mut = D.muts.find((m) => m.id === t), SIX = R.SIX;
    const has = (s) => (t === "all" ? SIX.some((l) => S.found[`${s}:${l}`]) : mut ? S.found[`${s}:mut:${t}`] : S.found[`${s}:${t}`]), count = (zn) => D.zones[zn - 1].species.filter(has).length;
    const pages = [["all", "ALL", claims.length || ""], ...SIX.map((l) => [l, R.lookOf(l).name]), ...D.muts.map((m) => [m.id, m.word])], total = D.zones.reduce((n, _, i) => n + count(i + 1), 0), all = D.zones.reduce((n, x) => n + x.species.length, 0);
    const rows = zone.species.map((s, i) => { const got = has(s), c = t === "all" ? claims.filter((x) => x.species === s) : [], sum = c.reduce((n, x) => n + x.pay, 0); return `<li class="card idx${got ? "" : " dark"}" style="--c:${got ? (mut ? rgb(mut.color) : COAT[page || "plain"]) : "#8fa0bd"}">${pic(s)}<h4>${got ? s.toUpperCase() : "???"}</h4><p class="tone" style="--t:${TONES[zone.rarities[i]]}">${zone.rarities[i]}</p>${t === "all" ? `<p class="six">${SIX.map((l) => `<i style="background:${S.found[`${s}:${l}`] ? COAT[l] : "#0002"}"></i>`).join("")}</p>` : ""}${sum ? `<div class="row">${btn(R.dollars(sum), `claim:${s}`, "gold")}</div>` : ""}</li>`; }).join("");
    return { html: head2("INDEX", `${total}/${all}`) + tabsOf("index", pages) + `<nav class="zonetabs">${D.zones.map((x, i) => `<button aria-pressed="${z === i + 1}" data-do="tab:zone:${i + 1}" style="--c:${rgb(x.chip)}">${x.name}<small>${count(i + 1)}/${x.species.length}</small></button>`).join("")}</nav><div class="body"><ul class="grid small">${rows}</ul></div>` + (claims.length && t === "all" ? `<footer>${btn(`CLAIM ALL ${R.dollars(claims.reduce((n, c) => n + c.pay, 0))}`, "claimAll", "gold")}</footer>` : "") };
  },
  season() {
    const S = G.S, have = G.tier(), into = S.season.xp - have * R.S.tierXp, t = (tab.season ||= "track");
    const track = `<div class="xp"><b>TIER ${have}</b><i><u style="width:${have >= R.S.tiers ? 100 : (into / R.S.tierXp) * 100}%"></u></i><span>${have >= R.S.tiers ? "ALL DONE" : `${into}/${R.S.tierXp} XP`}</span></div><ul class="track">${Array.from({ length: R.S.tiers }, (_, i) => i + 1).map((n) => { const kind = R.S.kind(n), got = S.season.got.includes(n), can = n <= have && !got; return `<li class="tier${got ? " got" : can ? " can" : ""}"><b>${n}</b>${kind === "title" ? `<div class="ttl">${R.S.titles[n]}</div>` : kind === "rush" ? icon("clover") : icon("coin")}<span>${kind === "title" ? "TITLE" : kind === "rush" ? "2X DOLLARS 5 MIN" : R.dollars(R.S.free(n, G.perSecond("plain"), S.cash))}</span>${got ? "<small>GOT IT</small>" : can ? btn("CLAIM", `tier:${n}`, "gold") : `<small>TIER ${n}</small>`}</li>`; }).join("")}</ul>`;
    const quests = R.S.boards.map(([id, word, turn]) => { const left = turn - ((Date.now() / 1000 - new Date().getTimezoneOffset() * 60) % turn); return `<section class="quests"><h3>${word} <small>NEW IN ${clock(left)}</small></h3>${G.quests(id).map((q) => `<div class="quest${q.n >= q.want ? " done" : ""}"><b>${q.text}</b><i><u style="width:${(q.n / q.want) * 100}%"></u></i><span>${q.n >= q.want ? "DONE" : `${Math.floor(q.n)}/${q.want}`}</span><em>+${q.xp} XP</em></div>`).join("")}</section>`; }).join("");
    return { html: head2("SEASON 1", "FREE REWARDS") + tabsOf("season", [["track", "REWARDS"], ["quests", "QUESTS"]]) + `<div class="body">${t === "track" ? track : quests}</div>` };
  },
  bag() {
    const S = G.S, t = (tab.bag ||= "pets");
    let body;
    if (t === "pets") {
      const list = D.pets.map((p) => ({ ...p, n: S.pets[p.id] || 0, out: S.out.includes(p.id) })).sort((a, b) => b.out - a.out || !!b.n - !!a.n || b.share - a.share);
      const nest = S.eggs.map((e) => { const left = (e.at - Date.now()) / 1000; return `<li class="card" style="--c:#ffc81e">${eggPic(e.k)}<h4>${R.eggOf(e.k).name}</h4><p class="pay">${left > 0 ? clock(left) : "READY!"}</p><div class="row">${left > 0 ? "" : btn("HATCH", `hatch:${e.id}`, "gold")}</div></li>`; }).join("");
      const sun = !G.learning() && !G.sunrise() ? `<li class="card" style="--c:#ff9d4a">${eggPic("sunrise")}<h4>SUNRISE EGG</h4><p class="pay">READY IN 12 HOURS</p><div class="row">${btn("START", "sunrise", "gold")}</div></li>` : "";
      body = `<h3 class="sub">YOUR NEST <small>EGGS COME FROM CATCHING</small></h3>${nest || sun ? `<ul class="grid">${nest}${sun}</ul>` : nothing("NO EGGS YET", "KEEP CATCHING WELTERS")}<h3 class="sub">PETS <small>${S.out.length}/${D.egg.most} OUT · +${Math.round((G.petBoost() - 1) * 100)}% DOLLARS AND LUCK</small></h3><ul class="grid">${list.map((p) => `<li class="card${p.out ? " fav" : ""}${p.n ? "" : " dark"}" style="--c:${p.n ? "#ffc81e" : "#8fa0bd"}">${pic(p.id)}<h4>${p.n ? p.id.toUpperCase() : "???"}</h4><p class="tone" style="--t:#8a5a1a">${R.eggOf(p.egg).name}</p><p class="pay">+${Math.round(R.petShare(p.id, Math.max(1, p.n)) * 100)}%${p.n ? ` <small>LEVEL ${R.petLevel(p.n)}</small>` : ""}</p>${p.n ? `<div class="row">${btn(p.out ? "PUT AWAY" : "TAKE OUT", `pet:${p.id}`, p.out ? "blue" : "green")}</div>` : ""}</li>`).join("")}</ul>`;
    } else if (t === "titles") body = S.titles.length ? `<ul class="grid">${["", ...S.titles].map((x) => `<li class="card" style="--c:#ffc81e"><div class="ttl big">${x || "NO TITLE"}</div><div class="row">${S.title === x ? btn("WEARING", "", "grey", true) : btn(W.wear, `title:${x}`, "blue")}</div></li>`).join("")}</ul>` : nothing("NO TITLES YET", "SEASON TIERS 5, 10 AND 20 GIVE ONE");
    else if (t === "lassos") body = `<ul class="grid">${D.lassos.slice(0, S.lasso).map((l, i) => `<li class="card lasso${S.worn === i + 1 ? " fav" : ""}" style="--c:#ffc81e">${ropeRing(i + 1)}<h4>${l.name}</h4><p class="pay">${W.luck} ${R.cash(l.luck)}</p><div class="row">${S.worn === i + 1 ? btn(W.equipped, "", "grey", true) : btn(W.wear, `wear:${i + 1}`, "blue")}</div></li>`).join("")}</ul>`;
    return { html: head2("INVENTORY", btn("STORE", "open:store", "gold")) + tabsOf("bag", [["pets", "PETS", S.eggs.filter((e) => e.at < Date.now()).length || ""], ["titles", "TITLES"], ["lassos", "LASSOS"]]) + `<div class="body">${body}</div>` };
  },
  store() {
    const S = G.S, item = (group, id, name, art, sub) => `<li class="card" style="--c:#ffc81e">${art}<h4>${name}</h4><p class="pay">${sub}</p><div class="row">${(S[group] || "") === id ? btn("TAKE OFF", `look:${group}:`, "blue") : btn("TRY FREE", `look:${group}:${id}`)}</div></li>`;
    const themes = ["lava", "ice", "space", "candy", "haunted"].map((id) => { const c = D.themes[id], r = (k) => rgb(c[k]); return item("theme", id, `${id.toUpperCase()} PEN`, `<svg class="pen" viewBox="0 0 100 70"><path d="M50 14L96 38 50 64 4 38z" fill="${r("penRim")}"/><path d="M50 18L88 38 50 59 12 38z" fill="${r("pen")}"/><path d="M4 38v-14M27 50V36M50 64V49M73 50V36M96 38V24M27 26V12M50 14V0M73 26V12" stroke="${r("post")}" stroke-width="5"/><path d="M4 28l46 24 46-24M4 28L50 4l46 24" stroke="${r("rail")}" stroke-width="4" fill="none"/><path d="M43 55l7 4 7-4-7-4z" fill="${r("path")}"/></svg>`, "PEN LOOK"); }).join("");
    const fx = [["bolt", "LIGHTNING", "#ffe83a"], ["fireworks", "FIREWORKS", "#ff5aa8"], ["dragon", "DRAGON FIRE", "#ff6a2a"], ["hole", "BLACK HOLE", "#a04bff"], ["crown", "STORM CROWN", "#4aa8ff"], ["erupt", "ERUPTION", "#ff3d1f"]].map(([id, name, c]) => item("finish", id, name, `<svg class="pen" viewBox="0 0 100 70"><g fill="${c}" stroke="#23130b" stroke-width="3" stroke-linejoin="round"><path d="M50 2l9 19 20-7-7 20 21 9-21 8 6 17-19-5-9 7-8-7-19 5 6-17-21-8 21-9-7-20 20 7z"/></g><circle cx="50" cy="40" r="13" fill="#fff" opacity=".9"/></svg>`, "CATCH EFFECT")).join("");
    return { html: head2("STORE", "FREE TO TRY HERE") + `<div class="body"><p class="note">These cost Robux in the real game. On this page you can try them for free, and nothing here costs money.</p><ul class="grid">${themes}${fx}</ul><p class="note">Special lassos, 2X passes, store eggs and trading need other players or your Roblox account. <a href="${PLAY}">Play on Roblox</a></p></div>` };
  },
  events() {
    const list = args.list(), pics = { lucky: "lucky", rain: "rain", train: "tug", meteor: "meteor", growth: "growth", moon: "moon", mutate: "mutation", tug: "tug", disco: "disco", dragons: "dragons", acid: "growth", blackhole: "hole", blizzard: "blizzard", code: "disco", eclipse: "eclipse", gold: "gold", lava: "lava", lightning: "lightning", twister: "blizzard", christmas: "blizzard" }, has = new Set(["lucky", "rain", "meteor", "growth", "moon", "mutate", "tug", "disco", "dragons", "blackhole", "blizzard", "eclipse", "gold", "lava", "lightning"]);
    const row = (e) => { const d = D.events[e.kind], c = d.colors || [[255, 210, 60], [200, 120, 10]]; return `<li class="event" style="--c:${rgb(c[0])};--d:${rgb(c[1])}"><div class="art"${has.has(e.kind) ? ` style="background-image:url(img/event-${pics[e.kind]}.webp)"` : ""}>${has.has(e.kind) ? "" : `<svg viewBox="0 0 160 90">${EV_ART[e.kind] || ""}</svg>`}</div><h4>${d.words.name}</h4><p>${d.words.what}</p><div class="row">${e.on ? btn(`ON ${clock(e.left)}`, "", "grey", true) : e.rest > 0 ? btn(`IN ${clock(e.rest)}`, "", "grey", true) : btn("START", `start:${e.kind}`, "green")}</div></li>`; };
    return { html: head2("EVENTS", "START ONE") + `<div class="body">${G.learning() ? nothing("FINISH THE TUTORIAL FIRST", "THEN START ANY EVENT YOU LIKE") : `<p class="note">In the real game the owner starts these for everybody. Here you can start them yourself. Weather can mix, up to three at once.</p><ul class="events">${list.map(row).join("")}</ul>`}</div>` };
  },
  settings() {
    const s = G.S.set, sw = (id, name, sub) => `<div class="opt"><div><b>${name}</b><small>${sub}</small></div><button class="switch" role="switch" aria-checked="${s[id]}" aria-label="${name}" data-do="set:${id}"></button></div>`;
    return { html: head2("SETTINGS") + `<div class="body"><div class="opts">${sw("mute", "MUTE", "MAKES THE GAME QUIET")}${sw("calm", "LESS MOTION", "NO SHAKING OR FLASHES")}${sw("low", "LOW GRAPHICS", "FASTER ON OLD PHONES")}</div><h3 class="sub">CONTROLS</h3><p class="note">${touch ? "Drag the left side to walk and the right side to look around. The green button does whatever you are next to." : "WASD or arrow keys to walk, drag to look, Space to jump, E for the green button, 1 to 5 to hold a Welter, Esc to go back."}</p><h3 class="sub">ABOUT</h3><p class="note">This is the web version of Capture the Welters. It is saved only in this browser, and nothing moves over to Roblox. Other players, trading, the world leaderboards and numbered Limited Welters are only in the real game.</p><div class="row wide"><a class="btn3 green" href="${PLAY}">PLAY ON ROBLOX</a><a class="btn3 blue" href="index.html">WEBSITE</a>${btn(sure === "wipe" ? "ERASE ALL? SURE?" : "START OVER", "wipe", "red")}</div></div>` };
  },
};
export const show = (name, a = {}) => { open = name; args = a; sure = null; el.menu.hidden = false; el.menu.dataset.name = name; draw(true); guard = performance.now() + 220; bounce(el.menu.firstElementChild); };
const draw = (first) => {
  if (!open) return;
  const m = MENUS[open](), old = $(".body", el.menu)?.scrollTop || 0, oldTabs = [...el.menu.querySelectorAll("nav")].map((n) => n.scrollLeft), focus = document.activeElement?.dataset?.do;
  const html = `<section class="panel" role="dialog" aria-modal="true" aria-label="${open}">${m.html}</section>`;
  if (el.menu.code === html && !first) return;
  el.menu.code = html; if (first) el.menu.innerHTML = html; else { el.menu.firstElementChild.innerHTML = m.html; }
  const body = $(".body", el.menu); if (body) body.scrollTop = first ? 0 : old;
  el.menu.querySelectorAll("nav").forEach((n, i) => { n.scrollLeft = first ? 0 : oldTabs[i] || 0; if (first) n.querySelector('[aria-pressed="true"],[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" }); });
  if (first && m.at) { const c = el.menu.querySelector(`[data-n="${m.at}"]`); if (c) body.scrollTop = Math.max(0, c.offsetTop - body.offsetTop - 30); }
  if (focus) el.menu.querySelector(`[data-do="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
};
export const refresh = () => { if (open) draw(false); };
export const menuArgs = () => args;
export const menuName = () => open;
when("close", close);
when("open", (name) => show(name, name === "events" ? does.get("eventArgs")() : {}));
when("tab", (name, id) => { tab[name] = id; sure = null; if (name === "zone" || name === "index") { draw(false); const b = $(".body", el.menu); if (b) b.scrollTop = 0; } else draw(false); });
when("pick", (id) => { const no = G.pickUp(+id); if (no) line(no, "bad"); draw(); });
when("equip", (id) => { const no = G.place(+id); if (no) line(no, "bad"); else play("good"); draw(); });
when("swap", (id) => { const no = G.swap(+id); if (no) line(no, "bad"); else play("good"); draw(); });
const armed = (id) => { if (sure !== id) { sure = id; does.at = performance.now(); return false; } if (performance.now() - does.at < 500) return false; sure = null; return true; };
when("sell", (id) => { const w = G.welter(+id); if (!w) return; if ((["LEGENDARY", "MYTHIC", "SECRET", "DRAGON"].includes(G.rarity(w)) || R.lookOf(w.l).grade >= 4 || w.m || w.fav) && !armed(+id)) { if (sure === +id) draw(); return; } const got = G.sell(+id); play("coin"); line(`SOLD FOR ${R.dollars(got)}`, "good"); draw(); });
when("best", () => { const n = G.equipBest(); play("good"); line(n ? `${n} NEW IN YOUR PEN` : W.allBest, "good"); draw(); });
when("fave", (id) => { G.fave(+id); play("pop", 4); if (args) args.fuse = null; draw(); });
when("fusePick", (id) => { const s = args.fuse; if (s.has(+id)) s.delete(+id); else s.add(+id); draw(); });
when("fuse", () => { const plan = G.fuse([...args.fuse]); args.fuse = null; if (plan) { play("win", 4); const f = G.favorite(); big({ title: "FUSED!", sub: nameOf(f), art: picOf(f), lines: [`${R.rate(plan.pay)} › ${R.rate(plan.after)}`], tone: COAT[f.l] }); } draw(); });
when("mashPick", (id) => { if (!args.body) args.body = +id; else if (!args.head) args.head = +id; else args.head = +id; sure = null; play("pop", 3); draw(); });
when("mashOff", (side) => { args[side] = null; sure = null; draw(); });
when("mashSwap", () => { [args.body, args.head] = [args.head, args.body]; sure = null; play("pop", 5); draw(); });
when("mashGo", () => { const a = G.welter(args.body), b = G.welter(args.head); if (!a || !b) return; if ([a, b].some((w) => R.lookOf(w.l).rank >= 5) && !armed("mash")) return draw(); const no = G.mashBegin(a, b); if (no) line(no, "bad"); else { play("win", 2); line(D.mash.words.started, "good"); args = {}; } draw(); });
when("mashStop", () => { if (!armed("mashOut")) return draw(); G.mashCancel(); draw(); });
when("wear", (n) => { G.S.worn = +n; G.save(); G.tell("worn"); play("good"); draw(); });
when("title", (t) => { G.S.title = t; G.save(); G.tell("worn"); draw(); });
when("pet", (id) => { G.petOut(id); play("pop", 3); draw(); });
when("sunrise", () => { if (!G.sunrise()) { G.addEgg("sunrise"); line("COME BACK IN 12 HOURS", "good"); } draw(); });
when("claim", (s) => { const keys = G.claimable().filter((c) => c.species === s).map((c) => c.key), got = G.claimIndex(keys); if (got) { play("coin"); line(`+${R.dollars(got)}`, "good"); } draw(); });
when("claimAll", () => { const got = G.claimIndex(); if (got) { play("win", 2); line(`+${R.dollars(got)}`, "good"); } draw(); });
when("tier", (n) => { const got = G.claimTier(+n); if (got) { play("win", 1); line(got.title ? `NEW TITLE: ${got.title}` : got.rush ? "2X DOLLARS FOR 5 MINUTES" : `+${R.dollars(got.dollars)}`, "good"); } draw(); });
when("look", (group, id) => { G.S[group] = id; G.save(); G.tell("look", group); play("good"); draw(); });
when("set", (id) => { const s = G.S.set; s[id] = !s[id]; G.save(); G.tell("set", id); draw(); });
when("wipe", () => { if (!armed("wipe")) return draw(); G.wipe(); location.reload(); });
when("link", (to) => { location.href = to; });

// ---------------------------------------------------------- the docked pad card
let dockCode = "";
export const dock = (d) => {
  if (!d || mode !== "base" || open) { if (!el.dock.hidden) { el.dock.hidden = true; dockCode = ""; } return; }
  const html = `<h3>${d.title}</h3><p>${d.lines.join("<br>")}</p><div class="row">${d.price ? btn(d.price, d.doing, d.can ? "green" : "grey", false) : d.doing ? btn(d.button, d.doing, "gold") : ""}</div>`;
  if (el.dock.hidden) { el.dock.hidden = false; bounce(el.dock); }
  if (dockCode !== html) { dockCode = html; el.dock.innerHTML = html; }
};

// ------------------------------------------------------------- big good news
const news = []; let newsTill = 0, newsAfter = null;
// One thing in the middle at a time, in the order they came.
export const big = (n) => { news.push(n); };
const showNews = () => {
  if (!el.pop.hidden || !news.length || !["base", "machine"].includes(mode)) return;
  const n = news.shift();
  el.pop.hidden = false; el.pop.style.setProperty("--c", n.tone || "#ffc81e"); el.pop.className = n.kind || "";
  el.pop.innerHTML = `<div class="box">${n.art ? `<div class="art">${n.art}</div>` : ""}<h2>${n.title}</h2>${n.sub ? `<h3>${n.sub}</h3>` : ""}${(n.lines || []).map((l) => `<p>${l}</p>`).join("")}${n.cards || ""}<div class="row">${(n.buttons || [["NICE!", "popClose", "green"]]).map(([t, d, k]) => btn(t, d, k)).join("")}</div></div>`;
  guard = performance.now() + 350; bounce(el.pop.firstElementChild); play(n.sound || "win", n.loud || 1); n.then?.();
  newsAfter = n.after || null; newsTill = n.seconds ? performance.now() + n.seconds * 1000 : 0;
};
export const popClose = () => { el.pop.hidden = true; el.pop.innerHTML = ""; newsTill = 0; const f = newsAfter; newsAfter = null; f?.(); };
when("popClose", popClose);
export const stepNews = (busy) => { if (newsTill && performance.now() > newsTill) popClose(); if (!busy && !open) showNews(); };
export const waiting = () => news.length > 0 || !el.pop.hidden;
export const el2 = el;
export { btn, shoe, ropeRing, mutLine, setMode, bounce };
