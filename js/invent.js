// The Welter inventor's part of ideas.html: the button, the card and Post it.
// inventor.js makes the Welter up.
import { inventor } from "./inventor.js";
import { shape, title, fill } from "./ideas.js";
import { play } from "./sound.js";
import { calm, say } from "./world.js";
import { able, bodyOf, spinner } from "./made.js";

const $ = (id) => document.getElementById(id);
const zone = $("v-zone"), go = $("v-go"), post = $("v-post"), card = $("v-card"), parts = [$("v-rare"), $("v-place"), $("v-text")];
zone.append(...ZONES.map((z, i) => new Option(title(z.name), i)));

const ai = inventor(ZONES);
let made = null, turn = 0, live = null;
try { if (able) live = spinner($("v-who")); } catch { $("v-who").classList.remove("solid"); }
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Puts one on the card: its name a letter at a time as the AI spells it, then the rest. */
const show = async (w, quiet) => {
  const mine = ++turn, name = $("v-name"), slow = !quiet && !calm.matches;
  made = w;
  post.textContent = "Post it";
  const flat = () => { live = null; $("v-who").classList.remove("solid"); $("v-who").style.background = ""; $("v-who").replaceChildren(shape({ name: w.name, zone: ZONES[w.zone].name })); };
  let body = null;
  if (live) { live.mix(w.zone); body = bodyOf(w).catch(() => null); } else flat();
  parts[0].textContent = title(w.rarity); parts[0].className = w.rarity;
  parts[1].textContent = title(ZONES[w.zone].name);
  parts[2].textContent = w.text;
  name.setAttribute("aria-label", w.name);
  name.replaceChildren(...[...w.name].map((c) => { const s = document.createElement("span"); s.textContent = c; s.ariaHidden = "true"; return s; }));
  card.classList.toggle("spelling", slow);
  if (slow) {
    for (const [i, s] of [...name.children].entries()) {
      await wait(75);
      if (mine !== turn) return;
      s.className = "typed"; play("pop", i);
    }
    await wait(160);
    if (mine !== turn) return;
    card.classList.remove("spelling");
  }
  if (body) {
    const animal = await body;
    if (mine !== turn) return;
    if (animal) live.show(animal, w.zone, quiet); else flat();
  }
  if (!quiet) { play("good"); $("v-say").textContent = `${w.name}. ${title(w.rarity)}, ${title(ZONES[w.zone].name)}. ${w.text}`; }
};
// The same one on the whole screen, in its area.
const big = $("v-big");
big.hidden = !live;
big.onclick = async () => { const w = made; play("tap"); try { await (await import("./land.js")).present({ idea: w, place: title(ZONES[w.zone].name), zone: w.zone, body: bodyOf(w).catch(() => null), sent: Promise.resolve(""), go: "Close" }); } catch { /* it still spins on its card */ } };
const invent = (quiet) => show(ai.invent(zone.value === "" ? null : Number(zone.value)), quiet);

go.onclick = () => { invent(); card.scrollIntoView({ block: "nearest" }); };
post.onclick = () => {
  const idea = { name: made.name, zone: ZONES[made.zone].name, text: `${made.text} It's ${made.rarity}!` };
  if (!fill(idea, post.textContent !== "Post it")) { post.textContent = "Replace what you wrote?"; play("tap"); return; }
  post.textContent = "Post it";
  play("tap"); say("point", "Change anything you like, then press Done.", 6);
};
invent(true);
