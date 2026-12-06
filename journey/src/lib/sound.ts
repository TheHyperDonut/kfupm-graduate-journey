// Tiny synthesized sound effects (no audio files to download).

let ctx: AudioContext | null = null;
let muted = false;

export const setMuted = (m: boolean) => {
  muted = m;
};
export const isMuted = () => muted;

function ac(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, gain = 0.12, type: OscillatorType = "sine") {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  tap: () => tone(660, 0, 0.08, 0.05, "triangle"),
  swipe: () => tone(420, 0, 0.12, 0.04, "sine"),
  check: () => {
    tone(784, 0, 0.18, 0.08);
    tone(1175, 0.07, 0.22, 0.07);
  },
  complete: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, 0.09, "triangle")),
  /** Gentle bell-like arpeggio for the finale (respects mute like every sound). */
  finale: () => {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.16, 0.9, 0.05, "sine"));
    [262, 392].forEach((f) => tone(f, 1.1, 1.8, 0.04, "sine"));
  },
  grand: () => {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.6, 0.08, "triangle"));
    [523, 659, 784].forEach((f) => tone(f, 0.75, 1.2, 0.06, "sine"));
  },
};
