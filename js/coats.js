// The game's 26 coats, painted block by block (the same rules as
// scripts/art/voxel/voxelanimal.py for the first six and
// src/shared/Modules/BlockPaintRules.luau for the other twenty).

// id, name, how many times its pay, swatch. Least to best.
export const COATS = [
  ["plain", "Plain", 1, "#e9dfc8"], ["rusted", "Rusted", 1.5, "#a8552a"], ["shiny", "Shiny", 2, "#7fd6ff"],
  ["ironclad", "Ironclad", 2.2, "#8d9db4"], ["glacier", "Glacier", 2.5, "#8fdcff"], ["mutant", "Mutant", 3, "#78eb28"],
  ["emerald", "Emerald", 4, "#1fc96f"], ["crimson", "Crimson", 5, "#c3121f"], ["shadow", "Shadow", 7, "#4a2f8c"],
  ["alpha", "Gold Alpha", 8, "#ffc414"], ["obsidian", "Obsidian", 10, "#1b1528"], ["chrome", "Chrome", 12, "#dfe9f5"],
  ["magma", "Magma", 14, "#ff6a18"], ["voltage", "Voltage", 17, "#ffe12e"], ["legend", "Legendary", 21, "#30247a"],
  ["wraith", "Wraith", 26, "#5cf0d6"], ["radioactive", "Radioactive", 31, "#62e010"], ["diamond", "Diamond", 36, "#c8f1ff"],
  ["stormborn", "Stormborn", 42, "#3f8fe8"], ["prism", "Prism", 48, "#ffc4ea"], ["galaxy", "Galaxy", 65, "#7a33c9"],
  ["inferno", "Inferno", 85, "#ff5a12"], ["cyber", "Cyber", 110, "#1ce4ff"], ["eclipse", "Eclipse", 150, "#ffab28"],
  ["void", "Void", 200, "#e0143c"], ["celestial", "Celestial", 300, "#ffe38a"],
].map(([id, name, mult, tone], rung) => ({ id, name, mult, tone, rung }));
export const coatOf = (id) => COATS.find((coat) => coat.id === id) || COATS[0];

