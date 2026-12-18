/**
 * The board renderer. Each visible tile is a subdivided quad (so the lens bulge can bend it),
 * textured with the smallest variant that's sharp at the current zoom. Tiles arrive through an
 * ordered-dither dissolve. Textures are decoded off the main thread, loaded six at a time, and
 * evicted least-recently-used under a memory cap. Nothing runs unless the board asks for a frame.
 */
import { getGL, grid, program } from "./index";

const VS = `#version 300 es
layout(location=0) in vec2 aPos;
uniform vec4 uRect;
uniform vec2 uView;
uniform float uBulge;
out vec2 vUv;
void main() {
  vec2 px = uRect.xy + aPos * uRect.zw;
  vec2 ndc = vec2(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0);
  vec2 q = ndc * vec2(uView.x / uView.y, 1.0);
  ndc *= 1.0 - uBulge * dot(q, q);
  vUv = aPos;
  gl_Position = vec4(ndc, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision mediump float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uTex;
uniform float uHasTex;
uniform float uReveal;
uniform vec3 uBase;
uniform float uDim;
float b2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float b4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
float b8(vec2 a) { return b4(0.5 * a) * 0.25 + b2(a); }
void main() {
  vec3 c = uBase;
  if (uHasTex > 0.5) {
    vec3 t = texture(uTex, vUv).rgb;
    float show = step(b8(gl_FragCoord.xy / 2.0), uReveal * 1.02 - 0.01);
    c = mix(uBase, t, show);
  }
  o = vec4(c * (1.0 - uDim), 1.0);
}`;

export interface DrawTile {
  id: string;
  /** Screen rect in CSS px, top-left origin. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Candidate sources, smallest first, with their widths. */
  srcs: { w: number; src: string }[];
  /** Extra delay before this tile's dissolve starts, for the ripple. */
  delay: number;
}

interface Tex {
  tex: WebGLTexture | null;
  bytes: number;
  last: number;
  state: "loading" | "ready" | "error";
}

export interface BoardRenderer {
  frame(tiles: DrawTile[], opts: { vw: number; vh: number; dpr: number; bulge: number; dim: number; base: [number, number, number] }): boolean;
  destroy(): void;
}

