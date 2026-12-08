"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { StadiumFile } from "@/lib/types";
import { palmCrown, palmTrunk } from "../build/palm";

/**
 * Dressing that makes Stadium3D's stage block read as a built ceremony stage from the air:
 * a white canopy on slim columns with a petrol fascia, a front stair run, a pale edge
 * trim and potted palms at the corners. Nobody walks up these steps in the procession;
 * they are part of the set.
 */
export default function StageDressing({ st }: { st: StadiumFile }) {
  const s = st.stage;
  const w = s.x1 - s.x0;
  const d = s.y1 - s.y0;
  const cx = (s.x0 + s.x1) / 2;
  const geo = useMemo(() => ({ trunk: palmTrunk(), crown: palmCrown() }), []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const canopyY = 11.5;
  const columnsX = s.x1 - 0.6;
  const halfY = d / 2 + 2.5;
  return (
    <group>
      {/* canopy roof, slightly deeper than the stage, with a fascia toward the field */}
      <mesh position={[cx + 0.8, canopyY, 0]}>
        <boxGeometry args={[w + 3, 0.35, d + 6]} />
        <meshStandardMaterial color="#efebe2" roughness={0.7} />
      </mesh>
      <mesh position={[s.x1 + 2.2, canopyY - 0.35, 0]}>
        <boxGeometry args={[0.3, 1, d + 6]} />
        <meshStandardMaterial color="#003e51" roughness={0.6} />
      </mesh>
      {[-halfY, halfY].map((z) => (
        <mesh key={z} position={[columnsX, canopyY / 2, z]}>
          <cylinderGeometry args={[0.22, 0.22, canopyY, 10]} />
          <meshStandardMaterial color="#e6e1d6" roughness={0.6} />
        </mesh>
      ))}
      {/* pale trim round the stage deck */}
      <mesh position={[cx, 2.03, 0]}>
        <boxGeometry args={[w + 0.3, 0.06, d + 0.3]} />
        <meshStandardMaterial color="#d9d3c6" roughness={0.8} />
      </mesh>
      {/* front stair run down to the field */}
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[s.x1 + 0.45 + k * 0.45, 1.75 - k * 0.5, 0]}>
          <boxGeometry args={[0.45, 0.5, 8]} />
          <meshStandardMaterial color={k % 2 ? "#0b4558" : "#0e4d62"} roughness={0.8} />
        </mesh>
      ))}
      {/* potted palms at the front corners */}
      {[-(d / 2 + 1.2), d / 2 + 1.2].map((z) => (
        <group key={z} position={[s.x1 + 1.6, 0, z]}>
          <mesh position-y={0.45}>
            <cylinderGeometry args={[0.7, 0.55, 0.9, 12]} />
            <meshStandardMaterial color="#c9bfae" roughness={0.9} />
          </mesh>
          <group position-y={0.9} scale={0.45}>
            <mesh geometry={geo.trunk}>
              <meshStandardMaterial color="#7a6347" roughness={1} flatShading />
            </mesh>
            <mesh geometry={geo.crown}>
              <meshStandardMaterial color="#57733f" roughness={0.95} flatShading side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
