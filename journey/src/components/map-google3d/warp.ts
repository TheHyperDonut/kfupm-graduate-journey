/**
 * Puts the organisers' plan (campus.json / stadium.json: metres, x east, y north,
 * pitch centre at 0,0, "not to scale") onto the real ground under Google's 3D tiles.
 *
 * Measured from OpenStreetMap (2026-12-08):
 *  - pitch centre (way 700436059): 26.30764 N, 50.15172 E
 *  - pitch long axis runs 33.4 deg north of east; the plan draws it along +x
 *  - stadium (relation 9732351, building 36) is ~1.15x the plan's size
 *  - Building 54 (way 550001511) and the west car park (way 700959245) put the
 *    wider campus at ~1.35x the plan, turned ~27.5 deg
 * So the warp rotates and scales by distance from the pitch: stadium-true near the
 * centre, campus-true from ~260 m out, blended smoothly in between.
 *
 * Output frame: three.js metres, x east, y up, z south (same as campus/geo.ts `v3`).
 */
import type { Pt } from "@/lib/types";

export const PIVOT = { lat: 26.30764, lon: 50.15172 };

const NEAR = { r: 110, scale: 1.15, rot: 33.4 };
const FAR = { r: 260, scale: 1.35, rot: 27.5 };
const D2R = Math.PI / 180;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Plan point → real east/north metres from the pivot. */
export function warp(p: Pt): { e: number; n: number } {
  const r = Math.hypot(p.x, p.y);
  const t = smooth(NEAR.r, FAR.r, r);
  const s = NEAR.scale + (FAR.scale - NEAR.scale) * t;
  const a = (NEAR.rot + (FAR.rot - NEAR.rot) * t) * D2R;
  const c = Math.cos(a);
  const si = Math.sin(a);
  return { e: s * (p.x * c - p.y * si), n: s * (p.x * si + p.y * c) };
}

/** Plan point → [x, z] in the scene (x east, z south). */
export function xz(p: Pt): [number, number] {
  const { e, n } = warp(p);
  return [e, -n];
}

/** Resample a polyline so draped lines follow the ground every `step` metres. */
export function densify(pts: [number, number][], step = 8): [number, number][] {
  if (pts.length < 2) return pts;
  const out: [number, number][] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
  }
  return out;
}
