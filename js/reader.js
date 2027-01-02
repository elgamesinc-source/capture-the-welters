// Reads what a visitor typed about their own Welter, in any words, and says what
// its body needs: whose head and body, what color, and what it has. js/mixer.js
// builds from that. No AI: lists of words, looked for one after another.
// (A Welter from the inventor has its own, stricter line: mixer.js reads those.)
import { TINTS, plain } from "./mixer-words.js";

const table = (rows) => new Map(rows.trim().split("\n").flatMap((row) => { const [to, words] = row.split(":"); return words.trim().split(/\s+/).map((w) => [w.replace(/_/g, " "), to.trim()]); }));
const any = (words) => [...words].sort((a, b) => b.length - a.length).map((w) => w.replace(/[-+]/g, "\\$&")).join("|");

// ---------------------------------------------------------------- animals
// Kinds (mixer-data.js) and the words for them.
const KINDS = table(`
dog: dog doggy doggo puppy pup hound husky poodle corgi bulldog pug beagle dachshund chihuahua dalmatian sheepdog rottweiler pitbull jackal dingo coyote mutt
wolf: wolf wolves werewolf
fox: fox foxes vixen
bear: bear grizzly koala panda sloth cub
cat: cat kitty kitten kitteh panther tiger leopard cheetah jaguar cougar puma lynx bobcat sabertooth ocelot
lion: lion lioness sphinx
hyena: hyena
badger: badger raccoon skunk wolverine otter weasel ferret mongoose meerkat opossum possum
squirrel: squirrel chipmunk beaver
mouse: mouse mice rat hamster gerbil guinea_pig mole capybara
rabbit: rabbit bunny hare kangaroo wallaby jackalope
deer: deer stag elk moose reindeer antelope gazelle doe fawn
goat: goat
ram: ram sheep lamb
bull: bull cow ox buffalo bison yak calf minotaur
pig: pig piggy hog boar piglet warthog tapir
horse: horse pony donkey zebra mule stallion foal pegasus
unicorn: unicorn alicorn
longneck: giraffe camel llama alpaca brontosaurus brachiosaurus longneck long_neck
elephant: elephant mammoth mastodon
rhino: rhino rhinoceros hippo hippopotamus
gorilla: gorilla monkey ape chimp chimpanzee orangutan baboon bigfoot sasquatch yeti
golem: golem robot giant troll ogre titan man guy person human soldier knight zombie skeleton mummy ghost alien demon devil angel wizard witch vampire ninja pirate clown snowman scarecrow cyborg mech statue caveman gnome goblin orc
frog: frog toad
lizard: lizard gecko iguana chameleon salamander newt komodo axolotl
crocodile: crocodile alligator croc gator caiman
snake: snake serpent cobra python viper rattlesnake anaconda worm
turtle: turtle tortoise snail
hedgehog: hedgehog porcupine
armadillo: armadillo anteater pangolin
bat: bat
rooster: rooster chicken hen chick turkey peacock
duck: duck duckling goose swan penguin platypus
owl: owl
hawk: hawk eagle falcon bird raven crow vulture condor hornbill
parrot: parrot macaw toucan
heron: heron flamingo ostrich stork crane seagull gull pelican emu
phoenix: phoenix
shark: shark fish piranha swordfish tuna salmon goldfish barracuda megalodon
whale: whale dolphin orca narwhal
octopus: octopus squid kraken jellyfish
lobster: lobster shrimp prawn
crab: crab
ray: stingray manta_ray
eel: eel
seahorse: seahorse sea_horse
seal: seal sea_lion manatee
walrus: walrus
beetle: beetle ladybug ladybird cockroach bug
spider: spider tarantula ant
scorpion: scorpion
centipede: centipede millipede caterpillar
wasp: wasp bee hornet bumblebee mosquito fly dragonfly firefly
moth: moth butterfly
mantis: mantis grasshopper cricket
trex: trex dinosaur dino tyrannosaurus carnotaurus allosaurus rex
raptor: raptor velociraptor
triceratops: triceratops
stegosaurus: stegosaurus ankylosaurus
ptero: pterodactyl pteranodon
dragon: dragon wyvern hydra wyrm
griffin: griffin gryphon
`);
// What some of them always look like, unless the visitor says otherwise.
const OWN = {
  dalmatian: { pal: "white black", spots: ["#1e1c24", 5, 0.5] }, panda: { pal: "white black" }, koala: { pal: "gray white" }, polar: { pal: "white skyblue" }, tiger: { pal: "orange white", stripes: ["#241c1c", 6, 2] }, leopard: { pal: "sandy cream", spots: ["#3a2418", 4, 0.55] }, cheetah: { pal: "sandy cream", spots: ["#3a2418", 4, 0.5] }, jaguar: { pal: "sandy cream", spots: ["#3a2418", 5, 0.5] },
  panther: { pal: "black gray", eyes: "#ffe600" }, zebra: { pal: "white black", stripes: ["#1e1c24", 6, 3] }, giraffe: { pal: "yellow cream", spots: ["#a8622c", 6, 0.7] }, cow: { pal: "white pink", spots: ["#26222a", 8, 0.6] }, skunk: { pal: "black white" }, raccoon: { pal: "gray black" }, flamingo: { pal: "pink white" }, penguin: { pal: "black white" }, swan: { pal: "white orange" }, peacock: { pal: "blue green" },
  bee: { pal: "yellow black", stripes: ["#26222a", 7, 3] }, bumblebee: { pal: "yellow black", stripes: ["#26222a", 7, 3] }, ladybug: { pal: "red black", spots: ["#1e1c24", 7, 0.6] }, ladybird: { pal: "red black", spots: ["#1e1c24", 7, 0.6] }, firefly: { chest: "#ffe14a" }, clownfish: { pal: "orange white", stripes: ["#ffffff", 9, 3] }, orca: { pal: "black white" }, axolotl: { pal: "pink white" }, raven: { pal: "black purple" }, crow: { pal: "black gray" }, bigfoot: { pal: "brown tan" }, sasquatch: { pal: "brown tan" }, yeti: { pal: "white skyblue" }, hydra: { heads: 3 },
  robot: { pal: "silver gray", eyes: "#3af0ff", on: "antenna" }, cyborg: { pal: "silver gray", eyes: "#ff2a3a" }, mech: { pal: "silver gray", eyes: "#ff2a3a" }, zombie: { pal: "green gray", eyes: "#f4ff9a", dots: ["#4a7a2e", "#7a2a3a"] }, skeleton: { pal: "white gray", cracks: ["#4a4652"], eyes: "#ff3a3a" }, mummy: { wrap: ["#efe2bd", 5, 3], eyes: "#ffe14a" }, ghost: { pal: "white skyblue", alpha: 0.68, hover: true, eyes: "#2a2430" }, alien: { pal: "green lime", eyes: "#17131f", on: "antenna" },
  demon: { pal: "red black", eyes: "#ffe14a", part: "horns" }, devil: { pal: "red black", eyes: "#ffe14a", part: "horns" }, angel: { pal: "white gold", wings: "#ffffff", on: "halo" }, wizard: { pal: "purple gold", on: "wizard" }, witch: { pal: "green purple", on: "wizard" }, vampire: { pal: "black red", eyes: "#ff2a3a", part: "fangs" }, ninja: { wrap: ["#26242e", 5, 4], eyes: "#ffffff" }, pirate: { pal: "red black", on: "pirate" }, clown: { pal: "white red", dots: ["#ff3a4a", "#3a8aff", "#ffd22e", "#3ad05a"] }, knight: { pal: "silver gray", on: "helmet" },
  snowman: { pal: "white skyblue", on: "tophat" }, scarecrow: { pal: "tan brown", on: "cowboy", dots: ["#f7d95a"] }, sphinx: { pal: "gold blue" }, unicorn: { pal: "white pink" }, troll: { pal: "green brown" }, ogre: { pal: "green brown" }, goblin: { pal: "green brown" }, orc: { pal: "green brown" },
};
const TWO = new Set(["rooster", "duck", "owl", "hawk", "parrot", "heron", "phoenix", "raptor", "trex", "golem", "bat", "wasp", "moth", "ptero"]);

