"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { CampusCtx } from "../types";
import { hash, lerpHex } from "./build/geom";
import { PALM_H } from "./build/palm";
import { RING_OFFSET, reachEdges } from "./roads/geom";

/**
 * Generated city around the campus, so a drone shot never shows the edge of the model:
 * a ring road, a street grid with centre lines, blocks of buildings with roof slabs,
 * villa compounds, parking lots full of cars and palm-lined streets, out to where the
 * haze takes over. Everything is hashed from the cell index (stable) and drawn with
 * a handful of instanced meshes. Nothing here is real KFUPM data; it is backdrop.
 */

/** Street grid period and carriageway width, metres. */
const CELL = 140;
const ROAD = 14;
/** Filler reaches this far from the campus centre; the haze hides what is beyond. */
const REACH = 1700;
/** Cars and palms only nearer than this (the far ones are sub-pixel anyway). */
const DETAIL = 820;
/** Gap kept clear around campus.bounds. */
const CLEAR = 12;
/** Primary roads leaving campus run on this far, past the filler and into the haze. */
const HORIZON = 4200;

interface Box {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rot: number;
  shade: number;
}

interface Flat {
  x: number;
  z: number;
  w: number;
  d: number;
  rot?: number;
}

function build(b: CampusCtx["campus"]["bounds"], campusRoads: CampusCtx["campus"]["roads"]) {
  const x0 = b.x0 - CLEAR;
  const x1 = b.x1 + CLEAR;
  const y0 = b.y0 - CLEAR;
  const y1 = b.y1 + CLEAR;
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const insideCampus = (ax: number, ay: number, bx: number, by: number) => ax < x1 && bx > x0 && ay < y1 && by > y0;

  const roads: Flat[] = [];
  const marks: Flat[] = [];
  const buildings: Box[] = [];
  const caps: Box[] = [];
  const lots: Flat[] = [];
  const paving: Flat[] = [];
  const cars: (Flat & { c: number })[] = [];
  const palms: { x: number; z: number; s: number; r: number }[] = [];

  /** A straight road from (ax, ay) to (bx, by) in plan coordinates, with a dashed centre line. */
  const road = (ax: number, ay: number, bx: number, by: number, w = ROAD) => {
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 2) return;
    const rot = Math.atan2(by - ay, bx - ax);
    roads.push({ x: (ax + bx) / 2, z: -(ay + by) / 2, w: len, d: w, rot });
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    for (let s = 4; s < len - 4; s += 12) marks.push({ x: ax + ux * (s + 3), z: -(ay + uy * (s + 3)), w: 6, d: 0.3, rot });
    // palms in the verge, near the campus only
    if (Math.hypot((ax + bx) / 2 - cx, (ay + by) / 2 - cy) < DETAIL) {
      const nx = -uy;
      const ny = ux;
      for (let s = 10; s < len - 10; s += 24) {
        for (const side of [-1, 1]) {
          const k = hash(Math.round(ax + s * ux), Math.round(ay + s * uy) * 7 + side);
          if (k < 0.45) continue;
          const off = (w / 2 + 3) * side;
          palms.push({ x: ax + ux * s + nx * off, z: -(ay + uy * s + ny * off), s: 0.8 + k * 0.4, r: k * 6.28 });
        }
      }
    }
  };

  // ring road hugging the campus, a little wider, so campus roads that end at the edge meet something
  const R = RING_OFFSET - CLEAR;
  road(x0 - R, y0 - R, x1 + R, y0 - R, 18);
  road(x0 - R, y1 + R, x1 + R, y1 + R, 18);
  road(x0 - R, y0 - R, x0 - R, y1 + R, 18);
  road(x1 + R, y0 - R, x1 + R, y1 + R, 18);

  // street grid, interrupted by the campus
  const g0 = Math.floor((cx - REACH) / CELL);
  const g1 = Math.ceil((cx + REACH) / CELL);
  const h0 = Math.floor((cy - REACH) / CELL);
  const h1 = Math.ceil((cy + REACH) / CELL);
  const ringPad = R + 9 + ROAD / 2;
  for (let i = g0; i <= g1; i++) {
    const x = i * CELL;
    const lo = cy - REACH;
    const hi = cy + REACH;
    if (x > x0 - ringPad && x < x1 + ringPad) {
      road(x, lo, x, y0 - ringPad);
      road(x, y1 + ringPad, x, hi);
    } else road(x, lo, x, hi);
  }
  for (let j = h0; j <= h1; j++) {
    const y = j * CELL;
    const lo = cx - REACH;
    const hi = cx + REACH;
    if (y > y0 - ringPad && y < y1 + ringPad) {
      road(lo, y, x0 - ringPad, y);
      road(x1 + ringPad, y, hi, y);
    } else road(lo, y, hi, y);
  }

  // main campus roads carry on out of town to the horizon as wide arterials (secondary ones stop at the ring)
  const corridors: { x0: number; x1: number; y0: number; y1: number }[] = [];
  for (const e of reachEdges(campusRoads ?? [], b).exits) {
    if (e.kind !== "primary" && e.kind !== "highway") continue;
    const w = Math.max(ROAD, e.width + 6);
    const s0 = R + 9; // start past the ring carriageway
    const ax = e.p.x + e.dir.x * s0;
    const ay = e.p.y + e.dir.y * s0;
    const bx = e.p.x + e.dir.x * HORIZON;
    const by = e.p.y + e.dir.y * HORIZON;
    road(ax, ay, bx, by, w);
    const pad = w / 2 + 6;
    corridors.push({ x0: Math.min(ax, bx) - pad, x1: Math.max(ax, bx) + pad, y0: Math.min(ay, by) - pad, y1: Math.max(ay, by) + pad });
  }

  // blocks
  const inset = ROAD / 2 + 5;
  for (let i = g0; i < g1; i++) {
    for (let j = h0; j < h1; j++) {
      let bx0 = i * CELL + inset;
      let bx1 = (i + 1) * CELL - inset;
      let by0 = j * CELL + inset;
      let by1 = (j + 1) * CELL - inset;
      let mx = (bx0 + bx1) / 2;
      let my = (by0 + by1) / 2;
      const far = Math.hypot(mx - cx, my - cy);
      if (far > REACH) continue;
      // keep clear of the campus and its ring road; trim blocks that straddle it
      const pad = ringPad + 6;
      if (insideCampus(bx0 - pad, by0 - pad, bx1 + pad, by1 + pad)) {
        if (bx1 > x0 - pad && bx0 < x0 - pad) bx1 = x0 - pad;
        else if (bx0 < x1 + pad && bx1 > x1 + pad) bx0 = x1 + pad;
        else if (by1 > y0 - pad && by0 < y0 - pad) by1 = y0 - pad;
        else if (by0 < y1 + pad && by1 > y1 + pad) by0 = y1 + pad;
        else continue;
        if (bx1 - bx0 < 30 || by1 - by0 < 30) continue;
      }
      // keep the arterials clear: keep the larger side of a block they cut through
      let cut = false;
      for (const c of corridors) {
        if (!(bx0 < c.x1 && bx1 > c.x0 && by0 < c.y1 && by1 > c.y0)) continue;
        if (c.x1 - c.x0 < c.y1 - c.y0) {
          if (c.x0 - bx0 >= bx1 - c.x1) bx1 = c.x0;
          else bx0 = c.x1;
        } else if (c.y0 - by0 >= by1 - c.y1) by1 = c.y0;
        else by0 = c.y1;
        if (bx1 - bx0 < 30 || by1 - by0 < 30) cut = true;
      }
      if (cut) continue;
      mx = (bx0 + bx1) / 2;
      my = (by0 + by1) / 2;
      const W = bx1 - bx0;
      const D = by1 - by0;
      const kind = hash(i * 131 + j, 1);
      const near = far < DETAIL;
      if (kind < 0.5) {
        // mid-rise block: 2x2 or 1x2 plots on a paved base
        paving.push({ x: mx, z: -my, w: W, d: D });
        const nx = hash(i, j * 3) < 0.5 ? 2 : 1;
        const ny = 2;
        for (let a = 0; a < nx; a++) {
          for (let c = 0; c < ny; c++) {
            const k = hash(i * 977 + j * 13 + a * 5 + c, 2);
            if (k < 0.08) continue;
            const pw = W / nx;
            const pd = D / ny;
            const w = pw * (0.62 + hash(k, 3) * 0.26);
            const d = pd * (0.6 + hash(k, 4) * 0.28);
            const h = 6 + Math.pow(hash(k, 5), 1.6) * (far < 900 ? 22 : 16);
            const x = bx0 + pw * (a + 0.5);
            const y = by0 + pd * (c + 0.5);
            const shade = hash(k, 6);
            buildings.push({ x, z: -y, w, d, h, rot: 0, shade });
            caps.push({ x, z: -y, w: w - 1.4, d: d - 1.4, h, rot: 0, shade });
          }
        }
      } else if (kind < 0.68) {
        // villa compound: a walled grid of small two-storey houses
        paving.push({ x: mx, z: -my, w: W, d: D });
        const n = 4;
        for (let a = 0; a < n; a++) {
          for (let c = 0; c < n; c++) {
            const k = hash(i * 31 + a, j * 17 + c);
            if (k < 0.12) continue;
            const x = bx0 + (W / n) * (a + 0.5);
            const y = by0 + (D / n) * (c + 0.5);
            const w = (W / n) * 0.62;
            const d = (D / n) * 0.55;
            const h = 6 + k * 3;
            buildings.push({ x, z: -y, w, d, h, rot: 0, shade: 0.7 + k * 0.3 });
            caps.push({ x, z: -y, w: w - 1, d: d - 1, h, rot: 0, shade: 0.7 + k * 0.3 });
          }
        }
      } else if (kind < 0.86) {
        // surface car park, rows along x
        lots.push({ x: mx, z: -my, w: W, d: D });
        if (near) {
          const rows = Math.floor(D / 16);
          const cols = Math.floor(W / 2.8);
          for (let r = 0; r < rows; r++) {
            for (let q = 0; q < cols; q++) {
              for (const side of [-1, 1]) {
                const k = hash(i * 7919 + j * 31 + r * 101 + q, side + 9);
                if (k < 0.32) continue;
                const x = bx0 + 1.4 + q * 2.8;
                const y = by0 + 8 + r * 16 + side * 2.6;
                cars.push({ x, z: -y, w: 1.8, d: 4.4, rot: (k - 0.5) * 0.08, c: Math.floor(hash(k, 1) * 8) });
              }
            }
          }
          for (let q = 0; q < 4; q++) palms.push({ x: bx0 + 6 + q * (W - 12) / 3, z: -(by1 - 2), s: 0.9, r: q });
        }
      } else {
        // open sand plot with a few palms and a low warehouse
        const k = hash(i, j * 5 + 7);
        const w = W * 0.5;
        const d = D * 0.35;
        buildings.push({ x: mx, z: -my, w, d, h: 7 + k * 4, rot: 0, shade: 0.35 });
        caps.push({ x: mx, z: -my, w: w - 1, d: d - 1, h: 7 + k * 4, rot: 0, shade: 0.35 });
        if (near) for (let q = 0; q < 6; q++) palms.push({ x: bx0 + hash(q, i) * W, z: -(by0 + hash(q, j) * D), s: 0.8 + hash(q, 3) * 0.4, r: q });
      }
    }
  }
  return { roads, marks, buildings, caps, lots, paving, cars, palms };
}

