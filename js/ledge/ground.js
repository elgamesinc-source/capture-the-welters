// The base, the lane and its 22 zones: the game's own parts (models/world.bin),
// drawn in bands so that only what is near the camera costs anything.
import { mat } from "../gl.js";

export const unpack = async (path) => {
  const got = await fetch(path);
  if (!got.ok) throw new Error(`${path}: ${got.status}`);
  const packed = new Uint8Array(await got.arrayBuffer());
  return packed[0] === 0x1f && packed[1] === 0x8b ? await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : packed.buffer;
};

const HEAD = "#version 300 es\nprecision highp float; precision highp int;\n";
const VS = `${HEAD}
layout(location=0) in vec3 aCorner; layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 iPos; layout(location=3) in vec3 iSize; layout(location=4) in vec3 iQuat; layout(location=5) in vec4 iColor; layout(location=6) in vec4 iMore;
uniform mat4 uView; uniform vec3 uOffset; uniform float uTurn;
out vec3 vWorld, vNormal; out vec4 vColor; flat out vec3 vMore;
vec3 spin(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz,v) + q.w*v); }
void main(){
  vec4 q = vec4(iQuat, sqrt(max(0.,1.-dot(iQuat,iQuat))));
  vec3 w = iPos + spin(q, aCorner*iSize), n = spin(q, normalize(aNormal/max(iSize,vec3(.01))));
  float c = cos(uTurn), s = sin(uTurn);
  w = vec3(c*w.x+s*w.z, w.y, -s*w.x+c*w.z) + uOffset; n = vec3(c*n.x+s*n.z, n.y, -s*n.x+c*n.z);
  vWorld = w; vNormal = n; vColor = iColor; vMore = iMore.yzx*255.; gl_Position = uView*vec4(w,1.);
}`;
// Flat light like the ledge's: a top is bright, a side a little less, no sun.
// (uGain: how much brighter Roblox shows a color than it is set.)
const FS = `${HEAD}
in vec3 vWorld, vNormal; in vec4 vColor; flat in vec3 vMore; out vec4 o;
uniform vec3 uFogColor, uEye, uLight; uniform vec2 uFog; uniform float uFade;
void main(){
  vec3 n = normalize(vNormal), a = abs(n); vec3 col = vColor.rgb; float studs = vMore.x, glow = vMore.y > 100. ? 1. : 0.;
  float face = a.y > .6 ? (n.y > 0. ? 1.34 : .74) : mix(1.02, 1.14, a.x/(a.x+a.z+.001));
  if(studs > .5 && vMore.z < .5){
    vec2 p = a.y > .6 ? vWorld.xz : a.x > a.z ? vWorld.zy : vWorld.xy;
    if(studs > 1.5){ vec2 c = floor(p/8.); col *= mod(c.x+c.y,2.) < .5 ? 1.05 : .925; }
    vec2 f = fract(p/2.)-.5; float fw = max(length(dFdx(p)),length(dFdy(p)))*.5, k = clamp(1.3-fw*3.2,0.,1.);
    if(k > 0.){ vec2 b = abs(f); float d = length(max(b-.13,0.))-.15, w = max(fw,.02); float on = smoothstep(w,-w,d), rim = on*smoothstep(-.07-w,-.02,d);
      vec2 l = normalize(f+1e-4); col *= 1.+k*(on*.045 + rim*.24*dot(l,vec2(-.6,a.y>.6?-.75:.75))); float sh = smoothstep(.1,-.02,length(max(abs(f-vec2(.05,a.y>.6?.06:-.06))-.13,0.))-.15)*(1.-on); col *= 1.-k*.16*sh; }
  }
  col = mix(col*face*uLight, col*1.12, glow);
  // (Brighter without washing out: what goes past white keeps its color.)
  float most = max(col.r,max(col.g,col.b)); if(most > 1.) col = mix(col/most, min(col,1.), .45);
  col = clamp(mix(vec3(dot(col,vec3(.3,.59,.11))), col, 1.1), 0., 1.);
  float g = clamp((distance(vWorld,uEye)-uFog.x)/(uFog.y-uFog.x),0.,1.); g = g*g*(3.-2.*g);
  col = mix(col,uFogColor,g); float al = vColor.a*uFade*(vColor.a<.99?1.-g:1.);
  o = vec4(col*al,al);
}`;
const SKY_VS = `${HEAD}out vec2 v; void main(){ vec2 p = vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); v = p; gl_Position = vec4(p,.99999,1.); }`;
const SKY_FS = `${HEAD}in vec2 v; out vec4 o; uniform vec3 uTop, uLow, uRight, uUp, uWay; uniform vec2 uHalf; uniform float uStars, uTime, uCloud;
float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
float h2(vec3 p){ return h(p); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec3 q = vec3(i,3.); return mix(mix(h2(q),h2(q+vec3(1,0,0)),f.x),mix(h2(q+vec3(0,1,0)),h2(q+vec3(1,1,0)),f.x),f.y); }
void main(){ vec3 d = normalize(uWay+uRight*v.x*uHalf.x+uUp*v.y*uHalf.y); float t = clamp(d.y*1.7+.02,0.,1.); vec3 c = mix(uLow,uTop,pow(t,.7));
  if(uStars>0.){ vec3 p = d*90.; vec3 i = floor(p); float s = h(i); vec3 f = fract(p)-.5; if(s>.985) c += uStars*smoothstep(.34,.05,length(f))*(.6+.4*sin(uTime*2.+s*900.)); }
  if(uCloud > 0. && d.y > .015){ vec2 p = d.xz/(d.y+.16)*1.25 + uTime*.006; float f = n2(p)*.55 + n2(p*2.1+7.)*.28 + n2(p*4.3+3.)*.17; float k = smoothstep(.52,.78,f)*smoothstep(.015,.16,d.y)*uCloud; c = mix(c, mix(vec3(.86,.93,1.),vec3(1.),smoothstep(.55,.8,f)), k*.85); }
  o = vec4(c,1.); }`;