// ------------------------------------------------- colors and what it is made of
export const COLORS = {
  red: "#f0322b", crimson: "#b8142a", scarlet: "#e8261e", maroon: "#7a1a26", orange: "#ff8a1e", yellow: "#ffd22e", gold: "#ffc21a", golden: "#ffc21a", lime: "#a4f02e", green: "#3fbf3a", emerald: "#1fb46a", olive: "#7a8a2e", teal: "#1fb4a8", turquoise: "#2fd8d0", cyan: "#3ae4ff", aqua: "#3ad8e8",
  blue: "#2f7bf5", navy: "#22357a", skyblue: "#7ac8ff", indigo: "#4a3ac8", purple: "#8a3ae8", violet: "#a04af0", lavender: "#c8a8ff", magenta: "#f03ac8", pink: "#ff7ab8", brown: "#8a5a34", tan: "#d8b07a", beige: "#ecd8b0", cream: "#fff0d0", sandy: "#eab95a", white: "#f8f8fa", black: "#2a2832", gray: "#8f96a3", grey: "#8f96a3", silver: "#c4ced8", bronze: "#c07a3a", neon: "#7dff2e",
};
const lit = true;
const STUFF = {
  lava: { tint: "#ff5a12", lit, pal: ["#4a3a3c", "#332628", "#6a5450", "#ff8a1e"], cracks: ["#ff6a12", lit], top: ["#ff6a12", 0.45, true, true], words: "magma molten volcano volcanic" }, fire: { tint: "#ff8a1e", lit, pal: ["#ff5a1e", "#ffc22e", "#ffe08a", "#ff2a1e"], aura: "inferno", words: "flame flames flaming burning fiery blazing inferno" },
  ice: { tint: "#7ad8ff", pal: ["#8ae0ff", "#5ab8f0", "#dcf8ff", "#ffffff"], cracks: ["#e8fbff"], words: "icy frozen frost frosty glacier" }, snow: { tint: "#f4faff", top: ["#ffffff", 0.95], words: "snowy snowflake" }, water: { tint: "#3aa8ff", pal: ["#3aa8ff", "#1f6ad0", "#b8ecff", "#7af0ff"], alpha: 0.82, float: "bubbles", words: "watery ocean liquid bubbles bubble" },
  lightning: { tint: "#ffee3a", lit, aura: "storm", eyes: "#8af4ff", words: "electric electricity thunder storm shock plasma" }, crystal: { tint: "#c07aff", lit, pal: ["#a04af0", "#7a2ad0", "#d8a8ff", "#ffb0ff"], cracks: ["#e0b8ff"], words: "crystals amethyst" }, diamond: { tint: "#c8f4ff", pal: ["#d0f0ff", "#9ad4ff", "#ffffff", "#ffb0f4"], aura: "golden", words: "diamonds glass" }, gems: { tint: "#ff5ad0", lit, back: "gems", words: "gem jewels jewel ruby sapphire" },
  metal: { tint: "#a8b4c2", pal: ["#a8b4c4", "#6a7688", "#dce6f0", "#ffb52e"], words: "steel iron metallic tin chrome titanium armor armour armored machine mechanical gears" }, stone: { tint: "#8f98a3", pal: ["#8f98a3", "#6a7280", "#b8c0ca", "#ffb52e"], cracks: ["#4a5260"], words: "rock rocks rocky stones boulder boulders concrete brick bricks marble" }, wood: { tint: "#9a6232", pal: ["#9a6232", "#6b4024", "#e0b878", "#6ab82c"], wrap: ["#7a4a26", 6, 1], words: "wooden log logs bark tree trees sticks" },
  leaves: { tint: "#3fae3a", pal: ["#3fae3a", "#2a7a34", "#b8e07a", "#ffd22e"], dots: ["#6ad04a", "#2f8a34"], words: "leaf leafy grass grassy vines vine plant plants" }, moss: { tint: "#6ab82c", top: ["#6ab82c", 0.8], words: "mossy algae seaweed" }, flowers: { tint: "#ff7ab8", dots: ["#ff4a8a", "#ffd22e", "#ffffff", "#ff7a2e"], words: "flower roses rose petals" }, cactus: { tint: "#3fa35a", pal: ["#3fa35a", "#2a7a44", "#c8e8a0", "#ff5a9a"], spikes: "#fff6d8", words: "cacti" }, mushroom: { tint: "#f0322b", back: "shroom", words: "mushrooms shroom shrooms" },
  mud: { tint: "#6b4321", low: ["#6b4321", 0.5], dots: ["#5a3619"], words: "muddy dirt dirty" }, sand: { tint: "#e8cf8a", pal: ["#f0c05a", "#d8873a", "#fff0c4", "#ff6a2a"], dots: ["#e0a848"], words: "" }, slime: { tint: "#8ae02e", pal: ["#8ae02e", "#4fa81e", "#dcff9a", "#ffffff"], top: ["#b4ff4a", 0.85, true], alpha: 0.88, words: "slimy goo gooey ooze snot" }, toxic: { tint: "#a8f02e", lit, aura: "toxic", pal: ["#6ab81e", "#3a2a5a", "#d8ff7a", "#c0ff2e"], words: "poison poisonous acid radioactive venom nuclear" },
  candy: { tint: "#ff5a9a", pal: ["#ff7ab8", "#7ae0e8", "#fff0f8", "#ffe04a"], dots: ["#ff3a6a", "#3aa8ff", "#ffe04a", "#5ae04a", "#ffffff"], words: "sugar sprinkles sweets lollipop cotton_candy" }, gummy: { tint: "#ff3a6a", pal: ["#ff3a6a", "#ff9a2e", "#ffe04a", "#5ae04a"], alpha: 0.86, words: "jelly jello gummies gum bubblegum" }, chocolate: { tint: "#6b3a20", pal: ["#7a4528", "#4a2818", "#c8895a", "#ffe0b8"], top: ["#5a2e18", 0.7, true], words: "cocoa fudge brownie" }, frosting: { tint: "#ffb8dc", top: ["#ffb8dc", 0.8, true], words: "cake cupcake icing ice_cream" },
  waffles: { tint: "#d8933a", pal: ["#d8933a", "#a8622a", "#ffdf9a", "#8a3a12"], wrap: ["#a8622a", 5, 1], top: ["#8a3a12", 0.35, true], words: "waffle pancake pancakes syrup" }, cheese: { tint: "#ffc83a", pal: ["#ffc83a", "#e89a1e", "#fff0a0", "#ff7a2e"], spots: ["#d88a1a", 5, 0.5], words: "cheesy nacho nachos" }, pizza: { tint: "#ffb83a", pal: ["#e8a04a", "#c8702a", "#ffe08a", "#d8321e"], top: ["#ffc83a", 0.8, true], spots: ["#c8281e", 6, 0.5], words: "pepperoni" }, bread: { tint: "#e0a050", pal: ["#e0a050", "#b8682a", "#fff0d0", "#f2b01e"], words: "toast bun cookie cookies donut donuts doughnut pretzel" }, burger: { tint: "#c87a3a", blocks: ["#e0a04a", "#6b3a20", "#3fae3a", "#e0322b", "#ffc83a"], words: "hamburger cheeseburger sandwich taco tacos" }, bacon: { tint: "#d8543a", pal: ["#d8543a", "#8a2a1e", "#ffd8b8", "#ffb88a"], stripes: ["#ffc8a8", 6, 2], words: "meat hotdog" }, pumpkin: { tint: "#ff8a1e", pal: ["#ff8a1e", "#c8561a", "#ffc86a", "#3fae3a"], eyes: "#ffe14a", words: "pumpkins" }, watermelon: { tint: "#3fbf4a", pal: ["#3fae3a", "#1f7a2a", "#ff5a6a", "#ff3a4a"], stripes: ["#1f6a26", 6, 2], words: "melon" }, strawberry: { tint: "#f0322b", pal: ["#f0323b", "#3fae3a", "#ffc8c8", "#ffe04a"], dots: ["#ffe88a"], words: "berry cherry" }, banana: { tint: "#ffe04a", pal: ["#ffe04a", "#8a5a2a", "#fff6c0", "#8a5a2a"], words: "bananas lemon" },
  clouds: { tint: "#f4f8ff", pal: ["#eaf2ff", "#b8cdf0", "#ffffff", "#ffe06a"], top: ["#ffffff", 0.9], words: "cloud cloudy fluffy fluff cotton" }, fog: { tint: "#c8d8e8", pal: ["#c8d8e8", "#98a8c0", "#f0f6ff", "#8affd8"], alpha: 0.62, words: "smoke mist ghostly invisible transparent see-through" }, shadow: { tint: "#4a2f8c", pal: ["#2f2848", "#1c1830", "#463a70", "#b854ff"], aura: "shadow", eyes: "#e08aff", words: "shadows darkness dark evil nightmare cursed" }, void: { tint: "#8a3aff", lit, pal: ["#2a2344", "#1c1830", "#4a3a78", "#b854ff"], aura: "void", eyes: "#e08aff", words: "black_hole portal" }, space: { tint: "#9a6aff", lit, pal: ["#3a3a98", "#5a3ab8", "#7a7ae8", "#ffe88a"], dots: ["#fff6c0"], words: "galaxy galactic cosmic stars starry star nebula universe" }, tornado: { tint: "#c8d4e0", aura: "twister", words: "twister hurricane wind windy" },
  bones: { tint: "#f4ecd8", pal: ["#f4ecd8", "#c8b890", "#fffaf0", "#ff4a3a"], cracks: ["#5a5048"], words: "bone bony skull skulls" }, legos: { tint: "#f0322b", blocks: ["#f0322b", "#2f7bf5", "#ffc22e", "#2fbf4a", "#f5822e"], words: "lego blocks toy toys plastic" }, rainbow: { tint: "#ff5ad0", blocks: ["#f0322b", "#ff8a1e", "#ffd22e", "#3fbf3a", "#2f7bf5", "#8a3ae8"], words: "rainbows colorful colourful multicolored tie-dye" }, scales: { tint: "#3fa88a", scales: true, words: "scaly" }, feathers: { tint: "#f8f8fa", words: "feathery feathered" }, car: { tint: "#3a8af5", wheels: true, blocks: ["#e8382e", "#7a8a9a", "#e8382e", "#2a2e3a", "#c8ced8"], words: "truck jeep tractor monster_truck bus race_car racecar tank train motorcycle motorbike dirtbike dirt_bike bike bicycle scooter" }, trash: { tint: "#7a8a6a", blocks: ["#8a9a7a", "#c0502e", "#5a6a7a", "#d8c89a", "#6a5a4a"], words: "garbage junk scrap" }, pearls: { tint: "#fffaf6", dots: ["#fffaf6", "#f0e4ff"], words: "pearl" }, shells: { tint: "#ffd9e4", dots: ["#ffd9e4", "#fff6ea", "#ffb89a"], words: "seashell seashells" }, coral: { tint: "#ff6a7e", back: "coral", words: "corals" }, glow: { tint: "#7dffb0", lit, spots: ["#7dffb0", 7, 0.55, true], words: "glowing glows glowy" },
};
const MADE = new Map(Object.entries(STUFF).flatMap(([key, s]) => [[key, key], ...s.words.split(" ").filter(Boolean).map((w) => [w.replace(/_/g, " "), key])]));
/** A color or a stuff -> { color, lit }, or null. */
const tintOf = (word) => (COLORS[word] ? { color: COLORS[word] } : MADE.has(word) ? { color: STUFF[MADE.get(word)].tint, lit: !!STUFF[MADE.get(word)].lit } : TINTS[word] && word !== "giant" ? TINTS[word] : null);

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), hex = (c) => "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const bright = (h) => { const [r, g, b] = rgb(h); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
/** Colors somebody named -> the four a body is painted in. */
const dress = (list) => { const [a, b = bright(a) > 0.3 ? mix(a, "#1a1028", 0.5) : mix(a, "#ffffff", 0.34), c, d] = list; return [a, b, c || mix(a, "#ffffff", bright(a) > 0.25 ? 0.68 : 0.4), d || (bright(b) > 0.3 ? b : mix(a, "#ffe88a", 0.6))]; };

