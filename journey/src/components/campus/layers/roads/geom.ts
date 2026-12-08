import * as THREE from "three";
import type { Pt } from "@/lib/types";

/**
 * Flat ground geometry helpers for roads and lots. Everything is built in plan
 * coordinates (x east, y north) and written straight into three.js space
 * (x, h, -y), so no per-mesh rotation is needed. Triangles are always emitted
 * facing up, whatever the input winding.
 */
export class Flat {
  private pos: number[] = [];

  get empty() {
    return this.pos.length === 0;
  }

  tri(a: Pt, b: Pt, c: Pt, h: number) {
    const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (Math.abs(cross) < 1e-9) return;
    const [p, q] = cross > 0 ? [b, c] : [c, b];
    this.pos.push(a.x, h, -a.y, p.x, h, -p.y, q.x, h, -q.y);
  }

  quad(a: Pt, b: Pt, c: Pt, d: Pt, h: number) {
    this.tri(a, b, c, h);
    this.tri(a, c, d, h);
  }

  /** A straight bar of half-width hw from a to b. */
  bar(a: Pt, b: Pt, hw: number, h: number) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy);
    if (L < 1e-6) return;
    const nx = (-dy / L) * hw;
    const ny = (dx / L) * hw;
    this.quad({ x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny }, { x: b.x + nx, y: b.y + ny }, { x: a.x + nx, y: a.y + ny }, h);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const n = this.pos.length / 3;
    const normals = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) normals[i * 3 + 1] = 1;
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** Drops repeated consecutive points (and a repeated closing point). */
export function clean(path: Pt[], closed = false): Pt[] {
  const out: Pt[] = [];
  for (const p of path) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 0.05) out.push(p);
  }
  if (closed && out.length > 2) {
    const a = out[0];
    const z = out[out.length - 1];
    if (Math.hypot(a.x - z.x, a.y - z.y) < 0.05) out.pop();
  }
  return out;
}

const MITRE_LIMIT = 2.5;

/**
 * A ribbon of half-width hw along a poly-line with mitred joins (clamped on
 * hairpins) and optional round end caps. `closed` joins the last point to the first.
 */
export function ribbon(f: Flat, raw: Pt[], hw: number, h: number, opts: { closed?: boolean; caps?: boolean } = {}) {
  const closed = !!opts.closed;
  const path = clean(raw, closed);
  const n = path.length;
  if (n < 2 || hw <= 0) return;
  const segN = (i: number): Pt => {
    const a = path[i];
    const b = path[(i + 1) % n];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / L, y: (b.x - a.x) / L };
  };
  const segs = closed ? n : n - 1;
  const normals = Array.from({ length: segs }, (_, i) => segN(i));
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? normals[(i - 1 + segs) % segs] : normals[Math.max(0, i - 1)];
    const next = closed ? normals[i % segs] : normals[Math.min(segs - 1, i)];
    let mx = prev.x + next.x;
    let my = prev.y + next.y;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-6) {
      mx = next.x;
      my = next.y;
    } else {
      mx /= ml;
      my /= ml;
    }
    const dot = mx * next.x + my * next.y;
    const k = Math.min(MITRE_LIMIT, 1 / Math.max(1e-3, dot)) * hw;
    const p = path[i];
    left.push({ x: p.x + mx * k, y: p.y + my * k });
    right.push({ x: p.x - mx * k, y: p.y - my * k });
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n;
    f.quad(right[i], right[j], left[j], left[i], h);
  }
  if (!closed && opts.caps !== false) {
    cap(f, path[0], normals[0], hw, h, true);
    cap(f, path[n - 1], normals[segs - 1], hw, h, false);
  }
}

/** Half-disc fan closing a ribbon end. */
function cap(f: Flat, c: Pt, n: Pt, hw: number, h: number, start: boolean) {
  const steps = 6;
  const a0 = Math.atan2(n.y, n.x) + (start ? 0 : Math.PI);
  let prev: Pt = { x: c.x + Math.cos(a0) * hw, y: c.y + Math.sin(a0) * hw };
  for (let s = 1; s <= steps; s++) {
    const a = a0 + (Math.PI * s) / steps;
    const p = { x: c.x + Math.cos(a) * hw, y: c.y + Math.sin(a) * hw };
    f.tri(c, prev, p, h);
    prev = p;
  }
}

/** Walks a poly-line and calls back with evenly spaced samples (point, unit direction, left normal). */
export function walk(path: Pt[], step: number, start: number, cb: (p: Pt, dir: Pt, n: Pt, s: number) => void) {
  const pts = clean(path);
  let s = 0;
  let next = start;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const dir = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
    const n = { x: -dir.y, y: dir.x };
    while (next <= s + L) {
      const t = next - s;
      cb({ x: a.x + dir.x * t, y: a.y + dir.y * t }, dir, n, next);
      next += step;
    }
    s += L;
  }
  return s;
}

export function pathLength(path: Pt[]) {
  let s = 0;
  for (let i = 0; i + 1 < path.length; i++) s += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
  return s;
}

export function distToPath(p: Pt, path: Pt[]): number {
  let best = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2));
    best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t));
  }
  if (path.length === 1) best = Math.hypot(p.x - path[0].x, p.y - path[0].y);
  return best;
}

export function inPoly(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Deterministic 0..1 hash of a string and an index. */
export function hash01(seed: string, i: number): number {
  let h = 2166136261 ^ i;
  for (let k = 0; k < seed.length; k++) h = Math.imul(h ^ seed.charCodeAt(k), 16777619);
  h = Math.imul(h ^ (i * 374761393), 668265263);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Shared flat-surface material props: lift toward the camera to beat z-fighting at a distance. */
export const lift = (k: number) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 4 });
