"use client";

/**
 * Interface sounds, synthesised with WebAudio (no audio files). Off by default; they only play
 * when the visitor has turned the monitor on. Nothing loops except the tone, which stops itself.
 */
import { monitorOn } from "./theme";

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined" || !monitorOn()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq: number, dur: number, gain: number, type: OscillatorType = "sine") {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** A soft tick on cue changes. */
export const tick = () => blip(2400, 0.03, 0.035, "triangle");
/** A low click on the take. */
export const take = () => blip(140, 0.09, 0.12, "sine");
/** The slate's clapper: a short crack of filtered noise over a low knock. */
export function clap() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const len = Math.round(a.sampleRate * 0.07);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource();
  src.buffer = buf;
  const bp = a.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1900;
  bp.Q.value = 0.8;
  const g = a.createGain();
  g.gain.setValueAtTime(0.16, t);
  src.connect(bp).connect(g).connect(a.destination);
  src.start(t);
  blip(170, 0.07, 0.1, "sine");
}

/** Reference tone for bars and tone: 1 kHz, gently, for a second. */
export const tone = () => blip(1000, 1.0, 0.05, "sine");
