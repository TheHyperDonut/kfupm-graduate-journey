"use client";

import { Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { Pt } from "@/lib/types";
import type { CampusCtx } from "../../types";
import { angleDelta, newSample, type Track } from "./track";

/* All models are built facing +x (plan east), so rotation-y = plan heading. */

const WHEEL = "#22292c";
const GLASS = "#20333b";

/**
 * Moves its children along a track. `phase(story)` returns the fraction of
 * the track (0..1), or a negative value to hide. With reduced motion the
 * story is pinned to 1, so actors sit at their end positions.
 */
export function Mover({
  ctx,
  track,
  phase,
  walk = false,
  children,
}: {
  ctx: CampusCtx;
  track: Track;
  phase: (s: number) => number;
  walk?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const st = useMemo(() => ({ s: newSample(), heading: NaN, lastF: -1 }), []);
  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const s = ctx.reducedMotion ? 1 : ctx.story.current;
    const f = phase(s);
    if (f < 0) {
      g.visible = false;
      st.heading = NaN;
      return;
    }
    g.visible = true;
    track.atFrac(f, st.s);
    g.position.set(st.s.x, 0, -st.s.y);
    // ease the heading round corners; snap on the first frame or a loop restart
    if (Number.isNaN(st.heading) || ctx.reducedMotion || f < st.lastF) st.heading = st.s.a;
    else st.heading += angleDelta(st.heading, st.s.a) * (1 - Math.pow(0.0005, dt));
    g.rotation.y = st.heading;
    const moving = !ctx.reducedMotion && f !== st.lastF && f > 0 && f < 1;
    st.lastF = f;
    if (body.current) body.current.position.y = walk && moving ? Math.abs(Math.sin(state.clock.elapsedTime * 9)) * 0.35 : 0;
  });
  return (
    <group ref={ref} visible={false}>
      <group ref={body}>{children}</group>
    </group>
  );
}

/* ---------------- models ---------------- */

export function Car({ body, stripe, scale = 2 }: { body: string; stripe?: string; scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[4.4, 1.0, 1.9]} />
        <meshStandardMaterial color={body} roughness={0.7} />
      </mesh>
      <mesh position={[-0.25, 1.6, 0]}>
        <boxGeometry args={[2.4, 0.75, 1.7]} />
        <meshStandardMaterial color={GLASS} roughness={0.5} />
      </mesh>
      <mesh position={[-0.25, 2.0, 0]}>
        <boxGeometry args={[2.3, 0.08, 1.6]} />
        <meshStandardMaterial color={body} roughness={0.7} />
      </mesh>
      {stripe && (
        <mesh position={[-0.25, 2.06, 0]}>
          <boxGeometry args={[2.3, 0.05, 0.55]} />
          <meshStandardMaterial color={stripe} roughness={0.6} />
        </mesh>
      )}
      {[
        [1.35, 0.95],
        [1.35, -0.95],
        [-1.35, 0.95],
        [-1.35, -0.95],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.38, z]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.38, 0.38, 0.3, 10]} />
          <meshStandardMaterial color={WHEEL} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

export function Bus({ color, roof, stripe, scale = 1.6 }: { color: string; roof: string; stripe?: string; scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 1.9, 0]}>
        <boxGeometry args={[12, 2.9, 2.55]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      {/* windows band */}
      <mesh position={[0, 2.45, 0]}>
        <boxGeometry args={[11.3, 0.95, 2.6]} />
        <meshStandardMaterial color={GLASS} roughness={0.5} />
      </mesh>
      {/* windscreen */}
      <mesh position={[5.98, 2.2, 0]}>
        <boxGeometry args={[0.1, 1.6, 2.2]} />
        <meshStandardMaterial color={GLASS} roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.42, 0]}>
        <boxGeometry args={[11.6, 0.16, 2.3]} />
        <meshStandardMaterial color={roof} roughness={0.8} />
      </mesh>
      {stripe && (
        <mesh position={[0, 3.52, 0]}>
          <boxGeometry args={[10.5, 0.06, 0.8]} />
          <meshStandardMaterial color={stripe} roughness={0.6} />
        </mesh>
      )}
      {[
        [3.9, 1.2],
        [3.9, -1.2],
        [-3.9, 1.2],
        [-3.9, -1.2],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.55, z]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.55, 0.55, 0.35, 12]} />
          <meshStandardMaterial color={WHEEL} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** A simple standing figure. `cap` adds a mortarboard (the graduate). */