const UP = new THREE.Vector3(0, 1, 0);
/** Atmosphere skips casting for these: thousands of tiny far props in the shadow pass cost more than they show. */
const NO_SHADOW = { droneNoCast: true };

export default function Surroundings({ ctx }: { ctx: CampusCtx }) {
  const { campus, palette: p } = ctx;
  const b = campus.bounds;
  const data = useMemo(() => build(b, campus.roads), [b, campus.roads]);

  const geo = useMemo(() => {
    const flat = new THREE.PlaneGeometry(1, 1);
    flat.rotateX(-Math.PI / 2);
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    const car = new THREE.BoxGeometry(1, 1, 1);
    car.translate(0, 0.5, 0);
    // backdrop palms are seen from far away: a 4-sided trunk and a flattened 20-face crown
    // (about 30 triangles instead of 220) keep thousands of them cheap
    const trunk = new THREE.CylinderGeometry(0.2, 0.32, PALM_H, 4, 1, true);
    trunk.translate(0, PALM_H / 2, 0);
    const crown = new THREE.IcosahedronGeometry(2.7, 0);
    crown.scale(1, 0.38, 1);
    crown.translate(0.3, PALM_H - 0.2, 0);
    return { flat, box, car, trunk, crown };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const mats = useMemo(() => {
    const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, ...extra });
    return {
      // flat layers are 5 cm+ apart and pushed back with polygon offset, so they never z-fight
      road: std(p.asphalt, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      mark: std(p.laneMark, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      lot: std(p.lot, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      paving: std(lerpHex(p.paving, p.sand, 0.35), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      building: std("#ffffff"),
      cap: std("#ffffff"),
      car: std("#ffffff", { roughness: 0.5 }),
      trunk: std(p.palmTrunk, { flatShading: true }),
      leaf: std(p.palmLeaf, { flatShading: true, side: THREE.DoubleSide }),
    };
  }, [p]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const refs = {
    road: useRef<THREE.InstancedMesh>(null),
    mark: useRef<THREE.InstancedMesh>(null),
    lot: useRef<THREE.InstancedMesh>(null),
    paving: useRef<THREE.InstancedMesh>(null),
    building: useRef<THREE.InstancedMesh>(null),
    cap: useRef<THREE.InstancedMesh>(null),
    car: useRef<THREE.InstancedMesh>(null),
    trunk: useRef<THREE.InstancedMesh>(null),
    crown: useRef<THREE.InstancedMesh>(null),
  };

  useLayoutEffect(() => {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    const done = (m: THREE.InstancedMesh | null) => {
      if (!m) return;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    };
    const flats = (m: THREE.InstancedMesh | null, list: Flat[], y: number) => {
      if (!m) return;
      list.forEach((f, i) => {
        q.setFromAxisAngle(UP, f.rot ?? 0);
        m.setMatrixAt(i, m4.compose(v.set(f.x, y, f.z), q, s.set(f.w, 1, f.d)));
      });
      done(m);
    };
    flats(refs.paving.current, data.paving, 0.02);
    flats(refs.lot.current, data.lots, 0.03);
    flats(refs.road.current, data.roads, 0.08);
    flats(refs.mark.current, data.marks, 0.14);

    const walls = [p.building, lerpHex(p.building, p.buildingDim, 0.6), lerpHex(p.building, p.buildingRoof, 0.5), lerpHex(p.building, "#b9a98d", 0.5)];
    const bm = refs.building.current;
    if (bm) {
      data.buildings.forEach((bb, i) => {
        q.setFromAxisAngle(UP, bb.rot);
        bm.setMatrixAt(i, m4.compose(v.set(bb.x, 0, bb.z), q, s.set(bb.w, bb.h, bb.d)));
        bm.setColorAt(i, col.set(walls[Math.floor(bb.shade * walls.length) % walls.length]));
      });
      done(bm);
    }
    const cm = refs.cap.current;
    if (cm) {
      data.caps.forEach((c, i) => {
        q.setFromAxisAngle(UP, c.rot);
        cm.setMatrixAt(i, m4.compose(v.set(c.x, c.h, c.z), q, s.set(Math.max(1, c.w), 0.5, Math.max(1, c.d))));
        cm.setColorAt(i, col.set(p.buildingRoof).multiplyScalar(0.94 + c.shade * 0.08));
      });
      done(cm);
    }
    const carM = refs.car.current;
    if (carM) {
      data.cars.forEach((c, i) => {
        q.setFromAxisAngle(UP, c.rot ?? 0);
        carM.setMatrixAt(i, m4.compose(v.set(c.x, 0.1, c.z), q, s.set(c.w, 1.4, c.d)));
        carM.setColorAt(i, col.set(p.car[c.c % p.car.length]));
      });
      done(carM);
    }
    const tm = refs.trunk.current;
    const crm = refs.crown.current;
    data.palms.forEach((pl, i) => {
      q.setFromAxisAngle(UP, pl.r);
      m4.compose(v.set(pl.x, 0, pl.z), q, s.set(pl.s, pl.s, pl.s));
      tm?.setMatrixAt(i, m4);
      crm?.setMatrixAt(i, m4);
    });
    done(tm);
    done(crm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, p]);

  const n = data;
  return (
    <group>
      {n.paving.length > 0 && <instancedMesh key={`pv${n.paving.length}`} ref={refs.paving} args={[geo.flat, mats.paving, n.paving.length]} />}
      {n.lots.length > 0 && <instancedMesh key={`lt${n.lots.length}`} ref={refs.lot} args={[geo.flat, mats.lot, n.lots.length]} />}
      {n.roads.length > 0 && <instancedMesh key={`rd${n.roads.length}`} ref={refs.road} args={[geo.flat, mats.road, n.roads.length]} />}
      {n.marks.length > 0 && <instancedMesh key={`mk${n.marks.length}`} ref={refs.mark} args={[geo.flat, mats.mark, n.marks.length]} />}
      {n.buildings.length > 0 && <instancedMesh key={`bd${n.buildings.length}`} ref={refs.building} args={[geo.box, mats.building, n.buildings.length]} />}
      {n.caps.length > 0 && <instancedMesh key={`cp${n.caps.length}`} ref={refs.cap} args={[geo.box, mats.cap, n.caps.length]} />}
      {n.cars.length > 0 && <instancedMesh key={`cr${n.cars.length}`} ref={refs.car} args={[geo.car, mats.car, n.cars.length]} userData={NO_SHADOW} />}
      {n.palms.length > 0 && (
        <>
          <instancedMesh key={`tk${n.palms.length}`} ref={refs.trunk} args={[geo.trunk, mats.trunk, n.palms.length]} userData={NO_SHADOW} />
          <instancedMesh key={`cn${n.palms.length}`} ref={refs.crown} args={[geo.crown, mats.leaf, n.palms.length]} userData={NO_SHADOW} />
        </>
      )}
    </group>
  );
}
