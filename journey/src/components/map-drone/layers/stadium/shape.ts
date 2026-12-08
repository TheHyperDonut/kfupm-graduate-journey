import * as THREE from "three";
import type { Pt, StadiumFile } from "@/lib/types";

/**
 * Plan geometry of the stadium bowl. The bowl is a "stadium" shape (two
 * straights joined by semicircles centred at (±a, 0)), so every ring around it
 * is the same shape at a larger radius.
 */
export interface Bowl {
  /** Half the straight. */
  a: number;
  /** Track outer edge. */
  track: number;
  /** Stands inner and outer radius. */
  r0: number;
  r1: number;
  tiers: number;
  step: number;
  /** Outer facade wall centre line. */
  wall: number;
  /** Paved apron outer edge. */
  apron: number;
  openWest: boolean;
}

export function bowlOf(st: StadiumFile): Bowl {
  const a = st.track.straight / 2;
  const track = st.track.inner_radius + st.track.width;
  const r0 = track + 1.5; // same as Stadium3D's Stands
  const r1 = r0 + st.stands.depth;
  return {
    a,
    track,
    r0,
    r1,
    tiers: st.stands.tiers,
    step: st.stands.depth / st.stands.tiers,
    wall: r1 + 0.6,
    apron: r1 + 15,
    openWest: st.stands.open_side === "west",
  };
}

/** Height of the top of tier `i` (matches Stadium3D's Stands extrusion). */
export const tierTop = (i: number) => 1.2 + i * 1.6;

export interface OutlinePt {
  x: number;
  y: number;
  /** Outward normal. */
  nx: number;
  ny: number;
  /** three.js rotation-y that lays a box's local x along the outline. */
  ry: number;
}

const withRot = (x: number, y: number, nx: number, ny: number): OutlinePt => ({ x, y, nx, ny, ry: Math.atan2(nx, -ny) });

/** Evenly spaced points (counter-clockwise from the south-west corner) on the ring of radius R. */
export function sampleOutline(a: number, R: number, step: number, phase = 0.5): OutlinePt[] {
  const arc = Math.PI * R;
  const L = 4 * a + 2 * arc;
  const n = Math.max(8, Math.round(L / step));
  const out: OutlinePt[] = [];
  for (let i = 0; i < n; i++) {
    const s = ((i + phase) * L) / n;
    if (s < 2 * a) out.push(withRot(-a + s, -R, 0, -1));
    else if (s < 2 * a + arc) {
      const f = -Math.PI / 2 + (s - 2 * a) / R;
      out.push(withRot(a + Math.cos(f) * R, Math.sin(f) * R, Math.cos(f), Math.sin(f)));
    } else if (s < 4 * a + arc) out.push(withRot(a - (s - 2 * a - arc), R, 0, 1));
    else {
      const f = Math.PI / 2 + (s - 4 * a - arc) / R;
      out.push(withRot(-a + Math.cos(f) * R, Math.sin(f) * R, Math.cos(f), Math.sin(f)));
    }
  }
  return out;
}

/** Spacing actually used by sampleOutline for a requested step. */
export function outlineStep(a: number, R: number, step: number) {
  const L = 4 * a + 2 * Math.PI * R;
  return L / Math.max(8, Math.round(L / step));
}

/** Closest direction from the bowl to a plan point: base point on the centre line plus the outward normal. */
export function radial(a: number, p: Pt) {
  if (Math.abs(p.x) <= a) {
    const ny = p.y >= 0 ? 1 : -1;
    return { cx: p.x, cy: 0, nx: 0, ny };
  }
  const cx = Math.sign(p.x) * a;
  const dx = p.x - cx;
  const l = Math.hypot(dx, p.y) || 1;
  return { cx, cy: 0, nx: dx / l, ny: p.y / l };
}

/** Point at radius R on the ray toward `p`. */
export function onRing(a: number, p: Pt, R: number): OutlinePt {
  const r = radial(a, p);
  return withRot(r.cx + r.nx * R, r.cy + r.ny * R, r.nx, r.ny);
}

/** The west curve behind the stage is left open (no facade, no fins), like the real stadium. */
export const inOpenWest = (b: Bowl, o: { x: number; nx: number }) => b.openWest && o.x < -b.a - 0.01 && o.nx < -0.62;

function stadiumShape(a: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-a, r);
  s.absarc(-a, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return s;
}

/** Flat ring between two radii, in the XY plane (mesh it with rotation-x = -PI/2). */
export function ringGeometry(a: number, r0: number, r1: number) {
  const s = stadiumShape(a, r1);
  const hole = new THREE.Path();
  hole.setFromPoints(stadiumShape(a, r0).getPoints(48));
  s.holes.push(hole);
  return new THREE.ShapeGeometry(s, 48);
}
