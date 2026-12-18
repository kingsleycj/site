/**
 * The volumetric set: every product as a thick flight-case monitor slab in a dark studio. Hand-written
 * WebGL2, one rounded-box mesh generated once and drawn per slab with its own uniforms. The front
 * face shows the product's first frame (or its loop while it's in the clear), cover-fitted and inset
 * by the bevel; the sides are brushed aluminium tinted from the frame's average colour. One soft key
 * light from above-left, a cool rim from behind, a procedural studio for reflections, near-black
 * haze in depth and a faint floor reflection. Loaded only when the volumetric view is chosen.
 */
import { onFrame, wake } from "./index";
import { dolly, FRAME, settle } from "@/lib/motion";
import type { Pose } from "@/lib/views";

// ---------------- Geometry ----------------

/** Slab size in world units: a 16:10 monitor 1.6 wide. */
const W = 1.6;
const H = 1.0;
const R = 0.045;
const BEZEL = 0.032;
const SX = W / 2 - R - BEZEL;
const SY = H / 2 - R - BEZEL;

/**
 * A rounded box: each face is a grid whose outer rows sit on the bevel, so "inflating" every point
 * toward the inner box gives quarter-round edges and spherical corners. `seg` segments per 90° bevel.
 */
export function roundedBox(w: number, h: number, d: number, r: number, seg = 6) {
  const half = [w / 2, h / 2, d / 2];
  const inner = half.map((v) => v - r);
  const steps = seg / 2;
  const axis = (ii: number) => {
    const a: number[] = [];
    for (let k = steps; k >= 1; k--) a.push(-(ii + r * Math.tan(((k / steps) * Math.PI) / 4)));
    a.push(-ii, ii);
    for (let k = 1; k <= steps; k++) a.push(ii + r * Math.tan(((k / steps) * Math.PI) / 4));
    return a;
  };
  const coords = inner.map(axis);
  const data: number[] = [];
  const idx: number[] = [];
  // [normal axis, sign, u axis, v axis]
  const faces: [number, number, number, number][] = [
    [2, 1, 0, 1],
    [2, -1, 0, 1],
    [0, 1, 1, 2],
    [0, -1, 1, 2],
    [1, 1, 0, 2],
    [1, -1, 0, 2],
  ];
  for (const [a, s, ua, va] of faces) {
    const U = coords[ua];
    const V = coords[va];
    const base = data.length / 6;
    for (let j = 0; j < V.length; j++)
      for (let i = 0; i < U.length; i++) {
        const p = [0, 0, 0];
        p[a] = s * half[a];
        p[ua] = U[i];
        p[va] = V[j];
        const q = p.map((v, k) => Math.max(-inner[k], Math.min(inner[k], v)));
        const n = p.map((v, k) => v - q[k]);
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        data.push(q[0] + (n[0] / len) * r, q[1] + (n[1] / len) * r, q[2] + (n[2] / len) * r, n[0] / len, n[1] / len, n[2] / len);
      }
    // u × v is +1 for (x,y) and (y,z), −1 for (x,z); flip the winding so every face is CCW from outside.
    const ccw = (ua === 0 && va === 2 ? -1 : 1) * s > 0;
    for (let j = 0; j < V.length - 1; j++)
      for (let i = 0; i < U.length - 1; i++) {
        const k0 = base + j * U.length + i;
        const k1 = k0 + 1;
        const k2 = k0 + U.length;
        const k3 = k2 + 1;
        if (ccw) idx.push(k0, k1, k3, k0, k3, k2);
        else idx.push(k0, k3, k1, k0, k2, k3);
      }
  }
  return { data: new Float32Array(data), index: new Uint16Array(idx) };
}

// ---------------- Matrices (column-major) ----------------

type M4 = Float32Array;
const ident = (): M4 => {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
};
function mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function perspective(fovy: number, aspect: number, near: number, far: number): M4 {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}
function translate(x: number, y: number, z: number): M4 {
  const m = ident();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}
function rotY(a: number): M4 {
  const m = ident();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}
function rotX(a: number): M4 {
  const m = ident();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}
function scale(s: number): M4 {
  const m = ident();
  m[0] = m[5] = m[10] = s;
  return m;
}
function apply(m: M4, x: number, y: number, z: number): [number, number, number, number] {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]];
}