const SIGN_VS = `${HEAD}layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; uniform mat4 uView; out vec2 v; out vec3 w; void main(){ v = aUv; w = aPos; gl_Position = uView*vec4(aPos,1.); }`;
const SIGN_FS = `${HEAD}precision highp sampler2D; in vec2 v; in vec3 w; out vec4 o; uniform sampler2D uTex; uniform vec3 uFogColor, uEye; uniform vec2 uFog; void main(){ vec4 t = texture(uTex,v); if(t.a<.02) discard; float g = clamp((distance(w,uEye)-uFog.x)/(uFog.y-uFog.x),0.,1.); o = vec4(mix(t.rgb,uFogColor*t.a,g*g),t.a); }`;

const shape = (kind) => {
  const v = [], tri = (a, b, c, n) => { for (const p of [a, b, c]) v.push(...p, ...(n || p)); };
  const face = (a, b, c, d, n) => { tri(a, b, c, n); tri(a, c, d, n); };
  if (kind === 0 || kind === 3) {
    const P = (x, y, z) => [x / 2, y / 2, z / 2];
    if (kind === 0) {
      face(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0]); face(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0]);
      face(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), [1, 0, 0]); face(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), [-1, 0, 0]);
      face(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]); face(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, -1]);
    } else {
      face(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0]); face(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]);
      face(P(-1, 1, 1), P(1, 1, 1), P(1, -1, -1), P(-1, -1, -1), [0, 0.7, -0.7]); tri(P(1, -1, 1), P(1, -1, -1), P(1, 1, 1), [1, 0, 0]); tri(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), [-1, 0, 0]);
    }
  } else if (kind === 2) {
    const n = 14, at = (i) => [Math.cos((i / n) * 6.28319) / 2, Math.sin((i / n) * 6.28319) / 2];
    for (let i = 0; i < n; i++) {
      const [y, z] = at(i), [q, r] = at(i + 1), N = (a, b) => [0, a * 2, b * 2];
      v.push(-0.5, y, z, ...N(y, z), 0.5, q, r, ...N(q, r), 0.5, y, z, ...N(y, z), -0.5, y, z, ...N(y, z), -0.5, q, r, ...N(q, r), 0.5, q, r, ...N(q, r));
      tri([0.5, 0, 0], [0.5, y, z], [0.5, q, r], [1, 0, 0]); tri([-0.5, 0, 0], [-0.5, q, r], [-0.5, y, z], [-1, 0, 0]);
    }
  } else {
    const rows = 7, cols = 12, at = (i, j) => { const u = (i / rows) * Math.PI, w = (j / cols) * 6.28319; return [Math.sin(u) * Math.cos(w) / 2, Math.cos(u) / 2, Math.sin(u) * Math.sin(w) / 2]; };
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); tri(a, c, b); tri(a, d, c); }
  }
  return new Float32Array(v);
};

