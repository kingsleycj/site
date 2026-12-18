/**
 * The projection: the portrait as a Bayer 8×8 ordered dither of silver dots, sampled from the same
 * cell texture as the poster so the swap is invisible. A soft follow spot resolves the dither toward
 * the continuous-tone photo; with no input it drifts on a slow Lissajous path. A faint scan band
 * rolls down every few seconds, and on start the lamp warms up through a threshold ramp.
 *
 * The colour reveal (lib/reveal.ts drives it) runs in three layers:
 *  1. melt: the dots grow, overlap and close into continuous tone, cell by cell in Bayer order with
 *     the highlights a little ahead, like a lamp warming;
 *  2. bloom: colour rises through the image from the eyes outward (distance to the face plus
 *     low-frequency noise), each pixel's saturation easing in with `settle` across a soft front;
 *  3. registration: on a fresh reveal the red and blue separations start a few pixels apart along a
 *     shallow diagonal and land over the first quarter of the bloom.
 * With the house lights up the projection is a negative; the melt resolves it to a positive (the dots
 * take the photograph's tone as they grow, like a print coming up through the screen), so the colour
 * state is true colour in both themes and the bloom is only ever a change of saturation.
 * Loaded on idle, on capable devices only.
 */
import { BAYER, PROJECTION } from "@/lib/bayer";
import { Cycle, firstCue, keepLine } from "@/lib/reveal";
import { bitmap, cssVar, dpr, getGL, onFrame, program, quad, rgb, wake } from "./index";
import { FRAME, damp } from "@/lib/motion";

