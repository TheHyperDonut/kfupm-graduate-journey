"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { t } from "@/lib/i18n";
import { pointAt, polyLength } from "@/lib/stadium";
import type { SceneSpec } from "../../../stadium/scene";
import Label from "../../../stadium/Label";

const CAP = "#1d2326";
const FACE = "#c9a17e";

/** A graduate in a gown: flared gown, shoulders, head and a flat mortarboard, all on the ground at y = 0. */
function figureGeometries() {
  const gown = new THREE.CylinderGeometry(0.24, 0.42, 1.35, 8, 1);
  gown.translate(0, 0.675, 0);
  const shoulders = new THREE.SphereGeometry(0.27, 8, 6);
  shoulders.scale(1.15, 0.55, 0.8);
  shoulders.translate(0, 1.36, 0);
  const head = new THREE.SphereGeometry(0.13, 8, 6);
  head.translate(0, 1.6, 0);
  const cap = new THREE.BoxGeometry(0.42, 0.04, 0.42);
  cap.translate(0, 1.74, 0);
  return { gown, shoulders, head, cap };
}

/**
 * The procession, drone version: real-scale graduates in gowns of their college colour
 * with mortarboards, walking with a slight sway, instead of Stadium3D's coloured pills.
 * The graduate's own figure wears gold and carries the "أنت" tag.
 */
export default function People({ scene }: { scene: SceneSpec }) {
  const { marchers, path } = scene;
  const len = useMemo(() => polyLength(path), [path]);
  const geo = useMemo(figureGeometries, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const mats = useMemo(
    () => ({
      gown: new THREE.MeshStandardMaterial({ roughness: 0.75 }),
      face: new THREE.MeshStandardMaterial({ color: FACE, roughness: 0.8 }),
      cap: new THREE.MeshStandardMaterial({ color: CAP, roughness: 0.7 }),
      me: new THREE.MeshStandardMaterial({ color: "#dac961", roughness: 0.6 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const gown = useRef<THREE.InstancedMesh>(null);
  const shoulders = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const cap = useRef<THREE.InstancedMesh>(null);
  const meRef = useRef<THREE.Group>(null);
  const o = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const c = new THREE.Color();
    for (const m of [gown.current, shoulders.current]) {
      if (!m) continue;
      marchers.forEach((mm, i) => m.setColorAt(i, c.set(mm.college.color)));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [marchers]);

  useFrame(({ clock }) => {
    const meshes = [gown.current, shoulders.current, head.current, cap.current];
    if (meshes.some((m) => !m)) return;
    const time = clock.elapsedTime;
    marchers.forEach((mm, i) => {
      const d = scene.head - mm.offset;
      const visible = d >= 0 && d <= len && !mm.isMe;
      const p = pointAt(path, Math.max(0, Math.min(d, len)));
      const ahead = pointAt(path, Math.max(0, Math.min(d + 1, len)));
      o.position.set(p.x, visible ? Math.abs(Math.sin(time * 5 + i)) * 0.04 : -50, -p.y);
      o.rotation.set(0, Math.atan2(-(ahead.y - p.y), ahead.x - p.x) - Math.PI / 2, Math.sin(time * 5 + i) * 0.03);
      o.scale.setScalar(visible ? 1 : 0.001);
      o.updateMatrix();
      for (const m of meshes) m!.setMatrixAt(i, o.matrix);
      if (mm.isMe && meRef.current) {
        meRef.current.position.set(p.x, 0, -p.y);
        meRef.current.rotation.y = o.rotation.y;
        meRef.current.visible = d >= 0 && d <= len;
      }
    });
    for (const m of meshes) m!.instanceMatrix.needsUpdate = true;
  });

  const n = marchers.length;
  return (
    <group>
      <instancedMesh ref={gown} args={[geo.gown, mats.gown, n]} frustumCulled={false} />
      <instancedMesh ref={shoulders} args={[geo.shoulders, mats.gown, n]} frustumCulled={false} />
      <instancedMesh ref={head} args={[geo.head, mats.face, n]} frustumCulled={false} />
      <instancedMesh ref={cap} args={[geo.cap, mats.cap, n]} frustumCulled={false} />
      <group ref={meRef} visible={false}>
        {/* a little larger so the graduate finds themself from the air */}
        <group scale={1.3}>
          <mesh geometry={geo.gown} material={mats.me} />
          <mesh geometry={geo.shoulders} material={mats.me} />
          <mesh geometry={geo.head} material={mats.face} />
          <mesh geometry={geo.cap} material={mats.cap} />
        </group>
        <Label text={t("sd.you")} position={[0, 4.2, 0]} bg="#003e51" fg="#ffffff" size={0.038} />
      </group>
    </group>
  );
}
