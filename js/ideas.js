// The "Your ideas" page: post an idea for a Welter and read everybody's.
// The ideas live in a Google Sheet; tools/ideas.gs is what answers here, and it
// is what decides (the checks below only save a visitor a wait).
import { play } from "./sound.js";
import { say } from "./world.js";
import { able, bodyOf, colorIn } from "./made.js";

const HOME = "https://script.google.com/macros/s/AKfycbwM1SQnPt4ArghKanPzUKZUDNTGL49SLLTXoytYETUORG8H7Pw5814NyZ3457qi9EWqtA/exec";
const at = ["localhost", "127.0.0.1"].includes(location.hostname) ? "/api/ideas" : HOME;
const $ = (id) => document.getElementById(id);
const NEW = "SOMEWHERE NEW", PAGE = 24, COLUMNS = 6;
export const title = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

// Who posts and who reports, for the limits only: a random number, never a name.
const keep = (key, make) => { try { let v = localStorage.getItem(key); if (!v && make) localStorage.setItem(key, v = make()); return v; } catch { return make ? make() : null; } };
const me = keep("welters-ideas-me", () => [...crypto.getRandomValues(new Uint8Array(12))].map((n) => n.toString(16).padStart(2, "0")).join(""));
const mine = new Set((keep("welters-ideas-mine") || "").split(",").filter(Boolean));
const told = new Set((keep("welters-ideas-told") || "").split(",").filter(Boolean));
const note = (key, set) => { try { localStorage.setItem(key, [...set].slice(-200).join(",")); } catch { /* a private window */ } };

const ask = async (body) => {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
  try {
    // (Plain text, so the browser sends it straight away with no question first.)
    const r = await fetch(at, body ? { method: "POST", body: JSON.stringify({ ...body, me }), signal: stop.signal } : { signal: stop.signal });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } finally { clearTimeout(late); }
};

// ------------------------------------------------------------------ a card
const ago = (t) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 90) return "Just now";
  const [n, word] = s < 5400 ? [s / 60, "minute"] : s < 129600 ? [s / 3600, "hour"] : [s / 86400, "day"];
  return n < 60 || word !== "day" ? `${Math.round(n)} ${word}${Math.round(n) === 1 ? "" : "s"} ago` : new Date(t).toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });
};
// A black shape stands in for a Welter until its own body is made (or where a browser can't do 3D).
export const shape = (idea) => {
  let h = 7;
  for (const c of idea.name[0].toUpperCase() + idea.zone) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  let z = ZONES.findIndex((one) => one.name === idea.zone);
  if (z < 0) z = h % ZONES.length;
  const { list, rows } = ZONES[z], n = (h >>> 5) % list.length, i = document.createElement("i");
  i.style.cssText = `background-image:url(img/zones/${String(z + 1).padStart(2, "0")}.webp);background-size:${COLUMNS * 100}% ${rows * 100}%;background-position:${(n % COLUMNS) / (COLUMNS - 1) * 100}% ${rows > 1 ? Math.floor(n / COLUMNS) / (rows - 1) * 100 : 0}%`;
  return i;
};
const near = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); colorIn(e.target, e.target.own); } }, { rootMargin: "300px" });
/** A Welter on the whole screen, in its area. `sent`: see land.js. -> what was pressed. */
const show = async (idea, more) => (await import("./land.js")).present({ idea, place: title(idea.zone), zone: ZONES.findIndex((z) => z.name === idea.zone), body: bodyOf(idea).catch(() => null), sent: Promise.resolve(""), go: "Close", ...more });
const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const card = (idea, real) => {
  const li = document.createElement("li"), black = shape(idea);
  let face = black;
  // Every Welter has its own body: it is drawn when its card is near the screen, and a press shows it big.
  if (real && able) { black.own = idea; near.observe(black); face = el("button", ""); face.type = "button"; face.className = "see"; face.setAttribute("aria-label", `See ${idea.name} big`); face.append(black); face.onclick = () => { play("tap"); show(idea).catch(() => {}); }; }
  li.append(face, el("b", idea.name), el("span", title(idea.zone)), el("p", idea.text));
  if (!real) return li;
  const by = el("div", "");
  by.className = "by";
  by.append(el("time", ago(idea.t)));
  if (mine.has(idea.id)) { li.classList.add("mine"); by.append(el("strong", "Yours")); } else {
    const b = el("button", told.has(idea.id) ? "Reported" : "Report");
    b.type = "button"; b.disabled = told.has(idea.id);
    b.setAttribute("aria-label", `Report ${idea.name}`);
    b.onclick = async () => {
      if (b.textContent === "Report") { b.textContent = "Is it mean or unsafe? Press again"; return; }
      b.disabled = true; b.textContent = "Reported"; told.add(idea.id); note("welters-ideas-told", told);
      try { await ask({ report: idea.id }); } catch { b.disabled = false; b.textContent = "Report"; told.delete(idea.id); note("welters-ideas-told", told); }
    };
    by.append(b);
  }
  li.append(by);
  return li;
};

