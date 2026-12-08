import * as THREE from "three";
import { mergeAll } from "./geom";

/** Base palm: 9 m trunk leaning toward +x, crown at its top. Instances scale and rotate it. */
export const PALM_H = 9;
const LEAN = 0.7;

export function palmTrunk(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.2, 0.33, PALM_H, 6, 5, true);
  g.translate(0, PALM_H / 2, 0);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / PALM_H;
    pos.setX(i, pos.getX(i) + LEAN * t * t);
  }
  g.computeVertexNormals();
  return mergeAll([g])!;
}

/** Seven drooping, V-folded fronds plus a small heart, merged into one geometry. */
export function palmCrown(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const N = 7;
  const SEG = 5;
  for (let k = 0; k < N; k++) {
    const len = 3.3 + ((k * 37) % 5) * 0.15;
    const lift = k % 2 ? 0.9 : 0.6;
    const pos: number[] = [];
    const ring = (i: number) => {
      const t = i / SEG;
      const r = len * t;
      const y = lift * t * 1.6 - 2.1 * t * t;
      const w = 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 0.04;
      return { c: [r, y + 0.1, 0], l: [r, y - 0.08, w], rr: [r, y - 0.08, -w] };
    };
    for (let i = 0; i < SEG; i++) {
      const a = ring(i);
      const b = ring(i + 1);
      pos.push(...a.l, ...a.c, ...b.c, ...a.l, ...b.c, ...b.l);
      pos.push(...a.c, ...a.rr, ...b.rr, ...a.c, ...b.rr, ...b.c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    g.rotateY((k / N) * Math.PI * 2 + (k % 3) * 0.12);
    parts.push(g);
  }
  const heart = new THREE.IcosahedronGeometry(0.45, 0);
  parts.push(heart);
  const crown = mergeAll(parts)!;
  crown.translate(LEAN, PALM_H - 0.1, 0);
  return crown;
}
