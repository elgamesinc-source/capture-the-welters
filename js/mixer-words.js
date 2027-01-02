// What the words in an invented Welter's line look like on its body: js/mixer.js
// reads these. The words themselves are in js/inventor-words.js; after a change
// there, tools/check_mixer.mjs says which ones have no look here yet.

// An animal's word: whose head it takes (the kinds in mixer-data.js).
// body: its body says what it is, more than its head. two: stands on two legs.
const like = (kinds, more) => ({ kinds: kinds.split(" "), ...more });
export const LIKE = {
  rooster: like("rooster", { two: true }), goat: like("goat"), hog: like("pig"), bull: like("bull"), sheepdog: like("dog"), donkey: like("horse"),
  bear: like("bear"), fox: like("fox"), deer: like("deer"), badger: like("badger"), squirrel: like("squirrel"), wolf: like("wolf"),
  crab: like("crab", { body: true }), seagull: like("heron", { two: true }), seal: like("seal", { body: true }), pelican: like("heron", { two: true }), turtle: like("turtle", { body: true }), walrus: like("walrus"),
  frog: like("frog"), alligator: like("crocodile"), lizard: like("lizard"), heron: like("heron", { two: true }), snake: like("snake"),
  lion: like("lion"), rhino: like("rhino"), elephant: like("elephant"), zebra: like("horse", { look: { stripes: ["#2a2430", 7, 3] } }), cheetah: like("cat", { look: { spots: ["#3a2418", 5, 0.5] } }), hyena: like("hyena"),
  toad: like("frog"), snail: like("turtle", { body: true }), beetle: like("beetle", { body: true }), hedgehog: like("hedgehog", { body: true }), boar: like("pig"), bat: like("bat", { two: true, wings: true }),
  scorpion: like("scorpion", { body: true }), camel: like("longneck horse"), jackal: like("dog"), hawk: like("hawk", { two: true }),
  panther: like("cat"), monkey: like("gorilla", { two: true }), parrot: like("parrot hawk", { two: true }), crocodile: like("crocodile"), gorilla: like("gorilla"),
  shark: like("shark"), octopus: like("octopus"), lobster: like("lobster crab", { body: true }), seahorse: like("seahorse"), eel: like("eel"), stingray: like("ray", { body: true }),
  ram: like("ram"), eagle: like("hawk", { two: true }), yak: like("bull"), "mountain lion": like("cat lion"),
  penguin: like("duck owl", { two: true }), "polar bear": like("bear"), "snow leopard": like("cat", { look: { spots: ["#5a6a8a", 5, 0.45] } }), elk: like("deer"),
  bunny: like("rabbit"), unicorn: like("unicorn"), pig: like("pig"),
  raptor: like("raptor", { two: true }), stegosaurus: like("stegosaurus", { body: true }), triceratops: like("triceratops"), pterodactyl: like("ptero", { two: true, wings: true }), "T rex": like("trex", { two: true }), brontosaurus: like("longneck"), dinosaur: like("trex raptor", { two: true }),
  griffin: like("griffin", { wings: true }), sphinx: like("lion"), minotaur: like("bull", { two: true }), hound: like("dog"),
  spider: like("spider", { body: true }), wasp: like("wasp", { two: true, wings: true }), mantis: like("mantis", { body: true }), centipede: like("centipede", { body: true }), moth: like("moth", { two: true, wings: true }),
  "black cat": like("cat"), raven: like("hawk", { two: true }), owl: like("owl", { two: true }), horse: like("horse"), dragon: like("dragon", { wings: true }),
  "robot dog": like("dog"), "teddy bear": like("bear"), "wind-up mouse": like("mouse"), "rocking horse": like("horse"), "toy soldier": like("golem", { two: true }), "rubber duck": like("duck", { two: true }),
  salamander: like("lizard"), phoenix: like("phoenix hawk", { two: true, wings: true }), tortoise: like("turtle", { body: true }),
  "robot wolf": like("wolf"), "robot spider": like("spider", { body: true }), "robot shark": like("shark"), "robot gorilla": like("gorilla"), "robot rhino": like("rhino"), "robot hawk": like("hawk", { two: true }),
  pegasus: like("horse", { wings: true }), whale: like("whale shark"), "space whale": like("whale shark"), "alien cat": like("cat"), "star wolf": like("wolf"), "moon rabbit": like("rabbit"),
  moose: like("deer"), stag: like("deer"), squid: like("octopus"), rabbit: like("rabbit"), golem: like("golem", { two: true }), titan: like("golem", { two: true }),
};