const L = (kind, size, amount, color, more) => ({ kind, size, amount, color, ...more });
const lit = { glow: true };
const PAINT = {
  rusted: { ramp: [[30, 28, 32], [84, 80, 84], [146, 138, 132]], bone: [176, 160, 140], glow: [255, 132, 30], layers: [
    L("patch", 7, 0.5, [150, 62, 22]), L("patch", 4, 0.2, [92, 36, 16]), L("patch", 3.4, 0.1, [214, 110, 40], { salt: 9 })] },
  ironclad: { ramp: [[34, 40, 50], [98, 110, 128], [186, 198, 214]], bone: [232, 226, 206], glow: [255, 176, 50], shine: 0.3, layers: [
    L("plate", 7, 0, [22, 26, 34]), L("rivet", 7, 0, [232, 238, 246])] },
  glacier: { ramp: [[10, 40, 92], [32, 112, 190], [150, 220, 252]], bone: [226, 246, 255], glow: [90, 226, 255], shine: 0.28, fade: { top: [226, 246, 255], amount: 0.55 }, layers: [
    L("facet", 3, 0.16), L("crack", 13, 0.4, [110, 226, 255], lit)] },
  emerald: { ramp: [[2, 34, 22], [6, 120, 62], [84, 236, 146]], bone: [240, 206, 110], glow: [120, 255, 170], shine: 0.34, layers: [
    L("facet", 3, 0.34), L("crack", 11, 0.45, [232, 180, 60])] },
  crimson: { ramp: [[22, 4, 10], [122, 8, 22], [214, 30, 40]], bone: [236, 216, 204], glow: [255, 40, 44], layers: [
    L("stripe", 7, 0.36, [14, 6, 12]), L("stripe", 7, 0.07, [255, 34, 40], lit)] },
  shadow: { ramp: [[8, 6, 16], [32, 22, 58], [84, 58, 138]], bone: [178, 160, 214], glow: [112, 40, 235], fade: { bottom: [4, 2, 10], amount: 0.85 }, layers: [
    L("crack", 9, 0.5, [98, 32, 224], lit)] },
  obsidian: { ramp: [[0, 0, 2], [12, 9, 20], [30, 25, 46]], bone: [196, 188, 222], glow: [196, 110, 255], shine: 0.3, layers: [
    L("facet", 4, 0.6), L("glint", 4, 0.1, [92, 80, 132]), L("glint", 4, 0.035, [212, 206, 246], { salt: 3 })] },
  chrome: { ramp: [[40, 46, 60], [150, 160, 178], [236, 242, 250]], bone: [255, 255, 255], glow: [40, 200, 255], shine: 0.6, layers: [
    L("band", 9, 0.2, [14, 17, 26], { from: 0 }), L("band", 9, 0.22, [74, 98, 138], { from: 0.2 }),
    L("band", 9, 0.2, [156, 182, 214], { from: 0.42 }), L("band", 9, 0.2, [255, 255, 255], { from: 0.62 })] },
  magma: { ramp: [[14, 10, 12], [42, 30, 30], [84, 60, 54]], bone: [120, 92, 80], glow: [255, 130, 24], layers: [
    L("crack", 7, 1.15, [150, 30, 8]), L("crack", 7, 0.5, [255, 96, 14], lit)] },
  voltage: { ramp: [[8, 12, 38], [22, 38, 108], [70, 104, 206]], bone: [224, 232, 255], glow: [255, 226, 40], layers: [
    L("bolt", 11, 0.11, [255, 214, 30], lit)] },
  wraith: { ramp: [[4, 26, 32], [16, 86, 92], [130, 240, 224]], bone: [224, 255, 250], glow: [130, 255, 232], ghost: 1, fade: { bottom: [60, 255, 224], amount: 0.6 }, layers: [
    L("crack", 10, 0.5, [80, 255, 224], lit)] },
  radioactive: { ramp: [[14, 20, 14], [46, 58, 34], [108, 124, 66]], bone: [214, 220, 170], glow: [84, 232, 12], layers: [
    L("patch", 5, 0.3, [30, 78, 16]), L("patch", 5, 0.17, [62, 214, 10], lit)] },
  diamond: { ramp: [[74, 150, 206], [160, 220, 248], [248, 254, 255]], bone: [255, 255, 255], glow: [120, 226, 255], shine: 0.55, layers: [
    L("facet", 3, 0.42), L("star", 1, 0.012, [220, 250, 255], lit)] },
  stormborn: { ramp: [[6, 9, 18], [24, 31, 50], [64, 80, 112]], bone: [214, 226, 242], glow: [150, 230, 255], layers: [
    L("patch", 8, 0.34, [50, 62, 92]), L("patch", 8, 0.14, [88, 106, 144]), L("bolt", 14, 0.3, [22, 84, 190], { mid: true }),
    L("bolt", 14, 0.13, [150, 228, 255], { mid: true, glow: true })] },
  galaxy: { ramp: [[8, 4, 30], [34, 14, 92], [112, 52, 196]], bone: [226, 206, 255], glow: [255, 120, 236], shine: 0.12, layers: [
    L("patch", 10, 0.32, [150, 34, 150]), L("patch", 8, 0.2, [24, 86, 200], { salt: 5 }), L("star", 1, 0.035, [244, 236, 255], lit)] },
  inferno: { ramp: [[22, 6, 6], [110, 16, 8], [206, 52, 12]], bone: [255, 214, 130], glow: [255, 190, 40], layers: [
    L("flame", 5, 0.42, [224, 60, 8]), L("flame", 5, 0.24, [255, 112, 12], lit), L("flame", 5, 0.08, [255, 196, 50], lit)] },
  cyber: { ramp: [[8, 10, 18], [24, 30, 48], [66, 78, 108]], bone: [196, 208, 230], glow: [30, 236, 255], shine: 0.15, layers: [
    L("circuit", 6, 0.5, [20, 224, 255], lit), L("circuit", 9, 0.3, [255, 40, 170], { glow: true, salt: 7 })] },
  eclipse: { ramp: [[6, 5, 8], [24, 19, 22], [66, 50, 40]], bone: [220, 190, 140], glow: [255, 180, 40], layers: [
    L("flame", 5, 0.22, [150, 60, 8], { down: true }), L("flame", 5, 0.1, [255, 164, 26], { glow: true, down: true }),
    L("crack", 11, 0.42, [255, 150, 20], lit)] },
  void: { ramp: [[4, 2, 8], [16, 7, 20], [50, 18, 46]], bone: [190, 170, 190], glow: [255, 24, 64], layers: [
    L("ring", 9, 0.15, [226, 8, 50], lit), L("star", 1, 0.012, [255, 110, 140], lit)] },
  celestial: { ramp: [[176, 194, 236], [236, 241, 255], [255, 255, 255]], bone: [255, 206, 84], glow: [255, 200, 40], shine: 0.16, layers: [
    L("flame", 5, 0.2, [255, 176, 24]), L("ring", 12, 0.13, [255, 186, 34]), L("crack", 12, 0.62, [255, 196, 40], lit),
    L("star", 1, 0.02, [255, 250, 220], lit)] },
};
// How much the sky shows in a coat, and whether it is see-through at the rim.
export const sheen = (coat) => [PAINT[coat]?.shine || (coat === "shiny" ? 0.12 : coat === "alpha" ? 0.3 : 0), PAINT[coat]?.ghost || 0];

