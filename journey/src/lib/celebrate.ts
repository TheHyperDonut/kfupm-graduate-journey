import confetti from "canvas-confetti";
import { sfx } from "./sound";

// Brand palette only: green, gold, petrol, forest, light gray.
const COLORS = ["#008540", "#DAC961", "#003E51", "#00573F", "#D9DAE4"];

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Small burst for finishing a station. */
export function celebrateStep(origin?: { x: number; y: number }) {
  sfx.complete();
  if (reduced()) return;
  confetti({ particleCount: 40, spread: 60, startVelocity: 30, origin: origin ?? { x: 0.5, y: 0.8 }, colors: COLORS, scalar: 0.8, shapes: ["square"], disableForReducedMotion: true });
}

/** The big one: welcome, ceremony day, final station. One restrained burst from both sides. */
export function celebrateGrand() {
  sfx.grand();
  if (reduced()) return;
  const base = { spread: 55, startVelocity: 48, colors: COLORS, shapes: ["square"] as confetti.Shape[], scalar: 0.9, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 70, angle: 60, origin: { x: 0, y: 0.8 } });
  confetti({ ...base, particleCount: 70, angle: 120, origin: { x: 1, y: 0.8 } });
}