/** Critically damped smooth-damp (Game Programming Gems 4, 1.10): no overshoot. dt in seconds. */
export function smoothDamp(cur: number, target: number, vel: number, time: number, dt: number): [number, number] {
  const omega = 2 / time;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (vel + omega * change) * dt;
  let v = (vel - omega * temp) * exp;
  let out = target + (change + temp) * exp;
  if (target - cur > 0 === out > target) {
    out = target;
    v = 0;
  }
  return [out, v];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where a screen point falls inside a projected quad a→b→c→d (clockwise from top-left), as uv. */
function invBilinear(p: number[], a: number[], b: number[], c: number[], d: number[]): [number, number] | null {
  const cross = (x: number[], y: number[]) => x[0] * y[1] - x[1] * y[0];
  const e = [b[0] - a[0], b[1] - a[1]];
  const f = [d[0] - a[0], d[1] - a[1]];
  const g = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]];
  const h = [p[0] - a[0], p[1] - a[1]];
  const k2 = cross(g, f);
  const k1 = cross(e, f) + cross(h, g);
  const k0 = cross(h, e);
  let v: number;
  if (Math.abs(k2) < 1e-6) v = -k0 / k1;
  else {
    let w = k1 * k1 - 4 * k0 * k2;
    if (w < 0) return null;
    w = Math.sqrt(w);
    v = (-k1 - w) / (2 * k2);
    if (v < 0 || v > 1) v = (-k1 + w) / (2 * k2);
  }
  const den = e[0] + g[0] * v;
  const u = Math.abs(den) > 1e-6 ? (h[0] - f[0] * v) / den : (h[1] - f[1] * v) / (e[1] + g[1] * v);
  return [u, v];
}

function inQuad(p: number[], q: number[][]): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (c === 0) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

// ---------------- Shaders ----------------

const VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
uniform float uMirror;
uniform float uFloor;
out vec3 vObj;
out vec3 vObjN;
out vec3 vWorld;
out vec3 vN;
out float vDepth;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vec3 n = mat3(uModel) * aNor;
  if (uMirror > 0.5) { w.y = 2.0 * uFloor - w.y; n.y = -n.y; }
  vec4 v = uView * w;
  vObj = aPos;
  vObjN = aNor;
  vWorld = w.xyz;
  vN = n;
  vDepth = -v.z;
  gl_Position = uProj * v;
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vObj;
in vec3 vObjN;
in vec3 vWorld;
in vec3 vN;
in float vDepth;
out vec4 o;
uniform sampler2D uTex;
uniform float uHasTex;
uniform float uReveal;
uniform vec4 uCover;
uniform vec2 uScreen;
uniform vec3 uTint;
uniform vec3 uCam;
uniform vec3 uBase;
uniform vec3 uHaze;
uniform float uAlpha;
uniform vec2 uFog;
uniform float uHover;
uniform vec2 uHoverAt;
uniform float uTime;
uniform float uMirror;
uniform float uFloor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float b2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float b4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
float b8(vec2 a) { return b4(0.5 * a) * 0.25 + b2(a); }

const vec3 KEY = vec3(-0.52, 0.74, 0.43);
const vec3 RIM = vec3(0.55, 0.25, -0.8);