// ------------------------------------------------------------------- noise
const P = new Uint8Array(512);
{
  let seed = 1337;
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const grad = (h, x, y, z) => {
  h &= 15;
  const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
};
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const noise = (x, y, z) => {
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const X = fx & 255, Y = fy & 255, Z = fz & 255;
  x -= fx; y -= fy; z -= fz;
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(
    mix(mix(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), mix(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    mix(mix(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), mix(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
};
const hash = (x, y, z, salt) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + salt * 53.3) * 43758.5453; return n - Math.floor(n); };
const wrap = (a) => a - Math.floor(a);
const mod = (a, n) => a - Math.floor(a / n) * n;

const takes = (l, x, y, z, up, seed) => {
  const size = l.size, amount = l.amount, salt = seed + (l.salt || 0), s = salt * 17.31;
  switch (l.kind) {
    case "patch": return noise(x / size + s, y / size, z / size) > 0.36 - amount * 0.72;
    case "crack": {
      const field = (a, b, c) => { const bend = 2.2 * noise(a / 4, b / 4 + s, c / 4); return noise((a + bend) / size + s, (b - bend) / size, (c + bend) / size); };
      const n = field(x, y, z);
      if (Math.abs(n) > amount * 0.45) return false;
      const dx = field(x + 1, y, z) - n, dy = field(x, y + 1, z) - n, dz = field(x, y, z + 1) - n;
      return Math.abs(n) < amount * Math.max(Math.hypot(dx, dy, dz), 0.015);
    }
    case "stripe": return Math.abs(wrap((z + 0.35 * y + 3.2 * noise(x / 5 + s, y / 5, z / 5)) / size) - 0.5) * 2 < amount;
    case "bolt": {
      const saw = Math.abs(mod(y / 5, 2) - 1) * 5;
      const at = (x + z + saw + 2 * noise(y / 9 + s, x / 9, z / 9)) / size + (l.mid ? amount / 2 : 0);
      return wrap(at) < amount && hash(Math.floor((x + z) / size), Math.floor(y / 20), 0, salt) < 0.8;
    }
    case "ring": return wrap((Math.sqrt(x * x + (y - 14) * (y - 14) + z * z) + 1.6 * noise(x / 7 + s, y / 7, z / 7)) / size) < amount;
    case "plate": return mod(y, size) < 1 || mod(x + z + Math.floor(y / size) * 4, size + 2) < 1;
    case "rivet": return mod(y, size) >= 2 && mod(y, size) < 3 && mod(x + z + Math.floor(y / size) * 4, 3) < 1;
    case "circuit": {
      const a = Math.floor(x / size), b = Math.floor(y / size), c = Math.floor(z / size);
      if (mod(y, size) < 1) return hash(a, b, c, salt) < amount;
      return mod(x + z, size) < 1 && hash(a, b, c, salt + 3) < amount;
    }
    case "band": return wrap((y + 3 * noise(x / 9 + s, y / 14, z / 9)) / size - l.from) < amount;
    case "glint": return hash(Math.floor((x + y) / size), Math.floor((z - y) / size), 1, salt) < amount;
    case "star": return hash(x, y, z, salt) < amount;
    case "flame": return (l.down ? 1 - up : up) < amount + 0.5 * noise(x / size + s, y / (size * 2.4), z / size);
  }
  return false;
};

// ------------------------------------------------------------------ colours
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const light = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
const toHsv = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const top = Math.max(r, g, b), d = top - Math.min(r, g, b);
  let h = 0;
  if (d) h = top === r ? ((g - b) / d) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [wrap(h / 6), top ? d / top : 0, top];
};
const fromHsv = (h, s, v) => { const f = (n) => { const k = mod(n + h * 6, 6); return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; }; return [f(5), f(3), f(1)]; };
const [MAIN, SECOND, THIRD, BELLY, WHITE, ACCENT, FOOT, SKIN, , EYE, SHINE] = Array(11).keys();

// The blocks of an animal that can be seen: [index, x, y, z] and how many of
// each material there are.
const surfaceOf = (a) => {
  if (a.surface) return a.surface;
  const [sx, sy, sz] = a.size, v = a.blocks, cells = a.cells, list = [], count = new Float64Array(a.mats.length);
  const part = (i) => (v[i] ? cells[v[i] - 1][1] : -1);
  let i = 0;
  for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) {
    if (!v[i]) continue;
    const p = part(i);
    if (x === 0 || y === 0 || z === 0 || x === sx - 1 || y === sy - 1 || z === sz - 1 ||
      part(i - 1) !== p || part(i + 1) !== p || part(i - sx) !== p || part(i + sx) !== p || part(i - sx * sy) !== p || part(i + sx * sy) !== p) {
      list.push(i, x, y, z);
      count[cells[v[i] - 1][0]]++;
    }
  }
  a.surface = { list, count, total: list.length / 4 };
  return a.surface;
};

// The twenty: what each of its own colours becomes.
const planFor = (a, coat) => {
  const { count, total } = surfaceOf(a), plan = [], body = [];
  a.mats.forEach((m, i) => {
    const share = count[i] / total, c = m, top = Math.max(c[0], c[1], c[2]), low = Math.min(c[0], c[1], c[2]);
    const strong = top ? (top - low) / top : 0, bright = top / 255;
    if (!count[i]) plan[i] = { rgb: c, keep: true };
    else if (strong >= 0.5 && bright >= 0.55 && share <= 0.05) {
      plan[i] = count[i] > 420 && !m[5] && m[3] !== EYE ? { rgb: mix(coat.ramp[1], coat.glow, 0.62) } : { rgb: coat.glow, glow: true, keep: true };
    } else if (strong <= 0.22 && bright >= 0.78 && share <= 0.14) plan[i] = { rgb: coat.bone, keep: true };
    else if (light(c) < 0.14 && share <= 0.08) plan[i] = { rgb: mix(c, coat.ramp[0], 0.25), keep: true };
    else body.push({ i, light: light(c), area: count[i] });
  });
  body.sort((p, q) => p.light - q.light || p.i - q.i);
  const sum = body.reduce((n, b) => n + b.area, 0) || 1, low = body[0]?.light ?? 0, high = body[body.length - 1]?.light ?? 1;
  let before = 0;
  for (const b of body) {
    const place = (before + b.area / 2) / sum;
    before += b.area;
    const own = high - low > 0.02 ? (b.light - low) / (high - low) : 0.5;
    const at = Math.min(1, Math.max(0, 0.5 * own + 0.5 * place)) * 2, k = Math.min(1, Math.floor(at));
    plan[b.i] = { rgb: mix(coat.ramp[k], coat.ramp[k + 1], at - k) };
  }
  return plan;
};

// The first six: by what each colour is for.
const TOXIC = [[70, 190, 20], [120, 235, 40], [180, 250, 110]], VIOLET = [[120, 40, 190], [165, 70, 235], [205, 140, 250]];
const same = (c) => [c, c, c];
const TABLES = {
  mutant: { [THIRD]: [[200, 30, 150], [240, 60, 190], [250, 130, 215]], [BELLY]: [[190, 235, 140], [215, 255, 170], [235, 255, 205]], [WHITE]: [[205, 240, 170], [228, 255, 195], [240, 255, 220]], [FOOT]: [[40, 24, 60], [56, 34, 80], [80, 54, 110]], [SKIN]: [[230, 80, 170], [255, 110, 200], [255, 160, 220]], [SHINE]: same([200, 255, 60]) },
  alpha: { [MAIN]: [[214, 140, 0], [255, 196, 20], [255, 228, 110]], [SECOND]: [[200, 110, 0], [245, 150, 10], [255, 190, 70]], [THIRD]: [[170, 90, 0], [215, 125, 5], [240, 165, 50]], [BELLY]: [[240, 215, 140], [255, 238, 178], [255, 247, 215]], [WHITE]: [[240, 232, 200], [255, 250, 228], [255, 255, 245]], [FOOT]: [[120, 70, 6], [150, 92, 12], [190, 125, 30]], [SKIN]: [[235, 170, 110], [255, 200, 150], [255, 225, 190]] },
  legend: { [MAIN]: [[30, 22, 82], [48, 36, 122], [76, 60, 168]], [SECOND]: [[60, 26, 124], [90, 40, 170], [128, 76, 208]], [THIRD]: [[20, 50, 110], [30, 76, 150], [60, 112, 190]], [BELLY]: [[70, 58, 150], [98, 84, 186], [134, 120, 218]], [WHITE]: [[160, 140, 230], [192, 172, 255], [220, 206, 255]], [FOOT]: [[90, 60, 200], [120, 86, 240], [160, 130, 255]], [SKIN]: [[210, 60, 170], [255, 90, 200], [255, 140, 222]], [EYE]: same([235, 250, 255]), [SHINE]: same([60, 240, 255]) },
  prism: { [SECOND]: [[228, 226, 250], [250, 250, 255], [255, 255, 255]], [THIRD]: [[255, 190, 225], [255, 214, 238], [255, 232, 246]], [BELLY]: [[232, 232, 250], [252, 252, 255], [255, 255, 255]], [WHITE]: [[232, 232, 250], [252, 252, 255], [255, 255, 255]], [FOOT]: [[255, 170, 215], [255, 196, 230], [255, 220, 240]], [SKIN]: [[255, 150, 200], [255, 178, 216], [255, 205, 230]] },
};
const LIT = { mutant: [ACCENT, SHINE], alpha: [ACCENT], legend: [ACCENT, EYE, SHINE, FOOT], prism: [ACCENT] };
const planSix = (a, coat) => {
  const main = (a.mats.find((m) => m[3] === MAIN && m[4] === 0) || [128, 128, 128]).slice(0, 3);
  const hue = toHsv(main)[0] * 360, own = [...a.id].reduce((n, c, i) => n + c.charCodeAt(0) * (i + 3), 0);
  let turn = a.shiny;
  if (turn == null) {
    const turns = [160, 200, 120, 240, 280, 320, 90];
    turn = 160;
    for (let k = 0; k < 7; k++) { const t = turns[(own + k) % 7], h = (hue + t) % 360; if (!(h >= 25 && h <= 70) && !(h >= 85 && h <= 140)) { turn = t; break; } }
  }
  const tint = [330, 200, 265, 175, 15][own % 5] / 360;
  const green = (a.green || (hue >= 70 && hue <= 165 ? "violet" : "green")) === "green", yellow = hue >= 28 && hue <= 68;
  return a.mats.map((m) => {
    const rgb = m.slice(0, 3), role = m[3], shade = m[4], glow = !!m[5], [h, s, v] = toHsv(rgb);
    if (coat === "plain") return { rgb, glow };
    if (coat === "shiny") {
      if (role > BELLY && role !== ACCENT) return { rgb, glow };
      if (s < 0.14 && v > 0.45 && (role === MAIN || role === SECOND || role === BELLY)) return { rgb: fromHsv(tint, role === MAIN ? 0.3 : 0.2, Math.min(1, v * 1.02)), glow, main: role === MAIN };
      return { rgb: fromHsv(wrap(h + turn / 360), Math.min(1, s * 0.95), Math.min(1, v * 1.06)), glow, main: role === MAIN };
    }
    const shine = glow || LIT[coat].includes(role);
    if (role === ACCENT) {
      if (coat === "alpha") return { rgb: mix(fromHsv(h, Math.min(s, 0.5) * 0.75, 0.8 + 0.2 * v), [255, 244, 205], 0.45), glow: shine };
      if (coat === "prism") return { rgb: fromHsv(h, Math.min(s, 0.6) * 0.7, 0.86 + 0.14 * v), glow: shine };
      return { rgb: mix(rgb, coat === "mutant" ? [255, 60, 200] : [60, 240, 255], 0.72), glow: shine };
    }
    if (coat === "prism" && role === MAIN) return { bands: shade };
    const table = coat === "mutant" && role === MAIN ? (green ? TOXIC : VIOLET) : coat === "mutant" && role === SECOND ? (green ? VIOLET : TOXIC) : TABLES[coat][role];
    if (!table) return { rgb, glow };
    let c = table[shade + 1];
    if (role === SECOND || role === THIRD) {
      if (coat === "prism" && s > 0.18) c = fromHsv(h, Math.min(s, 0.55) * 0.6, 0.9 + 0.1 * v);
      else if (coat === "legend" && s > 0.18) c = mix(c, fromHsv(h, Math.min(1, s * 0.9), 0.5 + 0.35 * v), 0.42);
      else if (coat === "alpha" && yellow) c = mix(c, [150, 78, 0], 0.22);
    } else if (role === MAIN && coat === "alpha" && yellow) c = mix(c, [255, 150, 10], 0.3);
    return { rgb: c, glow: shine, main: role === MAIN };
  });
};

// Every block's colour: RGBA bytes, x fastest. Alpha: 255 plain, 128 lit.
export const paint = (a, coatId) => {
  const [sx, sy, sz] = a.size, out = new Uint8Array(sx * sy * sz * 4), { list } = surfaceOf(a), v = a.blocks;
  const coat = PAINT[coatId], plan = coat ? planFor(a, coat) : planSix(a, coatId);
  const mx = a.mid - a.lo[0], mz = sz / 2, seed = ([...a.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 97) / 7;
  for (let k = 0; k < list.length; k += 4) {
    const i = list[k], x = list[k + 1], y = list[k + 2], z = list[k + 3], own = plan[a.cells[v[i] - 1][0]];
    let rgb = own.rgb, glow = own.glow;
    if (coat) {
      const px = Math.floor(x + 0.5 - mx), pz = Math.floor(z + 0.5 - mz), up = y / sy;
      if (!own.keep) {
        for (const l of coat.layers) {
          if (l.kind === "facet") {
            const by = Math.round((1 + l.amount * 2 * (hash(Math.floor((px + y) / l.size), Math.floor((pz - y) / l.size), 0, seed) - 0.5)) * 6) / 6;
            rgb = [Math.min(rgb[0] * by, 255), Math.min(rgb[1] * by, 255), Math.min(rgb[2] * by, 255)];
          } else if (takes(l, px, y, pz, up, seed)) { rgb = l.glow ? l.color : mix(l.color, rgb, 0.22); glow = !!l.glow; }
        }
        const f = coat.fade;
        if (f && !glow) {
          if (f.top) rgb = mix(rgb, f.top, f.amount * Math.min(1, Math.max(0, (up - 0.55) / 0.45)));
          if (f.bottom) rgb = mix(rgb, f.bottom, f.amount * Math.min(1, Math.max(0, (0.45 - up) / 0.45)));
        }
      }
    } else if (own.bands !== undefined) {
      const wx = x + a.lo[0], wy = y + a.lo[1], wz = z + a.lo[2];
      rgb = fromHsv((Math.floor((wz * 5 + wy * 4 + Math.abs(wx - a.mid) * 2) / 9) % 12) / 12, [0.62, 0.5, 0.36][own.bands + 1], [0.93, 1, 1][own.bands + 1]);
    } else if (own.main && coatId !== "plain") {
      const rnd = hash(x, y, z, 1);
      if (coatId === "mutant" && Math.floor((z + a.lo[2] + (y >> 1)) / 2) % 4 === 0) rgb = [58, 22, 92];
      else if ((coatId === "shiny" || coatId === "alpha") && rnd < 0.035 && (y === sy - 1 || !v[i + sx])) { rgb = [255, 255, 255]; glow = true; }
      else if (coatId === "legend" && rnd < 0.03) { rgb = [200, 240, 255]; glow = true; }
    }
    out[i * 4] = rgb[0]; out[i * 4 + 1] = rgb[1]; out[i * 4 + 2] = rgb[2]; out[i * 4 + 3] = glow ? 128 : 255;
  }
  return out;
};
