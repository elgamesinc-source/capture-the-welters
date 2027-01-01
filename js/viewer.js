// One Welter in 3D: spin it, dress it, make it run, and see what it pays.
import { COATS, coatOf } from "./coats.js";
import { Boxes, Stage, loop, rgb } from "./gl.js";
import { Actor, Bits, PARTY, animalOf, auras, light, lookOf, prop, shade } from "./world.js";
import { MUTATIONS, WELTERS, money, nice, payOf, save, sizeOf } from "./save.js";
import { play } from "./sound.js";

const $ = (s, el = document) => el.querySelector(s);
let box, stage, actor, now = { name: "", coat: "plain", muts: [] }, turn = 0.6, tip = 0.16, spin = 0.35, held = null, doing = "stand", doneAt = 0, list = [], running;
const boxes = new Boxes(900), bits = new Bits();

const build = () => {
  box = document.createElement("dialog");
  box.className = "viewer";
  box.setAttribute("aria-label", "Welter in 3D");
  box.innerHTML = `
  <div class="stage"><canvas tabindex="0" role="img" aria-label="A Welter in 3D. Drag or use the arrow keys to turn it."></canvas>
    <p class="hint">Drag to spin. Tap to make it jump.</p>
    <button class="go prev" type="button" aria-label="Welter before">‹</button><button class="go after" type="button" aria-label="Next Welter">›</button>
    <div class="do" role="group" aria-label="Make it move"><button type="button" data-do="stand">Stand</button><button type="button" data-do="walk">Walk</button><button type="button" data-do="run">Run</button><button type="button" data-do="buck">Buck</button><button type="button" data-do="roar">Roar</button></div>
  </div>
  <div class="panel">
    <div class="who"><h2></h2><p><span class="tag"></span> <em></em></p></div>
    <div class="pays"><b></b><small></small></div>
    <h3>Coat: <span class="coat"></span></h3><div class="swatches" role="group" aria-label="Coats"></div>
    <h3>Mutations</h3><div class="chips" role="group" aria-label="Mutations"></div>
    <div class="ends"><button class="btn" type="button" data-pic>Save a picture</button><button class="btn plain" type="button" data-link>Copy link</button></div>
  </div>
  <button class="shut" type="button" aria-label="Close">×</button>`;
  document.body.append(box);
  const swatches = $(".swatches", box), chips = $(".chips", box);
  for (const coat of COATS) {
    const b = document.createElement("button");
    b.type = "button"; b.title = `${coat.name}, ${coat.mult}x`; b.setAttribute("aria-label", `${coat.name}, pays ${coat.mult} times`); b.style.setProperty("--c", coat.tone); b.dataset.coat = coat.id;
    b.onclick = () => { now.coat = coat.id; actor.coat = coat.id; actor.flash = 0.9; hop(); play("yank", Math.floor(coat.rung / 4)); burst([rgb(coat.tone), [1, 1, 1]]); tell(); };
    swatches.append(b);
  }
  for (const m of MUTATIONS) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = `${m.name} ${m.mult}x`; b.style.setProperty("--c", m.tone); b.dataset.mut = m.id;
    b.onclick = () => { const on = now.muts.includes(m.id); now.muts = on ? now.muts.filter((id) => id !== m.id) : [...now.muts, m.id]; actor.muts = now.muts; if (on) play("tap"); else { actor.flash = 0.9; hop(); play("good"); burst([rgb(m.tone), [1, 1, 1]]); } tell(); };
    chips.append(b);
  }
  $(".shut", box).onclick = () => box.close();
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => { running.hold(true); if (location.hash.startsWith("#welter=")) history.replaceState(null, "", location.pathname + location.search); });
  $(".prev", box).onclick = () => step(-1);
  $(".after", box).onclick = () => step(1);
  box.querySelectorAll("[data-do]").forEach((b) => { b.onclick = () => act(b.dataset.do); });
  $("[data-pic]", box).onclick = picture;
  $("[data-link]", box).onclick = async (e) => {
    const b = e.currentTarget, link = location.origin + location.pathname.replace(/updates\.html$/, "") + hash();
    try { await navigator.clipboard.writeText(link); b.textContent = "Copied!"; } catch { b.textContent = "Link is up top"; history.replaceState(null, "", hash()); }
    setTimeout(() => { b.textContent = "Copy link"; }, 1800);
  };
  const canvas = $("canvas", box);
  stage = new Stage(canvas);
  canvas.addEventListener("pointerdown", (e) => { held = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; held.far += Math.abs(dx) + Math.abs(dy); turn += dx * 0.011; spin = dx * 0.5; tip = Math.max(-0.05, Math.min(0.9, tip + dy * 0.006)); held.x = e.clientX; held.y = e.clientY; $(".hint", box).classList.add("off"); });
  const up = () => { if (held && held.far < 8) { hop(); play("hop"); burst(PARTY); } held = null; };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => { held = null; });
  box.addEventListener("keydown", (e) => { if (e.target !== canvas) return; if (e.key === "ArrowLeft") turn -= 0.25; else if (e.key === "ArrowRight") turn += 0.25; else if (e.key === " " || e.key === "Enter") { hop(); play("hop"); } else return; e.preventDefault(); });
  running = loop(canvas, frame);
};
const hash = () => `#welter=${[now.name.toLowerCase().replace(/ /g, "-"), now.coat, ...now.muts].join(",")}`;
const hop = () => { if (actor) { actor.joy = 0; } };
const burst = (colors) => { if (actor) bits.burst([0, actor.tall * actor.scale * 0.5, 0], 34, colors, { speed: 13, up: 13, s: 0.6, glow: 0.5, floor: 0.2 }); };
const act = (what) => { doing = what; doneAt = 0; if (what === "roar") play("roar", 18 / Math.max(8, actor.tall * actor.scale)); else play("tap"); box.querySelectorAll("[data-do]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.do === what))); };

const tell = () => {
  const w = WELTERS.get(now.name), zone = window.ZONES[w.zone];
  $("h2", box).textContent = nice(now.name);
  const tag = $(".tag", box); tag.textContent = nice(w.rarity); tag.className = `tag ${w.rarity}`;
  $("em", box).textContent = `${nice(zone.name)} zone${save.caught[now.name] ? ", caught here" : ""}`;
  $(".pays b", box).textContent = `${money(payOf(now.name, now.coat, now.muts))} a second`;
  $(".pays small", box).textContent = "Fully grown, at a normal starting size. Big ones pay more.";
  $(".coat", box).textContent = `${coatOf(now.coat).name}, ${coatOf(now.coat).mult}x`;
  box.querySelectorAll("[data-coat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.coat === now.coat)));
  box.querySelectorAll("[data-mut]").forEach((b) => b.setAttribute("aria-pressed", String(now.muts.includes(b.dataset.mut))));
  const look = lookOf(w.zone);
  $(".stage", box).style.background = `linear-gradient(${look.top},${look.low} 78%)`;
};
const step = (by) => { const at = list.indexOf(now.name); play("tap"); show(list[(at + by + list.length) % list.length], now.coat, now.muts, list); };

let scene = null, sceneZone = -1, dolly = 1;
const dress = (zone) => {
  if (zone === sceneZone) return;
  sceneZone = zone; scene = new Boxes(260);
  const look = lookOf(zone);
  for (let i = 0; i < 3; i++) { const s = 26 - i * 1.6; scene.push(0, -0.6 - i * 1.2, 0, s, 1.2, s, i === 0 ? look.ground : shade(i === 1 ? [0.55, 0.34, 0.18] : [0.42, 0.25, 0.13], 1), null, 0, 1, i === 0 ? 2 : 2); }
  [[-10.5, -10.5], [10.5, -10.5]].forEach(([x, z], i) => prop(scene, look, x, 0, z, 0.8, i + 1));
};
const frame = (dt, t) => {
  if (!actor) return;
  stage.fit();
  const big = sizeOf(actor.muts);
  if (!held) { turn += spin * dt; spin += (0.35 - spin) * Math.min(1, dt * 1.5); }
  doneAt += dt;
  actor.input = { speed: doing === "walk" ? 7 : doing === "run" ? actor.pace : 0 };
  if (doing === "buck") actor.input.buck = { u: (doneAt % 1.5) / 1.15 >= 1 ? 1 : (doneAt % 1.5) / 1.15, side: Math.floor(doneAt / 1.5) % 2 ? 1 : -1 };
  if (doing === "roar") { const u = Math.min(1, doneAt / 1.3); actor.input.roar = Math.sin(u * Math.PI); if (u >= 1) act("stand"); }
  if (actor.joy !== undefined) { actor.joy += dt * 1.7; if (actor.joy >= 1) actor.joy = undefined; else actor.input.joy = actor.joy; }
  const grow = actor.grow = (actor.grow || big) + (big - (actor.grow || big)) * Math.min(1, dt * 5);
  actor.k = grow / big;
  // The whole animal in the picture, whatever its shape.
  const fov = 34, tall = actor.tall * grow, girth = Math.hypot(actor.wide, actor.long) * grow, narrow = Math.min(1, stage.aspect);
  const far = Math.max(tall * 1.3, girth * 1.05 / Math.max(0.6, stage.aspect), 11 / narrow) / (2 * Math.tan(fov * Math.PI / 360)) + girth * 0.5;
  dolly += (far - dolly) * Math.min(1, dolly === 1 ? 1 : dt * 5);
  const y = tall * 0.48;
  stage.begin([0, y + Math.sin(tip + 0.08) * dolly, Math.cos(tip + 0.08) * dolly], [0, y, 0], fov, 0.5, 600);
  actor.yaw = turn;
  actor.step(dt);
  boxes.clear();
  // The island under it turns with it.
  const s = Math.max(1, Math.min(2.6, girth / 20)), c = Math.cos(turn), d = Math.sin(turn);
  for (let i = 0; i < scene.count; i++) { const o = i * 15, v = scene.data, x = v[o] * s, z = v[o + 2] * s; boxes.push(x * c + z * d, v[o + 1] * s, -x * d + z * c, v[o + 3] * s, v[o + 4] * s, v[o + 5] * s, [v[o + 9], v[o + 10], v[o + 11]], [v[o + 6], v[o + 7] + turn, v[o + 8]], v[o + 13], 1, 0); }
  stage.drawBoxes(boxes);
  actor.draw(stage);
  boxes.clear();
  auras(boxes, actor, t);
  bits.step(dt, boxes);
  stage.drawBoxes(boxes);
};

// The picture: this view with its name under it.
const picture = () => {
  frame(0, performance.now() / 1000);
  const src = stage.canvas, w = 1200, h = 1200, c = document.createElement("canvas"), x = c.getContext("2d"), zone = WELTERS.get(now.name).zone, look = lookOf(zone);
  c.width = w; c.height = h;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, look.top); g.addColorStop(0.8, look.low); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const side = Math.min(src.width, src.height), k = Math.max(w / src.width, 1000 / src.height); x.drawImage(src, (w - src.width * k) / 2, (1000 - src.height * k) / 2, src.width * k, src.height * k);
  x.fillStyle = "#0b1a4a"; x.fillRect(0, 1000, w, 200);
  x.textAlign = "center"; x.fillStyle = "#ffc21a"; let size = 84; const title = [...now.muts.map(nice), now.coat === "plain" ? "" : coatOf(now.coat).name, nice(now.name)].filter(Boolean).join(" ");
  do { x.font = `${size -= 4}px "Luckiest Guy", Impact, sans-serif`; } while (x.measureText(title).width > w - 90 && size > 24);
  x.fillText(title, w / 2, 1092);
  x.fillStyle = "#fff"; x.font = "800 36px Nunito, sans-serif"; x.fillText(`${money(payOf(now.name, now.coat, now.muts))} a second in Capture the Welters`, w / 2, 1154);
  void side;
  c.toBlob((blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${title.toLowerCase().replace(/ /g, "-")}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  play("good");
};

export const show = async (name, coat = "plain", muts = [], among = null) => {
  const w = WELTERS.get(name);
  if (!w) return;
  if (!box) build();
  list = among || window.ZONES[w.zone].list.map((one) => one[0]);
  now = { name, coat, muts: [...muts] };
  box.classList.add("busy");
  if (!box.open) { box.showModal(); running.hold(false); dolly = 1; }
  tell();
  try {
    const animal = await animalOf(name);
    if (now.name !== name) return;
    dress(w.zone); light(stage, lookOf(w.zone));
    actor = new Actor(animal, { coat: now.coat, muts: now.muts });
    actor.flash = 0.6; hop(); act("stand");
  } catch { $(".hint", box).textContent = "This Welter would not load. Try again in a moment."; $(".hint", box).classList.remove("off"); }
  box.classList.remove("busy");
};
// A link to one: #welter=galaxiath,celestial,storm
export const fromLink = () => {
  const m = /^#welter=([^&]+)/.exec(decodeURIComponent(location.hash));
  if (!m) return;
  const [name, coat, ...muts] = m[1].split(",");
  const key = name.toUpperCase().replace(/-/g, " ");
  if (WELTERS.has(key)) show(key, coatOf(coat).id, muts.filter((id) => MUTATIONS.some((one) => one.id === id)));
};
