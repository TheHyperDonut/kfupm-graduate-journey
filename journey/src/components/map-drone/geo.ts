import * as THREE from "three";
import type { Pt } from "@/lib/types";

/** Plan (x east, y north) → three.js (x, up, z = -y). */
export const v3 = (p: Pt, h = 0) => new THREE.Vector3(p.x, h, -p.y);

/** A THREE.Shape in the XY plane from a plan polygon. Mesh it with rotation-x = -PI/2 so y→north. */
export function shapeOf(poly: Pt[]): THREE.Shape {
  const s = new THREE.Shape();
  poly.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)));
  s.closePath();
  return s;
}

export function centroid(poly: Pt[]): Pt {
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p.x;
    y += p.y;
  }
  return { x: x / Math.max(1, poly.length), y: y / Math.max(1, poly.length) };
}

export function bbox(poly: Pt[]) {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** Axis-aligned rectangle polygon (CCW) from a centre and size, as in stadium.json parking. */
export const rect = (x: number, y: number, w: number, h: number): Pt[] => [
  { x: x - w / 2, y: y - h / 2 },
  { x: x + w / 2, y: y - h / 2 },
  { x: x + w / 2, y: y + h / 2 },
  { x: x - w / 2, y: y + h / 2 },
];

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
