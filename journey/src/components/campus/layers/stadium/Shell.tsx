"use client";

import { useEffect, useMemo } from "react";
import type { StadiumFile } from "@/lib/types";
import BoxInstances, { type Box } from "./BoxInstances";
import { inOpenWest, onRing, outlineStep, ringGeometry, sampleOutline, tierTop, type Bowl, type OutlinePt } from "./shape";

/** Facade, roof and concourse colours; everything else comes from the campus palette. */
export interface ShellColors {
  wall: string;
  fin: string;
  band: string;
  portal: string;
  roof: string;
  beam: string;
  vom: string;
  rail: string;
  hedge: string;
  truss: string;
}

export const shellColors = (night: boolean): ShellColors =>
  night
    ? {
        wall: "#2c393f",
        fin: "#3a494f",
        band: "#e6d9b0",
        portal: "#0b1317",
        roof: "#34434a",
        beam: "#27343a",
        vom: "#10181b",
        rail: "#3a484e",
        hedge: "#22432a",
        truss: "#1f2629",
      }
    : {
        wall: "#e2ddd1",
        fin: "#f4f2ec",
        band: "#7c898d",
        portal: "#2b3438",
        roof: "#eef0ec",
        beam: "#c8ccc6",
        vom: "#3a4448",
        rail: "#d6d8d2",
        hedge: "#4f8a4a",
        truss: "#373938",
      };

const WALL_H = 12;
const box = (o: { x: number; y: number }, y: number, sx: number, sy: number, sz: number, ry: number): Box => ({ x: o.x, y, z: -o.y, sx, sy, sz, ry });
const near = (o: OutlinePt, ps: OutlinePt[], d: number) => ps.some((p) => Math.hypot(p.x - o.x, p.y - o.y) < d);

/** Paved apron and concourse from the track edge out past the gates. */
export function Apron({ b, paving, edge }: { b: Bowl; paving: string; edge: string }) {
  const geos = useMemo(() => ({ apron: ringGeometry(b.a, b.track, b.apron), kerb: ringGeometry(b.a, b.apron - 0.7, b.apron) }), [b]);
  useEffect(
    () => () => {
      geos.apron.dispose();
      geos.kerb.dispose();
    },
    [geos],
  );
  return (
    <group>
      <mesh geometry={geos.apron} rotation-x={-Math.PI / 2} position-y={0.045}>
        <meshStandardMaterial color={paving} roughness={1} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh geometry={geos.kerb} rotation-x={-Math.PI / 2} position-y={0.06}>
        <meshStandardMaterial color={edge} roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  );
}

/**
 * The outer building: a back wall ring with vertical fins, a coping band and a
 * window band, open on the west behind the stage; portals and vomitory slots
 * where the gates are; a cantilevered canopy over the north (main) stand.
 */