// Four sets of colors a zone: main, second, belly, and the bright one. In the order of zones.js.
export const PALETTES = `
e8a23c 8a4b22 fff0c9 e2382c/f4f0e4 3a3440 ffd9c4 f2b01e/d9573a f6d58a ffe9c0 ffcf2e/8fbf3f f2d16b fbf6d0 e8622c
3f8f3a 7a4a26 d8e8a0 f2a21e/a8622c 2f6e34 f0d9a8 9be02f/c9792e f0e0b8 fff2d6 d6402a/5a7a2e b98a4a e4e8b4 ff7a3c
ff7a4a ffe0a0 fff4dc 18c4d8/2ab5d9 f7e3a6 e9fbff ff5d6c/f2c14e e8744a fff3cf 2a8fe0/3ecfb0 ff9e7a f2fff4 ffd23a
6aa62c 3d5a24 dfe98c d8ff2e/4f8a6a 8a5f2c cfe6b0 ffb02e/8a9a2e 4a3a5c eef0a8 b04ae0/2f7a5a a6c83c d8f0b8 ff6a3c
e2a33a 6b3a1e fbe6b0 d8432a/c9682e f0d08a ffe8c4 2f2a38/d8c07a 4a3426 fff4d6 e8802a/b8502c e8b45a fbdcae 3fa35a
e23a3a fff2dc ffe2c0 5ee0c8/8a5ad8 f6d8f0 ece0ff 7dff6a/3f9a8a f27a4a e0f4dc ffd84a/c85a9a 6a4a86 ffe0ee 6af0ff
e8b85a a8522c fff0c4 1fb8b0/d4763a f4d69a ffe6c0 3a6ae0/c79a5a 5a3a2a f6e2b8 ffcc2a/b5463a f0c070 ffdcb0 2fc8a0
1f9c4a f2b01e d4f0a0 ff4a6a/2f7a3a d8502c e4eca8 ffd22e/e8642a 1f6a44 ffe4a8 3ad0ff/6ab82c 7a3a8a eef6b0 ff8a1e
ff5d7e 1a9ac8 ffe0d8 ffe14a/1fa8c8 ff9a3c d8fbff ff5ad0/7a4ae0 3ee0d0 eadcff ffb13d/ff9440 f6f6ff fff0da 2a6ae8
7d8ca3 4a5468 e6ecf4 4ab8ff/a0704a e9e4da f6ecd8 ffd03a/5a7fb0 f2f6ff e0ecff ff8a3a/8a8f6a 5a4a3e eeecd0 ffe14a
8fd4f5 ffffff f4fcff 2a8cff/eef7ff 5a9ad8 ffffff 5af0ff/5a86d8 d8efff f0f8ff ff9ad0/a8b8e8 3e5aa8 f6faff 6affea
ff8ac8 fff0f8 ffe4f2 5ad8ff/7a4528 ff9ac0 ffe2c8 fff06a/7ae0b8 ff7ab0 f4fff8 b45aff/ffb84a f0408a fff4d0 6af07a
5a9a3a d8a03a eef0b8 e8452a/c85a2e 3a4a3a f8dca8 ffd23a/3a8a9a e8c06a d8f0e0 ff6a2a/9a7a4a 4a6a2e f4e8c0 5ad0a0
cfc6a4 7a8a5a f4f0dc 2fd0c0/8f9a9a c8a04a e6eae4 ffb52e/b8a88a 4a7a8a f6ecd4 e8603a/6a8a78 e0d4a8 e4efdc ffd84a
2fa88a 20405a c8f5e0 b8ff3a/b83a6a 2a2440 ffd0dc ffc02e/4a6ae0 8ae04a d8e4ff ffe83a/c88a1e 4a2a1a ffe8a8 3ae8d8
6a4a9a 2f2a48 d8c8f0 ff8a1e/8ab0b8 4a5a7a e8f6f8 6aff9a/e8701e 3a2a4a ffdca8 9aff3a/5a4a8a a83a5a d0c4e8 5ae8ff
a45af0 5ad8ff f0dcff ff7af0/3ac0d8 e8f8ff dcfaff b86aff/e85aa8 6a3ab8 ffe0f4 7af8ff/5a6af0 b8a0ff e0e4ff 6affc8
f0322b 2f7bf5 ffe58f ffd22e/3fa9f5 ffc22e e8f6ff f0322b/2fbf4a f5822e e4ffd8 ffe83a/ffc22e e8408a fff6d0 2f7bf5
e8481e 3a2624 ffb04a ffd23a/5e4440 ff6a18 a8705a ff8a1e/b8301e 5a4a4a ffa060 ffc02a/ff8a2a 6a1e1a ffe0a0 fff06a
8fa2ba 2a3a5a dce8f4 1ce4ff/e8a81e 2e3440 f4ecd0 ff4a2e/4a6ae8 c8d4e4 dce6ff ff5ad0/d8dee8 e0402e ffffff 3aff8a
6ab8ff ffffff f0f8ff ffe04a/f4f8ff ffc83a ffffff 5ac8ff/5a6ac8 c8d4f4 e8ecff fff06a/ffb0a0 fff4e0 fff8f0 5aa8ff
6a48d8 2a2468 c8b8ff ffd23a/3a3a90 b854ff a8b0f0 5affe0/d04ab0 3a2470 ffc8f0 6ad8ff/2a8aa8 4a3a90 c0f4ff ff7af0
`.trim().split("\n").map((row) => row.split("/").map((set) => set.split(" ").map((c) => "#" + c)));

