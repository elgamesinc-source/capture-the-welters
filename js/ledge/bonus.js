// BONUS THROW: three rows of cards sliding by. Rope one in every row and the
// next catch gets all three. Where a card is comes from the seed and the clock.
import * as R from "./rules.js";
import * as G from "./state.js";
import { play } from "../sound.js";
import { COAT } from "./throw.js";
import { el2, touch, setMode, bounce } from "./ui.js";
const { D } = R, B = D.bonus, T = B.times;
export class Bonus {
  constructor(scene, done) {
    this.s = scene; this.done = done; this.seed = R.newSeed(); this.first = G.S.catches <= B.first + 1; this.t = 0; this.row = 1; this.got = []; this.phase = "intro"; this.p = 0;
    const luck = R.bonusLuck(G.S.lasso, G.S.power, G.S.catches < 3); this.cards = [1, 2, 3].map((r) => R.bonusCards(this.seed, r, luck, this.first));
    setMode("bonus"); play("win", 1);
    const e = (this.e = el2.bonus); e.hidden = false;
    const tone = (c) => (c.row === 1 ? COAT[c.id] : c.row === 2 ? ["#8dff6a", "#ffc53a", "#ff5a7a"][c.grade - 1] : `rgb(${R.MUT.get(c.id).color})`);
    e.innerHTML = `<h2>${B.words.title}</h2><p>${B.words.sub}</p><div class="rows">${this.cards.map((l, i) => `<div class="brow" data-row="${i + 1}"><span>${B.rows[i].word}</span>${l.map((c) => `<button class="bcard g${c.grade}" data-i="${c.index}" style="--c:${tone(c)}"><b>${c.word}</b><i>${"★".repeat(c.grade)}</i></button>`).join("")}</div>`).join("")}</div><svg class="brope"><path/></svg><div class="tray">${B.rows.map((r) => `<span><small>${r.word}</small><b>?</b></span>`).join("")}</div>`;
    bounce(e.firstElementChild);
    this.buttons = this.cards.map((l, i) => [...e.querySelectorAll(`[data-row="${i + 1}"] .bcard`)]);
    e.onpointerdown = (ev) => { const b = ev.target.closest(".bcard"); if (b && b.parentNode.dataset.row === String(this.row)) this.take(Number(b.dataset.i)); };
    e.onclick = (ev) => { const b = ev.target.closest(".bcard"); if (b && ev.detail === 0 && b.parentNode.dataset.row === String(this.row)) this.take(Number(b.dataset.i)); };
    this.mark();
  }
  mark() { this.e.querySelectorAll(".brow").forEach((r, i) => r.classList.toggle("now", i + 1 === this.row && this.phase !== "intro")); this.e.querySelectorAll(".bcard").forEach((b) => { b.tabIndex = b.parentNode.dataset.row === String(this.row) ? 0 : -1; }); }
  take(i) { if (this.phase !== "play") return; this.pick = this.cards[this.row - 1].find((c) => c.index === i); this.phase = "rope"; this.p = 0; play("throw"); }
  press() { if (this.phase === "play") { let best = 0, least = 1e9; this.cards[this.row - 1].forEach((c) => { const x = Math.abs(R.bonusAt(this.seed, c, this.t, this.first)); if (x < least) { least = x; best = c.index; } }); this.take(best); } }
  step(dt) {
    this.p += dt; if (this.phase !== "rope" && this.phase !== "hold") this.t += dt;
    const W = innerWidth, per = Math.max(W / (B.half * 2), (Math.min(132, W * 0.3) + 12) / B.gap);
    this.cards.forEach((l, r) => l.forEach((c, i) => { const b = this.buttons[r][i]; if (b.classList.contains("taken")) return; b.style.transform = `translate(${(W / 2 + R.bonusAt(this.seed, c, this.t, this.first) * per).toFixed(1)}px,0) translateX(-50%)`; }));
    const s = this.s, h = s.hunter; h.pose = this.phase === "rope" ? "throw" : "aim"; s.look([h.at[0] - 13, 8.5, h.at[2]], [40, 9, h.at[2]], 62); s.drawHunter(); if (s.hand) { const t = s.now, at = [h.at[0], 9.4, h.at[2]], k = s.ring(at, 2.6, [Math.sin(t * 9) * 0.15, 1, Math.cos(t * 9) * 0.15], 0.3, s.lassoColors(), t * 11); s.line(s.hand, k, 0.4, 0.26, s.lassoColors(), 8); }
    if (this.phase === "intro" && this.p > T.intro) { this.phase = "play"; this.p = 0; this.mark(); this.e.children[1].textContent = touch ? B.words.tap : B.words.click; }
    else if (this.phase === "play" && this.p > T.idle) this.press();
    else if (this.phase === "rope") {
      const b = this.buttons[this.row - 1][this.pick.index - 1], r = b.getBoundingClientRect(), o = s.at2d(s.hand || h.at) || [W / 2, innerHeight, 1], u = Math.min(1, this.p / T.rope), x = o[0] + (r.left + r.width / 2 - o[0]) * u, y = o[1] + (r.top + r.height / 2 - o[1]) * u; this.e.querySelector("path").setAttribute("d", `M${o[0]} ${o[1]}Q${(o[0] + x) / 2 + 40 * (1 - u)} ${(o[1] + y) / 2 + 60 * (1 - u)} ${x} ${y}`);
      if (u >= 1) { this.phase = "hold"; this.p = 0; b.classList.add("taken"); play("good"); this.got.push(this.pick); const t = this.e.querySelectorAll(".tray span")[this.row - 1]; t.lastElementChild.textContent = this.pick.word; t.style.setProperty("--c", b.style.getPropertyValue("--c")); t.classList.add("on"); bounce(t); }
    } else if (this.phase === "hold" && this.p > T.hold) { this.e.querySelector("path").setAttribute("d", ""); this.row++; this.p = 0; if (this.row > 3) { this.phase = "done"; play("win", 4); this.e.children[0].textContent = B.words.home; this.e.children[1].textContent = B.words.done; bounce(this.e.children[0]); } else this.phase = "play"; this.mark(); }
    else if (this.phase === "done" && this.p > T.done) { const [a, b, c] = this.got; G.bonusWon({ look: a.value, size: b.value, mut: c.value }); this.e.hidden = true; this.e.innerHTML = ""; h.pose = "stand"; this.done(); return true; }
    return false;
  }
}