// ------------------------------------------------------------- what it has
const PARTS = { horn: "horns", horns: "horns", antler: "horns", antlers: "horns", tusk: "tusks", tusks: "tusks", fang: "fangs", fangs: "fangs", tooth: "teeth", teeth: "teeth", jaws: "jaws", claw: "claws", claws: "claws", talons: "claws", wing: "wings", wings: "wings", tail: "tail", tails: "tail", mane: "mane", beak: "beak", scale: "scales", scales: "scales", shell: "shell", hoof: "hooves", hooves: "hooves", feet: "hooves", foot: "hooves", paws: "hooves", boots: "hooves", shoes: "hooves" };
const SKIN = { fur: 1, hair: 1, skin: 1, body: 1, feathers: 1, coat: 1, color: 1, colour: 1 };
const DISCS = { wheel: "wheel", tire: "wheel", tyre: "wheel", gear: "gear", cog: "gear", saw: "gear", pizza: "pizza", clock: "clock", watch: "clock", cookie: "cookie", donut: "donut", doughnut: "donut", sun: "sun", sunflower: "sun", flower: "flower", moon: "moon", tv: "tv", television: "tv", computer: "tv", screen: "tv", phone: "tv", camera: "tv", basketball: "basketball", ball: "basketball", "soccer ball": "soccer", football: "soccer", target: "target", button: "button", coin: "coin", mirror: "mirror", fan: "gear", "steering wheel": "wheel", speaker: "button", burger: "cookie", pancake: "cookie", waffle: "waffle", lightbulb: "sun", "light bulb": "sun", planet: "planet", eyeball: "eyeball", eye: "eyeball" };
const ON = { crown: "crown", tiara: "crown", helmet: "helmet", "top hat": "tophat", tophat: "tophat", "cowboy hat": "cowboy", "party hat": "party", "wizard hat": "wizard", "witch hat": "wizard", "pirate hat": "pirate", "mushroom hat": "cap", "santa hat": "santa", halo: "halo", bow: "bow", ribbon: "bow", antenna: "antenna", antennas: "antenna", antennae: "antenna", sunglasses: "shades", shades: "shades", glasses: "shades", goggles: "shades", hat: "tophat", cap: "cap", starfish: "star" };
const BACK = { rocket: "rocket", rockets: "rocket", jetpack: "rocket", missile: "rocket", missiles: "rocket", surfboard: "board", skateboard: "board", cannon: "cannon", cannons: "cannon", gun: "cannon", guns: "cannon", turret: "cannon", "lily pads": "lily", mountain: "peak", wires: "wires", birds: "bird", "wind-up key": "key", sail: "plates", plates: "plates", "back plates": "plates", trees: "tree", tree: "tree" };
const FEW = { one: 1, a: 1, single: 1, two: 2, double: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, many: 6, multiple: 5, several: 4, lots: 6, hundred: 20, thousand: 20, million: 20 };
const count = (w) => FEW[w] || Number(w) || 0;
const NUM = `(\\d+|${Object.keys(FEW).filter((w) => w !== "a").join("|")})`;
const BREATH = { lava: "fire", fire: "fire", sun: "fire", ice: "ice", snow: "ice", water: "water", lightning: "zap", toxic: "goo", slime: "goo", mud: "goo", shadow: "dark", void: "dark", candy: "candy", rainbow: "candy", gems: "candy", diamond: "ice", crystal: "candy", laser: "laser" };
const LANDS = [[/\b(snow|ice|arctic|frozen|winter|antarctica)/, 10], [/\b(lava|volcano|magma)/, 18], [/\b(space|moon|galaxy|planet|mars)/, 21], [/\b(sky|clouds?|heaven)/, 20], [/\b(ocean|sea|underwater|reef)/, 8], [/\b(beach|island)/, 2], [/\b(desert|pyramid|egypt)/, 6], [/\b(jungle|rainforest)/, 7], [/\b(forest|woods|trees)/, 1], [/\b(swamp|bog|mud)/, 3], [/\b(farm|barn)/, 0], [/\b(city|robot|factory)/, 19], [/\b(candy|sugar|chocolate)/, 11], [/\b(haunted|graveyard|ghost|halloween)/, 15], [/\b(caves?|underground|bugs?)/, 14], [/\b(dino|dinosaurs?|jurassic)/, 12], [/\b(mountains?|cliffs?)/, 9], [/\b(crystals?|gems?)/, 16], [/\b(toys?|legos?)/, 17], [/\b(mushrooms?)/, 5], [/\b(ruins?|temple|ancient)/, 13], [/\b(savanna|africa|dirt)/, 4]];

