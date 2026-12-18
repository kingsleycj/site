/**
 * The projection: the portrait as a Bayer 8×8 ordered dither of silver dots, sampled from the same
 * cell texture as the poster so the swap is invisible. A soft follow spot resolves the dither toward
 * the continuous-tone photo; with no input it drifts on a slow Lissajous path. A faint scan band
 * rolls down every few seconds, and on start the lamp warms up through a threshold ramp.
 * Loaded on idle, on capable devices only.
 *
 * 3D prototype (?depth=1, docs/prompts/3d-scroll-experience.md): the portrait becomes a shallow
 * volume. Every lookup goes through parallax(), which displaces the image by the depth baked into
 * cells.png's green channel under a camera that yaws ±4° and pitches ±2° with the pointer (a
 * critically damped spring) and pitches down as the stage scrolls away, so the dots sit at
 * different depths. The silhouette's edge is depth 0, so the outline and the name's tuck hold.
 * A projector beam comes from above and behind the visitor with dust motes drifting in it (one
 * additive term in the same pass), and narrows as the stage leaves. Without the flag uRelief and
 * uBeam are 0 and the image is exactly the flat projection.
 */
import { BAYER, PROJECTION } from "@/lib/bayer";
import { bitmap, cssVar, dpr, getGL, onFrame, program, quad, rgb, wake } from "./index";
import { FRAME, damp } from "@/lib/motion";
import { depthOn } from "@/lib/theme";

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
uniform sampler2D uDepth;
uniform vec2 uCam;
uniform float uRelief;
uniform float uBeam;
uniform float uBeamW;
uniform float uTime;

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

// Depth: where on the portrait this screen point lands once the camera has turned. Positions are
// in portrait widths, y down, z towards the viewer; the camera turns about the edge plane (z = 0)
// and the result is taken relative to the rest pose, so at rest it is exactly the flat image.
// Solved by fixed-point iteration: the displacement is small and smooth.
vec2 parallax(vec2 q, float aspect) {
  if (uRelief <= 0.0) return q;
  float cy = cos(uCam.x), sy = sin(uCam.x), cp = cos(uCam.y), sp = sin(uCam.y);
  const float F = 2.4;
  vec2 src = q;
  for (int i = 0; i < 4; i++) {
    float z = texture(uDepth, src).g * uRelief;
    vec3 p = vec3(src.x - 0.5, (src.y - 0.5) / aspect, z);
    vec3 r = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
    r = vec3(r.x, r.y * cp + r.z * sp, -r.y * sp + r.z * cp);
    vec2 d = r.xy * (F / (F - r.z)) - p.xy * (F / (F - p.z));
    src = q - vec2(d.x, d.y * aspect);
  }
  return src;
}

// The projector: a faint shaft from a lamp above and behind the visitor, converging on the follow
// spot, with dust motes drifting through it (two layers; the nearer one moves more with the camera).
vec3 beam(vec2 uv, vec2 spot, float aspect) {
  vec2 P = vec2(uv.x * aspect, uv.y);
  vec2 S = vec2(spot.x * aspect, spot.y);
  vec2 ax = vec2(0.38, -1.7);
  float L = length(ax);
  vec2 dir = ax / L;
  float t = clamp(dot(P - S, dir) / L, 0.0, 1.0);
  float r = mix(uSpotR * 0.8, uSpotR * 3.4, t) * uBeamW;
  float dist = length(P - (S + dir * t * L));
  float cone = smoothstep(r, r * 0.15, dist);
  // Fade at the canvas's own edges, so the shaft never shows a hard border.
  cone *= smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x) * smoothstep(0.0, 0.2, uv.y) * smoothstep(1.0, 0.9, uv.y);
  if (cone < 0.002) return vec3(0.0);
  float haze = cone * (0.55 + 0.45 * noise(P * 3.0 + vec2(uTime * 0.04, -uTime * 0.07))) * 0.07;
  float motes = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    float sc = mix(26.0, 14.0, fl);
    vec2 q = (P + uCam * mix(0.05, 0.12, fl)) * sc + vec2(uTime * 0.05, uTime * mix(0.09, 0.05, fl));
    vec2 id = floor(q);
    vec2 f = fract(q);
    for (int j = -1; j <= 1; j++)
      for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j));
        float h1 = hash(id + o);
        float h2 = hash(id + o + 7.31);
        vec2 at = o + 0.5 + 0.35 * vec2(sin(uTime * (0.21 + h1 * 0.3) + h2 * 6.28), cos(uTime * (0.17 + h2 * 0.3) + h1 * 6.28));
        float sz = mix(0.035, 0.08, h1) * mix(1.0, 1.4, fl);
        motes += smoothstep(sz, 0.0, length(f - at)) * step(0.8, h2) * (0.6 + 0.4 * sin(uTime * 1.3 + h1 * 40.0));
      }
  }
  return vec3(0.86, 0.88, 0.91) * (haze + motes * cone * 0.8) * uBeam;
}

