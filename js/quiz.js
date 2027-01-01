// Which Welter are you? Five taps, then one of all of them in 3D. Nothing that
// is picked is kept or sent anywhere.
import { COATS } from "./coats.js";
import { WELTERS } from "./save.js";
import { play } from "./sound.js";
import { show } from "./viewer.js";

// [question, [answer, ...what it leans to]]. Zones by number (0 is Farm).
const ASK = [
  ["Pick a place to nap", [["A haystack", [0, 4, 6]], ["A warm beach", [2, 8, 12]], ["Deep in a cave", [14, 16, 15]], ["On a cloud", [20, 21, 10]], ["A pile of candy", [11, 17, 5]], ["Next to a volcano", [18, 19, 13]]]],
  ["Somebody throws a lasso at you", [["Dodge it", 0], ["Bite the rope", 1], ["Pull them in", 2], ["Act like you did not see it", 3]]],
  ["What do you do first at a party?", [["Find the snacks", 0], ["Dance", 1], ["Break something by accident", 2], ["Hide, then jump out", 3]]],
  ["Your friends say you are", [["Loud", 0], ["Chill", 1], ["Chaos", 2], ["Secretly the boss", 3]]],
  ["Pick a power", [["Lava breath", ["magma", "inferno", "crimson"]], ["Lightning feet", ["voltage", "stormborn", "cyber"]], ["Turning invisible", ["wraith", "shadow", "void"]], ["Everything I touch turns gold", ["alpha", "celestial", "eclipse"]], ["Ice armor", ["glacier", "diamond", "chrome"]], ["Glowing in the dark", ["radioactive", "galaxy", "legend"]]]],
];
let box;
export const open = () => {
  if (!box) { box = document.createElement("dialog"); box.className = "quiz"; box.setAttribute("aria-label", "Which Welter are you?"); document.body.append(box); box.addEventListener("click", (e) => { if (e.target === box) box.close(); }); }
  const said = [];
  const next = () => {
    if (said.length === ASK.length) {
      const zone = ASK[0][1][said[0]][1][said[1] % 3], list = window.ZONES[zone].list, n = said.reduce((sum, v, i) => sum * 5 + v * (i + 3) + 7, 11), name = list[n % list.length][0], coats = ASK[4][1][said[4]][1];
      box.close(); play("win", 4);
      show(name, COATS.find((c) => c.id === coats[(said[2] + said[3]) % 3]).id, [], [name, ...list.map((one) => one[0]).filter((o) => o !== name && WELTERS.has(o))]).then(() => { const h = document.querySelector(".viewer .hint"); h.textContent = "This is you. Save a picture or copy the link for a friend."; h.classList.remove("off"); });
      return;
    }
    const [words, answers] = ASK[said.length];
    box.innerHTML = `<p class="count">${said.length + 1} of ${ASK.length}</p><h2></h2><div class="answers"></div><button class="shut" type="button" aria-label="Close">×</button>`;
    box.querySelector("h2").textContent = words;
    box.querySelector(".shut").onclick = () => box.close();
    answers.forEach(([text], i) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn plain"; b.textContent = text; b.onclick = () => { said.push(i); play("pop", said.length * 2); next(); }; box.querySelector(".answers").append(b); });
    if (box.open) box.querySelector(".answers button").focus({ preventScroll: true });
  };
  next();
  box.showModal();
};
