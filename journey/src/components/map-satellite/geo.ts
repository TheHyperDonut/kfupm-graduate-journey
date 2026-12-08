import type { Pt, Rect } from "@/lib/types";
import places from "./places.json";

export type LngLat = [number, number];

/**
 * stadium.json and campus.json draw in metres around the centre of the pitch (x east, y north),
 * squared to the pitch. The real pitch of building 36 sits 33.9 degrees off east, so the
 * stadium frame is turned, scaled to the real bowl and pinned on its centre.
 */
const { center, rotation, scale } = places.stadium;
const COS = Math.cos((rotation * Math.PI) / 180);
const SIN = Math.sin((rotation * Math.PI) / 180);
const M_LAT = 110_900;
const M_LNG = 111_320 * Math.cos((center[1] * Math.PI) / 180);

export function fromStadium(p: Pt): LngLat {
  const e = (p.x * COS - p.y * SIN) * scale;
  const n = (p.x * SIN + p.y * COS) * scale;
  return [center[0] + e / M_LNG, center[1] + n / M_LAT];
}

export const stadiumLine = (pts: Pt[]): LngLat[] => pts.map(fromStadium);

export const stadiumRect = (r: Rect): LngLat[] =>
  [
    { x: r.x0, y: r.y0 },
    { x: r.x1, y: r.y0 },
    { x: r.x1, y: r.y1 },
    { x: r.x0, y: r.y1 },
  ].map(fromStadium);

/** Metres between two points, flat-earth (fine across one campus). */
export function metres(a: LngLat, b: LngLat): number {
  return Math.hypot((a[0] - b[0]) * M_LNG, (a[1] - b[1]) * M_LAT);
}

/** Compass bearing a → b in degrees (0 = north, clockwise), for pointing the drone along a route. */
export function bearing(a: LngLat, b: LngLat): number {
  return (Math.atan2((b[0] - a[0]) * M_LNG, (b[1] - a[1]) * M_LAT) * 180) / Math.PI;
}

export function centroid(pts: LngLat[]): LngLat {
  const n = Math.max(1, pts.length);
  return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
}

export function lineLength(pts: LngLat[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += metres(pts[i - 1], pts[i]);
  return d;
}

/** Point `d` metres along a polyline. */
export function along(pts: LngLat[], d: number): LngLat {
  if (pts.length < 2) return pts[0] ?? center as LngLat;
  for (let i = 1; i < pts.length; i++) {
    const seg = metres(pts[i - 1], pts[i]);
    if (d <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, Math.max(0, d / seg)) : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    d -= seg;
  }
  return pts[pts.length - 1];
}

export const STADIUM_CENTER = center as LngLat;
