"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

/** One box in three.js coordinates: centre, size along local x/y/z, rotation about y. */
export interface Box {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  ry: number;
}

/** Many unit boxes in one draw call. `lit` uses an unlit material (night window bands, signs). */
export default function BoxInstances({ items, color, lit = false, roughness = 0.85 }: { items: Box[]; color: string; lit?: boolean; roughness?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    items.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(0, b.ry, 0);
      o.scale.set(b.sx, b.sy, b.sz);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry />
      {lit ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} roughness={roughness} />}
    </instancedMesh>
  );
}
