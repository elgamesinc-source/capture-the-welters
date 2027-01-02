// The Welters' 3D models: reads a zone's pack (tools/build_models.py) and cuts
// each animal into jointed parts of flat faces.
const packs = new Map();

export const loadPack = (name) => {
  if (!packs.has(name)) packs.set(name, read(name).catch((problem) => { packs.delete(name); throw problem; }));
  return packs.get(name);
};
const read = async (name) => {
  if (!("DecompressionStream" in globalThis)) throw new Error("no 3D here");
  const got = await fetch(new URL(`../models/${name}.bin`, import.meta.url));
  if (!got.ok) throw new Error(`models/${name}.bin: ${got.status}`);
  // (A server that already unpacked it would hand over the plain bytes.)
  const packed = new Uint8Array(await got.arrayBuffer());
  const raw = packed[0] === 0x1f && packed[1] === 0x8b
    ? await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
    : packed.buffer;
  const length = new DataView(raw).getUint32(0, true);
  const animals = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, length)));
  let at = 4 + length;
  const byKey = new Map();
  for (const a of animals) {
    const n = a.size[0] * a.size[1] * a.size[2];
    a.blocks = new Uint8Array(raw, at, n);
    at += n;
    byKey.set(a.key, a);
  }
  return byKey;
};

// An animal's faces: `data` has 8 bytes a corner (x, y, z, side, joint, 0, 0, 0).
// `joints`: { name, kind, parent, at: [x, y, z], side } with the body first.
const SIDES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
export const meshOf = (a) => {
  if (a.mesh) return a.mesh;
  const [sx, sy, sz] = a.size, step = [1, sx, sx * sy], v = a.blocks, [lx, ly, lz] = a.lo;
  const partOf = new Int8Array(v.length).fill(-1);
  for (let i = 0; i < v.length; i++) if (v[i]) partOf[i] = a.cells[v[i] - 1][1];
  const used = new Set(partOf);
  const masks = a.parts.map(() => null), joints = [], jointOfPart = [];
  const box = (p) => {
    const lo = [sx, sy, sz], hi = [0, 0, 0];
    for (let z = 0, i = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) if (partOf[i] === p) {
      lo[0] = Math.min(lo[0], x); lo[1] = Math.min(lo[1], y); lo[2] = Math.min(lo[2], z);
      hi[0] = Math.max(hi[0], x + 1); hi[1] = Math.max(hi[1], y + 1); hi[2] = Math.max(hi[2], z + 1);
    }
    return [lo, hi];
  };
  a.parts.forEach((p, n) => { if (used.has(n)) { const m = (masks[n] = new Uint8Array(v.length)); for (let i = 0; i < v.length; i++) if (partOf[i] === n) m[i] = 1; } });
  // A parent keeps the blocks round its child's joint, so no hole opens.
  a.parts.forEach(([, kind, parent, joint], n) => {
    if (parent < 0 || !joint || !masks[n] || !masks[parent]) return;
    const j = [joint[0] - lx, joint[1] - ly, joint[2] - lz];
    for (let z = 0, i = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) {
      if (partOf[i] !== n) continue;
      const near = kind === "leg" ? y + 0.5 >= j[1] - 3.6 : (x + 0.5 - j[0]) ** 2 + (y + 0.5 - j[1]) ** 2 + (z + 0.5 - j[2]) ** 2 <= 20.3;
      if (near) masks[parent][i] = 1;
    }
  });
  const data = [], index = [];
  const order = a.parts.map((_, n) => n).filter((n) => masks[n]);
  const add = (joint, mask) => {
    const at = joints.length;
    joints.push(joint);
    faces(mask, at);
  };
  const faces = (mask, joint) => {
    for (let side = 0; side < 6; side++) {
      const [axis, sign] = SIDES[side], u = (axis + 1) % 3, w = (axis + 2) % 3, size = [sx, sy, sz];
      const open = new Uint8Array(size[u] * size[w]);
      for (let d = 0; d < size[axis]; d++) {
        let any = false;
        for (let q = 0; q < size[w]; q++) for (let p = 0; p < size[u]; p++) {
          const i = d * step[axis] + p * step[u] + q * step[w];
          const edge = sign > 0 ? d === size[axis] - 1 : d === 0;
          const shown = mask[i] && (edge || !mask[i + sign * step[axis]]);
          open[q * size[u] + p] = shown ? 1 : 0;
          any ||= shown;
        }
        if (!any) continue;
        for (let q = 0; q < size[w]; q++) for (let p = 0; p < size[u]; p++) {
          if (!open[q * size[u] + p]) continue;
          let wide = 1, tall = 1;
          while (p + wide < size[u] && open[q * size[u] + p + wide]) wide++;
          grow: while (q + tall < size[w]) { for (let k = 0; k < wide; k++) if (!open[(q + tall) * size[u] + p + k]) break grow; tall++; }
          for (let t = 0; t < tall; t++) open.fill(0, (q + t) * size[u] + p, (q + t) * size[u] + p + wide);
          const first = data.length / 8;
          for (const [cp, cq] of sign > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]) {
            const c = [0, 0, 0];
            c[axis] = d + (sign > 0 ? 1 : 0); c[u] = p + cp * wide; c[w] = q + cq * tall;
            data.push(c[0], c[1], c[2], side, joint, 0, 0, 0);
          }
          index.push(first, first + 1, first + 2, first, first + 2, first + 3);
        }
      }
    }
  };
  // Parents before children.
  const placed = new Set();
  const place = (n) => {
    if (placed.has(n)) return;
    const [name, kind, parent, joint, knee] = a.parts[n];
    if (parent >= 0 && masks[parent]) place(parent);
    placed.add(n);
    const isBody = n === 0;
    let at = joint ? [joint[0] - lx, joint[1] - ly, joint[2] - lz] : null;
    if (isBody || !at) { const [lo, hi] = box(n); at = lo.map((l, k) => (l + hi[k]) / 2); }
    const side = name.endsWith("_r") || /_[fh]r$/.test(name) ? 1 : name.endsWith("_l") || /_[fh]l$/.test(name) ? -1 : 0;
    const up = parent >= 0 && jointOfPart[parent] !== undefined ? jointOfPart[parent] : isBody ? -1 : 0;
    jointOfPart[n] = joints.length;
    const own = { name, kind: isBody ? "body" : kind, parent: up, at, side };
    if (kind === "leg" && knee) {
      const k = knee - ly, thigh = new Uint8Array(v.length), shin = new Uint8Array(v.length), m = masks[n];
      for (let z = 0, i = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) if (m[i]) { if (y + 0.5 >= k - 1) thigh[i] = 1; if (y + 0.5 <= k + 1) shin[i] = 1; }
      add(own, thigh);
      add({ name: name.replace("leg", "shin"), kind: "shin", parent: jointOfPart[n], at: [at[0], k, at[2] + 0.5], side }, shin);
    } else add(own, masks[n]);
  };
  order.forEach(place);
  a.mesh = { data: new Uint8Array(data), index: new Uint32Array(index), joints };
  return a.mesh;
};