export function createBoardRenderer(canvas: HTMLCanvasElement, onLoad: () => void): BoardRenderer | null {
  const gl = getGL(canvas, { premultipliedAlpha: false, alpha: false });
  if (!gl) return null;
  const prog = program(gl, VS, FS, ["uRect", "uView", "uBulge", "uTex", "uHasTex", "uReveal", "uBase", "uDim"]);
  const mesh = grid(gl, 12);
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const small = window.innerWidth < 768;
  const CAP = (small ? 120 : 320) * 1024 * 1024;
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  const cache = new Map<string, Tex>();
  const firstReady = new Map<string, number>(); // tile id → when it first had a texture
  const bestReady = new Map<string, string>(); // tile id → best url it has drawn
  let queue: string[] = [];
  const uploads: { url: string; bmp: ImageBitmap }[] = [];
  const upload = ({ url, bmp }: { url: string; bmp: ImageBitmap }) => {
    const e = cache.get(url);
    if (!e) return bmp.close();
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const bytes = Math.round(bmp.width * bmp.height * 4 * 1.33);
    bmp.close();
    e.tex = t;
    e.bytes = bytes;
    e.state = "ready";
    total += bytes;
  };
  let inflight = 0;
  let total = 0;
  let destroyed = false;
  const abort = new AbortController();

  const pump = () => {
    while (inflight < 6 && queue.length) {
      const url = queue.shift()!;
      const entry = cache.get(url);
      if (!entry || entry.state !== "loading" || entry.tex) continue;
      inflight++;
      fetch(url, { signal: abort.signal })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => createImageBitmap(b, { colorSpaceConversion: "none" }))
        .then((bmp) => {
          if (destroyed) return bmp.close();
          if (bmp.width > maxTex || bmp.height > maxTex) throw new Error("too large");
          // Uploads happen in the frame loop on a time budget, never in a burst.
          uploads.push({ url, bmp });
          onLoad();
        })
        .catch(() => {
          const e = cache.get(url);
          if (e) e.state = "error";
        })
        .finally(() => {
          inflight--;
          if (!destroyed) pump();
        });
    }
  };

  const request = (url: string, now: number) => {
    let e = cache.get(url);
    if (!e) {
      e = { tex: null, bytes: 0, last: now, state: "loading" };
      cache.set(url, e);
      queue.push(url);
    }
    e.last = now;
    return e;
  };

  const evict = (keep: Set<string>) => {
    if (total <= CAP) return;
    const entries = [...cache.entries()].filter(([u, e]) => e.tex && !keep.has(u)).sort((a, b) => a[1].last - b[1].last);
    for (const [u, e] of entries) {
      if (total <= CAP * 0.85) break;
      gl.deleteTexture(e.tex);
      total -= e.bytes;
      cache.delete(u);
    }
  };

  return {
    frame(tiles, { vw, vh, dpr, bulge, dim, base }) {
      const now = performance.now();
      // At most ~6ms of texture uploads per frame (always at least one), so dragging stays smooth.
      let budgetLeft = true;
      while (uploads.length && budgetLeft) {
        upload(uploads.shift()!);
        budgetLeft = performance.now() - now < 6;
      }
      const w = Math.round(vw * dpr);
      const h = Math.round(vh * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(base[0] * 0.3, base[1] * 0.3, base[2] * 0.3, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog.program);
      gl.bindVertexArray(mesh.vao);
      gl.uniform2f(prog.u.uView, vw, vh);
      gl.uniform1f(prog.u.uBulge, bulge);
      gl.uniform3f(prog.u.uBase, base[0], base[1], base[2]);
      gl.uniform1f(prog.u.uDim, dim);
      gl.uniform1i(prog.u.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);

      let animating = false;
      const used = new Set<string>();
      // Nearest tiles load first.
      const wanted: string[] = [];
      for (const t of tiles) {
        const need = t.w * dpr;
        const pick = t.srcs.find((s) => s.w >= need) ?? t.srcs[t.srcs.length - 1];
        const e = request(pick.src, now);
        used.add(pick.src);
        if (e.state === "loading" && !e.tex) wanted.push(pick.src);
        let drawUrl: string | null = e.state === "ready" ? pick.src : null;
        if (drawUrl) bestReady.set(t.id, drawUrl);
        else {
          const prev = bestReady.get(t.id);
          if (prev && cache.get(prev)?.state === "ready") drawUrl = prev;
          else {
            // Any ready tier for this tile will do while the right one loads.
            drawUrl = t.srcs.map((s) => s.src).find((u) => cache.get(u)?.state === "ready") ?? null;
          }
        }
        if (drawUrl) {
          used.add(drawUrl);
          cache.get(drawUrl)!.last = now;
          if (!firstReady.has(t.id)) firstReady.set(t.id, now);
        }
        const start = (firstReady.get(t.id) ?? Infinity) + t.delay;
        const reveal = drawUrl ? Math.min(1, Math.max(0, (now - start) / 480)) : 0;
        // Loads wake the loop through onLoad; only a dissolve in progress needs more frames.
        if (drawUrl && reveal < 1) animating = true;
        gl.uniform4f(prog.u.uRect, t.x, t.y, t.w, t.h);
        if (drawUrl) {
          gl.bindTexture(gl.TEXTURE_2D, cache.get(drawUrl)!.tex);
          gl.uniform1f(prog.u.uHasTex, 1);
          gl.uniform1f(prog.u.uReveal, reveal);
        } else {
          gl.uniform1f(prog.u.uHasTex, 0);
        }
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
      }
      // Reprioritise the queue: what's on screen now, in screen order.
      if (wanted.length) {
        const set = new Set(wanted);
        queue = [...wanted, ...queue.filter((u) => !set.has(u))].slice(0, 64);
        pump();
      }
      evict(used);
      return animating || uploads.length > 0;
    },
    destroy() {
      destroyed = true;
      abort.abort();
      for (const e of cache.values()) if (e.tex) gl.deleteTexture(e.tex);
      for (const u of uploads) u.bmp.close();
      cache.clear();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
