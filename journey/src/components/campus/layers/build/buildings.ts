import * as THREE from "three";
import type { Pt, StadiumFile } from "@/lib/types";
import { bbox, centroid, rect } from "../../geo";
import type { BuildingKind, CampusData } from "../../types";
import { ccw, flatGeometry, hash, mergeAll, pointInPoly, safeInset, offsetPoly, signedArea, slabGeometry, wallGeometry } from "./geom";

export type WallKey = "academic" | "arcade" | "residence" | "plain" | "mosque";

export interface BuildingInfo {
  id: string;
  label?: string;
  en?: string;
  top: number;
  at: Pt;
  area: number;
  kind: BuildingKind;
}

export interface BuiltCampus {
  walls: Record<WallKey, THREE.BufferGeometry | null>;
  roofs: THREE.BufferGeometry | null;
  caps: THREE.BufferGeometry | null;
  accentCap: THREE.BufferGeometry | null;
  units: THREE.Matrix4[];
  infos: BuildingInfo[];
}

const FLOOR = 4;
const GROUND = 4.5;

interface Spec {
  id: string;
  label?: string;
  en?: string;
  poly: Pt[];
  height: number;
  kind: BuildingKind;
}

/** Normalise campus buildings plus the stadium gathering buildings (B54, B60) into one list. */
function specs(campus: CampusData, st: StadiumFile): Spec[] {
  const out: Spec[] = [];
  for (const b of campus.buildings ?? []) {
    if (!b.footprint || b.footprint.length < 3) continue;
    out.push({ id: b.id, label: b.label, en: b.en, poly: ccw(b.footprint), height: b.height > 0 ? b.height : 10, kind: b.kind });
  }
  const seen = new Set(out.flatMap((b) => [b.id, b.label ?? ""]));
  for (const b of st.buildings ?? []) {
    if (seen.has(b.id) || seen.has(b.label)) continue;
    out.push({ id: b.id, label: b.label, en: b.label.replace("مبنى", "Building"), poly: rect(b.x, b.y, b.w, b.h), height: 14, kind: "academic" });
  }
  return out;
}

export function buildCampus(campus: CampusData, st: StadiumFile, gatheringId: string): BuiltCampus {
  const walls: Record<WallKey, (THREE.BufferGeometry | null)[]> = { academic: [], arcade: [], residence: [], plain: [], mosque: [] };
  const roofs: (THREE.BufferGeometry | null)[] = [];
  const caps: (THREE.BufferGeometry | null)[] = [];
  const accent: (THREE.BufferGeometry | null)[] = [];
  const units: THREE.Matrix4[] = [];
  const infos: BuildingInfo[] = [];

  for (const b of specs(campus, st)) {
    const poly = b.poly;
    const h = b.height;
    const area = signedArea(poly);
    const bb = bbox(poly);
    const minSide = Math.min(bb.x1 - bb.x0, bb.y1 - bb.y0);
    const mine = b.id === gatheringId;
    const r = hash(b.id);

    /* walls */
    if (b.kind === "academic" || b.kind === "school") {
      const arc = mine || (h >= 9 && r < 0.5);
      if (arc) {
        walls.arcade.push(wallGeometry(poly, 0, Math.min(GROUND, h), 4.5, GROUND));
        walls.academic.push(wallGeometry(poly, GROUND, h, 4, FLOOR));
      } else walls.academic.push(wallGeometry(poly, 0, h, 4, FLOOR));
    } else if (b.kind === "residence") {
      walls.residence.push(wallGeometry(poly, 0, h, 3.6, 3.3));
    } else if (b.kind === "mosque") {
      walls.arcade.push(wallGeometry(poly, 0, Math.min(GROUND, h), 4.5, GROUND));
      walls.mosque.push(wallGeometry(poly, GROUND, h, 4, FLOOR));
    } else {
      walls.plain.push(wallGeometry(poly, 0, h, 4, FLOOR));
    }

    /* roof: cornice + parapet ring, recessed slab inside */
    const outer = offsetPoly(poly, -0.3);
    const inner = minSide > 7 ? safeInset(poly, 0.9) : null;
    const parapet = mine ? 1.6 : b.kind === "residence" ? 0.9 : 1.2;
    const band = mine ? 2.2 : 0.7;
    const cap = slabGeometry(outer, h - band, h + parapet, inner);
    (mine ? accent : caps).push(cap);
    if (inner) roofs.push(flatGeometry(poly, h + 0.02));

    /* mosque dome and minaret */
    if (b.kind === "mosque") {
      const c = centroid(poly);
      const dr = Math.max(3, Math.min(minSide * 0.32, 14));
      const drum = new THREE.CylinderGeometry(dr, dr, dr * 0.35, 20, 1, false);
      drum.translate(c.x, h + dr * 0.175, -c.y);
      const dome = new THREE.SphereGeometry(dr, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.translate(c.x, h + dr * 0.35, -c.y);
      const fin = new THREE.ConeGeometry(0.35, dr * 0.45, 6);
      fin.translate(c.x, h + dr * 1.35 + dr * 0.22, -c.y);
      caps.push(drum, dome, fin);
      const v = poly[0];
      const mx = v.x + (c.x - v.x) * 0.12;
      const my = v.y + (c.y - v.y) * 0.12;
      caps.push(...minaretParts(mx, my, h + 20));
    }

    /* rooftop units on academic / service roofs */
    if (inner && (b.kind === "academic" || b.kind === "service" || b.kind === "school" || b.kind === "sports") && area > 250) {
      const n = Math.min(4, 1 + Math.floor(area / 900));
      const c = centroid(poly);
      for (let k = 0; k < n; k++) {
        const ox = (hash(b.id, k * 2 + 1) - 0.5) * (bb.x1 - bb.x0) * 0.55;
        const oy = (hash(b.id, k * 2 + 2) - 0.5) * (bb.y1 - bb.y0) * 0.55;
        const p = { x: c.x + ox, y: c.y + oy };
        if (!pointInPoly(p, inner)) continue;
        const w = 2.5 + hash(b.id, k + 40) * 3.5;
        const d = 2 + hash(b.id, k + 50) * 2.5;
        const uh = 1.2 + hash(b.id, k + 60) * 1.4;
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(p.x, h + uh / 2, -p.y),
          new THREE.Quaternion(),
          new THREE.Vector3(w, uh, d),
        );
        units.push(m);
      }
    }

    infos.push({ id: b.id, label: b.label, en: b.en, top: h + parapet, at: centroid(poly), area, kind: b.kind });
  }

  return {
    walls: {
      academic: mergeAll(walls.academic, true),
      arcade: mergeAll(walls.arcade, true),
      residence: mergeAll(walls.residence, true),
      plain: mergeAll(walls.plain, false),
      mosque: mergeAll(walls.mosque, false),
    },
    roofs: mergeAll(roofs),
    caps: mergeAll(caps),
    accentCap: mergeAll(accent),
    units,
    infos,
  };
}

