"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Pt } from "@/lib/types";
import { bbox, rect } from "../geo";
import type { CampusCtx } from "../types";
import { ccw, hash, lerpHex, offsetPoly, pointInPoly, signedArea } from "./build/geom";
import { palmCrown, palmTrunk } from "./build/palm";
import { loadCampusMask } from "./RealCampus";

type Mask = (x: number, y: number) => boolean;

/** Palm rows both sides of the primary/secondary roads, like the boulevards on the real campus. */
function roadPalms(roads: CampusCtx["campus"]["roads"]): Pt[] {
  const out: Pt[] = [];
  for (const r of roads ?? []) {
    if (r.kind !== "primary" && r.kind !== "secondary") continue;
    const off = r.width / 2 + 3.5;
    for (let k = 1; k < r.path.length; k++) {
      const a = r.path[k - 1];
      const b = r.path[k];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 12) continue;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      // skip the ends so rows stop short of junctions
      for (let d = 8; d <= len - 8; d += 10) {
        const x = a.x + ((b.x - a.x) * d) / len;
        const y = a.y + ((b.y - a.y) * d) / len;
        out.push({ x: x + nx * off, y: y + ny * off }, { x: x - nx * off, y: y - ny * off });
      }
    }
  }
  return out;
}

/** Drops points that sit on a building, road, car park, the stadium, or another palm. */
function thin(pts: Pt[], blocked: Mask, gap: number): Pt[] {
  const seen = new Set<string>();
  const out: Pt[] = [];
  for (const pt of pts) {
    if (blocked(pt.x, pt.y)) continue;
    const i = Math.round(pt.x / gap);
    const j = Math.round(pt.y / gap);
    let near = false;
    for (let di = -1; di <= 1 && !near; di++) for (let dj = -1; dj <= 1 && !near; dj++) if (seen.has(`${i + di},${j + dj}`)) near = out.some((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < gap);
    if (near) continue;
    seen.add(`${i},${j}`);
    out.push(pt);
  }
  return out;
}

const UP = new THREE.Vector3(0, 1, 0);

/** When campus.json has no palms yet, line the gathering buildings' fronts so the arrival never looks bare. */
function fallbackPalms(buildings: CampusCtx["data"]["stadium"]["buildings"]): Pt[] {
  const out: Pt[] = [];
  for (const b of buildings ?? []) {
    const poly = rect(b.x, b.y, b.w, b.h);
    const y = poly[2].y + 5;
    for (let x = poly[0].x + 3; x <= poly[1].x - 3; x += 8) out.push({ x, y });
  }
  return out;
}

/**
 * Palms (two instanced meshes: trunks and crowns), hedges along lawn edges and
 * low shrubs. Every variation is hashed from the index so it never flickers.
 */
export default function Vegetation({ ctx }: { ctx: CampusCtx }) {
  const { campus, palette: p } = ctx;

  const geo = useMemo(
    () => ({ trunk: palmTrunk(), crown: palmCrown(), hedge: hedgeBox(), shrub: shrubGeo() }),
    [],
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const mats = useMemo(
    () => ({
      trunk: new THREE.MeshStandardMaterial({ color: p.palmTrunk, roughness: 1, flatShading: true }),
      leaf: new THREE.MeshStandardMaterial({ color: p.palmLeaf, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }),
      hedge: new THREE.MeshStandardMaterial({ color: lerpHex(p.palmLeaf, p.lawn, 0.25), roughness: 1, flatShading: true }),
      shrub: new THREE.MeshStandardMaterial({ color: lerpHex(p.palmLeaf, p.lawn, 0.55), roughness: 1, flatShading: true }),
    }),
    [p],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const st = ctx.data.stadium;
  /* nothing is placed until the real-campus footprint is known, so no palm ever flashes inside a building */
  const [mask, setMask] = useState<Mask | null>(null);
  useEffect(() => {
    let live = true;
    loadCampusMask(campus).then(
      (m) => live && setMask(() => m),
      () => live && setMask(() => () => false),
    );
    return () => {
      live = false;
    };
  }, [campus]);
  const palms = useMemo(() => {
    if (!mask) return [];
    const base = campus.palms?.length ? campus.palms : fallbackPalms(st.buildings);
    const pts = thin([...base, ...roadPalms(campus.roads)], mask, 4.5);
    const q = new THREE.Quaternion();
    const tilt = new THREE.Quaternion();
    return pts.map((pt, i) => {
      const s = 0.8 + hash(i, 1) * 0.45;
      q.setFromAxisAngle(UP, hash(i, 2) * Math.PI * 2);
      tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (hash(i, 3) - 0.5) * 0.08);
      return new THREE.Matrix4().compose(new THREE.Vector3(pt.x, 0, -pt.y), q.clone().multiply(tilt), new THREE.Vector3(s, s * (0.92 + hash(i, 4) * 0.16), s));
    });
  }, [campus.palms, campus.roads, st, mask]);

  /* hedges: one stretched box per lawn edge, set in from the edge; shrubs at corners and scattered inside */
  const green = useMemo(() => {
    const hedges: THREE.Matrix4[] = [];
    const shrubs: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    if (!mask) return { hedges, shrubs };
    const onLawn = (x: number, y: number) => !mask(x, y);
    (campus.lawns ?? []).forEach((raw, li) => {
      if (raw.length < 3) return;
      const poly = ccw(raw);
      const area = signedArea(poly);
      if (area < 60) return;
      const ins = offsetPoly(poly, 0.9);
      for (let i = 0; i < ins.length; i++) {
        const a = ins[i];
        const b = ins[(i + 1) % ins.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 5) continue;
        // no hedge where the edge runs into a road, car park or building
        if (![0.1, 0.3, 0.5, 0.7, 0.9].every((t) => onLawn(a.x + dx * t, a.y + dy * t))) continue;
        q.setFromAxisAngle(UP, Math.atan2(dy, dx));
        hedges.push(new THREE.Matrix4().compose(new THREE.Vector3((a.x + b.x) / 2, 0.03, -(a.y + b.y) / 2), q.clone(), new THREE.Vector3(len - 2.2, 0.85, 0.9)));
        const s = 0.9 + hash(li * 31 + i, 5) * 0.5;
        shrubs.push(new THREE.Matrix4().compose(new THREE.Vector3(a.x, 0.03, -a.y), q.clone(), new THREE.Vector3(s, s, s)));
      }
      const bb = bbox(poly);
      const core = offsetPoly(poly, 3);
      const n = Math.min(14, Math.floor(area / 350));
      for (let k = 0; k < n * 2 && k < 40; k++) {
        const pt = { x: bb.x0 + hash(li, 100 + k) * (bb.x1 - bb.x0), y: bb.y0 + hash(li, 200 + k) * (bb.y1 - bb.y0) };
        if (!pointInPoly(pt, core) || !onLawn(pt.x, pt.y)) continue;
        const s = 0.7 + hash(li, 300 + k) * 0.7;
        q.setFromAxisAngle(UP, hash(li, 400 + k) * 6.28);
        shrubs.push(new THREE.Matrix4().compose(new THREE.Vector3(pt.x, 0.03, -pt.y), q.clone(), new THREE.Vector3(s, s * 0.8, s)));
      }
    });
    return { hedges, shrubs };
  }, [campus.lawns, mask]);

  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const hedges = useRef<THREE.InstancedMesh>(null);
  const shrubs = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const fill = (m: THREE.InstancedMesh | null, list: THREE.Matrix4[]) => {
      if (!m) return;
      list.forEach((mx, i) => m.setMatrixAt(i, mx));
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    };
    fill(trunks.current, palms);
    fill(crowns.current, palms);
    fill(hedges.current, green.hedges);
    fill(shrubs.current, green.shrubs);
  }, [palms, green]);

  return (
    <group>
      {palms.length > 0 && (
        <>
          <instancedMesh key={`t${palms.length}`} ref={trunks} args={[geo.trunk, mats.trunk, palms.length]} />
          <instancedMesh key={`c${palms.length}`} ref={crowns} args={[geo.crown, mats.leaf, palms.length]} />
        </>
      )}
      {green.hedges.length > 0 && <instancedMesh key={`h${green.hedges.length}`} ref={hedges} args={[geo.hedge, mats.hedge, green.hedges.length]} />}
      {green.shrubs.length > 0 && <instancedMesh key={`s${green.shrubs.length}`} ref={shrubs} args={[geo.shrub, mats.shrub, green.shrubs.length]} />}
    </group>
  );
}

function hedgeBox() {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  return g;
}

function shrubGeo() {
  const g = new THREE.IcosahedronGeometry(0.75, 0);
  g.scale(1, 0.7, 1);
  g.translate(0, 0.45, 0);
  return g;
}
