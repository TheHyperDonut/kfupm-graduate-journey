import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Pt } from "@/lib/types";
import { shapeOf } from "../../geo";

/** Deterministic 0..1 hash of a string or number (stable across renders). */
export function hash(s: string | number, salt = 0): number {
  const str = `${s}|${salt}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function signedArea(poly: Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

/** Counter-clockwise copy with any repeated closing point removed. */
export function ccw(poly: Pt[]): Pt[] {
  let p = poly;
  if (p.length > 2) {
    const a = p[0];
    const b = p[p.length - 1];
    if (Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6) p = p.slice(0, -1);
  }
  return signedArea(p) < 0 ? [...p].reverse() : p;
}

/** Offset a CCW polygon: d > 0 moves inward, d < 0 outward. Mitre clamped. */
export function offsetPoly(poly: Pt[], d: number): Pt[] {
  const n = poly.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = poly[(i - 1 + n) % n];
    const p1 = poly[i];
    const p2 = poly[(i + 1) % n];
    const e1x = p1.x - p0.x;
    const e1y = p1.y - p0.y;
    const e2x = p2.x - p1.x;
    const e2y = p2.y - p1.y;
    const l1 = Math.hypot(e1x, e1y) || 1;
    const l2 = Math.hypot(e2x, e2y) || 1;
    // inward normals of a CCW polygon: (-dy, dx)
    const n1x = -e1y / l1;
    const n1y = e1x / l1;
    const n2x = -e2y / l2;
    const n2y = e2x / l2;
    const dot = n1x * n2x + n1y * n2y;
    let k = 1 / Math.max(0.25, 1 + dot);
    k = Math.min(k, 3);
    out.push({ x: p1.x + (n1x + n2x) * d * k, y: p1.y + (n1y + n2y) * d * k });
  }
  return out;
}

/** Inset that is still a sane polygon, or null. */
export function safeInset(poly: Pt[], d: number): Pt[] | null {
  const a0 = signedArea(poly);
  const ins = offsetPoly(poly, d);
  const a1 = signedArea(ins);
  return a1 > a0 * 0.25 && a1 > 4 ? ins : null;
}

export function pointInPoly(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/**
 * Vertical walls of a CCW footprint between z0 and z1, outward normals.
 * UV: u counts whole bays per edge (so windows never get cut), v counts floors from z0.
 */
export function wallGeometry(poly: Pt[], z0: number, z1: number, bay: number, floor: number): THREE.BufferGeometry | null {
  if (z1 - z0 < 0.05) return null;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const v0 = 0;
  const v1 = (z1 - z0) / floor;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) continue;
    const nx = dy / len;
    const nz = dx / len; // three z of outward plan normal (dy, -dx) is +dx
    const u1 = Math.max(1, Math.round(len / bay));
    const A0 = [a.x, z0, -a.y];
    const B0 = [b.x, z0, -b.y];
    const B1 = [b.x, z1, -b.y];
    const A1 = [a.x, z1, -a.y];
    const tri = [A0, B0, B1, A0, B1, A1];
    const tuv = [0, v0, u1, v0, u1, v1, 0, v0, u1, v1, 0, v1];
    for (const v of tri) pos.push(v[0], v[1], v[2]);
    for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
    uv.push(...tuv);
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Flat polygon at height y, facing up. */
export function flatGeometry(poly: Pt[], y: number): THREE.BufferGeometry {
  const g = new THREE.ShapeGeometry(shapeOf(poly));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

/** Solid slab (optionally a ring with a hole) from y0 to y1. */
export function slabGeometry(outer: Pt[], y0: number, y1: number, hole?: Pt[] | null): THREE.BufferGeometry {
  const s = shapeOf(outer);
  if (hole) s.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(p.x, p.y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** Merge mixed geometries: non-indexed, only position + normal (+ uv when asked). Disposes the inputs. */
export function mergeAll(geos: (THREE.BufferGeometry | null | undefined)[], keepUV = false): THREE.BufferGeometry | null {
  const list: THREE.BufferGeometry[] = [];
  for (const g0 of geos) {
    if (!g0) continue;
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (g !== g0) g0.dispose();
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) {
      if (name === "position" || name === "normal" || (keepUV && name === "uv")) continue;
      g.deleteAttribute(name);
    }
    if (keepUV && !g.getAttribute("uv")) {
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    }
    g.clearGroups();
    list.push(g);
  }
  if (!list.length) return null;
  const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
  if (list.length > 1) list.forEach((g) => g.dispose());
  merged?.computeBoundingSphere();
  return merged ?? null;
}

export const lerpHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
