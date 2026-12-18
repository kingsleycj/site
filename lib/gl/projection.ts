/**
 * The projection: the portrait as a Bayer 8×8 ordered dither of silver dots, sampled from the same
 * cell texture as the poster so the swap is invisible. A soft follow spot resolves the dither toward
 * the continuous-tone photo; with no input it drifts on a slow Lissajous path. A faint scan band
 * rolls down every few seconds, and on start the lamp warms up through a threshold ramp.
 * Loaded on idle, on capable devices only.
 */
import { BAYER, PROJECTION } from "@/lib/bayer";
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
uniform vec3 uTint;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 g = uv * uGrid;
  ivec2 cell = clamp(ivec2(floor(g)), ivec2(0), ivec2(uGrid) - 1);
  vec4 c = texelFetch(uCells, cell, 0);
  float t = (uBayer[(cell.y & 7) * 8 + (cell.x & 7)] + 0.5) / 64.0;
  float cellPx = uRes.x / uGrid.x;
  vec2 local = (fract(g) - 0.5) * cellPx;
  float cov = clamp(uDotR * cellPx - length(local) + 0.5, 0.0, 1.0);
  float on = step(0.5, c.a) * step(t, c.r * uWarm);
  vec4 photo = texture(uPhoto, uv);
  float sil = photo.a;
  float pl = sil > 0.001 ? photo.r / sil : 0.0;
  vec3 dither = mix(uFill, uDot, on * cov);
  float aspect = uRes.x / uRes.y;
  vec2 d = (uv - uSpot) * vec2(aspect, 1.0);
  float s = smoothstep(uSpotR, uSpotR * 0.25, length(d)) * smoothstep(0.6, 1.0, uWarm);
  vec3 tone = mix(uFill, uTint, pl * 0.92);
  vec3 col = mix(dither, tone, s * 0.9);
  float band = uScan < 0.0 ? 0.0 : exp(-pow((uv.y - uScan) / 0.012, 2.0));
  col = mix(col, uDot, band * 0.08);
  o = vec4(col * sil, sil);
}`;

export interface ProjectionHandle {
  destroy(): void;
  setVisible(v: boolean): void;
}

export async function startProjection(canvas: HTMLCanvasElement, base: string, onReady: () => void): Promise<ProjectionHandle | null> {
  const gl = getGL(canvas, { premultipliedAlpha: true });
  if (!gl) return null;
  const abort = new AbortController();
  const [cells, photo] = await Promise.all([bitmap(`${base}/cells.png`, abort.signal), bitmap(`${base}/photo.webp`, abort.signal)]);

  const prog = program(gl, VS, FS, ["uCells", "uPhoto", "uGrid", "uRes", "uSpot", "uSpotR", "uWarm", "uScan", "uDotR", "uBayer", "uDot", "uFill", "uTint"]);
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

  gl.useProgram(prog.program);
  gl.uniform1i(prog.u.uCells, 0);
  gl.uniform1i(prog.u.uPhoto, 1);
  gl.uniform2f(prog.u.uGrid, PROJECTION.cellsX, PROJECTION.cellsY);
  gl.uniform1fv(prog.u.uBayer, new Float32Array(BAYER));
  gl.uniform1f(prog.u.uDotR, PROJECTION.dot);

  let colors = { dot: [0.76, 0.78, 0.81], fill: [0.02, 0.02, 0.024], tint: [0.9, 0.91, 0.93] };
  const readColors = () => {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    colors = light
      ? { dot: rgb(cssVar("--silver")), fill: rgb(cssVar("--void")), tint: rgb(cssVar("--chrome")) }
      : { dot: [0.765, 0.784, 0.812], fill: rgb(cssVar("--void")), tint: [0.93, 0.94, 0.95] };
  };
  readColors();
  const themeObserver = new MutationObserver(readColors);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  let w = 0, h = 0;
  const resize = () => {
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

  // Pointer → spot, in the canvas's uv space.
  let px = 0.5, py = 0.4, tx = 0.5, ty = 0.4;
  let lastInput = -1e9;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width;
    const v = (e.clientY - r.top) / r.height;
    if (u < -0.15 || u > 1.15 || v < -0.15 || v > 1.15) return;
    tx = u;
    ty = v;
    lastInput = performance.now();
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const start = performance.now();
  // A full warm-up only near page load; later swaps (after a navigation) barely dip.
  const warmFrom = performance.now() < 3000 ? 0.55 : 0.85;
  let visible = true;
  let ready = false;
  let stop: (() => void) | null = null;

  const draw = (now: number, dt: number) => {
    if (!visible) return false;
    const t = (now - start) / 1000;
    if (now - lastInput > 2500) {
      tx = 0.5 + 0.2 * Math.sin(t * 0.31);
      ty = 0.36 + 0.14 * Math.sin(t * 0.47 + 1.2);
    }
    const k = damp(0.08, dt);
    px += (tx - px) * k;
    py += (ty - py) * k;
    const warm = Math.min(1, warmFrom + ((now - start) / (24 * FRAME)) * (1 - warmFrom));
    const cycle = (t % 7) / 2.4;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tCells);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tPhoto);
    gl.uniform2f(prog.u.uRes, w, h);
    gl.uniform2f(prog.u.uSpot, px, py);
    gl.uniform1f(prog.u.uSpotR, 0.17);
    gl.uniform1f(prog.u.uWarm, warm);
    gl.uniform1f(prog.u.uScan, cycle <= 1 ? cycle * 1.1 - 0.05 : -1);
    gl.uniform3fv(prog.u.uDot, colors.dot);
    gl.uniform3fv(prog.u.uFill, colors.fill);
    gl.uniform3fv(prog.u.uTint, colors.tint);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!ready) {
      ready = true;
      onReady();
    }
    return true;
  };

  stop = onFrame(draw);

  return {
    setVisible(v) {
      if (v === visible) return;
      visible = v;
      if (v) wake();
    },
    destroy() {
      abort.abort();
      stop?.();
      ro.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      const lose = gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
    },
  };
}