const VS = `#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos; gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uCells;
uniform sampler2D uPhoto;
uniform sampler2D uColour;
uniform vec2 uGrid;
uniform vec2 uRes;
uniform vec2 uSpot;
uniform float uSpotR;
uniform float uWarm;
uniform float uScan;
uniform float uDotR;
uniform float uBayer[64];
uniform vec3 uDot;
uniform vec3 uFill;
uniform float uHasColour;
uniform float uMelt;
uniform float uChroma;
uniform float uReg;
uniform float uKeep;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
// The bloom's centre (between the eyes) and shape (the face is taller than it is wide).
const vec2 FACE = vec2(0.46, 0.36);
const vec2 SHAPE = vec2(1.0, 0.75);
// Each pixel's ramp, in portrait heights. settle() puts 10–90% of it in the first 0.31, so the
// visible front is about 6% of the portrait's height. The front travels over the skin (REACH); the
// shirt and the far corners are nearly black, so they finish with the global progress instead.
const float RAMP = 0.19;
const float FROM = -0.07;
const float REACH = 0.55;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), u.x), u.y);
}
// The site's settle, cubic-bezier(.16,1,.3,1), as an exponential ease-out (within 0.012).
float settle(float x) { return (1.0 - exp2(-10.0 * x)) / (1.0 - exp2(-10.0)); }

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uRes.x / uRes.y;

  vec2 g = uv * uGrid;
  ivec2 cell = clamp(ivec2(floor(g)), ivec2(0), ivec2(uGrid) - 1);
  vec4 c = texelFetch(uCells, cell, 0);
  float t = (uBayer[(cell.y & 7) * 8 + (cell.x & 7)] + 0.5) / 64.0;
  float cellPx = uRes.x / uGrid.x;
  vec2 local = (fract(g) - 0.5) * cellPx;
  float on = step(0.5, c.a) * step(t, c.r * uWarm);

  vec4 photo = texture(uPhoto, uv);
  float sil = photo.a;
  // Unpremultiplied and clamped: at the outermost edge 8-bit rounding can put colour above alpha.
  float pl = sil > 0.001 ? min(photo.r / sil, 1.0) : 0.0;

  // Colour, straight (not premultiplied). Where either cut-out is thin, it stays the photo's grey,
  // which is dark there: unpremultiplying a few percent of alpha would otherwise leave a light rim.
  vec4 cc = texture(uColour, uv);
  vec3 col = min(cc.rgb / max(cc.a, 1e-4), vec3(1.0));
  float trust = smoothstep(0.02, 0.3, cc.a) * smoothstep(0.05, 0.35, sil) * uHasColour;
  float lum = mix(pl, dot(col, LUMA), trust * uMelt);

  // Below the name (stacked layout) the portrait stays a projection.
  float keep = smoothstep(uKeep, uKeep - 0.08, uv.y);

  // The bloom: how far the colour front has passed this pixel.
  vec2 d = (uv - FACE) * vec2(aspect, 1.0) * SHAPE;
  float field = length(d) + (noise(uv * 4.0) - 0.5) * 0.08 + (noise(uv * 9.0 + 3.1) - 0.5) * 0.03;
  float front = mix(FROM, REACH, uChroma);
  float u2 = uChroma * uChroma;
  float p = max(settle(clamp((front - field) / RAMP, 0.0, 1.0)), u2 * u2) * uHasColour * keep;

  // Registration: inside the bloom only, the red and blue separations sit apart until they land.
  if (uReg > 0.01 && p > 0.0) {
    vec2 off = vec2(0.94, 0.34) * uReg / uRes;
    vec4 cr = texture(uColour, uv + off);
    vec4 cb = texture(uColour, uv - off);
    col.r = mix(col.r, cr.r / max(cr.a, 1e-4), smoothstep(0.05, 0.3, cr.a) * p);
    col.b = mix(col.b, cb.b / max(cb.a, 1e-4), smoothstep(0.05, 0.3, cb.a) * p);
  }
  col = mix(vec3(lum), col, trust);

  // The follow spot: in black and white a small preview of the colour, in colour a warm light.
  vec2 sd = (uv - uSpot) * vec2(aspect, 1.0);
  float s = smoothstep(uSpotR, uSpotR * 0.25, length(sd)) * smoothstep(0.6, 1.0, uWarm) * keep;
  float sat = max(p, smoothstep(0.15, 0.9, s) * 0.6 * uHasColour);

  // The photograph: positive grey, then true colour as the bloom passes.
  vec3 image = mix(vec3(lum), col, sat);
  image *= 1.0 + s * p * vec3(0.09, 0.045, -0.01);

  // The melt: a threshold ramp over the Bayer cells, the highlights a little ahead. Each cell's dot
  // takes on the image beneath and grows from its projected size until it covers the cell.
  float mt = mix(t, 1.0 - c.r, 0.35);
  float m = clamp(uMelt * 3.0 - mt * 2.0, 0.0, 1.0) * keep;
  m = m * m * (3.0 - 2.0 * m);
  float r = mix(on * uDotR, 0.75, m);
  float cov = clamp(r * cellPx - length(local) + 0.5, 0.0, 1.0) * step(0.001, r);
  vec3 dotCol = mix(uDot, image, on > 0.5 ? m : 1.0);
  vec3 dither = mix(uFill, dotCol, cov);

  vec3 outc = mix(dither, image, s * 0.9);
  float band = uScan < 0.0 ? 0.0 : exp(-pow((uv.y - uScan) / 0.012, 2.0));
  outc = mix(outc, uDot, band * 0.08 * (1.0 - uMelt));
  o = vec4(clamp(outc, 0.0, 1.0) * sil, sil);
}`;

export interface ProjectionHandle {
  destroy(): void;
  setPinned(v: boolean): void;
}

interface Options {
  base: string;
  /** The portrait's box: visibility, focus and the hover test are measured against it. */
  box: HTMLElement;
  /** The name; hovering it brings the colour up too. */
  name: HTMLElement | null;
  onReady: () => void;
}

/** Registration at its widest, in CSS pixels (under 6 at 1×). */
const REG_PX = 4.5;

