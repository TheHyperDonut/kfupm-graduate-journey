import type { Pt } from "@/lib/types";

/** A sample on a polyline: plan position and heading (radians, CCW from east). */
export interface Sample {
  x: number;
  y: number;
  a: number;
}

export const newSample = (): Sample => ({ x: 0, y: 0, a: 0 });

/**
 * A polyline with precomputed cumulative lengths. `at()` writes into a
 * caller-owned sample, so per-frame use allocates nothing.
 */
export class Track {
  readonly pts: Pt[];
  readonly cum: Float64Array;
  readonly len: number;

  constructor(pts: Pt[], fallbackAngle = 0) {
    this.pts = pts.length ? pts : [{ x: 0, y: 0 }];
    this.cum = new Float64Array(this.pts.length);
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1];
      const b = this.pts[i];
      this.cum[i] = this.cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y);
    }
    this.len = this.cum[this.pts.length - 1];
    this.fallback = fallbackAngle;
  }

  private readonly fallback: number;

  /** Point at distance `d` metres along the line (clamped). */
  at(d: number, out: Sample): Sample {
    const n = this.pts.length;
    if (n < 2 || this.len <= 0) {
      out.x = this.pts[0].x;
      out.y = this.pts[0].y;
      out.a = this.fallback;
      return out;
    }
    const dd = Math.min(this.len, Math.max(0, d));
    let lo = 1;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] < dd) lo = mid + 1;
      else hi = mid;
    }
    // skip zero-length segments so the heading stays meaningful
    let i = lo;
    while (i < n - 1 && this.cum[i] - this.cum[i - 1] < 1e-6) i++;
    const a = this.pts[i - 1];
    const b = this.pts[i];
    const seg = this.cum[i] - this.cum[i - 1];
    const t = seg > 0 ? Math.min(1, Math.max(0, (dd - this.cum[i - 1]) / seg)) : 0;
    out.x = a.x + (b.x - a.x) * t;
    out.y = a.y + (b.y - a.y) * t;
    out.a = seg > 0 ? Math.atan2(b.y - a.y, b.x - a.x) : this.fallback;
    return out;
  }

  /** Point at fraction `f` (0..1) of the length. */
  atFrac(f: number, out: Sample): Sample {
    return this.at(f * this.len, out);
  }
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Shortest signed angle from a to b. */
export function angleDelta(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Smallest distance from p to the polyline. */
export function distToPolyline(px: number, py: number, pts: Pt[]) {
  if (!pts.length) return Infinity;
  if (pts.length === 1) return Math.hypot(px - pts[0].x, py - pts[0].y);
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / l2)) : 0;
    const d = Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
    if (d < best) best = d;
  }
  return best;
}