const A = any(KINDS.keys()), C = any([...Object.keys(COLORS), ...MADE.keys(), ...Object.keys(TINTS)]), P = any([...Object.keys(PARTS), ...Object.keys(SKIN), "eyes", "eye", "stripes", "spots", "dots", "belly", "spikes", "ears", "legs", "wheels"]), D = any(Object.keys(DISCS));
const re = (s, f = "g") => new RegExp(s, f), WORD = re(`\\b(?:${C})\\b`);
// An animal's word, and more than one of it.
const kindOf = (w) => (KINDS.has(w) ? w : KINDS.has(w.replace(/e?s$/, "")) ? w.replace(/e?s$/, "") : KINDS.has(w.replace(/s$/, "")) ? w.replace(/s$/, "") : null);

// What it does to others says nothing of its own body ("hates cats"): goes over the words
// after such a verb, up to where the next thing about the Welter begins. There are no commas
// to go by (`plain`), so that is a word like "with", or a new "a" or color once it has said whom.
const DOES = /\b(?:eats?|eating|devours?|bites?|chomps?|loves?|likes?|hates?|chases?|hunts?|fights?|steals?|kills?|killed|scares?|beats?|collects?|drinks?|guards?|protects?|attacks?|destroys?|smashes|smash|crushes|rides?|plays?|friends with|best friend|afraid of|scared of|lives?|living|found|comes? from|hides?|sleeps?|swims?|runs?|jumps?|moves?|walks?|roars?|sounds?|smells?|acts?|turns? (?:in)?to|changes? into|lays?|needs?|wants?|catch(?:es)?|throws?|makes?|finds?|digs?|hits?|help(?:s|ed)?|enemy of|enemies)\b/g;
const SMALL = new Set("in on at under near from to into for of by like around over inside through a an the all every any some its his her their my your other big small little tiny very really only and or people's as".split(" "));
const doings = (s) => {
  const w = s.replace(DOES, "@").trim().split(/\s+/), out = [];
  for (let i = 0; i < w.length; i++) {
    if (w[i] !== "@") { out.push(w[i]); continue; }
    out.push(";"); let whom = "";
    for (i++; i < w.length; i++) {
      const one = w[i], next = w[i + 1] || "";
      if (one === ";" || one === "@" || one === "with" || one === "has" || (["its", "his", "her"].includes(one) && whom) || (["and", "but", "that", "who", "which"].includes(one) && /^(?:it|its|has|have|is|with|a|an|looks|he|she|can)$/.test(next))) break;
      if (whom && !SMALL.has(whom) && (one === "a" || one === "an" || (tintOf(one) && !tintOf(whom)))) break;
      whom = one;
    }
    i--;
  }
  return ` ${out.join(" ")} `;
};