// ---------------------------------------------------------- everybody's ideas
let ideas = [], shown = PAGE;
const draw = (fresh) => {
  $("ideas").replaceChildren(...ideas.slice(0, shown).map((i) => { const li = card(i, true); if (i.id === fresh) li.classList.add("fresh"); return li; }));
  $("count").textContent = ideas.length ? `${ideas.length.toLocaleString("en-US")} idea${ideas.length === 1 ? "" : "s"}` : "";
  $("more").hidden = ideas.length <= shown;
};
$("more").onclick = () => { shown += PAGE; draw(); };
const load = async () => {
  const wait = $("wait");
  wait.hidden = false; wait.textContent = "Getting the ideas.";
  try {
    ideas = (await ask()).ideas;
    wait.hidden = ideas.length > 0;
    wait.textContent = "No ideas yet. Yours can be the first!";
    draw();
  } catch {
    wait.textContent = "The ideas didn't load. ";
    const b = el("button", "Try again");
    b.type = "button"; b.className = "btn plain"; b.onclick = load;
    wait.append(b);
  }
};

// ------------------------------------------------------------------ the form
const form = $("idea"), name = $("i-name"), zone = $("i-zone"), text = $("i-text"), no = $("i-no"), done = form.querySelector("[type=submit]");
zone.append(...[...ZONES.map((z) => z.name), NEW].map((z) => { const o = el("option", title(z)); o.value = z; return o; }));
const opened = Date.now();
const now = () => ({ name: name.value.trim(), zone: zone.value, text: text.value.trim() });
let mixing = 0;
const look = () => {
  const i = now(), idea = { name: i.name || name.placeholder, zone: i.zone, text: i.text || text.placeholder }, li = card(idea), old = $("preview").querySelector("i");
  // Their card keeps the body it has until the one for the new words is made.
  if (old?.className === "own") { const face = li.querySelector("i"); face.className = "own"; face.style.cssText = old.style.cssText; }
  $("preview").replaceChildren(li);
  clearTimeout(mixing);
  if (able) mixing = setTimeout(() => colorIn(li.querySelector("i"), idea), old ? 650 : 0);
  const left = text.maxLength - text.value.length;
  $("i-left").textContent = `${left} letter${left === 1 ? "" : "s"} left`;
};
const refuse = (why, field) => { no.textContent = why; no.hidden = false; play("pop", -4); field?.focus(); };
form.addEventListener("input", () => { no.hidden = true; look(); });
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const i = now();
  if (i.name.length < 2) return refuse("Give your Welter a name first.", name);
  if (ZONES.some((z) => z.list.some((w) => w[0] === i.name.toUpperCase()))) return refuse(`${title(i.name)} is already in the game. Pick a new name.`, name);
  if (i.text.length < 8) return refuse("Say a little more about it.", text);
  no.hidden = true; done.disabled = true; done.textContent = "Sending";
  const posting = ask({ ...i, website: form.website.value, took: Date.now() - opened }).catch(() => ({ no: "That didn't send. Your words are still here, so press Done again." }));
  // It is put together on the whole screen while it is sent, in the area they chose.
  const shown = able ? show(i, { sent: posting.then((b) => (b.no ? null : b.wait ? "We read ideas like this one ourselves before they show." : "Everybody can see it now!")), go: "See everybody's ideas", again: "Make another" }).catch(() => "no") : null;
  const back = await posting;
  done.disabled = false; done.textContent = "Done";
  if (back.no) return refuse(back.no, back.field === "name" ? name : back.field === "text" ? text : null);
  name.value = text.value = ""; look();
  if (back.wait) { const left = shown ? await shown : "no"; if (left === "again") { $("make").scrollIntoView(); name.focus({ preventScroll: true }); } else if (left === "no") say("cool", "Thanks! We read ideas like this one ourselves before they show.", 8); return; }
  mine.add(back.idea.id); note("welters-ideas-mine", mine);
  ideas = [back.idea, ...ideas.filter((o) => o.id !== back.idea.id)];
  $("wait").hidden = true; draw(back.idea.id);
  const pressed = shown ? await shown : "no";
  if (pressed === "again") { $("make").scrollIntoView(); name.focus({ preventScroll: true }); return; }
  if (pressed === "no") { play("shoe"); say("wow", `${back.idea.name}! Everybody can see it now.`, 6); }
  $("all").scrollIntoView();
});
/** Puts a Welter from the inventor in the form. False if that would wipe out what the visitor wrote, unless they said so. */
let given = "";
export const fill = (idea, sure) => {
  const own = name.value.trim() + text.value.trim();
  if (own && own !== given && !sure) return false;
  name.value = idea.name; zone.value = idea.zone; text.value = idea.text; given = idea.name + idea.text;
  no.hidden = true; look();
  $("make").scrollIntoView(); done.focus({ preventScroll: true });
  return true;
};
look();
load();