export function Facade({ st, b, c, night }: { st: StadiumFile; b: Bowl; c: ShellColors; night: boolean }) {
  const parts = useMemo(() => {
    const gates = st.gates.map((g) => onRing(b.a, g, b.wall));
    const wall: Box[] = [];
    const coping: Box[] = [];
    const fins: Box[] = [];
    const band: Box[] = [];
    const portals: Box[] = [];
    const vom: Box[] = [];
    const rails: Box[] = [];

    // wall ring, segment by segment, with a pier where it stops at the open west
    const step = outlineStep(b.a, b.wall, 3);
    const ring = sampleOutline(b.a, b.wall, 3);
    ring.forEach((o, i) => {
      const open = inOpenWest(b, o);
      const next = ring[(i + 1) % ring.length];
      const prev = ring[(i - 1 + ring.length) % ring.length];
      if (open) return;
      wall.push(box(o, WALL_H / 2, step + 0.08, WALL_H, 0.8, o.ry));
      coping.push(box(o, WALL_H - 0.35, step + 0.08, 0.7, 1.5, o.ry));
      if (inOpenWest(b, next) || inOpenWest(b, prev)) coping.push(box(o, (WALL_H + 2) / 2, 2.2, WALL_H + 2, 2.2, o.ry));
    });

    // fins and the band between them, skipping the gates
    const finStep = outlineStep(b.a, b.wall, 7);
    for (const o of sampleOutline(b.a, b.wall + 0.9, 7, 0)) {
      if (inOpenWest(b, o) || near(o, gates, 5.5)) continue;
      fins.push(box(o, (WALL_H + 1.6) / 2, 0.7, WALL_H + 1.6, 1.2, o.ry));
    }
    for (const o of sampleOutline(b.a, b.wall + 0.42, 7, 0.5)) {
      if (inOpenWest(b, o) || near(o, gates, 5.5)) continue;
      band.push(box(o, WALL_H - 3.2, finStep - 1.9, 1.1, 0.06, o.ry));
    }

    // a portal in the wall and a vomitory slot through the stands at every gate
    for (const g of st.gates) {
      const p = onRing(b.a, g, b.wall + 0.45);
      portals.push(box(p, 2.5, 5.4, 5, 0.12, p.ry));
      const tx = -p.ny;
      const ty = p.nx;
      for (let i = 0; i < b.tiers; i++) {
        const q = onRing(b.a, g, b.r0 + (i + 0.5) * b.step);
        const top = tierTop(i);
        vom.push(box(q, top + 0.05, 3.4, 0.12, b.step + 0.05, q.ry));
        for (const s of [-1, 1]) rails.push(box({ x: q.x + tx * s * 1.95, y: q.y + ty * s * 1.95 }, top + 0.5, 0.35, 1, b.step + 0.05, q.ry));
      }
    }
    return { wall, coping, fins, band, portals, vom, rails };
  }, [st, b]);

  return (
    <group>
      <BoxInstances items={parts.wall} color={c.wall} />
      <BoxInstances items={parts.coping} color={c.fin} />
      <BoxInstances items={parts.fins} color={c.fin} />
      <BoxInstances items={parts.band} color={c.band} lit={night} />
      <BoxInstances items={parts.portals} color={c.portal} />
      <BoxInstances items={parts.vom} color={c.vom} />
      <BoxInstances items={parts.rails} color={c.rail} />
    </group>
  );
}

/** Cantilevered canopy over the north stand: back columns, a tilted roof with ribs and a green fascia. */
export function Canopy({ b, c, night }: { b: Bowl; c: ShellColors; night: boolean }) {
  const g = useMemo(() => {
    const front = b.r0 + 2 * b.step;
    const back = b.wall + 1.8;
    const D = back - front;
    const hf = 15.8;
    const hb = 18.4;
    const W = 2 * b.a + 6;
    const xs = Array.from({ length: 9 }, (_, k) => -b.a + (k * 2 * b.a) / 8);
    const columns: Box[] = xs.map((x) => ({ x, y: hb / 2, z: -(b.wall + 1.3), sx: 0.9, sy: hb, sz: 0.9, ry: 0 }));
    const ribs: Box[] = xs.map((x) => ({ x, y: 0.7, z: 0, sx: 0.45, sy: 1, sz: D, ry: 0 }));
    return { D, W, mid: (front + back) / 2, h: (hf + hb) / 2, tilt: Math.atan((hb - hf) / D), columns, ribs };
  }, [b]);
  return (
    <group>
      <BoxInstances items={g.columns} color={c.beam} />
      <group position={[0, g.h, -g.mid]} rotation-x={g.tilt}>
        <mesh>
          <boxGeometry args={[g.W, 0.4, g.D]} />
          <meshStandardMaterial color={c.roof} roughness={0.7} />
        </mesh>
        <BoxInstances items={g.ribs} color={c.beam} />
        <mesh position={[0, 0.1, g.D / 2]}>
          <boxGeometry args={[g.W, 1.1, 0.35]} />
          <meshStandardMaterial color="#008540" roughness={0.8} />
        </mesh>
        {night && (
          <mesh position={[0, -0.26, g.D / 2 - 1.2]}>
            <boxGeometry args={[g.W - 4, 0.1, 0.5]} />
            <meshBasicMaterial color={c.band} toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * Additions to Stadium3D's stage: a lighting truss between the pylons and a
 * low hedge along the stage front. There are no stairs or ramp: the
 * procession walks past in front of the stage, nobody goes up.
 */
export function StageFront({ st, c }: { st: StadiumFile; c: ShellColors }) {
  const s = st.stage;
  const d = s.y1 - s.y0;
  return (
    <group>
      <mesh position={[s.x0 + 2, 16.6, 0]}>
        <boxGeometry args={[1.4, 1.2, d + 9]} />
        <meshStandardMaterial color={c.truss} roughness={0.6} />
      </mesh>
      <mesh position={[s.x1 + 0.9, 0.45, 0]}>
        <boxGeometry args={[1.1, 0.9, d]} />
        <meshStandardMaterial color={c.hedge} roughness={1} />
      </mesh>
    </group>
  );
}