export function Person({ color, cap, scale = 1.4 }: { color: string; cap?: string; scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position-y={1.3}>
        <capsuleGeometry args={[0.6, 1.2, 4, 10]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {cap && (
        <mesh position-y={2.55}>
          <boxGeometry args={[1.35, 0.14, 1.35]} />
          <meshStandardMaterial color={cap} roughness={0.8} />
        </mesh>
      )}
    </group>
  );
}

export function Shelter({ at, angle, roof, wall }: { at: Pt; angle: number; roof: string; wall: string }) {
  return (
    <group position={[at.x, 0, -at.y]} rotation-y={angle} scale={1.6}>
      <mesh position={[0, 2.6, 0]}>
        <boxGeometry args={[6, 0.22, 2.4]} />
        <meshStandardMaterial color={roof} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.3, 1.1]}>
        <boxGeometry args={[6, 2.4, 0.14]} />
        <meshStandardMaterial color={wall} roughness={0.9} />
      </mesh>
      {[-2.8, 2.8].map((x) => (
        <mesh key={x} position={[x, 1.3, -1.05]}>
          <boxGeometry args={[0.16, 2.6, 0.16]} />
          <meshStandardMaterial color={roof} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 0.75]}>
        <boxGeometry args={[4, 0.12, 0.6]} />
        <meshStandardMaterial color={roof} roughness={0.8} />
      </mesh>
    </group>
  );
}

/* ---------------- ground marks ---------------- */

/** Flat ring on the ground, with a second ring that pulses outward (static with reduced motion). */
export function Ring({ at, color, radius = 9, reducedMotion }: { at: Pt; color: string; radius?: number; reducedMotion: boolean }) {
  const pulse = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (!pulse.current || !mat.current) return;
    if (reducedMotion) {
      pulse.current.visible = false;
      return;
    }
    const k = (state.clock.elapsedTime * 0.6) % 1;
    pulse.current.visible = true;
    pulse.current.scale.setScalar(1 + k * 0.9);
    mat.current.opacity = 0.7 * (1 - k);
  });
  return (
    <group position={[at.x, 0.15, -at.y]}>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <ringGeometry args={[radius * 0.72, radius, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <circleGeometry args={[radius * 0.72, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={pulse} rotation-x={-Math.PI / 2} position-y={0.02} renderOrder={2}>
        <ringGeometry args={[radius * 0.9, radius, 40]} />
        <meshBasicMaterial ref={mat} color={color} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Warm white casing under the dashed route, like a satnav line: in the drone look the
 * asphalt is dark, so a petrol casing vanished; white keeps every college colour readable.
 */
const CASING = "#f7f3ea";

/** Personal route: soft wide underlay, a light casing and a dashed line that flows along it. */

export function RouteLine({
  pts,
  color,
  reducedMotion,
  dashed = true,
  underlayOpacity = 0.3,
  width = 3.5,
}: {
  pts: Pt[];
  color: string;
  reducedMotion: boolean;
  dashed?: boolean;
  underlayOpacity?: number;
  width?: number;
}) {
  const points = useMemo(() => pts.map((p) => new THREE.Vector3(p.x, 0.5, -p.y)), [pts]);
  const under = useMemo(() => pts.map((p) => new THREE.Vector3(p.x, 0.4, -p.y)), [pts]);
  const dash = useRef<{ material: { dashOffset: number } } | null>(null);
  useFrame((_, dt) => {
    if (dash.current && !reducedMotion) dash.current.material.dashOffset -= dt * 10;
  });
  if (points.length < 2) return null;
  return (
    <group>
      <Line points={under} color={color} lineWidth={width * 3.2} transparent opacity={underlayOpacity} depthWrite={false} />
      {dashed && <Line points={under} color={CASING} lineWidth={width + 3} />}
      {dashed && (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <Line ref={dash as any} points={points} color={color} lineWidth={width} dashed dashSize={5} gapSize={3.5} />
      )}
    </group>
  );
}
