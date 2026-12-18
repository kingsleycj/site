/**
 * A small hand-written WebGL2 helper: context, programs, textures and one shared frame loop.
 * No three.js; nothing here is needed until a canvas asks for it (dynamic import).
 */

export function getGL(canvas: HTMLCanvasElement, opts: WebGLContextAttributes = {}): WebGL2RenderingContext | null {
  try {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      ...opts,
    });
    // A canvas keeps its context for life. If that context was ever lost, it can't compile
    // anything, so report no WebGL and let the caller fall back.
    return gl && !gl.isContextLost() ? gl : null;
  } catch {
    return null;
  }
}

/** True when WebGL2 is available and the device isn't asking us to hold back. */
export function canUseGL(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`shader: ${log}`);
  }
  return sh;
}

export interface Program {
  program: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

export function program(gl: WebGL2RenderingContext, vs: string, fs: string, uniforms: string[]): Program {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(p)}`);
  const u: Program["u"] = {};
  for (const name of uniforms) u[name] = gl.getUniformLocation(p, name);
  return { program: p, u };
}

/** A unit quad (0..1) as a triangle strip, bound to attribute 0. */
export function quad(gl: WebGL2RenderingContext): WebGLVertexArrayObject {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vao;
}

/** A grid of (n+1)² vertices over the unit square, as indexed triangles; for the board's bulge. */
export function grid(gl: WebGL2RenderingContext, n: number): { vao: WebGLVertexArrayObject; count: number } {
  const verts: number[] = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) verts.push(x / n, y / n);
  const idx: number[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * (n + 1) + x;
      idx.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
    }
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: idx.length };
}

export function texture(gl: WebGL2RenderingContext, source: TexImageSource, opts: { nearest?: boolean; mipmap?: boolean } = {}): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  const filter = opts.nearest ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opts.mipmap ? gl.LINEAR_MIPMAP_LINEAR : filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (opts.mipmap) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

/** Fetches and decodes an image off the main thread where the browser allows it. */
export async function bitmap(url: string, signal?: AbortSignal): Promise<ImageBitmap> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const blob = await res.blob();
  return createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

/** "#rrggbb" → [r, g, b] in 0..1. */
export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", "").trim(), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Device pixel ratio capped at 2 (1.5 on small screens) for canvases. */
export function dpr(): number {
  const cap = window.innerWidth < 768 ? 1.5 : 2;
  return Math.min(cap, window.devicePixelRatio || 1);
}

/**
 * One shared frame loop. Subscribers get (now, dt) and return true while they need more frames;
 * returning false lets them sleep without unsubscribing. The loop stops when everyone sleeps or the
 * tab is hidden; `wake()` starts it again (after input, a texture arriving, a resize).
 */
type Tick = (now: number, dt: number) => boolean | void;
const subs = new Set<Tick>();
let raf = 0;
let last = 0;
function loop(now: number) {
  const dt = last ? Math.min(100, now - last) : 16.7;
  last = now;
  let busy = false;
  for (const s of [...subs]) if (s(now, dt) !== false) busy = true;
  raf = busy && !document.hidden ? requestAnimationFrame(loop) : 0;
  if (!raf) last = 0;
}
export function onFrame(tick: Tick): () => void {
  subs.add(tick);
  wake();
  return () => {
    subs.delete(tick);
  };
}
export function wake() {
  if (!raf && subs.size && typeof document !== "undefined" && !document.hidden) raf = requestAnimationFrame(loop);
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);
