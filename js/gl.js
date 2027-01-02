// A small 3D stage: block Welters, and everything else out of boxes.
import { paint, sheen } from "./coats.js";
import { meshOf } from "./models.js";

// ---------------------------------------------------------------- matrices
export const mat = {
  look(eye, at, up = [0, 1, 0]) {
    const z = norm(sub(eye, at)), x = norm(cross(up, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  },
  lens(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov * Math.PI / 360), d = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * d, -1, 0, 0, 2 * far * near * d, 0]);
  },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  // At `p`, turned `yaw` (then pitched and rolled), `s` times the size.
  place(p, yaw = 0, s = 1, pitch = 0, roll = 0) {
    const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
    return new Float32Array([(a * e + b * d * f) * s, c * f * s, (-b * e + a * d * f) * s, 0, (-a * f + b * d * e) * s, c * e * s, (b * f + a * d * e) * s, 0, b * c * s, -d * s, a * c * s, 0, p[0], p[1], p[2], 1]);
  },
};
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// ----------------------------------------------------------------- shaders
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
`;
const COMMON = `
uniform vec3 uSun, uFogColor, uEye; uniform vec2 uFog; uniform vec3 uSky, uEarth, uSunColor; uniform float uShadow;
vec3 lit(vec3 c, vec3 n){ float up = n.y*.5+.5; float d = max(dot(n,uSun),0.); return c*(mix(uEarth,uSky,up)+uSunColor*d); }
vec3 fog(vec3 c, vec3 p){ float f = clamp((distance(p,uEye)-uFog.x)/(uFog.y-uFog.x),0.,1.); return mix(c,uFogColor,f*f); }`;
const WELTER_VS = `${HEAD}
layout(location=0) in vec4 aPos; layout(location=1) in float aJoint;
uniform mat4 uJoint[26], uModel, uView; uniform vec3 uSun; uniform float uShadow, uFloor;
out vec3 vGrid, vWorld, vNormal; flat out ivec3 vAxis;
void main(){
  int s = int(aPos.w); vec3 n = vec3(0.); n[s/2] = (s%2==0)?1.:-1.;
  mat4 m = uModel*uJoint[int(aJoint)];
  vec4 w = m*vec4(aPos.xyz,1.);
  vGrid = aPos.xyz; vNormal = mat3(m)*n; vAxis = ivec3(n);
  if(uShadow>.5){ float h = max(w.y-uFloor,0.); w.xyz -= uSun*(h/uSun.y); w.y = uFloor; }
  vWorld = w.xyz; gl_Position = uView*w;
}`;
const WELTER_FS = `${HEAD}${COMMON}
in vec3 vGrid, vWorld, vNormal; flat in ivec3 vAxis; out vec4 o;
uniform sampler3D uCoat; uniform ivec3 uSize; uniform vec4 uTint; uniform float uFlash, uShine, uGhost, uTime, uAlpha, uRim; uniform vec3 uRimColor;
float solid(ivec3 c){ if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,uSize))) return 0.; return texelFetch(uCoat,c,0).a>0.?1.:0.; }
void main(){
  if(uShadow>.5){ o = vec4(0.,0.,0.,uShadow-.5); return; }
  vec3 n = vec3(vAxis); ivec3 c = clamp(ivec3(floor(vGrid-n*.5)),ivec3(0),uSize-1);
  vec4 t = texelFetch(uCoat,c,0);
  ivec3 u = ivec3(abs(vAxis.z)+abs(vAxis.y), abs(vAxis.x), 0), w = ivec3(0, abs(vAxis.z), abs(vAxis.x)+abs(vAxis.y));
  vec2 f = vec2(dot(vGrid,vec3(u)),dot(vGrid,vec3(w))); f = fract(f);
  ivec3 b = c+vAxis; int ux = f.x>.5?1:-1, wx = f.y>.5?1:-1; vec2 g = abs(f-.5);
  float a = solid(b+u*ux), d = solid(b+w*wx), e = solid(b+u*ux+w*wx);
  float ao = max(max(a*g.x, d*g.y)*1.7, e*min(g.x,g.y)*1.7);
  ao = 1.-.46*ao;
  vec3 N = normalize(vNormal), V = normalize(uEye-vWorld); vec3 col = t.rgb;
  float glow = (t.a>.3&&t.a<.7)?1.:0.;
  vec2 fw = fwidth(vGrid.xy)+fwidth(vGrid.yz); float fine = clamp(1.-max(fw.x,fw.y)*2.2,0.,1.);
  float edge = max(g.x,g.y); float line = smoothstep(.43,.5,edge)*fine;
  col = pow(col,vec3(1.9));
  vec3 L = lit(col,N)*ao*(1.-.13*line);
  if(uShine>0.){ vec3 R = reflect(-V,N); float s = R.y*.5+.5; vec3 env = mix(vec3(.16,.2,.28),vec3(.75,.9,1.1),smoothstep(.35,.9,s)); float k = uShine*(.35+.65*pow(1.-max(dot(N,V),0.),3.)); L = mix(L,env*(.4+.6*t.rgb),k); L += uShine*pow(max(dot(R,uSun),0.),24.)*1.3; }
  L = mix(L, col*1.25+col*.25*sin(uTime*3.+float(c.y)*.35)+.05, glow);
  L = mix(L, uTint.rgb*(.35+.65*dot(L,vec3(.33))*2.), uTint.a*(1.-glow*.6));
  float rim = pow(1.-max(dot(N,V),0.),2.2); L += uRimColor*rim*uRim;
  L = mix(L, vec3(1.5), uFlash);
  L = L/(1.+max(L-.8,0.)*.55);
  vec3 C = pow(fog(L,vWorld),vec3(1./1.9));
  float al = uAlpha*(uGhost>0.?mix(.5,1.,max(rim,glow)):1.);
  o = vec4(C*al,al);
}`;
const BOX_VS = `${HEAD}
layout(location=0) in vec3 aCorner; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 iPos; layout(location=3) in vec3 iSize; layout(location=4) in vec3 iTurn; layout(location=5) in vec4 iColor; layout(location=6) in vec2 iMore;
uniform mat4 uView; uniform vec3 uSun; uniform float uShadow, uFloor;
out vec3 vWorld, vNormal, vLocal; out vec4 vColor; flat out vec2 vMore; flat out vec3 vSize; flat out vec3 vFace;
void main(){
  vec3 s = sin(iTurn), c = cos(iTurn);
  mat3 ry = mat3(c.y,0.,-s.y, 0.,1.,0., s.y,0.,c.y), rx = mat3(1.,0.,0., 0.,c.x,s.x, 0.,-s.x,c.x), rz = mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.);
  mat3 r = ry*rx*rz; vec3 w = iPos + r*(aCorner*iSize);
  vNormal = r*aNormal; vLocal = aCorner*iSize; vColor = iColor; vMore = iMore; vSize = iSize; vFace = aNormal;
  if(uShadow>.5){ float h = max(w.y-uFloor,0.); w -= uSun*(h/uSun.y); w.y = uFloor; }
  vWorld = w; gl_Position = uView*vec4(w,1.);
}`;
const BOX_FS = `${HEAD}${COMMON}
in vec3 vWorld, vNormal, vLocal; in vec4 vColor; flat in vec2 vMore; flat in vec3 vSize; flat in vec3 vFace; out vec4 o;
void main(){
  if(uShadow>.5){ o = vec4(0.,0.,0.,uShadow-.5); return; }
  vec3 N = normalize(vNormal), col = pow(vColor.rgb,vec3(1.9));
  float studs = vMore.y;
  if(studs>0.){
    vec3 p = vWorld; vec2 q = vFace.y>.5? p.xz : vFace.x!=0.? p.zy : p.xy; q /= studs;
    vec2 cell = floor(q/4.); if(vFace.y>.5) col *= mod(cell.x+cell.y,2.)<.5?1.:.84;
    vec2 f = fract(q)-.5; float fw = length(fwidth(q)); float k = clamp(1.-fw*1.6,0.,1.);
    if(vFace.y>.5){ float d = length(f); float r = smoothstep(.34,.3,d); vec2 l = normalize(f+1e-4); float rim = smoothstep(.22,.31,d)*r; col *= 1.+k*(r*.06+rim*.3*dot(l,normalize(vec2(-.6,-.7)))); float sh = smoothstep(.46,.3,length(f-vec2(.07,.08)))*(1.-r); col *= 1.-k*.22*sh; }
    else { vec2 e = abs(f); col *= 1.-k*.12*smoothstep(.44,.5,max(e.x,e.y)); }
  } else {
    vec3 e = vSize*.5-abs(vLocal); vec3 fc = abs(vFace); e += fc*99.; float m = min(e.x,min(e.y,e.z)); float u = min(vSize.x,min(vSize.y,vSize.z))*.1; col *= 1.-.16*(1.-smoothstep(u*.5,u,m));
  }
  vec3 L = mix(lit(col,N), col*1.35+.04, vMore.x);
  L = L/(1.+max(L-.8,0.)*.55);
  vec3 C = pow(mix(fog(L,vWorld),L,vMore.x*.6),vec3(1./1.9));
  o = vec4(C*vColor.a,vColor.a);
}`;

const FACE = [[0, 1, 2], [0, 2, 3]];
const STRIDE = 15;
// Boxes to draw this frame: push() them, in any order.
export class Boxes {
  constructor(most = 2000) { this.data = new Float32Array(most * STRIDE); this.count = 0; this.most = most; }
  clear() { this.count = 0; }
  // Its middle, its size, a colour [r, g, b], { turn: [pitch, yaw, roll], glow, alpha, studs }
  push(x, y, z, sx, sy, sz, c, turn, glow = 0, alpha = 1, studs = 0) {
    if (this.count >= this.most) return;
    const d = this.data, o = this.count++ * STRIDE;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = sx; d[o + 4] = sy; d[o + 5] = sz;
    d[o + 6] = turn ? turn[0] : 0; d[o + 7] = turn ? turn[1] : 0; d[o + 8] = turn ? turn[2] : 0;
    d[o + 9] = c[0]; d[o + 10] = c[1]; d[o + 11] = c[2]; d[o + 12] = alpha; d[o + 13] = glow; d[o + 14] = studs;
  }
  // A rope through `points`: short turned boxes, two colours by turns.
  rope(points, thick, one, two, glow = 0) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], d = sub(b, a), l = Math.hypot(...d);
      if (l < 1e-4) continue;
      this.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, thick, thick, l * 1.08, i % 2 ? one : two, [-Math.asin(d[1] / l), Math.atan2(d[0], d[2]), 0], glow);
    }
  }
}

export class Stage {
  constructor(canvas, { alpha = true, most = 2 } = {}) {
    let why = ""; canvas.addEventListener("webglcontextcreationerror", (e) => { why = e.statusMessage || ""; });
    const gl = canvas.getContext("webgl2", { alpha, antialias: true, stencil: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw Object.assign(new Error("no 3D here"), { rest: /loss|blocked/i.test(why) }); // (`rest`: it can, but not just now.)
    Object.assign(this, { canvas, gl, most, meshes: new Map(), coats: new Map(), lost: false });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { this.meshes.clear(); this.coats.clear(); this.setUp(); this.lost = false; });
    this.setUp();
    Object.assign(this, { sun: norm([0.45, 1, 0.5]), sky: [0.78, 0.86, 1], earth: [0.36, 0.34, 0.36], sunColor: [0.78, 0.74, 0.62], fogColor: [0.6, 0.85, 1], fog: [1e5, 2e5], floor: 0 });
  }
  setUp() {
    const gl = this.gl;
    const make = (vs, fs) => {
      const p = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, text); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      const at = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i).name; at[u.replace("[0]", "")] = gl.getUniformLocation(p, u); }
      return { p, at };
    };
    this.welter = make(WELTER_VS, WELTER_FS);
    this.box = make(BOX_VS, BOX_FS);
    const v = [];
    for (let s = 0; s < 6; s++) {
      const axis = s >> 1, sign = s % 2 ? -1 : 1, u = (axis + 1) % 3, w = (axis + 2) % 3, n = [0, 0, 0];
      n[axis] = sign;
      const q = (sign > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]).map(([a, b]) => { const c = [0, 0, 0]; c[axis] = sign / 2; c[u] = a - 0.5; c[w] = b - 0.5; return c; });
      for (const t of FACE) for (const i of t) v.push(...q[i], ...n);
    }
    this.boxVao = gl.createVertexArray();
    gl.bindVertexArray(this.boxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    this.boxBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuffer);
    [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 4, 36], [6, 2, 52]].forEach(([at, n, off]) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, STRIDE * 4, off); gl.vertexAttribDivisor(at, 1); });
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // Matches the canvas to its place on the page. -> width / height
  fit() {
    const c = this.canvas, k = Math.min(devicePixelRatio || 1, this.most), w = Math.max(1, Math.round(c.clientWidth * k)), h = Math.max(1, Math.round(c.clientHeight * k));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.aspect = w / h;
    return this.aspect;
  }
  begin(eye, at, fov, near = 0.5, far = 900, clear = null) {
    const gl = this.gl;
    this.eye = eye; this.frames = (this.frames || 0) + 1;
    this.look = mat.look(eye, at);
    this.view = mat.mul(mat.lens(fov, this.aspect, near, far), this.look);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...(clear || [0, 0, 0, 0]));
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  }
  // Where a place in the world is on the canvas, in page pixels. z < 0: behind.
  onScreen(p) {
    const m = this.view, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 * this.canvas.clientWidth + this.canvas.clientWidth / 2, this.canvas.clientHeight / 2 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5 * this.canvas.clientHeight, w];
  }
  common(at, shadow) {
    const gl = this.gl;
    gl.uniformMatrix4fv(at.uView, false, this.view);
    gl.uniform3fv(at.uSun, this.sun); gl.uniform3fv(at.uSky, this.sky); gl.uniform3fv(at.uEarth, this.earth); gl.uniform3fv(at.uSunColor, this.sunColor);
    gl.uniform3fv(at.uFogColor, this.fogColor.map((c) => c ** 1.9)); gl.uniform2fv(at.uFog, this.fog); gl.uniform3fv(at.uEye, this.eye);
    gl.uniform1f(at.uShadow, shadow); gl.uniform1f(at.uFloor, this.floor);
  }
  meshFor(a) {
    let m = this.meshes.get(a);
    if (m) { m.at = this.frames; return m; }
    const gl = this.gl, { data, index } = meshOf(a);
    m = { vao: gl.createVertexArray(), count: index.length, buffers: [gl.createBuffer(), gl.createBuffer()] };
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buffers[0]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, false, 8, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_BYTE, false, 8, 4);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.buffers[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.meshes.set(a, m); m.at = this.frames;
    // (And the bodies nobody has drawn for a while.)
    if (this.meshes.size > 90) { let old = null, at = this.frames - 240; for (const [k, v] of this.meshes) if (v.at < at) { at = v.at; old = k; } if (old) { const o = this.meshes.get(old); gl.deleteVertexArray(o.vao); o.buffers.forEach((b) => gl.deleteBuffer(b)); this.meshes.delete(old); } }
    return m;
  }
  // An animal that will not be drawn again.
  forget(a) {
    const m = this.meshes.get(a);
    if (m) { this.gl.deleteVertexArray(m.vao); m.buffers.forEach((b) => this.gl.deleteBuffer(b)); this.meshes.delete(a); }
    for (const [key, t] of this.coats) if (key.startsWith(a.id + "/")) { this.gl.deleteTexture(t); this.coats.delete(key); }
  }
  coatFor(a, coat) {
    const key = a.id + "/" + coat;
    let t = this.coats.get(key);
    if (t) { this.coats.delete(key); this.coats.set(key, t); return t; }
    const gl = this.gl;
    t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, ...a.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, paint(a, coat));
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.NEAREST);
    this.coats.set(key, t);
    // (A phone's memory: the coats nobody has looked at lately go.)
    if (this.coats.size > 120) { const [old, tex] = this.coats.entries().next().value; gl.deleteTexture(tex); this.coats.delete(old); }
    return t;
  }
  // `look`: { coat, tint: [r, g, b, a], flash, alpha, rim, rimColor }
  drawWelter(a, joints, model, look = {}, shadow = 0) {
    const gl = this.gl, { p, at } = this.welter, mesh = this.meshFor(a), coat = look.coat || "plain", tex = this.coatFor(a, coat), [shine, ghost] = sheen(coat);
    gl.useProgram(p);
    this.common(at, shadow ? 0.5 + shadow : 0);
    gl.uniformMatrix4fv(at.uJoint, false, joints);
    gl.uniformMatrix4fv(at.uModel, false, model);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.uniform1i(at.uCoat, 0); gl.uniform3i(at.uSize, ...a.size);
    gl.uniform4fv(at.uTint, look.tint || [0, 0, 0, 0]); gl.uniform1f(at.uFlash, look.flash || 0);
    gl.uniform1f(at.uShine, shine); gl.uniform1f(at.uGhost, ghost); gl.uniform1f(at.uTime, performance.now() / 1000 % 1000);
    gl.uniform1f(at.uAlpha, look.alpha ?? 1); gl.uniform1f(at.uRim, look.rim || 0); gl.uniform3fv(at.uRimColor, look.rimColor || [1, 1, 1]);
    gl.bindVertexArray(mesh.vao);
    const clear = ghost > 0 || (look.alpha ?? 1) < 1;
    if (shadow) this.shade(true);
    else if (clear) {
      // Its nearest faces only, so its insides never show.
      gl.colorMask(false, false, false, false);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
      gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND);
    }
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    if (shadow) this.shade(false);
    else if (clear) { gl.disable(gl.BLEND); gl.depthFunc(gl.LESS); }
    gl.bindVertexArray(null);
  }
  shade(on) {
    const gl = this.gl;
    if (on) { gl.enable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); }
    else { gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL); }
  }
  drawBoxes(boxes, { shadow = 0, clear = false } = {}) {
    if (!boxes.count) return;
    const gl = this.gl, { p, at } = this.box;
    gl.useProgram(p);
    this.common(at, shadow ? 0.5 + shadow : 0);
    gl.bindVertexArray(this.boxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, boxes.data.subarray(0, boxes.count * STRIDE), gl.DYNAMIC_DRAW);
    if (shadow) this.shade(true);
    else if (clear) { gl.enable(gl.BLEND); gl.depthMask(false); }
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, boxes.count);
    if (shadow) this.shade(false);
    else if (clear) { gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
}

// Calls `frame(dt, now)` while `el` is on the screen and the page is looked at.
export const loop = (el, frame) => {
  let seen = false, id = 0, last = 0, held = false;
  const run = (t) => { id = 0; if (!seen || held || document.hidden) return; const dt = Math.max(0, Math.min(0.06, (t - last) / 1000)); last = t; id = requestAnimationFrame(run); frame(dt, t / 1000); };
  const wake = () => { if (!id && seen && !held && !document.hidden) { last = performance.now(); id = requestAnimationFrame(run); } };
  const eye = new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; wake(); }, { rootMargin: "80px" });
  eye.observe(el);
  document.addEventListener("visibilitychange", wake);
  return { hold(on) { held = on; wake(); }, end() { eye.disconnect(); held = true; document.removeEventListener("visibilitychange", wake); } };
};
