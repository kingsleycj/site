/**
 * The board renderer. Each visible tile is a subdivided quad (so the lens bulge can bend it),
 * textured with the smallest variant that's sharp at the current zoom. Tiles arrive through an
 * ordered-dither dissolve. Textures are decoded off the main thread, loaded six at a time, and
 * evicted least-recently-used under a memory cap. Nothing runs unless the board asks for a frame.
 */
import { getGL, grid, program, quad, type Program } from "./index";

/*
 * Tiles are laid out in flat screen space (CSS px, top-left origin). Zoomed out, the board tilts that
 * plane about the screen's horizontal centre line, like a table seen from a chair: rotateX(θ) under
 * perspective(P), exactly what CSS does for the DOM layer, so plates and focus rings stay registered.
 * w carries the perspective divide, so textures stay perspective-correct. θ = 0 is the flat board.
 */
const VS = `#version 300 es
layout(location=0) in vec2 aPos;
uniform vec4 uRect;
uniform vec2 uView;
uniform float uBulge;
uniform vec2 uTilt;
uniform float uP;
uniform float uGrow;
out vec2 vUv;
out vec3 vPos;
void main() {
  vec2 px = uRect.xy - uGrow + aPos * (uRect.zw + 2.0 * uGrow);
  vec2 c = px - uView * 0.5;
  float zt = c.y * uTilt.y;
  float w = (uP - zt) / uP;
  vec2 ndc = vec2(c.x / (uView.x * 0.5), -(c.y * uTilt.x) / (uView.y * 0.5)) / w;
  vec2 q = ndc * vec2(uView.x / uView.y, 1.0);
  ndc *= 1.0 - uBulge * dot(q, q);
  vUv = (px - uRect.xy) / uRect.zw;
  vPos = vec3(c.x, c.y * uTilt.x, zt);
  gl_Position = vec4(ndc * w, 0.0, w);
}`;