export const SIZE = 44; // bytes a part
// Packs parts a page makes itself: { at, size, q: [x, y, z], color: [0-255], alpha, kind, studs, glow }.
export const pack = (parts) => {
  const out = new ArrayBuffer(parts.length * SIZE), f = new Float32Array(out), b = new Uint8Array(out);
  parts.forEach((p, i) => { f.set(p.at, i * 11); f.set(p.size, i * 11 + 3); f.set(p.q || [0, 0, 0], i * 11 + 6); b.set([...p.color, Math.round((p.alpha ?? 1) * 255), p.kind || 0, p.studs || 0, p.glow ? 255 : 0, p.flag || 0], i * SIZE + 36); });
  return out;
};

// A soft fan of light behind a prize: one flat picture facing the view.
const FAN_VS = `${HEAD}uniform mat4 uView; uniform vec3 uAt, uRight, uUp; out vec2 v; void main(){ v = vec2(gl_VertexID%2==0?-1.:1., gl_VertexID<2?-1.:1.); gl_Position = uView*vec4(uAt + uRight*v.x + uUp*v.y, 1.); }`;
const FAN_FS = `${HEAD}in vec2 v; out vec4 o; uniform vec3 uColor; uniform float uTurn, uRays, uShow; void main(){ float r = length(v); if(r>=1.) discard; float a = atan(v.y,v.x)*uRays + uTurn, w = smoothstep(-.1,.45,sin(a)), out1 = 1.-r; float ray = w*out1*.62*smoothstep(.02,.2,r), core = pow(max(1.-r*1.55,0.),2.)*.85; float k = clamp((ray+core)*uShow,0.,1.); vec3 c = mix(uColor, vec3(1.), clamp(core*.75+.18,0.,1.)); o = vec4(c*k, k*.82); }`;
// (What each is in the parts' file -> what it is on the real screen. A fourth: in the lane too.)
const LIT = { "80,142,52": [68, 166, 50], "64,120,44": [58, 148, 44], "40,110,24": [46, 142, 34], "199,142,69": [212, 180, 84], "122,84,60": [140, 106, 82], "186,109,56": [156, 110, 68, 1] };
export class Ground {
  constructor(stage) { this.stage = stage; this.canvas = document.createElement("canvas"); this.signs = new Map(); this.raw = null; this.extra = new Map(); this.setUp(); stage.canvas.addEventListener("webglcontextrestored", () => { this.setUp(); if (this.raw) this.build(); this.extra.forEach((x, k) => this.put(k, x.parts)); this.signVao = null; this.signs.forEach((s) => { s.tex = s.buffer = null; }); }); }
  setUp() {
    const gl = this.stage.gl;
    const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); const at = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); } return { p, at }; };
    this.solid = make(VS, FS); this.sky = make(SKY_VS, SKY_FS); this.sign = make(SIGN_VS, SIGN_FS); this.fanned = make(FAN_VS, FAN_FS);
    this.none = gl.createVertexArray();
    this.shapes = [0, 1, 2, 3].map((k) => { const data = shape(k), buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return { buffer, count: data.length / 6 }; });
  }
  // `f`: { at, r, color, turn, rays, show }, over what is behind it.
  fan(f) {
    const gl = this.stage.gl, { p, at: u } = this.fanned, at = (n) => u[n], m = this.stage.look; if (f.show <= 0.01) return;
    gl.useProgram(p); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.none);
    gl.uniformMatrix4fv(at("uView"), false, this.stage.view); gl.uniform3fv(at("uAt"), f.at); gl.uniform3f(at("uRight"), m[0] * f.r, m[4] * f.r, m[8] * f.r); gl.uniform3f(at("uUp"), m[1] * f.r, m[5] * f.r, m[9] * f.r);
    gl.uniform3fv(at("uColor"), f.color); gl.uniform1f(at("uTurn"), f.turn); gl.uniform1f(at("uRays"), f.rays); gl.uniform1f(at("uShow"), f.show);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.bindVertexArray(null);
  }
  async load(path) {
    const raw = await unpack(path), [n, count] = new Uint32Array(raw, 0, 2);
    this.meta = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, n)).replace(/\0+$/, ""));
    this.raw = new Uint8Array(raw, 8 + n + ((4 - (n % 4)) % 4), count * SIZE);
    this.count = count;
    this.warm();
    this.build();
    return this.meta;
  }
  // The base in the colors the game's own light gives it.
  warm() {
    const raw = this.raw, view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    for (let i = 0; i < this.count; i++) { const o = i * SIZE, to = LIT[raw.subarray(o + 36, o + 39).join()]; if (to && (to[3] || view.getFloat32(o, true) < 8)) raw.set(to.slice(0, 3), o + 36); }
  }
  // Sorts the parts: a chunk a band (and the base), then by shape, then the see-through ones.
  build() {
    const raw = this.raw, view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), lists = new Map();
    for (let i = 0; i < this.count; i++) {
      const o = i * SIZE, t = view.getFloat32(o, true), sx = view.getFloat32(o + 12, true), alpha = raw[o + 39], kind = raw[o + 40];
      const long = sx > 300 || view.getFloat32(o + 20, true) > 1200, n = long ? -1 : t < 8 ? 0 : Math.min(22, Math.floor((t - 10) / 144) + 1), pen = raw[o + 43] && view.getFloat32(o + 4, true) > 1.1;
      if (alpha === 0) continue;
      const key = `${n}/${kind}/${alpha < 250 ? 1 : 0}/${pen ? 1 : 0}`;
      if (!lists.has(key)) lists.set(key, []);
      lists.get(key).push(o);
    }
    this.chunks = [];
    for (const [key, list] of lists) {
      const [n, kind, clear, pen] = key.split("/").map(Number), data = new Uint8Array(list.length * SIZE);
      list.forEach((o, i) => data.set(raw.subarray(o, o + SIZE), i * SIZE));
      this.chunks.push({ n, clear, pen, ...this.upload(kind, data, list.length) });
    }
    this.chunks.sort((a, b) => a.clear - b.clear);
  }
  upload(kind, data, count) {
    const gl = this.stage.gl, vao = gl.createVertexArray(), buffer = gl.createBuffer(), s = this.shapes[kind];
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[2, 3, gl.FLOAT, false, 0], [3, 3, gl.FLOAT, false, 12], [4, 3, gl.FLOAT, false, 24], [5, 4, gl.UNSIGNED_BYTE, true, 36], [6, 4, gl.UNSIGNED_BYTE, true, 40]].forEach(([at, n, t, norm, off]) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, t, norm, SIZE, off); gl.vertexAttribDivisor(at, 1); });
    gl.bindVertexArray(null);
    return { vao, buffer, verts: s.count, count };
  }
  // A thing of the page's own (a dummy, STUMP, a crate): its parts once, drawn anywhere.
  put(key, parts) {
    const old = this.extra.get(key);
    if (old) old.sets.forEach((s) => { this.stage.gl.deleteBuffer(s.buffer); this.stage.gl.deleteVertexArray(s.vao); });
    const sets = [0, 1, 2, 3].map((k) => [k, parts.filter((p) => (p.kind || 0) === k)]).filter(([, l]) => l.length).map(([k, l]) => this.upload(k, new Uint8Array(pack(l)), l.length));
    this.extra.set(key, { parts, sets });
  }
  use(more = {}) {
    const gl = this.stage.gl, { p, at } = this.solid, s = this.stage;
    gl.useProgram(p);
    gl.uniformMatrix4fv(at.uView, false, s.view); gl.uniform3fv(at.uEye, s.eye); gl.uniform3fv(at.uFogColor, this.fogColor); gl.uniform2fv(at.uFog, this.fog);
    gl.uniform3fv(at.uLight, this.light || [1, 1, 1]); gl.uniform1f(at.uFade, more.fade ?? 1); gl.uniform3fv(at.uOffset, more.at || [0, 0, 0]); gl.uniform1f(at.uTurn, more.turn || 0);
  }
  drawThing(key, more) {
    const x = this.extra.get(key), gl = this.stage.gl;
    if (!x) return;
    this.use(more);
    const clear = (more?.fade ?? 1) < 1;
    if (clear) { gl.enable(gl.BLEND); gl.depthMask(false); }
    for (const s of x.sets) { gl.bindVertexArray(s.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, s.verts, s.count); }
    if (clear) { gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
  // `from`, `to`: the lane's stretch to draw. `pens`: how see-through the tall pen pieces are.
  draw(from, to, { pens = 1, clear = false } = {}) {
    if (!this.chunks) return;
    const gl = this.stage.gl;
    this.use();
    if (clear) { gl.enable(gl.BLEND); gl.depthMask(false); }
    for (const c of this.chunks) {
      if (!!c.clear !== clear && !(c.pen && pens < 1 && clear)) continue;
      if (c.pen && pens < 1 && !clear) continue;
      if (c.n === 0 ? from > 40 : c.n > 0 && (10 + 144 * c.n < from || 10 + 144 * (c.n - 1) > to)) continue;
      if (c.pen && pens < 1) gl.uniform1f(this.solid.at.uFade, pens);
      gl.bindVertexArray(c.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, c.verts, c.count);
      if (c.pen && pens < 1) gl.uniform1f(this.solid.at.uFade, 1);
    }
    if (clear) { gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
  drawSky(top, low, fov, stars = 0, now = 0, cloud = 0) {
    const gl = this.stage.gl, { p, at } = this.sky, e = this.stage.look, half = Math.tan((fov * Math.PI) / 360);
    gl.useProgram(p); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
    gl.uniform3fv(at.uTop, top); gl.uniform3fv(at.uLow, low); gl.uniform3fv(at.uRight, [e[0], e[4], e[8]]); gl.uniform3fv(at.uUp, [e[1], e[5], e[9]]); gl.uniform3fv(at.uWay, [-e[2], -e[6], -e[10]]); gl.uniform2f(at.uHalf, half * this.stage.aspect, half); gl.uniform1f(at.uStars, stars); gl.uniform1f(at.uTime, now % 1000); gl.uniform1f(at.uCloud, cloud);
    gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    gl.depthMask(true); gl.depthFunc(gl.LESS);
  }
  // ------------------------------------------------------------ signs
  // A flat sheet of words (or a picture) in the world. `lines`: [{ text, color, size (of the height), y }].
  // `turns`: it always faces the view, and is kept to a readable size from far away.
  setSign(key, { at, n, up, w, h, lines, face, pad = 0.05, gone = false, turns = false, far = 0 }) {
    const old = this.signs.get(key), code = JSON.stringify([turns ? 0 : at, n, w, h, lines, face && face.src, gone]);
    if (turns && old && old.code === code) { old.at = at; return; }
    if (old && old.code === code) return;
    this.signs.set(key, { ...old, at, up: up || [0, 1, 0], n: n || [1, 0, 0], w, h, lines, face, pad, gone, turns, far, code, fresh: true });
  }
  paint(s) {
    const gl = this.stage.gl, c = this.canvas, k = Math.min(512 / Math.max(s.w, s.h), 64), W = Math.max(32, Math.round(s.w * k)), H = Math.max(16, Math.round(s.h * k));
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    if (s.face) { g.save(); if (s.round) { g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.clip(); } const [sx, sy, sw, sh] = s.face.cut || [0, 0, s.face.img.width, s.face.img.height]; g.drawImage(s.face.img, sx, sy, sw, sh, 0, 0, W, H); g.restore(); }
    for (const l of s.lines || []) {
      let size = H * l.size;
      const font = () => { g.font = `400 ${size}px "Luckiest Guy", "Arial Black", sans-serif`; };
      font();
      const wide = g.measureText(l.text).width, room = W * (1 - s.pad * 2) - size * (l.edge ? 0.24 : 0);
      if (wide > room) { size *= room / wide; font(); }
      const y = H * (l.y ?? 0.5) + size * 0.07;
      if (l.edge) { g.strokeStyle = l.edge; g.lineWidth = size * 0.22; g.strokeText(l.text, W / 2, y); }
      g.fillStyle = l.color; g.fillText(l.text, W / 2, y);
    }
    if (!s.tex) s.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (!s.buffer) s.buffer = gl.createBuffer();
    s.fresh = false;
    if (s.turns) return;
    const n = s.n, u = s.up, r = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], P = (x, y, a, b) => [0, 1, 2].map((i) => s.at[i] + n[i] * 0.06 + r[i] * x * s.w / 2 + u[i] * y * s.h / 2).concat([a, b]);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([P(-1, -1, 0, 1), P(1, -1, 1, 1), P(1, 1, 1, 0), P(-1, -1, 0, 1), P(1, 1, 1, 0), P(-1, 1, 0, 0)].flat()), gl.STATIC_DRAW);
  }
  drawSigns(far = 260, noGates = false) {
    const gl = this.stage.gl, { p, at } = this.sign, eye = this.stage.eye;
    let made = 0;
    const show = [...this.signs.values()].filter((s) => !s.gone && !s.hide && !(noGates && s.at[0] < -71 && s.at[0] > -75) && Math.hypot(s.at[0] - eye[0], s.at[1] - eye[1], s.at[2] - eye[2]) < (s.far || far) && (s.turns || (eye[0] - s.at[0]) * s.n[0] + (eye[1] - s.at[1]) * s.n[1] + (eye[2] - s.at[2]) * s.n[2] > 0));
    const e = this.stage.look, R3 = [e[0], e[4], e[8]], U3 = [e[1], e[5], e[9]];
    for (const s of show) if ((s.fresh || !s.tex) && made < 4) { this.paint(s); made++; }
    gl.useProgram(p); gl.uniformMatrix4fv(at.uView, false, this.stage.view); gl.uniform3fv(at.uEye, eye); gl.uniform3fv(at.uFogColor, this.fogColor); gl.uniform2fv(at.uFog, this.fog); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(at.uTex, 0);
    gl.bindVertexArray(this.signVao ||= gl.createVertexArray()); gl.enable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -4);
    for (const s of show) if (s.tex) { gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer); if (s.turns) { const P = (x, y, a, b) => [0, 1, 2].map((i) => s.at[i] + R3[i] * x * s.w / 2 + U3[i] * y * s.h / 2).concat([a, b]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([P(-1, -1, 0, 1), P(1, -1, 1, 1), P(1, 1, 1, 0), P(-1, -1, 0, 1), P(1, 1, 1, 0), P(-1, 1, 0, 0)].flat()), gl.DYNAMIC_DRAW); } gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null);
  }
}