type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
const idle = (cb: () => void) => {
  const w = window as IdleWindow;
  if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 2000 });
  else setTimeout(cb, 300);
};

export async function startProjection(canvas: HTMLCanvasElement, { base, box, name, onReady }: Options): Promise<ProjectionHandle | null> {
  const gl = getGL(canvas, { premultipliedAlpha: true });
  if (!gl) return null;
  const abort = new AbortController();
  const [cells, photo] = await Promise.all([bitmap(`${base}/cells.png`, abort.signal), bitmap(`${base}/photo.webp`, abort.signal)]);

  const prog = program(gl, VS, FS, [
    "uCells",
    "uPhoto",
    "uColour",
    "uGrid",
    "uRes",
    "uSpot",
    "uSpotR",
    "uWarm",
    "uScan",
    "uDotR",
    "uBayer",
    "uDot",
    "uFill",
    "uHasColour",
    "uMelt",
    "uChroma",
    "uReg",
    "uKeep",
  ]);
  const vao = quad(gl);

  const tex = (src: ImageBitmap, nearest: boolean, premultiply: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const f = nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const tCells = tex(cells, true, false);
  const tPhoto = tex(photo, false, true);
  let tColour: WebGLTexture | null = null;

  gl.useProgram(prog.program);
  gl.uniform1i(prog.u.uCells, 0);
  gl.uniform1i(prog.u.uPhoto, 1);
  gl.uniform1i(prog.u.uColour, 2);
  gl.uniform2f(prog.u.uGrid, PROJECTION.cellsX, PROJECTION.cellsY);
  gl.uniform1fv(prog.u.uBayer, new Float32Array(BAYER));
  gl.uniform1f(prog.u.uDotR, PROJECTION.dot);

  // The silhouette at cell resolution, for the hover test.
  const silhouette = (() => {
    const c = document.createElement("canvas");
    c.width = cells.width;
    c.height = cells.height;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(cells, 0, 0);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    const a = new Uint8Array(c.width * c.height);
    for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3];
    return { a, w: c.width, h: c.height };
  })();

  let colors = { dot: [0.76, 0.78, 0.81], fill: [0.02, 0.02, 0.024] };
  const readColors = () => {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    colors = { dot: light ? rgb(cssVar("--silver")) : [0.765, 0.784, 0.812], fill: rgb(cssVar("--void")) };
    wake();
  };
  readColors();
  const themeObserver = new MutationObserver(readColors);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  let w = 0, h = 0;
  let keep = 2;
  const resize = () => {
    keep = keepLine(box, name);
    const r = canvas.getBoundingClientRect();
    const k = dpr();
    w = Math.max(1, Math.round(r.width * k));
    h = Math.max(1, Math.round(r.height * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.fonts?.ready.then(resize);

  // The colour cycle. Hover, focus and the control only count once the colour has arrived.
  const cycle = new Cycle();
  let hasColour = false;
  let over = false, overSince = 0, heldByPointer = false, focused = false, pinned = false;
  const sync = () => {
    if (!hasColour) return;
    cycle.setPinned(pinned);
    cycle.setHeld(focused || heldByPointer);
    wake();
  };

  const overName = (x: number, y: number) => {
    if (!name) return false;
    const range = document.createRange();
    for (const line of Array.from(name.children)) {
      range.selectNodeContents(line);
      const r = range.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
    return false;
  };
  const overPortrait = (u: number, v: number) => {
    if (!silhouette || u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    return silhouette.a[Math.floor(v * silhouette.h) * silhouette.w + Math.floor(u * silhouette.w)] > 127;
  };

  // Pointer → spot, in the canvas's uv space.
  let px = 0.5, py = 0.4, tx = 0.5, ty = 0.4;
  let lastInput = -1e9;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width;
    const v = (e.clientY - r.top) / r.height;
    const hit = overPortrait(u, v) || overName(e.clientX, e.clientY);
    if (hit !== over) {
      over = hit;
      overSince = performance.now();
      wake();
    }
    if (u < -0.15 || u > 1.15 || v < -0.15 || v > 1.15) return;
    tx = u;
    ty = v;
    lastInput = performance.now();
  };
  const onLeaveWindow = () => {
    if (!over) return;
    over = false;
    overSince = performance.now();
  };
  const onFocusIn = () => {
    focused = true;
    sync();
  };
  const onFocusOut = (e: FocusEvent) => {
    if (box.contains(e.relatedTarget as Node | null)) return;
    focused = false;
    sync();
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeaveWindow);
  box.addEventListener("focusin", onFocusIn);
  box.addEventListener("focusout", onFocusOut);

  // Off screen or hidden: the loop sleeps and the cycle doesn't advance.
  let visible = true;
  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    },
    { rootMargin: "100px" },
  );
  io.observe(box);

  // The colour texture arrives after idle, then the first cue.
  idle(async () => {
    try {
      const colour = await bitmap(`${base}/colour.webp`, abort.signal);
      if (abort.signal.aborted) return;
      tColour = tex(colour, false, true);
      hasColour = true;
      sync();
      await firstCue(box, abort.signal);
      cycle.arm();
      wake();
    } catch {
      // No colour: the projection carries on in black and white.
    }
  });

  const start = performance.now();
  // A full warm-up only near page load; later swaps (after a navigation) barely dip.
  const warmFrom = performance.now() < 3000 ? 0.55 : 0.85;
  let ready = false;
  let reg = 0;

  const draw = (now: number, dt: number) => {
    if (!visible) return false;
    const t = (now - start) / 1000;

    // Hover settles before it counts: 3f to come in, 6f to let go (so crossing a gap doesn't flicker).
    const want = over;
    if (want !== heldByPointer && now - overSince > (want ? 3 : 6) * FRAME) {
      heldByPointer = want;
      sync();
    }
    cycle.advance(dt / FRAME);
    const regTarget = cycle.reg * REG_PX * dpr();
    reg += (regTarget - reg) * damp(0.3, dt);

    if (now - lastInput > 2500) {
      tx = 0.5 + 0.2 * Math.sin(t * 0.31);
      ty = 0.36 + 0.14 * Math.sin(t * 0.47 + 1.2);
    }
    const k = damp(0.08, dt);
    px += (tx - px) * k;
    py += (ty - py) * k;
    const warm = Math.min(1, warmFrom + ((now - start) / (24 * FRAME)) * (1 - warmFrom));
    const scan = (t % 7) / 2.4;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tCells);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tPhoto);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, tColour ?? tPhoto);
    gl.uniform2f(prog.u.uRes, w, h);
    gl.uniform2f(prog.u.uSpot, px, py);
    gl.uniform1f(prog.u.uSpotR, 0.17);
    gl.uniform1f(prog.u.uWarm, warm);
    gl.uniform1f(prog.u.uScan, scan <= 1 ? scan * 1.1 - 0.05 : -1);
    gl.uniform3fv(prog.u.uDot, colors.dot);
    gl.uniform3fv(prog.u.uFill, colors.fill);
    gl.uniform1f(prog.u.uHasColour, hasColour ? 1 : 0);
    gl.uniform1f(prog.u.uMelt, cycle.uMelt);
    gl.uniform1f(prog.u.uChroma, cycle.uChroma);
    gl.uniform1f(prog.u.uReg, reg);
    gl.uniform1f(prog.u.uKeep, keep);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!ready) {
      ready = true;
      onReady();
    }
    return true;
  };

  const stop = onFrame(draw);

  return {
    setPinned(v) {
      pinned = v;
      sync();
    },
    destroy() {
      abort.abort();
      stop();
      ro.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      box.removeEventListener("focusin", onFocusIn);
      box.removeEventListener("focusout", onFocusOut);
      const lose = gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
    },
  };
}