/** Light shared by the table, the tiles and the shadows: a softbox above, in front and to the left. */
const LIGHT = `
uniform vec2 uTilt;
uniform float uP;
uniform vec3 uLight;
uniform float uLit;
vec3 planeN() { return vec3(0.0, -uTilt.y, uTilt.x); }
float diffuse(vec3 pos) {
  vec3 l = uLight - pos;
  float d = length(l);
  return max(0.0, dot(planeN(), l / d)) / (1.0 + d * d / (uP * uP * 1.6));
}
float spec(vec3 pos) {
  vec3 l = normalize(uLight - pos);
  vec3 v = normalize(vec3(0.0, 0.0, uP) - pos);
  return pow(max(0.0, dot(planeN(), normalize(l + v))), 90.0);
}
float fog(vec3 pos) { return clamp(-pos.z / (uP * 0.85), 0.0, 1.0); }
`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vPos;
out vec4 o;
uniform sampler2D uTex;
uniform float uHasTex;
uniform float uReveal;
uniform vec3 uBase;
uniform float uDim;
${LIGHT}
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
  if (uLit > 0.001) {
    // Neutral light only: brightness and a white sheen, never a tint.
    float k = 0.86 + 0.5 * diffuse(vPos);
    c = c * mix(1.0, k, uLit) + vec3(0.16 * spec(vPos) * uLit);
    c = mix(c, uBase * 0.3, fog(vPos) * 0.55 * uLit);
  }
  o = vec4(c * (1.0 - uDim), 1.0);
}`;

/** The table under the tiles: dark, with a soft pool where the softbox falls. */
const TABLE_VS = `#version 300 es
layout(location=0) in vec2 aPos;
void main() { gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`;

const TABLE_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uView;
uniform float uDpr;
uniform vec3 uBase;
uniform vec3 uPool;
uniform float uDim;
${LIGHT}
void main() {
  vec2 s = vec2(gl_FragCoord.x, uView.y * uDpr - gl_FragCoord.y) / uDpr - uView * 0.5;
  float den = uP * uTilt.x + s.y * uTilt.y;
  vec3 c = uBase * 0.3;
  if (den > 1.0 && uLit > 0.001) {
    float y = s.y * uP / den;
    float x = s.x * (uP - y * uTilt.y) / uP;
    vec3 pos = vec3(x, y * uTilt.x, y * uTilt.y);
    float pool = diffuse(pos) * (1.0 - fog(pos));
    c += uPool * pool * 0.16 * uLit + vec3(0.05 * spec(pos) * uLit);
  }
  o = vec4(c * (1.0 - uDim), 1.0);
}`;

/** A soft contact shadow around each tile, pushed away from the light. */
const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vPos;
out vec4 o;
uniform vec4 uRect;
uniform float uGrow;
uniform float uStrength;
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main() {
  vec2 p = (vUv - 0.5) * uRect.zw - vec2(0.18, -0.32) * uGrow;
  float d = sdBox(p, uRect.zw * 0.5 - uGrow * 0.15);
  float a = 1.0 - smoothstep(-uGrow * 0.2, uGrow, d);
  o = vec4(0.0, 0.0, 0.0, a * a * uStrength);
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
  /** Perspective scale at the tile's centre when the board is tilted (picks a smaller texture). */
  ps?: number;
}

/** The board's camera and light; all zero is the flat board. */
export interface Depth {
  /** Tilt of the world plane in radians (rotateX). */
  tilt: number;
  /** Perspective distance in CSS px, shared with the DOM layer's perspective(). */
  persp: number;
  /** 0..1: how much light, shadow and fog to apply. */
  lit: number;
}

interface Tex {
  tex: WebGLTexture | null;
  bytes: number;
  last: number;
  state: "loading" | "ready" | "error";
}

export interface BoardRenderer {
  frame(tiles: DrawTile[], opts: { vw: number; vh: number; dpr: number; bulge: number; dim: number; base: [number, number, number]; depth?: Depth }): boolean;
  destroy(): void;
}

export function createBoardRenderer(canvas: HTMLCanvasElement, onLoad: () => void): BoardRenderer | null {
  const gl = getGL(canvas, { premultipliedAlpha: false, alpha: false });
  if (!gl) return null;
  const shared = ["uRect", "uView", "uBulge", "uTilt", "uP", "uGrow", "uLight", "uLit"];
  const prog = program(gl, VS, FS, [...shared, "uTex", "uHasTex", "uReveal", "uBase", "uDim"]);
  const shadowProg = program(gl, VS, SHADOW_FS, [...shared, "uStrength"]);
  const tableProg = program(gl, TABLE_VS, TABLE_FS, ["uView", "uDpr", "uBase", "uPool", "uDim", "uTilt", "uP", "uLight", "uLit"]);
  const mesh = grid(gl, 12);
  const full = quad(gl);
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
    frame(tiles, { vw, vh, dpr, bulge, dim, base, depth }) {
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
      const tilt = depth?.tilt ?? 0;
      const persp = depth?.persp ?? 1000;
      const lit = depth?.lit ?? 0;
      const cos = Math.cos(tilt);
      const sin = Math.sin(tilt);
      // The softbox: above the table, towards the viewer, a little to the left.
      const light = [-0.32 * vw, -0.55 * vh * cos - 0.2 * vh, 0.55 * persp] as const;
      const setShared = (p: Program) => {
        gl.uniform2f(p.u.uView, vw, vh);
        gl.uniform2f(p.u.uTilt, cos, sin);
        gl.uniform1f(p.u.uP, persp);
        gl.uniform3f(p.u.uLight, light[0], light[1], light[2]);
        gl.uniform1f(p.u.uLit, lit);
      };
      gl.viewport(0, 0, w, h);
      if (lit > 0.001) {
        gl.useProgram(tableProg.program);
        setShared(tableProg);
        gl.uniform1f(tableProg.u.uDpr, dpr);
        gl.uniform3f(tableProg.u.uBase, base[0], base[1], base[2]);
        gl.uniform3f(tableProg.u.uPool, 0.75, 0.77, 0.8);
        gl.uniform1f(tableProg.u.uDim, dim);
        gl.bindVertexArray(full);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        // Contact shadows, under every tile.
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(shadowProg.program);
        setShared(shadowProg);
        gl.uniform1f(shadowProg.u.uBulge, bulge);
        gl.uniform1f(shadowProg.u.uStrength, 0.7 * lit * (1 - dim));
        gl.bindVertexArray(mesh.vao);
        for (const t of tiles) {
          const g = Math.max(4, Math.min(t.w, t.h) * 0.07);
          gl.uniform1f(shadowProg.u.uGrow, g);
          gl.uniform4f(shadowProg.u.uRect, t.x, t.y, t.w, t.h);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
        }
        gl.disable(gl.BLEND);
      } else {
        gl.clearColor(base[0] * 0.3, base[1] * 0.3, base[2] * 0.3, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.useProgram(prog.program);
      gl.bindVertexArray(mesh.vao);
      setShared(prog);
      gl.uniform1f(prog.u.uGrow, 0);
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
        const need = t.w * (t.ps ?? 1) * dpr;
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
      // Free what this renderer made but keep the context: Next keeps a left page's DOM (React
      // <Activity>), so this same canvas is handed back when the board opens again, and a lost
      // context could never draw again.
      for (const p of [prog, shadowProg, tableProg]) gl.deleteProgram(p.program);
      gl.deleteVertexArray(mesh.vao);
      gl.deleteVertexArray(full);
    },
  };
}
