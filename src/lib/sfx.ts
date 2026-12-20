// Tiny synthesized sound effects (no audio files). Off until the user interacts.
let ctx: AudioContext | null = null;
let muted = false;
try { muted = typeof localStorage !== "undefined" && localStorage.getItem("careeros_muted") === "1"; } catch { /* ignore */ }

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, at: number, dur: number, vol = 0.08, type: OscillatorType = "sine") {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, c.currentTime + at);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + at); o.stop(c.currentTime + at + dur + 0.05);
}

export type Sfx = "hover" | "click" | "clear" | "realm" | "level" | "emote";

export function playSfx(kind: Sfx) {
  if (muted) return;
  switch (kind) {
    case "hover": tone(880, 0, 0.06, 0.025); break;
    case "click": tone(520, 0, 0.09, 0.06, "triangle"); tone(780, 0.05, 0.1, 0.05, "triangle"); break;
    case "emote": tone(660, 0, 0.1, 0.06, "triangle"); tone(990, 0.08, 0.14, 0.05, "triangle"); break;
    case "clear": [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.25, 0.07, "triangle")); break;
    case "realm": [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.45, 0.07, "triangle")); break;
    case "level": [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.5, 0.07, "sawtooth")); break;
  }
}

export function isMuted() { return muted; }
export function setMuted(v: boolean) {
  muted = v;
  try { localStorage.setItem("careeros_muted", v ? "1" : "0"); } catch { /* ignore */ }
  window.dispatchEvent(new Event("careeros-sfx"));
}
