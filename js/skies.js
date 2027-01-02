// The sky over each area of the game: [top, low, light, stars]. Most have the day's.
export const DAY = { top: [0.14, 0.55, 0.98], low: [0.62, 0.87, 1], light: [1.02, 1.02, 1], stars: 0 };
const night = (top, low, stars, light = [0.94, 0.92, 1.02]) => ({ top, low, light, stars });
const OWN = { 15: night([0.13, 0.07, 0.3], [0.56, 0.3, 0.62], 0.9), 16: night([0.1, 0.07, 0.34], [0.46, 0.3, 0.82], 0.5), 18: night([0.2, 0.06, 0.08], [0.95, 0.42, 0.2], 0, [1, 0.94, 0.92]), 21: night([0.02, 0.02, 0.1], [0.2, 0.13, 0.46], 0.9) };
/** `zone`: 0 to 21, in zones.js's order. */
export const skyOf = (zone) => OWN[zone] || DAY;
