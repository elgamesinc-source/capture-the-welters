// The website's moving parts. Everything to read is in the HTML; this adds the
// countdown, the Welter index and the film's button.
{
  const $ = (id) => document.getElementById(id);

  // What is next. The first one that is not over shows on the home page.
  // `starts`: seconds since 1970, one for each time it runs; `lasts`: seconds.
  const NEXT = [
    { id: "newyear", starts: [1798779600, 1798790400], lasts: 900 },
    { id: "gildhorn", starts: [1798916400], lasts: 7 * 86400 },
  ];
  const now = () => Date.now() / 1000;
  const over = (one) => now() > one.starts[one.starts.length - 1] + one.lasts;
  const tick = () => {
    for (const one of NEXT) for (const card of document.querySelectorAll(`[data-soon=${one.id}]`)) card.hidden = over(one);
    const band = $("soonband");
    if (band) band.hidden = NEXT.every(over);
    const next = NEXT.find((one) => !over(one));
    for (const one of NEXT) { const box = $("next-" + one.id); if (box) box.hidden = one !== next; }
    const box = next && $("next-" + next.id);
    if (!box) return;
    const running = next.starts.some((at) => now() >= at && now() < at + next.lasts);
    const at = next.starts.find((start) => now() < start);
    box.querySelector(".clock").hidden = running;
    box.querySelector(".live").hidden = !running;
    if (running || !at) return;
    const left = Math.max(0, Math.floor(at - now()));
    const parts = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
    box.querySelectorAll(".clock b").forEach((b, i) => { b.textContent = parts[i]; });
  };
  // Start times in the visitor's own time zone.
  for (const el of document.querySelectorAll("[data-at]")) {
    el.textContent = new Date(el.dataset.at * 1000).toLocaleString([], { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  tick();
  setInterval(tick, 1000);

  // The index.
  const pack = $("pack");
  if (pack && window.ZONES) {
    const COLUMNS = 6;
    const shown = new Set();
    let zone = 0;
    const tabs = $("zones");
    const card = (z, at, best) => {
      const [name, rarity, pay] = ZONES[z].list[at];
      const hid = best && !shown.has(name);
      const li = document.createElement("li");
      if (hid) li.className = "hid";
      const pic = document.createElement("i");
      const rows = ZONES[z].rows;
      pic.style.backgroundImage = `url(img/zones/${String(z + 1).padStart(2, "0")}.webp)`;
      pic.style.backgroundSize = `${COLUMNS * 100}% ${rows * 100}%`;
      pic.style.backgroundPosition = `${(at % COLUMNS) / (COLUMNS - 1) * 100}% ${rows > 1 ? Math.floor(at / COLUMNS) / (rows - 1) * 100 : 0}%`;
      const b = document.createElement("b");
      b.textContent = hid ? "???" : name;
      const tag = document.createElement("span");
      tag.className = rarity;
      tag.textContent = rarity[0] + rarity.slice(1).toLowerCase();
      const em = document.createElement("em");
      em.textContent = hid ? "Tap to reveal" : `${pay} a second`;
      li.append(pic, b, tag, em);
      if (hid) {
        const button = document.createElement("button");
        button.setAttribute("aria-label", `Reveal the rarest Welter in ${ZONES[z].name}`);
        button.onclick = () => { shown.add(name); li.replaceWith(card(z, at, best)); };
        li.append(button);
      } else {
        // (js/app.js opens it in 3D, where the browser can.)
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.welter = name;
        button.setAttribute("aria-label", `See ${name.toLowerCase()} in 3D`);
        li.append(button);
      }
      return li;
    };
    const draw = () => {
      const find = $("find").value.trim().toUpperCase();
      const cards = [];
      if (find) {
        ZONES.forEach((z, i) => z.list.forEach((one, at) => { if (one[0].includes(find)) cards.push(card(i, at, false)); }));
      } else {
        ZONES[zone].list.forEach((_, at) => cards.push(card(zone, at, at === ZONES[zone].list.length - 1)));
      }
      pack.replaceChildren(...cards.slice(0, 60));
      $("zone-name").textContent = find ? `Found ${cards.length}` : ZONES[zone].name;
      $("zone-note").textContent = find ? (cards.length ? "In every zone" : "No Welter has that name") : ZONES[zone].power > 0 ? `Opens at ${ZONES[zone].power.toLocaleString("en-US")} POWER` : "Where everybody starts";
      [...tabs.children].forEach((b, i) => b.setAttribute("aria-pressed", String(!find && i === zone)));
    };
    ZONES.forEach((z, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = z.name;
      b.onclick = () => { zone = i; $("find").value = ""; draw(); };
      tabs.append(b);
    });
    $("find").addEventListener("input", draw);
    draw();
  }

  // A link to a section from the other page lands on it. Smooth scrolling waits
  // for that: a browser drops a smooth scroll that starts while a page loads.
  addEventListener("load", () => {
    const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (to && scrollY < 10) to.scrollIntoView();
    requestAnimationFrame(() => document.documentElement.classList.add("ready"));
  });

  // The film plays by itself unless the visitor asked for less motion.
  const film = $("film");
  if (film) {
    const button = $("film-button");
    const say = () => { button.textContent = film.paused ? "Play the clip" : "Pause the clip"; };
    film.addEventListener("play", say);
    film.addEventListener("pause", say);
    button.onclick = () => (film.paused ? film.play().catch(() => {}) : film.pause());
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) film.play().catch(() => {});
    say();
  }
}
