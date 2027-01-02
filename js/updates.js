// The updates that write themselves (tools/updates_auto.py puts them in
// updates-data.js). On the Updates page each goes in by its date, above the
// ones written by hand; on the home page the newest three of all get a card.
import news from "./updates-data.js";

const make = (tag, text, more) => Object.assign(document.createElement(tag), text === undefined ? {} : { textContent: text }, more);
const day = (date, month) => new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { month, day: "numeric", timeZone: "UTC" });
const picture = (one, alt) => make("img", undefined, { src: `img/${one.img}.webp`, width: 1200, height: 675, alt });
const dateOf = (el) => (el.querySelector("time") || {}).dateTime || "";

const log = document.querySelector("#log");
if (log) {
  for (const one of [...news.posts].reverse()) {
    const article = make("article", undefined, { id: one.id });
    const when = make("div", undefined, { className: "when" });
    when.append(make("b", day(one.date, "short")), make("time", one.date.slice(0, 4), { dateTime: one.date }));
    const words = make("div"), list = make("ul");
    for (const [name, text] of one.items) {
      const li = make("li");
      li.append(make("b", name), " " + text);
      list.append(li);
    }
    words.append(make("h2", one.title), picture(one, one.alt), list);
    article.append(when, words);
    log.insertBefore(article, [...log.querySelectorAll("article")].find((old) => dateOf(old) <= one.date) || null);
  }
  // A link to one of them: it was not there yet when the page opened.
  const to = news.posts.some((one) => "#" + one.id === location.hash) && document.getElementById(location.hash.slice(1));
  if (to) to.scrollIntoView();
}

const row = document.querySelector(".news .row");
if (row) {
  for (const one of news.posts.slice(0, 3).reverse()) {
    const card = make("a", undefined, { href: `updates.html#${one.id}` });
    card.append(Object.assign(picture(one, ""), { loading: "lazy" }), make("h3", one.title), make("time", day(one.date, "long"), { dateTime: one.date }));
    row.insertBefore(card, [...row.children].find((old) => dateOf(old) <= one.date) || null);
  }
  [...row.children].slice(3).forEach((old) => old.remove());
}