// What a part is like ("with lava horns"): its color; a second word, "lit", makes it glow.
export const TINTS = Object.fromEntries(`muddy 6b4321/curly fff0d8/golden ffc21a/mossy 6ab82c/leafy 3fae3a/wooden 9a6232/sandy e8cf8a/salty f2f6f8/shiny d8f0ff/slimy 8ae02e/green 3fc43a/dusty c9a878/striped f4f0e4/sharp e8ecf0
spotted ffe2c0/squishy ff9ab8/glowing fff06a lit/bony f0e8d0/thorny 4f7a2e/painted f04a2e/coral ff6a7e/electric 5ae8ff lit/stone 8f98a3/rocky 7a7468/stormy 5a6a9a/icy a8ecff/frozen 7ad8ff/frosty e4f8ff/sugary ffc8e8/chocolate 6b3a20/sticky f0a030
giant f0e8d0/spiky e0d4b0/pointy e8ecf0/marble f2efe6/ancient b8a46a/ghostly b0ffe4 lit/see-through c8f4ff/creaky 7a6a5a/crystal c07aff lit/sparkling f8d8ff/purple 9a3ae8/plastic ff4a3a/tin c0c8d0/wind-up ffc21a
burning ff8a1e lit/smoky 6a6268/lava ff5a12 lit/steel a8b4c2/laser ff2a4a lit/chrome e0ecf6/fluffy ffffff/starry ffe88a lit/cosmic 9a6aff lit`.split(/[/\n]/).map((s) => { const [word, color, lit] = s.split(" "); return [word, { color: "#" + color, lit: !!lit }]; }));