// ------------------------------------------------------- dummies and STUMP
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const boxesOf = (digits, d, color, glow, out) => {
  for (let i = 0; i < digits.length; i += 12) {
    const n = (k) => parseInt(digits.slice(i + k * 2, i + k * 2 + 2), 10), [a, b, c, e, f, g] = [0, 1, 2, 3, 4, 5].map(n);
    out.push({ at: [(d.mid - (a + e) / 2) * d.cube, ((b + f) / 2) * d.cube, (d.zc - (c + g) / 2) * d.cube], size: [(e - a) * d.cube, (f - b) * d.cube, (g - c) * d.cube], color, glow });
  }
};
export class Props {
  async load() { const raw = await unpack("models/props.bin"); Object.assign(this, JSON.parse(new TextDecoder().decode(raw))); this.face(); return this; }
  // STUMP's face, of blocks on the front of his head.
  face() {
    const [f, [wide]] = this.stump.face, k = wide / 2, X = f.slice(3, 6), Y = f.slice(6, 9), Z = f.slice(9, 12);
    const put = (u, v, w, h, color, out = 0, tilt = 0) => { const c = Math.cos(tilt), s = Math.sin(tilt), x = X.map((a, i) => a * c + Y[i] * s), y = Y.map((a, i) => a * c - X[i] * s), at = [0, 1, 2].map((i) => f[i] + X[i] * u * k + Y[i] * v * k - Z[i] * (0.02 + out) * k); this.stump.pieces.push([this.stump.faceBone, [...at, ...x, ...y, ...Z], [w * k, h * k, 0.07 * k], color, 0]); };
    for (const s of [-1, 1]) { put(s * 0.45, 0.22, 0.56, 0.56, [255, 255, 255]); put(s * 0.36, 0.18, 0.28, 0.38, [24, 16, 14], 0.04); put(s * 0.36 + 0.06, 0.28, 0.1, 0.12, [255, 255, 255], 0.08); put(s * 0.47, 0.6, 0.72, 0.2, [66, 36, 18], 0.1, s * 0.3); }
    put(0, -0.42, 1.3, 0.5, [58, 18, 16]); put(0, -0.56, 0.7, 0.18, [224, 78, 74], 0.03);
    for (let i = 0; i < 5; i++) put(-0.48 + i * 0.24, -0.27, 0.2, 0.18, [255, 250, 236], 0.05);
  }
  // Dummy `level`'s parts round its own post. They face -z.
  dummy(level) {
    const d = this.dummies[level - 1], out = [];
    for (const [color, glow, digits] of d.mats) boxesOf(digits, d, hex(color), glow, out);
    for (const f of Object.values(d.floats)) {
      for (const [m, digits] of Object.values(f.boxes || {})) { const one = d.mats[m]; if (one) boxesOf(digits, d, hex(one[0]), one[1], out); }
      if (f.ring) {
        // (A halo or a planet's ring: boxes round its axis.)
        const [m, count, thick, wide] = f.ring, one = d.mats[m - 1], l = Math.hypot(...f.axis) || 1, y = f.axis.map((v) => v / l), r = Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); }, right = unit(X(y, r)), back = X(right, y), chord = 2 * (f.radius + wide / 2) * Math.tan(Math.PI / count);
        for (let i = 0; i < count; i++) { const g = (6.28319 * i) / count, o = [0, 1, 2].map((k) => right[k] * Math.cos(g) + back[k] * Math.sin(g)), along = [0, 1, 2].map((k) => back[k] * Math.cos(g) - right[k] * Math.sin(g)); out.push({ at: f.centre.map((v, k) => v + o[k] * f.radius), size: [chord, thick, wide], q: quat([along, y, X(along, y)]), color: hex(one[0]), glow: one[1] }); }
      }
    }
    return out;
  }
  // STUMP in pose `name`, `t` seconds in, stood at `at` and turned `yaw`: into Boxes-like instances.
  stump_(name, t, at, yaw, push, size = 1) {
    const p = this.stump.poses[name] || this.stump.poses.idle, x = ((t / p.seconds) % 1) * 32, i = Math.floor(x), k = x - i, A = p.frames[i % 32], B = p.frames[(i + 1) % 32], c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [bone, f, size3, color, round] of this.stump.pieces) {
      const a = A[bone], b = B[bone], m = a.map((v, j) => v + (b[j] - v) * k);
      const X = m.slice(3, 6), Y = m.slice(6, 9), Z = m.slice(9, 12), go = (v) => [0, 1, 2].map((j) => X[j] * v[0] + Y[j] * v[1] + Z[j] * v[2]), turn = (v) => [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
      const q = go(f.slice(0, 3)).map((v, j) => (v + m[j]) * size);
      push(turn(q).map((v, j) => v + at[j]), size3.map((v) => v * size), [turn(go(f.slice(3, 6))), turn(go(f.slice(6, 9))), turn(go(f.slice(9, 12)))], color, round);
    }
  }
}
// Three axes -> a quaternion's x, y, z (its w kept positive).
export const quat = ([x, y, z]) => {
  const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], t = m00 + m11 + m22;
  let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]; }
  const n = Math.hypot(...q) || 1, g = q[3] < 0 ? -1 / n : 1 / n;
  return [q[0] * g, q[1] * g, q[2] * g];
};
// Parts that move every frame (STUMP's pieces, coins ...), drawn with the ground's light.
export class Loose {
  constructor(ground, most = 400) { this.g = ground; this.most = most; this.lists = [[], [], [], []]; }
  clear() { this.lists.forEach((l) => { l.length = 0; }); }
  push(p) { this.lists[p.kind || 0].push(p); }
  draw(clear = false) {
    const gl = this.g.stage.gl;
    if (!this.lists.some((l) => l.length)) return;
    if (clear) { gl.enable(gl.BLEND); gl.depthMask(false); }
    if (this.of !== this.g.shapes) { this.of = this.g.shapes; this.sets = [0, 1, 2, 3].map((k) => this.g.upload(k, new Uint8Array(SIZE), 1)); } // (Made again when the 3D was lost.)
    this.g.use();
    this.lists.forEach((l, k) => { if (!l.length) return; const s = this.sets[k]; gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(pack(l.slice(0, this.most))), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, s.verts, Math.min(l.length, this.most)); });
    if (clear) { gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
}
