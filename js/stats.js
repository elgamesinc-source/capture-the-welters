// The stats page: numbers from stats-data.js (tools/build_stats.py writes it).
import S from "./stats-data.js";

const $ = (s) => document.querySelector(s);
const n = (v) => Math.round(v).toLocaleString("en-US");
const day = (d, long) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", long ? { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" } : { month: "short", day: "numeric", timeZone: "UTC" });
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Every [data-n] counts up to its number the first time it is seen.
const values = { ...S, peak: S.peak.players };
const look = new IntersectionObserver((seen) => seen.forEach((e) => {
  if (!e.isIntersecting) return;
  look.unobserve(e.target);
  const to = values[e.target.dataset.n], from = performance.now();
  if (calm) return;
  let done = false;
  const end = () => { done = true; e.target.textContent = n(to); };
  const step = () => {
    if (done) return;
    const u = Math.min((performance.now() - from) / 1100, 1);
    e.target.textContent = n(to * (1 - (1 - u) ** 4));
    if (u < 1) requestAnimationFrame(step); else end();
  };
  step();
  setTimeout(end, 1200); // a browser may stop drawing half way: the real number always stands
}), { threshold: 0.4 });
for (const el of document.querySelectorAll("[data-n]")) { el.textContent = n(values[el.dataset.n]); look.observe(el); }

$("#dollars").textContent = "$" + S.dollars.toFixed(2);
$("#through").textContent = day(S.through, true);
$("#updated").textContent = new Date(S.updated).toLocaleString([], { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
$("#peakday").textContent = day(S.peak.at.slice(0, 10), true);

// ------------------------------------------------------------- the charts
// The top of the scale and how many steps it has, so every line is a round number.
const nice = (most) => { const p = 10 ** Math.floor(Math.log10(most)); const [k, steps] = [[1, 4], [1.5, 3], [2, 4], [2.5, 5], [3, 3], [4, 4], [5, 5], [6, 3], [8, 4], [10, 5]].find(([k]) => k * p >= most); return [k * p, steps]; };
const short = (v) => v >= 1000 ? (v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "K" : n(v);
function chart(box, key, kind, unit) {
  const days = S.days.filter((d) => d[key] != null), plot = box.querySelector(".plot"), tip = box.querySelector(".peek");
  const [top, steps] = nice(Math.max(...days.map((d) => d[key])));
  let w = 0;
  const draw = () => {
    w = plot.clientWidth;
    const h = plot.clientHeight, L = 46, B = 28, T = 10, W = w - L - 4, H = h - B - T;
    const x = (i) => L + (i + 0.5) * W / days.length, y = (v) => T + H - v / top * H;
    let out = `<svg width="${w}" height="${h}" aria-hidden="true">`;
    for (let k = 0; k <= steps; k++) { const v = top * k / steps; out += `<line class="${k ? "grid" : "base"}" x1="${L}" x2="${w - 4}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${short(v)}</text>`; }
    const gap = Math.ceil(70 / (W / days.length));
    for (let i = days.length - 1; i >= 0; i -= gap) if (x(i) > L + 18) out += `<text x="${Math.min(x(i), w - 24)}" y="${h - 6}" text-anchor="middle">${day(days[i].d)}</text>`;
    if (kind === "bars") {
      const bw = Math.max(W / days.length - 2, 1.5), r = Math.min(4, bw / 2);
      days.forEach((d, i) => { const v = d[key]; if (!v) return; const hh = Math.max(y(0) - y(v), 2), a = x(i) - bw / 2, t = y(0) - hh, q = Math.min(r, hh); out += `<path class="mark" data-i="${i}" d="M${a} ${y(0)}V${t + q}Q${a} ${t} ${a + q} ${t}H${a + bw - q}Q${a + bw} ${t} ${a + bw} ${t + q}V${y(0)}Z"/>`; });
    } else {
      const line = days.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[key]).toFixed(1)}`).join("");
      out += `<path class="wash" d="${line}L${x(days.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z"/><path class="line" d="${line}"/><circle class="dot" r="5" cx="${x(days.length - 1)}" cy="${y(days.at(-1)[key])}"/>`;
    }
    plot.innerHTML = out + `<line class="hair" y1="${T}" y2="${y(0)}" hidden/></svg>`;
    plot.at = (px) => Math.max(0, Math.min(days.length - 1, Math.floor((px - L) / (W / days.length))));
    plot.x = x;
  };
  let on = -1;
  const show = (i) => {
    on = i;
    const d = days[i];
    tip.hidden = false;
    tip.innerHTML = `<b>${n(d[key])}</b> ${unit}<span>${day(d.d, true)}</span>`;
    tip.style.left = Math.max(70, Math.min(w - 70, plot.x(i))) + "px";
    plot.querySelectorAll(".mark").forEach((m) => m.classList.toggle("hot", +m.dataset.i === i));
    const hair = plot.querySelector(".hair");
    if (kind === "line") { hair.removeAttribute("hidden"); hair.setAttribute("x1", plot.x(i)); hair.setAttribute("x2", plot.x(i)); }
  };
  const hide = () => { tip.hidden = true; on = -1; plot.querySelectorAll(".hot").forEach((m) => m.classList.remove("hot")); plot.querySelector(".hair").setAttribute("hidden", ""); };
  plot.addEventListener("pointermove", (e) => show(plot.at(e.clientX - plot.getBoundingClientRect().left)));
  plot.addEventListener("pointerdown", (e) => show(plot.at(e.clientX - plot.getBoundingClientRect().left)));
  plot.addEventListener("pointerleave", hide);
  plot.addEventListener("blur", hide);
  plot.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault(); show(Math.max(0, Math.min(days.length - 1, (on < 0 ? days.length - 1 : on) + (on < 0 ? 0 : move))));
  });
  new ResizeObserver(() => { if (plot.clientWidth !== w) { draw(); hide(); } }).observe(plot);
  draw();
}
chart($("#robux-chart"), "robux", "bars", "Robux");
chart($("#players-chart"), "players", "bars", "players");
chart($("#visits-chart"), "visits", "line", "visits");

// The same numbers as a table.
$("#days").innerHTML = [...S.days].reverse().map((d) => `<tr><th scope="row">${day(d.d)}</th><td>${d.robux ? n(d.robux) : "0"}</td><td>${d.players == null ? "" : n(d.players)}</td><td>${d.visits == null ? "" : n(d.visits)}</td></tr>`).join("");

// ------------------------------------------------------- most caught Welters
const COLUMNS = 6;
$("#top").innerHTML = S.animals.map(([name, count]) => {
  const up = name.toUpperCase(), z = ZONES.findIndex((zone) => zone.list.some((w) => w[0] === up));
  if (z < 0) return "";
  const at = ZONES[z].list.findIndex((w) => w[0] === up), rows = ZONES[z].rows;
  return `<li><i style="background-image:url(img/zones/${String(z + 1).padStart(2, "0")}.webp);background-size:${COLUMNS * 100}% ${rows * 100}%;background-position:${(at % COLUMNS) / (COLUMNS - 1) * 100}% ${rows > 1 ? Math.floor(at / COLUMNS) / (rows - 1) * 100 : 0}%"></i><b>${up}</b><em>${n(count)}</em></li>`;
}).join("");