// What the rest of the line looks like. pal: its own colors. top: lies on it from
// above, [color, how much, drips]. low: [color, how high up its legs]. spots, stripes,
// dots, cracks, wrap: painted on. back, on: a thing on its back or its head.
export const LOOKS = {
  "with hay stuck all over it": { dots: ["#f7d95a", "#e8b93a"], top: ["#f2cf4a", 0.35] },
  "covered in mud": { low: ["#6b4321", 0.5], dots: ["#5a3619"] },
  "with a bell round its neck": { bell: "#ffc21a" },
  "that smells like fresh bread": { pal: ["#e0a050", "#b8682a", "#fff0d0", "#f2b01e"] },
  "with tiny trees growing on its back": { back: "tree" },
  "covered in moss": { top: ["#6ab82c", 0.8] },
  "made of old logs": { pal: ["#9a6232", "#6b4024", "#e0b878", "#6ab82c"], wrap: ["#7a4a26", 6, 1] },
  "with birds living in its fur": { back: "bird" },
  "covered in seashells": { dots: ["#ffd9e4", "#fff6ea", "#ffb89a"] },
  "with a surfboard on its back": { back: "board" },
  "made of wet sand": { pal: ["#d8b26a", "#b88a48", "#f0d8a0", "#18c4d8"], dots: ["#c49a54"] },
  "with a starfish stuck on its head": { on: "star" },
  "dripping with green slime": { top: ["#9af02e", 0.85, true] },
  "with lily pads on its back": { back: "lily" },
  "covered in swamp weeds": { top: ["#4f7a24", 0.7, true] },
  "with glowing yellow eyes": { eyes: "#ffe600" },
  "with stripes like tall grass": { stripes: ["#7a5a1e", 6, 2] },
  "covered in red dust": { low: ["#b8402a", 0.45], dots: ["#c9502e"] },
  "with a mane like the sun": { mane: "#ffb52e" },
  "painted with spots and stripes": { stripes: ["#3a2418", 9, 2], spots: ["#fff4d6", 7, 0.4] },
  "with red mushrooms growing on its back": { back: "shroom" },
  "covered in white spots": { spots: ["#fffaf0", 7, 0.75] },
  "that glows in the dark": { spots: ["#7dffb0", 7, 0.55, true], eyes: "#d8ff6a" },
  "with a mushroom cap for a hat": { on: "cap" },
  "wrapped in old bandages": { wrap: ["#efe2bd", 5, 3] },
  "made of hot sand": { pal: ["#f0c05a", "#d8873a", "#fff0c4", "#ff6a2a"], dots: ["#e0a848"] },
  "with cactus spikes all over": { pal: ["#3fa35a", "#2a7a44", "#c8e8a0", "#ff5a9a"], spikes: "#fff6d8" },
  "covered in gold from a lost tomb": { pal: ["#ffc21a", "#1f6ab8", "#fff0b0", "#2fd0c0"] },
  "with vines all over its body": { cracks: ["#2a8a2e"], top: ["#3fae3a", 0.3, true] },
  "covered in jungle flowers": { dots: ["#ff4a8a", "#ffd22e", "#ffffff", "#ff7a2e"] },
  "with leaves for fur": { pal: ["#3fae3a", "#2a7a34", "#b8e07a", "#ffd22e"], dots: ["#6ad04a", "#2f8a34"] },
  "made of old carved wood": { pal: ["#a8703a", "#7a4a26", "#d8a868", "#3ad0ff"], wrap: ["#6b4024", 8, 1] },
  "with coral growing on its back": { back: "coral" },
  "covered in pearls": { dots: ["#fffaf6", "#f0e4ff"] },
  "that lights up under the water": { spots: ["#5affea", 6, 0.55, true], eyes: "#aaffff" },
  "with a hundred bubbles round it": { float: "bubbles" },
  "made of solid rock": { pal: ["#8f98a3", "#6a7280", "#b8c0ca", "#ffb52e"], cracks: ["#4a5260"] },
  "with snow on its shoulders": { top: ["#ffffff", 0.6] },
  "with lightning in its eyes": { eyes: "#8af4ff", aura: "storm" },
  "with a tiny mountain on its back": { back: "peak" },
  "made of ice": { pal: ["#8ae0ff", "#5ab8f0", "#dcf8ff", "#ffffff"], cracks: ["#e8fbff"] },
  "covered in snow": { top: ["#ffffff", 0.95] },
  "with icicles hanging off it": { icicles: "#c8f4ff" },
  "with breath like a blizzard": { aura: "frost", eyes: "#aef4ff" },
  "made of gummy candy": { pal: ["#ff3a6a", "#ff9a2e", "#ffe04a", "#5ae04a"], alpha: 0.86 },
  "covered in sprinkles": { dots: ["#ff3a6a", "#3aa8ff", "#ffe04a", "#5ae04a", "#ffffff"] },
  "with frosting for fur": { top: ["#ffb8dc", 0.8, true] },
  "with a lollipop for a tail": { tail: "lolly" },
  "with plates all down its back": { back: "plates" },
  "covered in thick scales": { scales: true },
  "with feathers as bright as fire": { pal: ["#ff5a1e", "#ffc22e", "#fff0a0", "#ff2a4a"] },
  "with a crest like a crown": { on: "crown" },
  "made of broken statues": { pal: ["#ece8dc", "#c8c2b0", "#ffffff", "#c8a04a"], cracks: ["#9a947e"] },
  "with vines in its cracks": { cracks: ["#3f9a3a"] },
  "with a helmet from long ago": { on: "helmet" },
  "covered in old writing": { runes: true },
  "with way too many legs": { body: "spider centipede scorpion" },
  "with see-through wings": { wings: "#c8f4ff" },
  "covered in silk": { wrap: ["#f4f8ff", 6, 2] },
  "with a shell like a mirror": { body: "beetle turtle", top: ["#dcecf8", 0.9] },
  "made of fog": { pal: ["#c8d8e8", "#98a8c0", "#f0f6ff", "#8affd8"], alpha: 0.62 },
  "with pumpkins for eyes": { eyes: "#ff8a1e" },
  "wrapped in old chains": { wrap: ["#8a92a0", 9, 2] },
  "that floats above the ground": { hover: true },
  "made of purple crystal": { pal: ["#a04af0", "#7a2ad0", "#d8a8ff", "#ffb0ff"], cracks: ["#e0b8ff"] },
  "with gems growing on its back": { back: "gems" },
  "that shines like a diamond": { pal: ["#d0f0ff", "#9ad4ff", "#ffffff", "#ffb0f4"], aura: "golden" },
  "with a heart you can see glowing": { chest: "#ff4a8a" },
  "made of building blocks": { blocks: ["#f0322b", "#2f7bf5", "#ffc22e", "#2fbf4a", "#f5822e"] },
  "with a key in its back": { back: "key" },
  "with buttons for eyes": { eyes: "#2a2430", dull: true },
  "with one wheel missing": { wheels: true },
  "with lava running down its back": { top: ["#ff6a12", 0.6, true, true] },
  "made of black rock and fire": { pal: ["#4a3a3c", "#332628", "#6a5450", "#ff8a1e"], cracks: ["#ff6a12", true] },
  "with smoke coming out of its ears": { float: "smoke" },
  "that glows red like hot metal": { pal: ["#f03a1e", "#a8201a", "#ff9a3a", "#ffd23a"], cracks: ["#ffb03a", true] },
  "with wires sticking out": { back: "wires" },
  "made of old car parts": { blocks: ["#c0502e", "#7a8a9a", "#e8b02e", "#3a6a9a", "#a8a49a"] },
  "with lasers for eyes": { eyes: "#ff1a3a" },
  "with a rocket on its back": { back: "rocket" },
  "made of storm clouds": { pal: ["#7a88a8", "#56627e", "#c8d4e8", "#fff06a"], aura: "storm" },
  "with wings as wide as a house": { wings: true },
  "with lightning in its tail": { tailGlow: "#ffee3a", aura: "storm" },
  "covered in white feathers": { pal: ["#ffffff", "#dce8f8", "#f4f8ff", "#ffc83a"] },
  "made of stars": { pal: ["#2a2a78", "#4a3aa8", "#6a6ad8", "#ffe88a"], dots: ["#fff6c0"], lit: true },
  "with a planet spinning round it": { float: "planet" },
  "with a tail like a comet": { tailGlow: "#8af0ff" },
  "that is darker than space": { pal: ["#2a2344", "#1c1830", "#3e3466", "#b854ff"], eyes: "#e08aff" },
};

