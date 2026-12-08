/**
 * The app's sound: a Saudi palette instead of generic UI chimes.
 *  - melodies are plucked, oud-like notes (Karplus-Strong string) in maqam Hijaz on D
 *  - rhythm is a darbuka: "doum" (deep, centre) and "tak" (dry, rim)
 * Everything is synthesised in the browser; no audio files. Mute lives in the header.
 */
let ctx: AudioContext | null = null;
let muted = false;
let bus: GainNode | null = null;

export const setMuted = (m: boolean) => {
  muted = m;
};

function ac(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      // a little room: short feedback delay, kept quiet
      bus = ctx.createGain();
      bus.gain.value = 0.9;
      const delay = ctx.createDelay();
      delay.delayTime.value = 0.11;
      const fb = ctx.createGain();
      fb.gain.value = 0.22;
      const wet = ctx.createGain();
      wet.gain.value = 0.18;
      bus.connect(ctx.destination);
      bus.connect(delay);
      delay.connect(fb).connect(delay);
      delay.connect(wet).connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/* maqam Hijaz on D: D Eb F# G A Bb C D (the augmented second Eb–F# is the sound of it) */
const D = 146.83;
const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12];
/** scale degree (0 = D, can go past 7 into the next octave) → Hz */
const deg = (d: number, oct = 0) => {
  const o = Math.floor(d / 7);
  const i = ((d % 7) + 7) % 7;
  return D * Math.pow(2, (HIJAZ[i] + 12 * (o + oct)) / 12);
};

const strings = new Map<number, AudioBuffer>();
/** Karplus-Strong plucked string, cached per pitch. Warm and short, like an oud with a risha. */
function string(c: AudioContext, f: number): AudioBuffer {
  const key = Math.round(f * 10);
  const hit = strings.get(key);
  if (hit) return hit;
  const sr = c.sampleRate;
  const len = Math.floor(sr * 1.4);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const period = Math.max(2, Math.round(sr / f));
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let p = 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const cur = ring[p];
    const next = ring[(p + 1) % period];
    const v = 0.4985 * (cur + next); // damping: low notes ring longer, highs die fast
    ring[p] = v;
    out[i] = prev = prev * 0.25 + cur * 0.75; // soften the attack
    p = (p + 1) % period;
  }
  strings.set(key, buf);
  return buf;
}

function pluck(f: number, at = 0, gain = 0.32) {
  const c = ac();
  if (!c || !bus) return;
  const src = c.createBufferSource();
  src.buffer = string(c, f);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = Math.min(5200, f * 9);
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(lp).connect(g).connect(bus);
  src.start(c.currentTime + at);
}

let noise: AudioBuffer | null = null;
/** darbuka: "doum" is a pitched thump that falls, "tak" a dry high slap */
function drum(kind: "doum" | "tak", at = 0, gain = 0.5) {
  const c = ac();
  if (!c || !bus) return;
  const t = c.currentTime + at;
  if (kind === "doum") {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.18);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.35);
    return;
  }
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.12), c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = c.createBufferSource();
  n.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 3200;
  bp.Q.value = 1.6;
  const g = c.createGain();
  g.gain.setValueAtTime(gain * 0.55, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  n.connect(bp).connect(g).connect(bus);
  n.start(t);
  // the skin's ring under the slap
  const o = c.createOscillator();
  const og = c.createGain();
  o.frequency.value = 410;
  og.gain.setValueAtTime(gain * 0.12, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(og).connect(bus);
  o.start(t);
  o.stop(t + 0.08);
}

/** a phrase of scale degrees, `step` seconds apart */
const phrase = (ds: number[], step: number, gain = 0.3, oct = 0) => ds.forEach((d, i) => pluck(deg(d, oct), i * step, gain));

export const sfx = {
  /** a soft tak under the finger */
  tap: () => drum("tak", 0, 0.28),
  swipe: () => drum("tak", 0, 0.18),
  /** the Hijaz turn: Eb up to F# (the step you only hear in this maqam) */
  check: () => phrase([8, 9, 11], 0.07, 0.28),
  /** a station done: doum, then a rising Hijaz run that lands on the tonic */
  complete: () => {
    drum("doum", 0, 0.45);
    phrase([7, 8, 9, 11, 14], 0.075, 0.27);
  },
  /** finale: maqsoum rhythm (doum tak-tak doum tak) under a full Hijaz phrase */
  finale: () => {
    ([["doum", 0], ["tak", 0.25], ["tak", 0.375], ["doum", 0.5], ["tak", 0.75]] as const).forEach(([k, at]) => drum(k, at, 0.4));
    phrase([7, 8, 9, 10, 11, 10, 9, 8, 9, 7], 0.13, 0.26);
    pluck(deg(0), 1.35, 0.32);
    pluck(deg(4), 1.35, 0.2);
  },
  /** marching cadence: doum on the strong beat, tak on the weak */
  beat: (n: number) => drum(n % 2 ? "tak" : "doum", 0, 0.32),
  fanfare: () => {
    drum("doum", 0, 0.45);
    drum("doum", 0.18, 0.35);
    phrase([4, 7, 9, 11], 0.1, 0.3);
  },
  /** you reached your seat: two plucks, fifth to tonic */
  arrive: () => {
    pluck(deg(11), 0, 0.28);
    pluck(deg(14), 0.12, 0.3);
  },
  grand: () => {
    ([["doum", 0], ["tak", 0.2], ["doum", 0.4], ["tak", 0.6], ["tak", 0.7]] as const).forEach(([k, at]) => drum(k, at, 0.42));
    phrase([7, 8, 9, 11, 12, 14], 0.1, 0.28);
    pluck(deg(7), 0.75, 0.3);
    pluck(deg(11), 0.75, 0.22);
  },
};
