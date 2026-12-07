/** Short vibration on phones that support it; skipped when the user asked for less motion. */
export function buzz(pattern: number | number[]) {
  if (typeof navigator === "undefined" || !navigator.vibrate) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate(pattern);
}
