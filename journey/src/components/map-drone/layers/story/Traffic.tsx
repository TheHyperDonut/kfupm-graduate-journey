"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Pt } from "@/lib/types";
import type { CampusCtx } from "../../types";
import { distToPolyline, newSample, Track } from "./track";

const MAX_CARS = 12;
const SCALE = 1.7;

interface Lane {
  track: Track;
  offset: number; // metres to the right of travel
  dir: 1 | -1;
  t0: number; // start fraction
  speed: number; // m/s
}

/** Deterministic 0..1 from an integer. */
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Fraction of a road's samples lying within `near` metres of the route. */
function overlap(road: Track, route: Pt[], near: number) {
  if (route.length < 2 || road.len <= 0) return 0;
  const s = newSample();
  const n = Math.max(2, Math.ceil(road.len / 20));
  let hit = 0;
  for (let i = 0; i <= n; i++) {
    road.atFrac(i / n, s);
    if (distToPolyline(s.x, s.y, route) < near) hit++;
  }
  return hit / (n + 1);
}

/**
 * Ambient cars on the primary and secondary roads: two instanced meshes
 * (body + glass cabin), deterministic, kept off the graduate's highlighted route.
 */
export default function Traffic({ ctx, avoid }: { ctx: CampusCtx; avoid: Pt[] }) {
  const roads = ctx.campus.roads;
  const lanes = useMemo<Lane[]>(() => {
    const usable = roads
      .filter((r) => (r.kind === "primary" || r.kind === "secondary") && r.path.length > 1)
      .map((r) => ({ r, track: new Track(r.path) }))
      .filter(({ track }) => track.len > 80 && overlap(track, avoid, 14) < 0.3)
      .sort((a, b) => b.track.len - a.track.len);
    if (!usable.length) return [];
    const count = Math.min(MAX_CARS, Math.max(4, usable.length * 2));
    return Array.from({ length: count }, (_, i) => {
      const { r, track } = usable[i % usable.length];
      const dir: 1 | -1 = i % 2 ? -1 : 1;
      return { track, dir, offset: Math.max(1.8, r.width / 4), t0: hash(i + 1), speed: 8 + hash(i + 40) * 6 };
    });
  }, [roads, avoid]);

  const body = useRef<THREE.InstancedMesh>(null);
  const cabin = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(
    () => ({
      body: new THREE.BoxGeometry(4.4 * SCALE, 1.0 * SCALE, 1.9 * SCALE).translate(0, 0.85 * SCALE, 0),
      cabin: new THREE.BoxGeometry(2.4 * SCALE, 0.8 * SCALE, 1.7 * SCALE).translate(-0.25 * SCALE, 1.7 * SCALE, 0),
    }),
    [],
  );
  useEffect(() => () => (geo.body.dispose(), geo.cabin.dispose()), [geo]);

  // colours once per palette
  const colors = ctx.palette.car;
  useEffect(() => {
    const m = body.current;
    if (!m) return;
    const c = new THREE.Color();
    for (let i = 0; i < lanes.length; i++) m.setColorAt(i, c.set(colors[Math.floor(hash(i + 90) * colors.length) % colors.length]));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [lanes, colors]);

  const tmp = useMemo(() => ({ s: newSample(), o: new THREE.Object3D() }), []);
  const pinned = useRef(false);
  useEffect(() => {
    pinned.current = false;
  }, [lanes, ctx.reducedMotion]);
  useFrame((state) => {
    const b = body.current;
    const c = cabin.current;
    if (!b || !c || !lanes.length) return;
    if (ctx.reducedMotion && pinned.current) return;
    const time = ctx.reducedMotion ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < lanes.length; i++) {
      const L = lanes[i];
      const len = L.track.len;
      let d = (L.t0 * len + L.dir * L.speed * time) % len;
      if (d < 0) d += len;
      L.track.at(d, tmp.s);
      const a = tmp.s.a + (L.dir < 0 ? Math.PI : 0);
      // keep right: offset perpendicular to the direction of travel
      const rx = Math.sin(a) * L.offset;
      const ry = -Math.cos(a) * L.offset;
      tmp.o.position.set(tmp.s.x + rx, 0.05, -(tmp.s.y + ry));
      tmp.o.rotation.set(0, a, 0);
      tmp.o.updateMatrix();
      b.setMatrixAt(i, tmp.o.matrix);
      c.setMatrixAt(i, tmp.o.matrix);
    }
    b.instanceMatrix.needsUpdate = true;
    c.instanceMatrix.needsUpdate = true;
    pinned.current = ctx.reducedMotion;
  });

  if (!lanes.length) return null;
  return (
    <group key={lanes.length}>
      <instancedMesh ref={body} args={[geo.body, undefined, lanes.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={cabin} args={[geo.cabin, undefined, lanes.length]} frustumCulled={false}>
        <meshStandardMaterial color="#20333b" roughness={0.5} />
      </instancedMesh>
    </group>
  );
}
