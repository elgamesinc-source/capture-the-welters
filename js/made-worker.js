// Builds invented and typed Welters away from the page, so nothing on it stutters: made.js asks.
import { build, planOf } from "./mixer.js";
import { loadPack, meshOf } from "./models.js";

export const packed = (z) => loadPack(String(z + 1).padStart(2, "0"));
export const make = async (zone, text, name) => {
  const plan = planOf(zone, text, name), packs = new Map(await Promise.all(plan.zones.map(async (z) => [z, [...(await packed(z)).values()]])));
  const animal = build(plan, packs);
  if (animal) meshOf(animal);
  return animal;
};
if (typeof document === "undefined") self.onmessage = async ({ data: { id, zone, text, name } }) => {
  try {
    const a = await make(zone, text, name);
    postMessage({ id, a }, a ? [a.blocks.buffer, a.mesh.data.buffer, a.mesh.index.buffer] : []);
  } catch (e) { postMessage({ id, no: String(e) }); }
};