// ------------------------------------------------- the inventor's own lines
export const PART = /^with (?:an? )?(\S+) (horns|fangs|claws|tusks|wings|jaws|teeth|scales|hooves|shell|mane|beak|tail)$/;
export const likeOf = (animal = "") => LIKE[animal] || LIKE[animal.replace(/^robot /, "")];
/** What somebody typed, with only its words left: periods, commas and capital
 * letters never change a Welter (owner). Everything that looks at a visitor's
 * words looks at these. */
export const plain = (text) => text.toLowerCase().replace(/['’‘`´]/g, "").replace(/\b(?:[a-z]\.){2,}/g, (m) => m.replace(/\./g, "") + " ").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/&/g, " and ")
  .replace(/([^\s\p{P}])-(?=[^\s\p{P}])/gu, "$1\u0001").replace(/\p{P}/gu, " ").replace(/\u0001/g, "-").replace(/\s+/g, " ").trim();
// The inventor's own line in those words, or null: { first, size, animal, look }, as it wrote them.
// What comes after it is a habit ("It naps."), unless it says more about the body.
const LOOK = new Map(Object.keys(LOOKS).map((k) => [plain(k), k])), BEAST = new Map(Object.keys(LIKE).map((k) => [plain(k), k]));
const BODY = `(?:horns?|fangs?|claws?|tusks?|wings?|jaws?|teeth|scales|hooves|shell|mane|beak|tails?|eyes?|heads?|legs?|spots|stripes|spikes|fur|hat|crown|${Object.keys(TINTS).filter((k) => /^[a-z]+$/.test(k)).join("|")})\\b`, MORE = new RegExp(`\\b(?:has|have|got|with|is|are|wears|grows)(?: (?!its\\b|his\\b|her\\b)\\S+){0,3}? ${BODY}`), SOME = new RegExp(`^(?:and|but|or|that|who|which|half|part)\\b|\\b${BODY}`);
export const lineOf = (text) => {
  const said = /^(an?) (\S+) (.+)$/.exec(plain(text)); if (!said) return null;
  const w = said[3].split(" ");
  for (let i = 1; i < w.length; i++) {
    if (!/^(?:with|covered|made|that|wrapped|painted|dripping)$/.test(w[i])) continue;
    const beast = w.slice(0, i).join(" "), robot = beast.startsWith("robot ") && !BEAST.has(beast), own = BEAST.get(robot ? beast.slice(6) : beast); if (!own) continue;
    for (let n = w.length; n > i; n--) {
      const some = w.slice(i, n).join(" "), rest = w.slice(n).join(" "), look = LOOK.get(some) || (PART.test(some) ? some : null);
      if (!look || (/^its? /.test(rest) ? MORE : SOME).test(rest)) continue;
      const animal = (robot ? "robot " : "") + own;
      return { first: `${said[1] === "an" ? "An" : "A"} ${said[2]} ${animal} ${look}`, size: said[2], animal, look };
    }
  }
  return null;
};
/** Is it a line the inventor wrote? Anybody else's words go through reader.js. */
export const ours = (text) => !!lineOf(text);