/** What they typed -> { kinds, bodies, two, look, parts, size, land }. `name` helps where their words say little. */
export const read = (name, text) => {
  const out = { kinds: [], bodies: [], look: {}, parts: [], size: 1, land: -1 }, { look } = out, colors = [], said = [];
// (No commas or full stops in here: a new "it has" or "he is" is where a new thing begins.)
  let s = ` ${plain(text)} `.replace(/\bt[ -]?rex\b/g, "trex").replace(/\blight[ -]blue\b|\bsky[ -]blue\b/g, "skyblue").replace(/\bdark[ -](red|blue|green|purple|pink|gray|grey|brown)\b/g, (_, c) => ({ red: "maroon", blue: "navy", green: "olive", purple: "indigo" }[c] || c)).replace(/\b(?:light|bright|hot|baby|pale|neon) (?=(?:red|blue|green|purple|pink|yellow|orange|gray|grey|brown)\b)/g, "").replace(/[^a-z0-9 -]/g, " ").replace(/\s+/g, " ");
  s = s.replace(/ (?=(?:it|he|she|they) [a-z])/g, " ; ");
  const whole = s;
  const take = (pattern, f) => { s = s.replace(re(pattern), (...m) => { const to = f(...m); return to === false ? m[0] : typeof to === "string" ? to : " ; "; }); };
  const wear = (word, tint = null) => { const old = out.parts.find((p) => p.word === word); if (old) { old.tint ||= tint; return; } out.parts.push({ word, tint }); };
  const use = (stuff) => { for (const [k, v] of Object.entries(STUFF[stuff])) if (!["tint", "lit", "words"].includes(k) && look[k] === undefined) look[k] = v; if (stuff === "space") look.lit = true; };
  const kin = (word, to = out.kinds) => { const k = kindOf(word); if (!k) return false; const kind = KINDS.get(k); if (!to.includes(kind)) to.push(kind); said.push(k); return true; };
  // The last color or stuff in a few words, that belongs to what comes after them.
  const near = (words) => { const own = words.split(/\b(?:with|has|have|having|its|his|her|a|an|the|but|;|,)\b|[;,.]/).pop(), all = own.match(WORD); if (!all) return null; const one = tintOf(all.find((w) => COLORS[w]) || all[0]); return one && all.some((w) => tintOf(w)?.lit) ? { ...one, lit: true } : one; }; // ("glowing golden horns" are golden, and glow.)

  // How big.
  if (/\b(huge|giant|gigantic|enormous|massive|colossal|titanic|humongous|ginormous|biggest|size of|as big as|bigger than|as tall as|taller than)\b/.test(s)) out.size = 1.7; else if (/\b(big|large|tall)\b/.test(s)) out.size = 1.3; else if (/\b(tiny|small|little|mini|miniature|baby|smallest|microscopic)\b/.test(s)) out.size = 0.62;
  s = s.replace(/\b(?:as|so) [a-z]+ as (?:a |an |the )?([a-z]+)( [a-z]+)?|\b(?:size|height|weight) of (?:a |an |the )?([a-z]+)( [a-z]+)?|\b[a-z]+er than (?:a |an |the |any |every |all )?([a-z]+)( [a-z]+)?/g, (...m) => { const two = (m[2] || m[4] || m[6] || "").trim(); return two && (kindOf(two) || tintOf(two) || two === "a" || two === "an") ? ` ; ${two}` : " ; "; });
  s = s.replace(/\b(?:no|without(?: any)?|doesnt have(?: any)?|has no) ([a-z]+)/g, (m, w) => { if (w === "legs") out.bodies.push("snake", "eel"); if (w === "eyes") look.eyeCount = 0; return " ; "; });
  // What comes out of its mouth (or its eyes).
  take(`\\b(?:breathes?|breathing|shoots?|shooting|spits?|spitting|sprays?|spraying|blows?|burps?|vomits?|sneezes?|throws?|blasts?)(?: out)? (?:[a-z-]+ ){0,2}?(fire|flames?|lava|ice|snow|snowballs?|frost|water|bubbles?|lightning|electricity|thunder|lasers?|beams?|acid|poison|venom|slime|goo|candy|rainbows?|shadows?|diamonds?|mud)(?: balls?| beams?| breath)?(?: (?:out of|from|with) (?:its |his |her |the )?([a-z]+))?\\b`, (_, what, from) => { const key = /laser|beam/.test(what) ? "laser" : BREATH[MADE.get(what) || MADE.get(what.replace(/s$/, ""))] || (/snow/.test(what) ? "ice" : "fire"); if (/^eyes?$/.test(from || "") || key === "laser") look.eyes ||= key === "laser" ? "#ff1a3a" : { fire: "#ff8a1e", ice: "#aef4ff", zap: "#fff06a", goo: "#a8f02e" }[key] || "#ffe14a"; look.float = `breath:${key}`; });
  take(`\\b(?:fire|ice|lava|lightning|poison)[ -]breath(?:ing|er)?\\b`, (m) => { look.float = `breath:${BREATH[MADE.get(m.split(/[ -]/)[0])] || "fire"}`; });
  // Flying. ("A fly" is an animal.)
  s = s.replace(/(\b(?:a|the|giant|house|huge|big) )?\bfly\b/g, (m, a) => (a ? m : "flying"));
  if (/\b(flies|can fly|flying|flys|soars)\b/.test(s)) { wear("wings"); s = s.replace(/\b(flies|can fly|flying|flys|soars)\b/g, " "); }
  if (/\b(floats?|floating|hovers?|hovering|levitates?)\b/.test(s)) { look.hover = true; s = s.replace(/\b(floats?|floating|hovers?|hovering|levitates?)\b/g, " "); }
  // A head, a face, a body of something else.
  const head = (word) => { const d = DISCS[word] || DISCS[word.replace(/e?s$/, "")]; if (d) { look.face = d; return true; } if (kin(word)) { out.headed = true; return true; } const m = MADE.get(word); if (m === "pumpkin") { look.face = "pumpkin"; return true; } if (m === "bones") { look.face = "skull"; return true; } const t = tintOf(word); if (t) { look.headTint = t; return true; } return false; };
  take(`\\b(?:the )?([a-z]+(?: ball| bulb)?) (?:for|as|instead of|in place of|where)(?: its| his| her| a| the)? (?:face|head)(?: should be)?\\b`, (_, w) => head(w) || head(w.split(" ").pop()));
  take(`\\b(?:face|head) (?:is |looks like |like |of |made of |made out of |thats |that is )+(?:a |an |the )?([a-z]+(?: ball| bulb)?)\\b`, (_, w) => head(w));
  take(`\\b(${D}|${A}|skull|pumpkin|${C})s?[ -]?(?:face|head|faced|headed)\\b`, (_, w) => head(w));
  take(`\\b(?:the )?body (?:is |looks like |like |of |thats )+(?:a |an |the )?(${A})s?\\b`, (_, w) => kin(w, out.bodies));
  take(`\\b(${A})s?[ -]?(?:body|bodied)\\b`, (_, w) => kin(w, out.bodies));
  take(`\\b${NUM}[ -]?(?:heads?|headed)\\b`, (_, n) => { look.heads = Math.min(5, count(n)); });
  take(`\\b${NUM}[ -]?(?:eyes?|eyed|eyeballs?)\\b`, (_, n) => { look.eyeCount = Math.min(8, count(n)); }); if (/\bcyclops\b/.test(s)) look.eyeCount = 1;
  take(`\\b${NUM}[ -]?(?:legs?|legged|feet)\\b`, (_, n) => { const c = count(n); if (c > 4) out.bodies.push("spider", "centipede", "scorpion"); else if (c === 2) out.two = true; });
  if (/\b(stands? up|two feet|hind legs)\b/.test(s)) out.two = true;
  // Half this and half that: the first is its head, the second its body.
  take(`\\b(?:half|part)[ -](?:an? )?([a-z]+)[ ,]+(?:and )?(?:half|part)[ -](?:an? )?([a-z]+)(?:[ ,]+(?:and )?(?:half|part)[ -](?:an? )?([a-z]+))?\\b`, (_, a, b, c) => { const both = [a, b, c].filter(Boolean); const beasts = both.filter((w) => kindOf(w)); beasts.forEach((w, i) => kin(w, i === 1 ? out.bodies : out.kinds)); both.filter((w) => !kindOf(w)).forEach((w) => { if (COLORS[w]) colors.push(COLORS[w]); else if (MADE.has(w)) use(MADE.get(w)); }); return beasts.length + both.filter((w) => tintOf(w)).length > 0; });
  take(`\\b(?:mix|mixed|cross|crossed|combination|hybrid|fusion|combined)(?: up)?(?: of| between| with)? (?:a |an )?(${A})s? (?:and|with|x) (?:a |an )?(${A})s?\\b`, (_, a, b) => { kin(a); kin(b, out.bodies); });

  // On its head and on its back.
  take(`\\b(${any(Object.keys(ON))})\\b`, (_, w) => { const on = ON[w]; if (on === "shades") look.shades = true; else if (!look.on || look.on === "tophat") look.on = on; });
  take(`\\b(${any(Object.keys(BACK))})\\b(?= (?:growing |sticking )?(?:on|out of|from) (?:its|his|her|the) back)|\\b(rocket|rockets|jetpack|cannons?|guns?|turret|surfboard|skateboard|missiles?)\\b`, (_, a, b) => { look.back = BACK[a || b]; });
  take(`\\bwheels?(?: for| instead of| as)?(?: its| his| her)?(?: legs| feet| paws)?\\b`, () => { look.wheels = true; });
  // Horns, wings, eyes and so on, each in its own color.
  take(`((?:[a-z-]+ ){0,5}?)\\b(${P})\\b(?: (?:that (?:are|is|glow|look like)|made (?:out )?of|made from|are|is|of|like)(?: made of)? (?:a |an |the )?([a-z-]+)(?: and ([a-z-]+))?)?`, (_, all, part, after, more) => {
    // Only the words that belong to it: what stands before "with" or "has" stays to be read.
    const cut = all.match(/^(.*\b(?:with|has|have|having|its|his|her|a|an|the|but|is|it|of|plus|that|for)\b|)(.*)$/), w = cut[2].split(" ").filter(Boolean);
    // (With no comma after them, "a blue dragon golden horns" and "it is red big teeth" say two things.)
    let own = w.reduce((n, one, i) => (kindOf(one) && (i < w.length - 1 || !/\b(?:with|has|have|having|its|his|her|of)\b/.test(all)) ? i + 1 : n), 0);
    const tinted = (i) => !!tintOf(w[i] || "");
    if (((own && COLORS[w[own]] && tinted(own + 1)) || /\b(?:is|are|colou?r)(?: all| mostly)?\s*$/.test(cut[1])) && tinted(own)) { own++; while (w[own] === "and" && tinted(own + 1)) own += 2; }
    let from = w.length - 1; while (from >= own && !tinted(from)) from--; // (Its last color, the word before that, and nothing older.)
    if (from >= own) { while (w[from - 1] === "and" && from - 2 >= own && tinted(from - 2)) from -= 2; while (from > own && tinted(from - 1) && !COLORS[w[from - 1]]) from--; if (from > own && !tinted(from - 1)) own = from - 1; }
    const keep = ` ${cut[1].replace(/\b(with|has|have|having|its|his|her|but|plus|for)\b/g, ";")} ${w.slice(0, own).join(" ")} ; `, before = w.slice(own).map((one) => `${one} `).join("");
    const tint = (after && tintOf(after)) || near(before), had = after && !tintOf(after) && !COLORS[more] ? ` ${after}` : "";
    if (part === "legs" && !tint) return false;
    if (PARTS[part]) { if (PARTS[part] === "hooves" && !tint && !/hoo/.test(part)) return false; wear(PARTS[part], tint); }
    else if (part === "eyes" || part === "eye") { if (tint) look.eyes = tint.color; else if (/\b(glow|laser|angry|evil)/.test(before)) look.eyes = "#ff1a3a"; if (/\b(?:big|one|single|giant|huge)\b/.test(before) && part === "eye") look.eyeCount = 1; }
    else if (part === "stripes") { const two = (before.match(WORD) || []).filter((w) => COLORS[w]).map((w) => COLORS[w]).sort((a, b) => bright(a) - bright(b)); if (two.length > 1) colors.push(two[1]); look.stripes = [two[0] || (tint ? tint.color : "#2a2430"), 7, 3]; } else if (part === "spots" || part === "dots") look.spots = [tint ? tint.color : "#2a2430", 6, 0.55, !!tint?.lit];
    else if (part === "belly") look.belly = tint ? tint.color : undefined; else if (part === "spikes") { look.spikes = tint ? tint.color : "#f4ecd8"; if (!look.back) look.back = "spines"; }
    else if (part === "legs") wear("hooves", tint);
    else if (SKIN[part]) { const all = [...before.matchAll(WORD)].map((m) => m[0]).concat([after, more].filter((w) => w && tintOf(w))); if (!all.length) return false; for (const w of all) { if (COLORS[w]) colors.push(COLORS[w]); else if (MADE.has(w)) use(MADE.get(w)); } }
    return `${keep}${cut[1] ? "" : before.split(" ").filter((w) => kindOf(w)).join(" ")}${had} ; `;
  });
  if (/\bstriped\b/.test(s)) look.stripes ||= ["#2a2430", 7, 3]; if (/\b(spotted|polka)\b/.test(s)) look.spots ||= ["#2a2430", 6, 0.55]; if (/\b(spiky|spikey|spiked)\b/.test(s)) { look.spikes ||= "#f4ecd8"; look.back ||= "spines"; }
  // What it does to others, where it lives and what it is like say nothing of its body.
  for (const [test, n] of LANDS) if (test.test((whole.match(/\b(?:lives?|living|found|hides?|from|sleeps?|born|stays?) (?:in|on|under|at|near|inside|from|deep in)?(?: [a-z0-9-]+){0,6}/g) || []).join(" "))) { out.land = n; break; }
  if (out.land < 0) for (const [test, n] of LANDS) if (test.test(whole)) { out.land = n; break; }
  if (/\b(eats?|eating|devours?|bites?|biting|chomps?|munches|meat eater|carnivore|hungry)\b/.test(whole) && !out.parts.some((p) => ["fangs", "teeth", "jaws", "beak"].includes(p.word))) wear("teeth");
  s = doings(s);
  // Its animals, left to right. A robot or a zombie that is also an animal is that animal, dressed as one.
  const folk = new Set(); s = s.replace(re(`\\b(${A})(?:s|es)?\\b`), (m, w) => { if (KINDS.get(w) === "golem") { folk.add(w); return m; } out.beast = true; return m; });
  if (out.beast || out.kinds.length) { for (const w of folk) if (OWN[w]) said.push(w); s = s.replace(re(`\\b(${any([...KINDS.keys()].filter((w) => KINDS.get(w) === "golem" && w !== "giant"))})s?\\b`), " "); }
  take(`\\b(${A})(?:s|es)?\\b`, (_, w) => { if (w === "giant" && out.size < 1.7) out.size = 1.7; if (w === "giant" || (["man", "guy", "person", "human"].includes(w) && out.kinds.length)) return; if (!out.kinds.length || (out.headed && !out.bodies.length)) kin(w, out.kinds.length ? out.bodies : out.kinds); else if (!out.bodies.length && !out.kinds.includes(KINDS.get(w))) kin(w, out.bodies); else if (!out.kinds.includes(KINDS.get(w))) said.push(w); });
  for (const m of s.matchAll(re(`\\b(${any([...MADE.keys(), ...Object.keys(COLORS)])})\\b`))) { if (COLORS[m[1]]) colors.push(COLORS[m[1]]); else use(MADE.get(m[1])); }

  // Its name, for what the words left out.
  const n = name.toLowerCase().replace(/[^a-z]/g, ""), within = (list, least) => [...list].filter((w) => w.length >= least && !w.includes(" ") && (w.length > 4 ? n.includes(w) : n.startsWith(w) || n.endsWith(w))).sort((a, b) => b.length - a.length);
  if (!out.kinds.length && !out.bodies.length) { const all = within(KINDS.keys(), 3).filter((w) => !["man", "fly", "ant", "guy", "hen", "cub", "pup", "orc", "doe", "rex", "giant"].includes(w) || (w === "rex" && n.endsWith("rex"))), a = all[0], b = all.find((w) => a && !a.includes(w) && KINDS.get(w) !== KINDS.get(a)); if (a) kin(a); if (b) kin(b, out.bodies); }
  if (!colors.length && !look.pal && !look.blocks && !look.top) { const c = within(Object.keys(COLORS), 3)[0], m = within(MADE.keys(), 3).filter((w) => !["car", "bus", "tin", "gum", "goo", "log"].includes(w))[0]; if (c && !(m && m.length > c.length)) colors.push(COLORS[c]); else if (m) use(MADE.get(m)); }
  if (!out.parts.length) { const p = within(["horn", "fang", "claw", "tusk", "wing", "beak", "tail", "tooth", "shell", "mane"], 4)[0]; if (p) wear(PARTS[p], look.pal || colors.length ? null : null); }
  if (/(?:bi[ck]e?|cycle|moto|truck|wheels?|car)$/.test(n) && !/scar$/.test(n)) { look.wheels = true; }

  // What its animals look like by themselves comes last.
  for (const w of said) { const own = OWN[w]; if (!own) continue; const { pal, part, ...rest } = own; for (const [k, v] of Object.entries(rest)) if (look[k] === undefined) look[k] = v; if (pal && !colors.length && !look.pal && !look.blocks) look.pal = dress(pal.split(" ").map((c) => COLORS[c])); if (part) wear(part); }
  if (/\bpolar\b/.test(whole) && !colors.length && !look.pal) look.pal = dress([COLORS.white, COLORS.skyblue]);
  if (colors.length) { look.pal = dress([...new Set(colors)]); delete look.blocks; }
  if (look.belly && look.pal) look.pal = [look.pal[0], look.pal[1], look.belly, look.pal[3]];
  if (look.back === "spines") look.spikes ||= "#f4ecd8";
  if (typeof look.wings === "string") wear("wings", { color: look.wings });
  delete look.wings;
  delete out.beast; delete out.headed;
  out.parts = out.parts.slice(0, 6);
  out.two ||= out.kinds.some((k) => TWO.has(k)) || undefined;
  return out;
};