void main() {
  vec2 suv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 uv = parallax(suv, uRes.x / uRes.y);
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
  // Light in the air is additive: colour with no coverage, so it brightens whatever is behind.
  if (uBeam > 0.0) o.rgb += beam(suv, uSpot, aspect) * (1.0 - 0.6 * sil);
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

  const prog = program(gl, VS, FS, ["uCells", "uPhoto", "uGrid", "uRes", "uSpot", "uSpotR", "uWarm", "uScan", "uDotR", "uBayer", "uDot", "uFill", "uTint", "uDepth", "uCam", "uRelief", "uBeam", "uBeamW", "uTime"]);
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
  // The 3D prototype reads depth (green) from the same cells, filtered, so it is smooth.
  const deep = depthOn();
  const tDepth = deep ? tex(cells, false, false) : null;

  gl.useProgram(prog.program);
  gl.uniform1i(prog.u.uCells, 0);
  gl.uniform1i(prog.u.uPhoto, 1);
  gl.uniform1i(prog.u.uDepth, 3);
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

  // 3D prototype: the camera. Pointer position across the viewport sets a target (±4° yaw, ±2°
  // pitch); with no input it sways a little. Scrolling the stage away pitches it down (the camera
  // rises) and narrows the beam. A critically damped spring follows the target: no overshoot.
  const DEG = Math.PI / 180;
  let camX = 0, camY = 0, velX = 0, velY = 0;
  let aimX = 0, aimY = 0, lastAim = -1e9;
  const hero = canvas.closest<HTMLElement>(".hero");
  const onAim = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aimX = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
    aimY = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
    lastAim = performance.now();
  };
  // How far the stage has scrolled away (0 at rest, 1 when it has left), kept up to date by a
  // passive scroll listener so the frame never reads layout.
  let heroH = hero?.offsetHeight ?? 1;
  let hs = 0;
  const onScrollDepth = () => {
    hs = Math.min(1, Math.max(0, window.scrollY / Math.max(1, heroH)));
  };
  const onResizeDepth = () => {
    heroH = hero?.offsetHeight ?? 1;
    onScrollDepth();
  };
  if (deep) {
    window.addEventListener("pointermove", onAim, { passive: true });
    window.addEventListener("scroll", onScrollDepth, { passive: true });
    window.addEventListener("resize", onResizeDepth);
    onScrollDepth();
  }
  const spring = (x: number, v: number, target: number, dt: number): [number, number] => {
    const w = 2 * Math.PI * 1.1;
    for (let s = 0, n = Math.ceil(dt / 0.008); s < n; s++) {
      const h = dt / n;
      v += (w * w * (target - x) - 2 * w * v) * h;
      x += v * h;
    }
    return [x, v];
  };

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
    if (deep) {
      const idle = now - lastAim > 2500;
      const ax = idle ? 0.3 * Math.sin(t * 0.23) : aimX;
      const ay = idle ? 0.3 * Math.sin(t * 0.31 + 1.1) : aimY;
      [camX, velX] = spring(camX, velX, ax * 4 * DEG, dt / 1000);
      [camY, velY] = spring(camY, velY, ay * 2 * DEG + hs * 7 * DEG, dt / 1000);
      const light = document.documentElement.getAttribute("data-theme") === "light";
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, tDepth);
      gl.uniform2f(prog.u.uCam, camX, camY);
      gl.uniform1f(prog.u.uRelief, 0.16);
      gl.uniform1f(prog.u.uBeam, light ? 0 : 1);
      gl.uniform1f(prog.u.uBeamW, 1 - hs * 0.65);
      gl.uniform1f(prog.u.uTime, t);
    } else {
      gl.uniform1f(prog.u.uRelief, 0);
      gl.uniform1f(prog.u.uBeam, 0);
    }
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
      window.removeEventListener("pointermove", onAim);
      window.removeEventListener("scroll", onScrollDepth);
      window.removeEventListener("resize", onResizeDepth);
      const lose = gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
    },
  };
}
