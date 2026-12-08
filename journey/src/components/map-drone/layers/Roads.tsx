"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Pt } from "@/lib/types";
import { CAMPUS_DAY } from "../palette";
import type { CampusCtx, CampusRoad, RoadKind } from "../types";
import { Flat, distToPath, inPoly, lift, reachEdges, ribbon, walk } from "./roads/geom";

/**
 * Roads: asphalt ribbons with mitred joins and round ends, a pale kerb strip,
 * dashed centre lines, sidewalks on primary roads and paved footways. All
 * roads are merged into one mesh per material (5 draw calls) plus two
 * instanced meshes for the street lights.
 *
 * Heights (m): footway 0.025, sidewalk 0.03, kerb 0.04, asphalt 0.05, marks 0.08.
 */

const STYLE: Record<RoadKind, { kerb: number; side: number; dash: boolean; lights: boolean }> = {
  highway: { kerb: 1.0, side: 0, dash: true, lights: true },
  primary: { kerb: 0.6, side: 2.6, dash: true, lights: true },
  secondary: { kerb: 0.5, side: 0, dash: true, lights: true },
  service: { kerb: 0.35, side: 0, dash: false, lights: false },
  footway: { kerb: 0, side: 0, dash: false, lights: false },
};

const H = { footway: 0.025, side: 0.03, kerb: 0.04, asphalt: 0.05, mark: 0.08 };
const DASH = 3;
const GAP = 4;
const LIGHT_STEP = 35;
const POLE_H = 8;

/** The stadium bowl: nothing of ours belongs inside it. */
const inBowl = (p: Pt) => Math.abs(p.x) < 114 && Math.abs(p.y) < 72;

type Light = { p: Pt; ang: number };

interface Built {
  footway: THREE.BufferGeometry | null;
  side: THREE.BufferGeometry | null;
  kerb: THREE.BufferGeometry | null;
  asphalt: THREE.BufferGeometry | null;
  mark: THREE.BufferGeometry | null;
  lights: Light[];
}

function build(roads: CampusRoad[], lots: Pt[][]): Built {
  const footway = new Flat();
  const side = new Flat();
  const kerb = new Flat();
  const asphalt = new Flat();
  const mark = new Flat();
  const lights: Light[] = [];
  const driven = roads.filter((r) => r.kind !== "footway" && r.path.length > 1);

  /** True when p sits on another driven road's carriageway (a junction). */
  const onOther = (p: Pt, self: CampusRoad, pad: number) => driven.some((o) => o !== self && distToPath(p, o.path) < o.width / 2 + pad);

  for (const r of roads) {
    if (!r.path || r.path.length < 2) continue;
    const s = STYLE[r.kind] ?? STYLE.service;
    const hw = Math.max(0.5, (r.width || 6) / 2);
    if (r.kind === "footway") {
      ribbon(footway, r.path, Math.max(1, hw), H.footway);
      continue;
    }
    if (s.side > 0) ribbon(side, r.path, hw + s.kerb + s.side, H.side);
    ribbon(kerb, r.path, hw + s.kerb, H.kerb);
    ribbon(asphalt, r.path, hw, H.asphalt);

    if (s.dash && hw * 2 >= 6) {
      const dashHw = r.kind === "highway" ? 0.12 : 0.09;
      walk(r.path, DASH + GAP, GAP / 2, (p, dir) => {
        const q = { x: p.x + dir.x * DASH, y: p.y + dir.y * DASH };
        const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
        if (onOther(mid, r, 1)) return; // keep junctions clean
        mark.bar(p, q, dashHw, H.mark);
      });
    }

    if (s.lights) {
      const off = hw + s.kerb + (s.side > 0 ? s.side * 0.35 : 1.0);
      walk(r.path, LIGHT_STEP, LIGHT_STEP / 2, (p, _dir, n) => {
        // right-hand verge; the arm reaches back over the carriageway (+n)
        const at = { x: p.x - n.x * off, y: p.y - n.y * off };
        if (inBowl(at) || onOther(at, r, 1.5)) return;
        if (lots.some((poly) => inPoly(at, poly))) return;
        if (lights.some((l) => Math.hypot(l.p.x - at.x, l.p.y - at.y) < 14)) return;
        lights.push({ p: at, ang: Math.atan2(n.y, n.x) });
      });
    }
  }
  const geo = (f: Flat) => (f.empty ? null : f.geometry());
  return { footway: geo(footway), side: geo(side), kerb: geo(kerb), asphalt: geo(asphalt), mark: geo(mark), lights };
}

