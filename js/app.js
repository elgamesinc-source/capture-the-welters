// What makes the site playable. Everything to read is plain HTML; if a browser
// has no 3D, this hides the parts that need it and the page still works.
import { money, nice, save, store, onSave, WELTERS, MUTATIONS } from "./save.js";
import { COATS } from "./coats.js";
import { calm, pick, say } from "./world.js";
import { mute, play } from "./sound.js";

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const able = (() => { try { return "DecompressionStream" in window && !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
if (able) document.documentElement.classList.replace("no3d", "has3d");

// --------------------------------------------------------------- the sound
const ear = $("#sound");
if (ear) {
  const tell = () => { ear.setAttribute("aria-pressed", String(!save.mute)); ear.setAttribute("aria-label", save.mute ? "Turn sounds on" : "Turn sounds off"); };
  ear.hidden = false; tell();
  ear.onclick = () => { mute(!save.mute); tell(); };
}

if (able) {
  const viewer = import("./viewer.js");
  viewer.then((m) => { m.fromLink(); addEventListener("hashchange", m.fromLink); });

  // The index: every card opens its Welter in 3D.
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-welter]");
    if (!b) return;
    play("pop");
    (await viewer).show(b.dataset.welter, b.dataset.coat || "plain", b.dataset.muts ? b.dataset.muts.split(",") : []);
  });
  const any = $("#any");
  if (any) { any.hidden = false; any.onclick = async () => { play("pop", 4); const w = pick([...WELTERS.values()]); (await viewer).show(w.name, pick(COATS.slice(1)).id, Math.random() < 0.5 ? [pick(MUTATIONS).id] : []); }; }
  // Two bars of the mutations chart are one you can see: tap a mutation.
  $$("#bars [data-mut]").forEach((b) => { b.onclick = async () => { play("pop", 2); (await viewer).show(pick(["HARVESTBULL", "GALAXIATH", "MOOLOAF", "KINGKLUCK"].filter((n) => WELTERS.has(n))), "plain", [b.dataset.mut]); }; });
  import("./events.js").then((m) => m.start());
  const ask = $("#quiz");
  if (ask) { ask.hidden = false; $("button", ask).onclick = () => import("./quiz.js").then((m) => m.open()); }
}

// ------------------------------------------- what you caught, in the index
// (What you have caught in the web game, play.html, which keeps its own save.)
try { for (const key of Object.keys(JSON.parse(localStorage.getItem("welters-ledge-1") || "{}").found || {})) { const [name, look] = key.split(":"); const w = [...WELTERS.keys()].find((k) => k.toLowerCase() === name.toLowerCase()); if (w && !isNaN(look)) save.caught[w] = Math.max(save.caught[w] || 0, +look); } } catch { /* a private window */ }
const mark = () => { const n = Object.keys(save.caught).length, el = $("#caught"); if (el) { el.hidden = !n; el.textContent = `You caught ${n} of ${WELTERS.size} on this site`; } };
onSave(mark); mark();

// ---------------------------------------------------------- golden horseshoes
const SHOES = 6;
$$(".shoe").forEach((b) => {
  const id = b.dataset.shoe;
  const gone = () => { b.classList.add("got"); b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); };
  if (save.shoes.includes(id)) return gone();
  b.hidden = false;
  b.onclick = (e) => {
    e.stopPropagation();
    if (save.shoes.includes(id)) return;
    save.shoes.push(id); store(); gone(); play("shoe");
    const left = SHOES - save.shoes.length;
    say(left ? "wow" : "cool", left ? `A golden horseshoe! ${left} more ${left === 1 ? "is" : "are"} hiding on this site.` : "All six! Your next throw in the web game gets double luck.", left ? 6 : 10);
  };
});

// ------------------------------------------------------------------ the top
const hero = $(".hero");
if (hero) {
  const pic = $("picture img", hero);
  if (!calm.matches && matchMedia("(hover:hover)").matches) hero.addEventListener("pointermove", (e) => { const r = hero.getBoundingClientRect(); pic.style.setProperty("--x", ((e.clientX - r.left) / r.width - 0.5) * -26 + "px"); pic.style.setProperty("--y", ((e.clientY - r.top) / r.height - 0.5) * -16 + "px"); });
  // Tap a beast and it answers.
  const words = ["ROAR!", "GRRR!", "SNORT!", "RAAAH!", "STOMP!"];
  $("picture", hero).addEventListener("click", (e) => {
    const r = hero.getBoundingClientRect(), b = document.createElement("b");
    b.className = "roar"; b.textContent = pick(words); b.style.left = `${Math.min(r.width - 90, Math.max(90, e.clientX - r.left))}px`; b.style.top = `${e.clientY - r.top}px`; b.style.setProperty("--r", `${(Math.random() - 0.5) * 24}deg`);
    hero.append(b); play("roar", 0.7 + Math.random() * 0.7); setTimeout(() => b.remove(), 1100);
    if (!calm.matches) { hero.classList.remove("shake"); void hero.offsetWidth; hero.classList.add("shake"); }
  });
}
// Things rise into place as they come into view.
if (!calm.matches && "IntersectionObserver" in window) {
  const eye = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { e.target.classList.add("in-view"); eye.unobserve(e.target); } }, { rootMargin: "0px 0px -8% 0px" });
  $$(".steps li,.cards li,.news .row a,.bars li,.soon li").forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.style.setProperty("--n", [...el.parentNode.children].indexOf(el) % 4); el.classList.add("rise"); eye.observe(el); } });
}
void money; void nice;
