"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Pt } from "@/lib/types";
import type { CampusCtx } from "../types";
import { bbox } from "../geo";
import { hash, lerpHex } from "./build/geom";

/** Metres between candidate scrub points (jittered). */
const STEP = 11;

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

/**
 * Dry desert scrub and gravel tufts on the open sand inside the campus, so the
 * gaps between buildings read as real desert from the air instead of a blank plane.
 * Points that fall on a building, lot, plaza, lawn, the stadium or a road are skipped.
 */
export default function Scrub({ ctx }: { ctx: CampusCtx }) {
  const { campus, palette: p } = ctx;
  const st = ctx.data.stadium;

  const mats = useMemo(() => {
    return new THREE.MeshStandardMaterial({ color: lerpHex(p.palmLeaf, p.sand, 0.45), roughness: 1, flatShading: true });
  }, [p]);
  useEffect(() => () => mats.dispose(), [mats]);
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.9, 0);
    g.scale(1, 0.45, 1);
    g.translate(0, 0.25, 0);
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);

  const list = useMemo(() => {
    // bounding boxes (grown a little) are enough: scrub only needs to stay off built things
    const blocks: { bb: ReturnType<typeof bbox> }[] = [];
    const add = (poly: Pt[], grow = 0) => {
      if (poly.length < 3) return;
      const bb = bbox(poly);
      blocks.push({ bb: { x0: bb.x0 - grow, x1: bb.x1 + grow, y0: bb.y0 - grow, y1: bb.y1 + grow } });
    };
    campus.buildings.forEach((b) => add(b.footprint, 4));
    campus.lots.forEach((l) => add(l.polygon, 3));
    (campus.plazas ?? []).forEach((q) => add(q, 1));
    (campus.lawns ?? []).forEach((q) => add(q, 1));
    (st.buildings ?? []).forEach((b) => add([{ x: b.x - b.w / 2, y: b.y - b.h / 2 }, { x: b.x + b.w / 2, y: b.y - b.h / 2 }, { x: b.x + b.w / 2, y: b.y + b.h / 2 }, { x: b.x - b.w / 2, y: b.y + b.h / 2 }], 4));
    const bowlR = st.track.inner_radius + st.track.width + st.stands.depth + 25;
    const bowlA = st.track.straight / 2;
    const segs: { a: Pt; b: Pt; w: number }[] = [];
    for (const r of campus.roads) for (let i = 1; i < r.path.length; i++) segs.push({ a: r.path[i - 1], b: r.path[i], w: r.width / 2 + 4 });
    for (const r of campus.busRoutes) for (let i = 1; i < r.path.length; i++) segs.push({ a: r.path[i - 1], b: r.path[i], w: 9 });

    const out: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const b = campus.bounds;
    for (let x = b.x0; x < b.x1; x += STEP) {
      for (let y = b.y0; y < b.y1; y += STEP) {
        const k = hash(Math.round(x), Math.round(y));
        if (k < 0.45) continue;
        const pt = { x: x + (hash(k, 1) - 0.5) * STEP, y: y + (hash(k, 2) - 0.5) * STEP };
        // stadium bowl and apron
        const ex = Math.max(0, Math.abs(pt.x) - bowlA);
        if (Math.hypot(ex, pt.y) < bowlR) continue;
        if (blocks.some((bl) => pt.x > bl.bb.x0 && pt.x < bl.bb.x1 && pt.y > bl.bb.y0 && pt.y < bl.bb.y1)) continue;
        if (segs.some((sg) => segDist(pt, sg.a, sg.b) < sg.w)) continue;
        const s = 0.6 + hash(k, 3) * 1.1;
        q.setFromAxisAngle(up, hash(k, 4) * 6.28);
        out.push(new THREE.Matrix4().compose(new THREE.Vector3(pt.x, 0, -pt.y), q.clone(), new THREE.Vector3(s, s * (0.7 + hash(k, 5) * 0.6), s)));
      }
    }
    return out;
  }, [campus, st]);

  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    list.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [list]);

  if (!list.length) return null;
  return <instancedMesh key={list.length} ref={ref} args={[geo, mats, list.length]} userData={{ droneNoCast: true }} />;
}