// A studio approximated by gradients: dark floor, dim walls, a softbox above-left, a cool kicker behind.
vec3 studio(vec3 r) {
  vec3 c = mix(vec3(0.012), vec3(0.075, 0.078, 0.085), smoothstep(-0.35, 0.85, r.y));
  c += vec3(1.0, 0.985, 0.96) * smoothstep(0.82, 0.97, dot(r, normalize(KEY))) * 1.35;
  c += vec3(0.5, 0.58, 0.85) * smoothstep(0.78, 0.97, dot(r, normalize(RIM))) * 0.55;
  return c;
}

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vWorld);
  float ndv = max(dot(N, V), 0.0);

  // Aluminium body: brushed along the face's long axis, 2–3%.
  vec2 bc = abs(vObjN.x) > 0.5 ? vec2(vObj.y * 3.0, vObj.z * 260.0 + vObj.x * 40.0) : vec2(vObj.x * 3.0, (vObj.y + vObj.z) * 260.0);
  float brush = 1.0 + (noise(bc) - 0.5) * 0.05;
  vec3 tint = uTint * mix(1.0, 0.85, smoothstep(-0.3, -0.85, vObjN.y));
  tint *= mix(1.0, 0.6, step(0.97, vObjN.z)); // the bezel is darker than the sides
  vec3 L = normalize(KEY);
  float wrap = max(dot(N, L) * 0.5 + 0.5, 0.0);
  float diff = wrap * wrap;
  vec3 R = reflect(-V, N);
  float fres = 0.05 + 0.95 * pow(1.0 - ndv, 5.0);
  vec3 body = tint * brush * (0.22 + 0.95 * diff) + studio(R) * mix(0.16, 0.9, fres) * 0.6;
  body += vec3(0.45, 0.52, 0.78) * pow(1.0 - ndv, 3.0) * max(dot(N, normalize(RIM)), 0.0) * 0.6;

  // The screen, inset by the bevel and a bezel. Never tinted: lighting doesn't touch it.
  float mask = 0.0;
  vec3 scr = uBase;
  if (vObjN.z > 0.97) {
    vec2 q = abs(vObj.xy) - uScreen;
    float d = max(q.x, q.y);
    float aa = fwidth(d) * 0.75;
    mask = 1.0 - smoothstep(-aa, aa, d);
    vec2 uv = vec2((vObj.x + uScreen.x) / (2.0 * uScreen.x), (uScreen.y - vObj.y) / (2.0 * uScreen.y));
    if (uHasTex > 0.5) {
      vec3 t = texture(uTex, uv * uCover.xy + uCover.zw).rgb;
      float show = step(b8(gl_FragCoord.xy / 2.0), uReveal * 1.02 - 0.01);
      scr = mix(uBase, t, show);
    } else {
      scr *= 0.9 + 0.1 * smoothstep(0.0, 1.0, uv.y);
    }
    // Hover: a circular wipe toward silver with a noisy edge.
    if (uHover > 0.001) {
      float asp = uScreen.x / uScreen.y;
      float dist = length((uv - uHoverAt) * vec2(asp, 1.0));
      float n = (noise(uv * vec2(asp, 1.0) * 9.0 + uTime * 0.4) - 0.5) * 0.22;
      float rad = uHover * 2.05;
      float w = 1.0 - smoothstep(rad - 0.05, rad, dist + n);
      scr = mix(scr, vec3(0.86, 0.88, 0.91), w * 0.36);
    }
    // A soft inner edge where the glass meets the bezel.
    scr *= 0.82 + 0.18 * smoothstep(0.0, 0.025, -d);
  }
  vec3 c = mix(body, scr, mask);

  float fog = smoothstep(uFog.x, uFog.y, vDepth);
  c = mix(c, uHaze, fog * 0.65);
  float a = uAlpha * (1.0 - fog);
  if (uMirror > 0.5) a *= 0.3 * (1.0 - smoothstep(0.0, 0.55, uFloor - vWorld.y));
  o = vec4(c * a, a);
}`;

const UNIFORMS = ["uProj", "uView", "uModel", "uMirror", "uFloor", "uTex", "uHasTex", "uReveal", "uCover", "uScreen", "uTint", "uCam", "uBase", "uHaze", "uAlpha", "uFog", "uHover", "uHoverAt", "uTime"];

// ---------------- Types ----------------

export interface VolumeSlab {
  slug: string;
  pose: Pose;
  /** Face image sources, smallest first, and the image's aspect. */
  srcs?: { w: number; src: string }[];
  aspect: number;
  video?: { mp4: string; webm: string };
  /** A typeset plate for work with no strong visual. */
  plate?: { name: string; sector: string; lines: string[] };
}

export interface VolumeHooks {
  /** The nearest product changed. */
  onActive(i: number): void;
  /** Label anchors, [x, y, alpha] per slab in CSS px, every frame something moved. */
  onProject(anchors: Float32Array): void;
  onLost(): void;
}

export interface Volume {
  setTarget(progress: number, instant?: boolean): void;
  setPointer(nx: number, ny: number): void;
  /** Hit-tests a point (CSS px in the canvas) against the slabs' projected screens. −1 for none. */
  hover(x: number, y: number): number;
  unhover(): void;
  /** The projected screen of slab i, in canvas CSS px. */
  rect(i: number): { x: number; y: number; width: number; height: number } | null;
  /** The image the face is showing, for the take. */
  faceSrc(i: number): string | undefined;
  setVisible(v: boolean): void;
  setHaze(rgb: [number, number, number]): void;
  /** Canvas size in CSS px, and how far to shift the vanishing point (left/up are negative). */
  resize(w: number, h: number, shift?: { x: number; y: number }): void;
  exit(): void;
  destroy(): void;
}

interface Img {
  url: string;
  tier: number;
  state: "loading" | "ready" | "error";
  tex: WebGLTexture | null;
}

interface Slab extends VolumeSlab {
  imgs: Img[];
  shownAt: number;
  avg: [number, number, number] | null;
  hov: number;
  hovTarget: number;
  hovAt: [number, number];
  quad: number[][] | null;
  /** The whole front of the slab, bevel included, for hiding labels behind nearer slabs. */
  outer: number[][] | null;
  alpha: number;
  depth: number;
  model: M4;
  vid: null | { el: HTMLVideoElement; tex: WebGLTexture | null; fresh: boolean; dirty: boolean; on: boolean; w: number; h: number };
}

const ALUMINIUM: [number, number, number] = [0.6, 0.62, 0.65];

// ---------------- The renderer ----------------

export function createVolume(canvas: HTMLCanvasElement, input: VolumeSlab[], hooks: VolumeHooks, opts: { narrow: boolean; haze: [number, number, number]; base: [number, number, number] }): Volume | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: "high-performance" });
  } catch {
    gl = null;
  }
  // A canvas keeps one context for life, and Next hands back the same canvas when a hidden page is
  // shown again. A context that was ever lost can't compile anything, so report no WebGL.
  if (!gl || gl.isContextLost()) return null;
  const g = gl;

  const compile = (type: number, src: string) => {
    const sh = g.createShader(type)!;
    g.shaderSource(sh, src);
    g.compileShader(sh);
    if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(`shader: ${g.getShaderInfoLog(sh)}`);
    return sh;
  };
  const prog = g.createProgram()!;
  const vs = compile(g.VERTEX_SHADER, VS);
  const fs = compile(g.FRAGMENT_SHADER, FS);
  g.attachShader(prog, vs);
  g.attachShader(prog, fs);
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(`link: ${g.getProgramInfoLog(prog)}`);
  g.detachShader(prog, vs);
  g.detachShader(prog, fs);
  g.deleteShader(vs);
  g.deleteShader(fs);
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const name of UNIFORMS) u[name] = g.getUniformLocation(prog, name);

  const narrow = opts.narrow;
  const depth = narrow ? 0.12 : 0.16;
  const size = narrow ? 0.9 : 1;
  const mesh = roundedBox(W, H, depth, R, 6);
  const vao = g.createVertexArray()!;
  g.bindVertexArray(vao);
  const vb = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, vb);
  g.bufferData(g.ARRAY_BUFFER, mesh.data, g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0);
  g.enableVertexAttribArray(1);
  g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12);
  const ib = g.createBuffer();
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib);
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, mesh.index, g.STATIC_DRAW);
  g.bindVertexArray(null);
  const count = mesh.index.length;

  const slabs: Slab[] = input.map((s) => ({
    ...s,
    imgs: [],
    shownAt: 0,
    avg: null,
    hov: 0,
    hovTarget: 0,
    hovAt: [0.5, 0.5],
    quad: null,
    outer: null,
    alpha: 0,
    depth: 99,
    model: ident(),
    vid: null,
  }));
  const n = slabs.length;
  const poses = slabs.map((s) => s.pose);
  const anchors = new Float32Array(n * 3);

  // Camera and motion state.
  let cssW = 1;
  let cssH = 1;
  /** Lens shift in CSS px, so the vanishing point clears the index strip. */
  let shiftX = 0;
  let shiftY = 0;
  let proj = ident();
  let view = ident();
  let cam: [number, number, number] = [0, 0, 0];
  let dist = 4;
  let cur = 0;
  let vel = 0;
  let target = 0;
  let px = 0;
  let py = 0;
  let dx = 0;
  let dy = 0;
  let bob = 1;
  let lastInput = performance.now();
  let visible = true;
  let destroyed = false;
  let active = -1;
  let hovered = -1;
  let haze = opts.haze;
  const enterAt = performance.now();
  let exitAt = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spacing = narrow ? 2.1 : 2.3;

  const fit = () => {
    const aspect = cssW / cssH;
    // The narrower field of view is about 30°: vertical on landscape, horizontal on portrait.
    const fovy = aspect >= 1 ? (30 * Math.PI) / 180 : 2 * Math.atan(Math.tan((16 * Math.PI) / 180) / aspect);
    const tanH = Math.tan(fovy / 2) * aspect;
    dist = narrow ? (W * size * 0.95) / (0.74 * 2 * tanH) : Math.max(3.2, Math.min(6.5, (W * 0.88) / (0.34 * 2 * tanH)));
    proj = perspective(fovy, aspect, 0.1, 60);
    // Clip x gains proj[8]·z, and z is negative in front of the camera: the sign flips on screen.
    proj[8] = (-2 * shiftX) / cssW;
    proj[9] = (2 * shiftY) / cssH;
  };

  /** The camera at a progress through the set: on the centre line, weaving a little toward each product. */
  const camAt = (p: number): [number, number, number] => {
    const i = Math.max(0, Math.min(n - 1, Math.floor(p)));
    const j = Math.min(n - 1, i + 1);
    const f = Math.max(0, Math.min(1, p - i));
    const a = poses[i];
    const b = poses[j];
    const lx = a.x + (b.x - a.x) * f;
    const ly = a.y + (b.y - a.y) * f;
    const lz = a.z + (b.z - a.z) * f;
    return [lx * (narrow ? 0.6 : 0.1), ly * (narrow ? 1 : 0.4), lz + dist];
  };

  // ---------------- Textures ----------------

  const maxTex = g.getParameter(g.MAX_TEXTURE_SIZE) as number;
  const aniso = g.getExtension("EXT_texture_filter_anisotropic");
  const abort = new AbortController();
  const uploads: { s: Slab; img: Img; src: TexImageSource & { width: number; height: number }; close?: () => void }[] = [];
  let inflight = 0;

  const makeTex = (src: TexImageSource, mip: boolean) => {
    const t = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
    if (mip) g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    if (aniso && mip) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };

  /** The average colour of an image, from an 8×5 downscale. */
  const average = (src: CanvasImageSource): [number, number, number] | null => {
    try {
      const c = document.createElement("canvas");
      c.width = 8;
      c.height = 5;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(src, 0, 0, 8, 5);
      const d = ctx.getImageData(0, 0, 8, 5).data;
      let r = 0;
      let gg = 0;
      let b = 0;
      for (let i = 0; i < d.length; i += 4) {
        r += d[i];
        gg += d[i + 1];
        b += d[i + 2];
      }
      const k = (d.length / 4) * 255;
      return [r / k, gg / k, b / k];
    } catch {
      return null;
    }
  };

  const pump = (wanted: { s: Slab; img: Img }[]) => {
    for (const w of wanted) {
      if (inflight >= 2) return;
      if (w.img.state !== "loading" || w.img.tex || (w.img as Img & { started?: boolean }).started) continue;
      (w.img as Img & { started?: boolean }).started = true;
      inflight++;
      fetch(w.img.url, { signal: abort.signal })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))
        .then((bmp) => {
          if (destroyed) return bmp.close();
          if (bmp.width > maxTex || bmp.height > maxTex) throw new Error("too large");
          uploads.push({ s: w.s, img: w.img, src: bmp, close: () => bmp.close() });
          wake();
        })
        .catch(() => {
          w.img.state = "error";
        })
        .finally(() => {
          inflight--;
          if (!destroyed) wake();
        });
    }
  };

  const tierUrl = (s: Slab, tier: number) => {
    if (!s.srcs?.length) return null;
    const want = tier === 0 ? 600 : 1100;
    return (s.srcs.find((x) => x.w >= want) ?? s.srcs[s.srcs.length - 1]).src;
  };
  const imgFor = (s: Slab, tier: number): Img | null => {
    const url = tierUrl(s, tier);
    if (!url) return null;
    let img = s.imgs.find((x) => x.url === url);
    if (!img) {
      img = { url, tier, state: "loading", tex: null };
      s.imgs.push(img);
    }
    return img;
  };
  const bestImg = (s: Slab) => {
    let best: Img | null = null;
    for (const x of s.imgs) if (x.state === "ready" && x.tex && (!best || x.tier > best.tier)) best = x;
    return best;
  };

  // Typeset plates are drawn once on a 2D canvas, in the site's own faces.
  const plates = slabs.filter((s) => s.plate);
  if (plates.length) {
    const css = getComputedStyle(document.documentElement);
    const display = css.getPropertyValue("--ff-display").trim() || "Arial Black";
    const mono = css.getPropertyValue("--ff-mono").trim() || "monospace";
    Promise.all([document.fonts.load(`800 120px ${display}`), document.fonts.load(`450 26px ${mono}`)])
      .catch(() => {})
      .then(() => {
        if (destroyed) return;
        for (const s of plates) {
          const c = drawPlate(s.plate!, display, mono, opts.base);
          if (!c) continue;
          const img: Img = { url: `plate:${s.slug}`, tier: 1, state: "loading", tex: null };
          s.imgs.push(img);
          uploads.push({ s, img, src: c });
        }
        wake();
      });
  }

  // ---------------- Video faces ----------------

  const canVideo = typeof HTMLVideoElement !== "undefined" && !still;
  const videoFor = (s: Slab) => {
    if (s.vid || !s.video || !canVideo) return s.vid;
    const el = document.createElement("video");
    el.muted = true;
    el.loop = true;
    el.playsInline = true;
    el.preload = "auto";
    el.crossOrigin = "anonymous";
    el.src = el.canPlayType("video/webm; codecs=vp9") ? s.video.webm : s.video.mp4;
    const vid = { el, tex: null as WebGLTexture | null, fresh: false, dirty: false, on: false, w: 0, h: 0 };
    const rvfc = (el as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback?.bind(el);
    if (rvfc) {
      const cb = () => {
        if (destroyed) return;
        vid.dirty = true;
        vid.fresh = true;
        wake();
        rvfc(cb);
      };
      rvfc(cb);
    } else {
      el.addEventListener("timeupdate", () => {
        vid.dirty = true;
        vid.fresh = true;
        wake();
      });
    }
    el.addEventListener("error", () => {
      s.video = undefined;
    });
    s.vid = vid;
    return vid;
  };
  const stopVideo = (s: Slab) => {
    if (!s.vid?.on) return;
    s.vid.el.pause();
    s.vid.on = false;
    s.vid.fresh = false;
  };

  // ---------------- Input ----------------

  const project = (m: M4, x: number, y: number, z: number): [number, number] | null => {
    const c = apply(m, x, y, z);
    if (c[3] <= 0.01) return null;
    return [((c[0] / c[3]) * 0.5 + 0.5) * cssW, (1 - ((c[1] / c[3]) * 0.5 + 0.5)) * cssH];
  };

  const touch = () => {
    lastInput = performance.now();
    wake();
  };

  // ---------------- The frame ----------------

  g.enable(g.DEPTH_TEST);
  g.depthFunc(g.LEQUAL);
  g.enable(g.CULL_FACE);
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

  const fogNear = () => dist + spacing * 2.9;
  const fogFar = () => dist + spacing * 6;

  const frame = (now: number, dtMs: number) => {
    if (destroyed || !visible) return false;
    const dt = Math.min(0.1, dtMs / 1000);
    let busy = false;

    // Uploads, at most one big one per frame.
    const t0 = performance.now();
    while (uploads.length && (performance.now() - t0 < 4 || t0 === performance.now())) {
      const up = uploads.shift()!;
      up.img.tex = makeTex(up.src, true);
      up.img.state = "ready";
      if (!up.s.avg) up.s.avg = average(up.src as CanvasImageSource);
      if (!up.s.shownAt) up.s.shownAt = now;
      up.close?.();
      // A sharper tier replaces a softer one; drop the softer texture.
      for (const other of up.s.imgs) if (other !== up.img && other.tex && other.tier < up.img.tier) {
        g.deleteTexture(other.tex);
        other.tex = null;
        other.state = "loading";
        (other as Img & { started?: boolean }).started = true;
      }
      busy = true;
      if (performance.now() - t0 > 4) break;
    }

    // Camera: a critically damped follow of the scroll target, and a slow drift with the pointer.
    if (still) {
      cur = target;
      vel = 0;
    } else {
      [cur, vel] = smoothDamp(cur, target, vel, 0.45, dt);
    }
    if (Math.abs(cur - target) > 0.0004 || Math.abs(vel) > 0.0004) busy = true;
    const k = 1 - Math.pow(1 - 0.045, dt * 60);
    dx += (px - dx) * k;
    dy += (py - dy) * k;
    if (Math.abs(px - dx) > 0.0005 || Math.abs(py - dy) > 0.0005) busy = true;
    const awake = now - lastInput < 6000 && !still;
    const nb = bob + ((awake ? 1 : 0) - bob) * (1 - Math.pow(1 - 0.03, dt * 60));
    bob = Math.abs(nb) < 0.002 ? 0 : nb;
    if (bob > 0) busy = true;

    const c = camAt(cur);
    const yaw = (-dx * 2 * Math.PI) / 180;
    const pitch = (-dy * 2 * Math.PI) / 180;
    cam = [c[0] + dx * 0.06, c[1] - dy * 0.04, c[2]];
    view = mul(mul(rotX(-pitch), rotY(-yaw)), translate(-cam[0], -cam[1], -cam[2]));
    const vp = mul(proj, view);

    const nearest = Math.max(0, Math.min(n - 1, Math.round(cur)));
    if (nearest !== active) {
      active = nearest;
      hooks.onActive(active);
    }

    const entering = now - enterAt < (16 + n) * FRAME + 100;
    const ex = exitAt ? clamp01((now - exitAt) / (16 * FRAME)) : 0;
    if (entering || (exitAt && ex < 1)) busy = true;
    const fn = fogNear();
    const ff = fogFar();

    // Poses, alphas and projections.
    const order: Slab[] = [];
    const wanted: { s: Slab; img: Img; d: number }[] = [];
    const time = now / 1000;
    let videos = 0;
    slabs.forEach((s, i) => {
      const p = s.pose;
      const e = still ? 1 : dolly(clamp01((now - enterAt - i * FRAME) / (16 * FRAME)));
      const lane = i % 2 === 0 ? 1 : -1;
      const bobY = Math.sin(time * 1.1 + p.phase) * 0.016 * bob;
      const tilt = Math.sin(time * 0.8 + p.phase * 1.3) * 0.006 * bob;
      const x = p.x;
      const y = p.y + bobY + lane * 2.4 * (1 - e);
      const z = p.z - 3 * dolly(ex);
      s.model = mul(mul(mul(translate(x, y, z), rotY(p.yaw)), rotX(tilt)), scale(size));
      const vc = apply(view, x, y, z);
      const d = -vc[2];
      s.depth = d;
      // Slabs the camera has passed fade out before they reach it.
      const nearA = smooth(dist * 0.55, dist * 0.9, d);
      s.alpha = nearA * Math.min(1, e * 1.4) * (1 - dolly(ex));
      const mvp = mul(vp, s.model);
      const corners = [
        project(mvp, -SX, SY, depth / 2),
        project(mvp, SX, SY, depth / 2),
        project(mvp, SX, -SY, depth / 2),
        project(mvp, -SX, -SY, depth / 2),
      ];
      s.quad = corners.every(Boolean) && d > 0.3 ? (corners as number[][]) : null;
      const outer = [project(mvp, -W / 2, H / 2, depth / 2), project(mvp, W / 2, H / 2, depth / 2), project(mvp, W / 2, -H / 2, depth / 2), project(mvp, -W / 2, -H / 2, depth / 2)];
      s.outer = outer.every(Boolean) && d > 0.3 ? (outer as number[][]) : null;
      // Labels sit under the slab's bottom-left corner while it's in the clear.
      const an = project(mvp, -W / 2 + 0.02, -H / 2, depth / 2);
      const clear = (1 - smooth(fn - 1.2, fn + 0.3, d)) * smooth(dist * 0.7, dist * 0.95, d) * s.alpha;
      anchors[i * 3] = an ? an[0] : -9999;
      anchors[i * 3 + 1] = an ? an[1] : -9999;
      anchors[i * 3 + 2] = an ? clear : 0;

      const inView = d > 0.3 && d < ff + 1 && s.alpha > 0.002;
      if (inView) order.push(s);
      // Textures for the slabs around the camera: the soft tier for all of them, the sharp one up close.
      if (d > -2 && d < ff + 2) {
        const soft = imgFor(s, 0);
        if (soft && !bestImg(s)) wanted.push({ s, img: soft, d });
        if (!narrow && d < dist + spacing * 2.5) {
          const sharp = imgFor(s, 1);
          if (sharp && sharp !== soft && sharp.state === "loading" && !sharp.tex) wanted.push({ s, img: sharp, d: d + 50 });
        }
      }
      // Loops play only in the clear, two at a time (one on phones).
      const inClear = d > 1.6 && d < fn && s.alpha > 0.5;
      if (inClear && s.video && videos < (narrow ? 1 : 2) && !exitAt) {
        const v = videoFor(s);
        if (v && !v.on) {
          v.on = true;
          v.el.play().catch(() => {
            v.on = false;
          });
        }
        videos++;
      } else stopVideo(s);
      // Hover wipe: 0.6s in, 0.3s out.
      const step = dt / (s.hovTarget ? 0.6 : 0.3);
      if (s.hov !== s.hovTarget) {
        s.hov = s.hovTarget ? Math.min(1, s.hov + step) : Math.max(0, s.hov - step);
        busy = true;
      }
      if (s.shownAt && now - s.shownAt < 520) busy = true;
    });
    wanted.sort((a, b) => a.d - b.d);
    pump(wanted);
    // A label behind a nearer slab stays hidden: test its corners against every nearer slab's front.
    slabs.forEach((s, i) => {
      if (anchors[i * 3 + 2] <= 0) return;
      const x = anchors[i * 3];
      const y = anchors[i * 3 + 1];
      const pts = [[x, y + 8], [x + 160, y + 8], [x, y + 50], [x + 160, y + 50]];
      for (const o of slabs) {
        if (o === s || !o.outer || o.depth >= s.depth || o.alpha < 0.3) continue;
        if (pts.some((p) => inQuad(p, o.outer!))) {
          anchors[i * 3 + 2] = 0;
          return;
        }
      }
    });
    hooks.onProject(anchors);

    // Draw: reflections first, then the slabs far to near so the haze and fades blend correctly.
    const dpr = canvas.width / cssW;
    g.viewport(0, 0, canvas.width, canvas.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.useProgram(prog);
    g.bindVertexArray(vao);
    g.uniformMatrix4fv(u.uProj, false, proj);
    g.uniformMatrix4fv(u.uView, false, view);
    g.uniform3f(u.uCam, cam[0], cam[1], cam[2]);
    g.uniform3f(u.uBase, opts.base[0], opts.base[1], opts.base[2]);
    g.uniform3f(u.uHaze, haze[0], haze[1], haze[2]);
    g.uniform2f(u.uFog, fn, ff);
    g.uniform2f(u.uScreen, SX, SY);
    g.uniform1f(u.uTime, time);
    g.uniform1i(u.uTex, 0);
    g.activeTexture(g.TEXTURE0);
    const floor = -0.9;
    g.uniform1f(u.uFloor, floor);
    order.sort((a, b) => b.depth - a.depth);

    const draw = (s: Slab, mirror: boolean) => {
      g.uniformMatrix4fv(u.uModel, false, s.model);
      g.uniform1f(u.uMirror, mirror ? 1 : 0);
      g.uniform1f(u.uAlpha, s.alpha);
      const avg = s.avg;
      const tint = avg ? ALUMINIUM.map((a, k) => (a * 0.55 + avg[k] * 0.45) * 0.6) : ALUMINIUM.map((a) => a * 0.6);
      g.uniform3f(u.uTint, tint[0], tint[1], tint[2]);
      const v = s.vid;
      const img = bestImg(s);
      let tex: WebGLTexture | null = null;
      let aspect = s.aspect;
      if (v && v.on && v.fresh && v.el.videoWidth) {
        if (v.dirty || !v.tex) {
          if (!v.tex || v.w !== v.el.videoWidth || v.h !== v.el.videoHeight) {
            if (v.tex) g.deleteTexture(v.tex);
            v.tex = makeTex(v.el, false);
            v.w = v.el.videoWidth;
            v.h = v.el.videoHeight;
          } else {
            g.bindTexture(g.TEXTURE_2D, v.tex);
            g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, v.el);
          }
          v.dirty = false;
        }
        tex = v.tex;
        aspect = v.w / v.h;
      } else if (img) tex = img.tex;
      if (tex) {
        g.bindTexture(g.TEXTURE_2D, tex);
        g.uniform1f(u.uHasTex, 1);
        g.uniform1f(u.uReveal, still ? 1 : clamp01((now - s.shownAt) / 480));
        const as = SX / SY;
        if (aspect < as) g.uniform4f(u.uCover, 1, aspect / as, 0, 0);
        else g.uniform4f(u.uCover, as / aspect, 1, (1 - as / aspect) / 2, 0);
      } else g.uniform1f(u.uHasTex, 0);
      g.uniform1f(u.uHover, mirror ? 0 : s.hovTarget ? dolly(s.hov) : settle(s.hov));
      g.uniform2f(u.uHoverAt, s.hovAt[0], s.hovAt[1]);
      g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, 0);
    };

    if (!narrow) {
      g.depthMask(false);
      g.cullFace(g.FRONT);
      for (const s of order) draw(s, true);
      g.depthMask(true);
    }
    g.cullFace(g.BACK);
    for (const s of order) draw(s, false);
    void dpr;
    return busy || uploads.length > 0;
  };

  const stop = onFrame(frame);

  const onLost = (e: Event) => {
    e.preventDefault();
    hooks.onLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  const onHidden = () => {
    if (document.hidden) for (const s of slabs) stopVideo(s);
    else wake();
  };
  document.addEventListener("visibilitychange", onHidden);

  return {
    setTarget(p, instant) {
      target = Math.max(0, Math.min(n - 1, p));
      if (instant) {
        cur = target;
        vel = 0;
      }
      touch();
    },
    setPointer(nx, ny) {
      px = Math.max(-1, Math.min(1, nx));
      py = Math.max(-1, Math.min(1, ny));
      touch();
    },
    hover(x, y) {
      let hit = -1;
      let best = Infinity;
      slabs.forEach((s, i) => {
        if (s.quad && s.alpha > 0.5 && s.depth < best && inQuad([x, y], s.quad)) {
          best = s.depth;
          hit = i;
        }
      });
      if (hit !== hovered) {
        if (hovered >= 0) slabs[hovered].hovTarget = 0;
        if (hit >= 0) {
          const s = slabs[hit];
          const q = s.quad!;
          const uv = invBilinear([x, y], q[0], q[1], q[2], q[3]);
          if (uv && s.hov < 0.05) s.hovAt = [clamp01(uv[0]), clamp01(uv[1])];
          s.hovTarget = 1;
        }
        hovered = hit;
      }
      touch();
      return hit;
    },
    unhover() {
      if (hovered >= 0) slabs[hovered].hovTarget = 0;
      hovered = -1;
      touch();
    },
    rect(i) {
      const q = slabs[i]?.quad;
      if (!q) return null;
      const xs = q.map((p) => p[0]);
      const ys = q.map((p) => p[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
    },
    faceSrc(i) {
      const img = slabs[i] ? bestImg(slabs[i]) : null;
      return img && !img.url.startsWith("plate:") ? img.url : undefined;
    },
    setVisible(v) {
      visible = v;
      if (!v) for (const s of slabs) stopVideo(s);
      else wake();
    },
    setHaze(rgb) {
      haze = rgb;
      wake();
    },
    resize(w, h, shift) {
      cssW = Math.max(1, w);
      cssH = Math.max(1, h);
      shiftX = shift?.x ?? 0;
      shiftY = shift?.y ?? 0;
      // At most about 4 megapixels, and 1.5× on phones.
      const cap = Math.min(narrow ? 1.5 : 2, Math.sqrt(4e6 / (cssW * cssH)));
      const dpr = Math.min(cap, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      fit();
      wake();
    },
    exit() {
      if (!exitAt) exitAt = performance.now();
      for (const s of slabs) stopVideo(s);
      wake();
    },
    destroy() {
      destroyed = true;
      stop();
      abort.abort();
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", onHidden);
      for (const up of uploads) up.close?.();
      for (const s of slabs) {
        for (const im of s.imgs) if (im.tex) g.deleteTexture(im.tex);
        if (s.vid) {
          s.vid.el.pause();
          s.vid.el.removeAttribute("src");
          s.vid.el.load();
          if (s.vid.tex) g.deleteTexture(s.vid.tex);
        }
      }
      // Free everything but keep the context: the canvas may come back (a page hidden by Next, not
      // unmounted), and a lost context could never draw again.
      g.deleteVertexArray(vao);
      g.deleteBuffer(vb);
      g.deleteBuffer(ib);
      g.deleteProgram(prog);
    },
  };
}

/** A typeset plate on a 2D canvas: sector, name in the display face, and the facts. */
function drawPlate(p: { name: string; sector: string; lines: string[] }, display: string, mono: string, base: [number, number, number]): HTMLCanvasElement | null {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 750;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const hex = (v: number) => Math.round(v * 255);
  ctx.fillStyle = `rgb(${hex(base[0])} ${hex(base[1])} ${hex(base[2])})`;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "rgba(255,255,255,0.03)";
  ctx.lineWidth = 2;
  for (let x = -c.height; x < c.width; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, c.height);
    ctx.lineTo(x + c.height, 0);
    ctx.stroke();
  }
  const pad = 84;
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "2px";
  ctx.font = `450 26px ${mono}`;
  ctx.fillStyle = "#81878F";
  ctx.textBaseline = "top";
  ctx.fillText(p.sector.toUpperCase(), pad, pad);
  (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "expanded";
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
  let sizePx = 150;
  const name = p.name.toUpperCase();
  ctx.font = `820 ${sizePx}px ${display}`;
  while (ctx.measureText(name).width > c.width - pad * 2 && sizePx > 60) {
    sizePx -= 6;
    ctx.font = `820 ${sizePx}px ${display}`;
  }
  const top = c.height / 2 - sizePx * 0.55;
  const grad = ctx.createLinearGradient(0, top, 0, top + sizePx);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.3, "#d9dde2");
  grad.addColorStop(0.49, "#8e949c");
  grad.addColorStop(0.51, "#f4f5f7");
  grad.addColorStop(0.75, "#a9afb7");
  grad.addColorStop(1, "#e6e8eb");
  ctx.fillStyle = grad;
  ctx.fillText(name, pad - 4, top);
  (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "normal";
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "2px";
  ctx.font = `450 26px ${mono}`;
  ctx.fillStyle = "#BFC4CC";
  ctx.textBaseline = "alphabetic";
  p.lines.forEach((line, i) => ctx.fillText(line.toUpperCase(), pad, c.height - pad - (p.lines.length - 1 - i) * 40));
  return c;
}