function poleGeometry() {
  const pole = new THREE.CylinderGeometry(0.1, 0.14, POLE_H, 6);
  pole.translate(0, POLE_H / 2, 0);
  const arm = new THREE.BoxGeometry(2.4, 0.12, 0.12);
  arm.translate(1.15, POLE_H - 0.1, 0);
  const g = mergeGeometries([pole, arm])!;
  pole.dispose();
  arm.dispose();
  return g;
}

function headGeometry() {
  const g = new THREE.BoxGeometry(1.0, 0.2, 0.45);
  g.translate(2.3, POLE_H - 0.22, 0);
  return g;
}

function StreetLights({ lights, ctx }: { lights: Light[]; ctx: CampusCtx }) {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const pole = useMemo(poleGeometry, []);
  const head = useMemo(headGeometry, []);
  useEffect(
    () => () => {
      pole.dispose();
      head.dispose();
    },
    [pole, head],
  );
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    const at = new THREE.Vector3();
    lights.forEach((l, i) => {
      q.setFromAxisAngle(up, l.ang);
      m.compose(at.set(l.p.x, 0, -l.p.y), q, one);
      poleRef.current?.setMatrixAt(i, m);
      headRef.current?.setMatrixAt(i, m);
    });
    for (const r of [poleRef.current, headRef.current]) {
      if (!r) continue;
      r.instanceMatrix.needsUpdate = true;
      r.computeBoundingSphere();
    }
  }, [lights, ctx.night]);

  if (!lights.length) return null;
  const p = ctx.palette;
  return (
    <group>
      <instancedMesh key={`p${lights.length}`} ref={poleRef} args={[pole, undefined, lights.length]}>
        <meshStandardMaterial color={ctx.night ? p.asphaltEdge : p.dimSeat} roughness={0.7} />
      </instancedMesh>
      <instancedMesh key={`h${lights.length}-${ctx.night}`} ref={headRef} args={[head, undefined, lights.length]}>
        {ctx.night ? (
          <meshBasicMaterial color={CAMPUS_DAY.buildingRoof} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={p.laneMark} roughness={0.6} />
        )}
      </instancedMesh>
    </group>
  );
}

function Surface({ geo, color, k }: { geo: THREE.BufferGeometry | null; color: string; k: number }) {
  if (!geo) return null;
  return (
    <mesh geometry={geo} renderOrder={k}>
      <meshStandardMaterial color={color} roughness={1} {...lift(k)} />
    </mesh>
  );
}

export default function Roads({ ctx }: { ctx: CampusCtx }) {
  const { roads, lots, bounds } = ctx.campus;
  // roads that end near the data edge run on to the backdrop ring road (see Surroundings)
  const built = useMemo(() => build(reachEdges(roads ?? [], bounds).roads, (lots ?? []).map((l) => l.polygon)), [roads, lots, bounds]);
  useEffect(
    () => () => {
      for (const g of [built.footway, built.side, built.kerb, built.asphalt, built.mark]) g?.dispose();
    },
    [built],
  );
  const p = ctx.palette;
  return (
    <group name="roads">
      <Surface geo={built.footway} color={p.paving} k={0.5} />
      <Surface geo={built.side} color={p.paving} k={1} />
      <Surface geo={built.kerb} color={p.asphaltEdge} k={2} />
      <Surface geo={built.asphalt} color={p.asphalt} k={3} />
      <Surface geo={built.mark} color={p.laneMark} k={5} />
      <StreetLights lights={built.lights} ctx={ctx} />
    </group>
  );
}