/** Octagonal minaret with a balcony and a pointed cap. Base at ground. */
export function minaretParts(x: number, y: number, height: number): THREE.BufferGeometry[] {
  const shaftH = height * 0.74;
  const shaft = new THREE.CylinderGeometry(1.5, 1.8, shaftH, 8);
  shaft.translate(x, shaftH / 2, -y);
  const balcony = new THREE.CylinderGeometry(2.5, 2.1, 0.9, 8);
  balcony.translate(x, shaftH + 0.45, -y);
  const upperH = height * 0.14;
  const upper = new THREE.CylinderGeometry(1.15, 1.3, upperH, 8);
  upper.translate(x, shaftH + 0.9 + upperH / 2, -y);
  const ring = new THREE.CylinderGeometry(1.6, 1.4, 0.5, 8);
  ring.translate(x, shaftH + 0.9 + upperH + 0.25, -y);
  const coneH = height - (shaftH + 1.4 + upperH);
  const cone = new THREE.ConeGeometry(1.45, Math.max(2, coneH), 8);
  cone.translate(x, shaftH + 1.4 + upperH + Math.max(2, coneH) / 2, -y);
  return [shaft, balcony, upper, ring, cone];
}

/** The KFUPM water tower: slender tapered stem, wide flared cup. ~62 m. */
export function waterTower(x: number, y: number): { body: THREE.BufferGeometry; trim: THREE.BufferGeometry } {
  const prof: [number, number][] = [
    [0, 0], [4.4, 0], [4.0, 1.5], [3.1, 8], [2.5, 30], [2.3, 40], [2.6, 43], [4.6, 46.5],
    [8.6, 50], [12.4, 53], [12.8, 54.4], [12.2, 55.6], [9.5, 57], [5, 58.2], [1.4, 58.8], [1.0, 63], [0.2, 64.5], [0, 64.6],
  ];
  const body = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 24);
  body.translate(x, 0, -y);
  const trim = new THREE.CylinderGeometry(12.95, 12.95, 0.9, 24, 1, true);
  trim.translate(x, 54.1, -y);
  // keep the trim as a thin band; its slight outset avoids z-fighting with the lathe
  return { body, trim };
}

/** Free-standing minaret landmark. */
export function minaretLandmark(x: number, y: number): THREE.BufferGeometry[] {
  const base = new THREE.BoxGeometry(5, 3, 5);
  base.translate(x, 1.5, -y);
  return [base, ...minaretParts(x, y, 36)];
}

/** Entrance sign pylon. */
export function signPylon(x: number, y: number): THREE.BufferGeometry[] {
  const p = new THREE.BoxGeometry(2.2, 7, 0.8);
  p.translate(x, 3.5, -y);
  return [p];
}
