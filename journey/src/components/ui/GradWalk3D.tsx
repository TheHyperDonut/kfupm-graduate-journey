"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/**
 * 3D version of the onboarding / welcome scene (original model, not a logo):
 * the KFUPM water tower (ribbed shaft flaring into a notched crown), the campus
 * arcade and palms. "arrive": the student walks toward the tower, one step per
 * answer. "graduate": they pass behind the tower and step out dressed, a white
 * thobe, bisht and white shmagh with agal for men (the dress code rules out the red
 * shmagh), a gown, sash, hijab and cap for women, trimmed in their college colour.
 */

export interface WalkProps {
  stage: "arrive" | "graduate";
  step?: number;
  female?: boolean;
  color?: string;
  onDone?: () => void;
  /** prefers-reduced-motion: no walking, final pose only */
  still?: boolean;
}

const C = {
  sky: "#e7eef0",
  sand: "#e6dbc4",
  path: "#f1ebdd",
  tower: "#dcc8a2",
  towerDark: "#bfa77c",
  wall: "#e3d5b8",
  arch: "#b9a27a",
  roof: "#cdb68d",
  trunk: "#9c7f57",
  frond: "#5f8f5c",
  skin: "#c68e6a",
  skinDark: "#a9714f",
  ink: "#1f2427",
  hair: "#22262a",
  green: "#008540",
  greenDark: "#006b33",
  pants: "#3a3d40",
  bag: "#aa8a00",
  white: "#f7f7f4",
  bisht: "#241e1c",
  gown: "#1c2124",
  gold: "#dac961",
  petrol: "#003e51",
};

const WALK_S = 3; // graduate walk duration
const LANE_Z = -1.3; // walker passes behind the tower (tower at z = 0, camera at +z)
const GRAD_FROM = 4.4;
const GRAD_TO = -3.1;

export default function GradWalk3D(props: WalkProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.9, 9.2], fov: 33, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: "default" }}
      onCreated={({ camera }) => camera.lookAt(0, 2.05, 0)}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={[C.sky]} />
      <fog attach="fog" args={[C.sky, 16, 42]} />
      <hemisphereLight args={["#f4f8f9", "#d9c9a6", 1.15]} />
      <directionalLight
        position={[-5, 9, 6]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={8}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
      />
      <Ground />
      <Skyline />
      <Arcade x0={1.4} x1={10} z={-5.2} />
      <Arcade x0={-10} x1={-2.6} z={-6.4} />
      <Palm position={[-4.3, 0, -2.9]} seed={0} />
      <Palm position={[4.9, 0, -2.4]} seed={1.7} />
      <Palm position={[-7.4, 0, -4.2]} seed={3.1} scale={0.85} />
      <Tower />
      <Walker {...props} />
    </Canvas>
  );
}

/* ---------------------------------------------------------------- scenery */

function Ground() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={C.sand} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, LANE_Z]} receiveShadow>
        <planeGeometry args={[80, 1.5]} />
        <meshStandardMaterial color={C.path} roughness={1} />
      </mesh>
    </group>
  );
}

function Skyline() {
  const blocks: [number, number, number, number][] = [
    [-13, 2.2, 5, -16],
    [-6, 1.4, 4, -18],
    [7, 2.6, 6, -17],
    [14, 1.8, 5, -15],
  ];
  return (
    <group>
      {blocks.map(([x, h, w, z]) => (
        <mesh key={x} position={[x, h / 2, z]}>
          <boxGeometry args={[w, h, 2]} />
          <meshStandardMaterial color="#d6dcd8" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/** Ribbed shaft that flares into a wide crown with merlons, built as a lathe. */
function Tower() {
  const geo = useMemo(() => {
    const pts = [
      [0.0, 0.0],
      [0.66, 0.0],
      [0.66, 0.12],
      [0.57, 0.2],
      [0.55, 1.2],
      [0.55, 2.55],
      [0.58, 2.85],
      [0.66, 3.12],
      [0.8, 3.38],
      [0.97, 3.6],
      [1.1, 3.78],
      [1.16, 3.82],
      [1.16, 3.98],
      [1.02, 3.98],
      [1.02, 3.9],
      [0.0, 3.9],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, 96);
    // vertical ribs between the base and the crown lip
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0.22 || y > 3.8) continue;
      const x = p.getX(i);
      const z = p.getZ(i);
      const th = Math.atan2(x, z);
      const k = 1 + 0.045 * Math.max(0, Math.cos(th * 14)) ** 0.6 - 0.02;
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const merlons = Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={C.tower} roughness={0.85} />
      </mesh>
      {merlons.map((a) => (
        <mesh key={a} position={[Math.sin(a) * 1.09, 4.07, Math.cos(a) * 1.09]} rotation-y={a} castShadow>
          <boxGeometry args={[0.2, 0.18, 0.12]} />
          <meshStandardMaterial color={C.tower} roughness={0.85} />
        </mesh>
      ))}
      {[1.0, 1.9, 2.75].map((y) => (
        <mesh key={y} position={[0, y, 0.57]}>
          <boxGeometry args={[0.06, 0.3, 0.03]} />
          <meshStandardMaterial color={C.towerDark} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function archShape(w: number, h: number) {
  const s = new THREE.Shape();
  const spring = h * 0.62;
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, spring);
  s.quadraticCurveTo(-w / 2, h * 0.92, 0, h);
  s.quadraticCurveTo(w / 2, h * 0.92, w / 2, spring);
  s.lineTo(w / 2, 0);
  s.lineTo(-w / 2, 0);
  return s;
}

/** Long campus arcade with pointed arches. */
function Arcade({ x0, x1, z }: { x0: number; x1: number; z: number }) {
  const w = x1 - x0;
  const h = 2.1;
  const d = 1.4;
  const arch = useMemo(() => new THREE.ExtrudeGeometry(archShape(0.56, 1.35), { depth: 0.08, bevelEnabled: false }), []);
  const n = Math.floor((w - 0.4) / 0.86);
  return (
    <group position={[(x0 + x1) / 2, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={C.wall} roughness={0.95} />
      </mesh>
      <mesh position={[0, h + 0.1, 0.12]} castShadow>
        <boxGeometry args={[w + 0.3, 0.2, d + 0.5]} />
        <meshStandardMaterial color={C.roof} roughness={0.95} />
      </mesh>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} geometry={arch} position={[-w / 2 + 0.6 + i * 0.86, 0.02, d / 2 - 0.04]}>
          <meshStandardMaterial color={C.arch} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/** A drooping, tapered frond as a small custom mesh. */
function frondGeometry() {
  const L = 1.5;
  const W = 0.2;
  const seg = 12;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const x = u * L;
    const y = -0.55 * u * u;
    const half = W * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.5) + 0.01;
    pos.push(x, y, -half, x, y + 0.03, half);
    if (i < seg) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function Palm({ position, seed, scale = 1 }: { position: [number, number, number]; seed: number; scale?: number }) {
  const trunk = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 1.2, 0), new THREE.Vector3(0.05, 2.4, 0.05), new THREE.Vector3(0.28, 3.3, 0)]);
    return new THREE.TubeGeometry(curve, 24, 0.1, 8, false);
  }, []);
  const frond = useMemo(frondGeometry, []);
  const crown = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (crown.current) crown.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + seed) * 0.05;
  });
  return (
    <group position={position} scale={scale}>
      <mesh geometry={trunk} castShadow>
        <meshStandardMaterial color={C.trunk} roughness={1} />
      </mesh>
      <group ref={crown} position={[0.28, 3.3, 0]}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} geometry={frond} rotation={[0, (i / 9) * Math.PI * 2 + seed, 0.25 + (i % 3) * 0.12]} castShadow>
            <meshStandardMaterial color={i % 2 ? C.frond : "#6b9a63"} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- character */

/** A thin flat strip from a to b (used for trims and sashes). */
function Strip({ a, b, w, color, t = 0.012 }: { a: [number, number, number]; b: [number, number, number]; w: number; color: string; t?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    return {
      pos: va.clone().add(vb).multiplyScalar(0.5),
      len: dir.length(),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()),
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <boxGeometry args={[w, len, t]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

const mat = (color: string, rough = 0.75) => <meshStandardMaterial color={color} roughness={rough} />;

interface Rig {
  legL: React.RefObject<THREE.Group | null>;
  legR: React.RefObject<THREE.Group | null>;
  armL: React.RefObject<THREE.Group | null>;
  armR: React.RefObject<THREE.Group | null>;
}

function Face({ z = 0.225, y = 1.8 }: { z?: number; y?: number }) {
  return (
    <group>
      {[-0.085, 0.085].map((x) => (
        <group key={x}>
          <mesh position={[x, y + 0.03, z]}>
            <sphereGeometry args={[0.03, 12, 8]} />
            {mat(C.ink, 0.3)}
          </mesh>
          <mesh position={[x * 1.05, y + 0.1, z - 0.012]} rotation-z={x > 0 ? -0.15 : 0.15}>
            <boxGeometry args={[0.075, 0.016, 0.02]} />
            {mat(C.hair)}
          </mesh>
        </group>
      ))}
      <mesh position={[0, y - 0.01, z + 0.012]}>
        <sphereGeometry args={[0.026, 10, 8]} />
        {mat(C.skinDark)}
      </mesh>
      <mesh position={[0, y - 0.065, z - 0.004]} rotation-z={Math.PI}>
        <torusGeometry args={[0.05, 0.011, 6, 16, Math.PI]} />
        {mat("#7d4a35")}
      </mesh>
    </group>
  );
}

/** Limbs shared by every outfit; the walk cycle rotates these pivots. */
function Limbs({ rig, sleeve, hand = C.skin, legs, shoe }: { rig: Rig; sleeve: string; hand?: string; legs: string | null; shoe: string }) {
  return (
    <>
      {([
        [rig.legL, -0.11],
        [rig.legR, 0.11],
      ] as const).map(([ref, x]) => (
        <group key={x} ref={ref} position={[x, 0.8, 0]}>
          {legs && (
            <mesh position={[0, -0.37, 0]} castShadow>
              <capsuleGeometry args={[0.085, 0.56, 4, 10]} />
              {mat(legs)}
            </mesh>
          )}
          <mesh position={[0, -0.75, 0.05]} castShadow>
            <boxGeometry args={[0.15, 0.09, 0.27]} />
            {mat(shoe, 0.5)}
          </mesh>
        </group>
      ))}
      {([
        [rig.armL, -0.3],
        [rig.armR, 0.3],
      ] as const).map(([ref, x]) => (
        <group key={x} ref={ref} position={[x, 1.4, 0]}>
          <mesh position={[0, -0.27, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.4, 4, 10]} />
            {mat(sleeve)}
          </mesh>
          <mesh position={[0, -0.55, 0]} castShadow>
            <sphereGeometry args={[0.07, 12, 10]} />
            {mat(hand)}
          </mesh>
        </group>
      ))}
    </>
  );
}

function Head({ female, children }: { female: boolean; children?: React.ReactNode }) {
  return (
    <group>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.075, 0.085, 0.14, 12]} />
        {mat(C.skin)}
      </mesh>
      {female ? (
        <>
          {/* hijab: a closed hood with the face as an oval in front */}
          <mesh position={[0, 1.81, -0.01]} castShadow>
            <sphereGeometry args={[0.275, 32, 24]} />
            {mat(C.hair, 0.85)}
          </mesh>
          <mesh position={[0, 1.55, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.36, 0.36, 24]} />
            {mat(C.hair, 0.85)}
          </mesh>
          <mesh position={[0, 1.79, 0.19]} scale={[0.19, 0.215, 0.1]}>
            <sphereGeometry args={[1, 24, 16]} />
            {mat(C.skin)}
          </mesh>
          <Face z={0.283} y={1.8} />
        </>
      ) : (
        <>
          <mesh position={[0, 1.8, 0]} castShadow>
            <sphereGeometry args={[0.24, 32, 24]} />
            {mat(C.skin)}
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.235, 1.79, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.06, 10, 8]} />
              {mat(C.skin)}
            </mesh>
          ))}
          <Face />
        </>
      )}
      {children}
    </group>
  );
}

function Casual({ rig, female }: { rig: Rig; female: boolean }) {
  return (
    <group>
      <Limbs rig={rig} sleeve={C.greenDark} legs={C.pants} shoe="#f2f2f2" />
      <mesh position={[0, 1.1, 0]} scale={[1, 1, 0.78]} castShadow>
        <capsuleGeometry args={[0.25, 0.38, 6, 16]} />
        {mat(C.green)}
      </mesh>
      {/* backpack + straps */}
      <mesh position={[0, 1.13, -0.24]} castShadow>
        <boxGeometry args={[0.36, 0.44, 0.17]} />
        {mat(C.bag, 0.6)}
      </mesh>
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[x, 1.2, 0.18]} rotation-x={-0.12}>
          <boxGeometry args={[0.05, 0.42, 0.03]} />
          {mat(C.bag, 0.6)}
        </mesh>
      ))}
      <Head female={female}>
        {!female && (
          <mesh position={[0, 1.86, -0.02]} rotation-x={-0.35}>
            <sphereGeometry args={[0.252, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
            {mat(C.hair, 0.9)}
          </mesh>
        )}
      </Head>
    </group>
  );
}

/** White thobe, open black bisht with college + gold trim, white shmagh with black agal. */
function Bisht({ rig, color }: { rig: Rig; color: string }) {
  const gap = 0.95;
  const edge = (r: number, y: number, s: number): [number, number, number] => [s * Math.sin(gap / 2) * r, y, Math.cos(gap / 2) * r + 0.012];
  return (
    <group>
      <Limbs rig={rig} sleeve={C.bisht} legs={null} shoe="#3b2f2a" />
      {/* thobe */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.32, 1.3, 28]} />
        {mat(C.white, 0.7)}
      </mesh>
      <mesh position={[0, 1.36, 0]} scale={[1, 0.55, 0.85]}>
        <sphereGeometry args={[0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        {mat(C.white, 0.7)}
      </mesh>
      {/* bisht: open at the front */}
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.43, 1.3, 32, 1, true, gap / 2, Math.PI * 2 - gap]} />
        <meshStandardMaterial color={C.bisht} roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.44, 0]} scale={[1, 0.5, 0.86]} castShadow>
        <sphereGeometry args={[0.31, 32, 12, Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0, Math.PI / 2]} />
        <meshStandardMaterial color={C.bisht} roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Strip a={edge(0.3, 1.45, s)} b={edge(0.43, 0.15, s)} w={0.06} color={color} />
          <Strip a={edge(0.32, 1.45, s * 1.12)} b={edge(0.45, 0.15, s * 1.1)} w={0.022} color={C.gold} />
        </group>
      ))}
      <Head female={false}>
        {/* shmagh: cap over the head, falling behind the face to the shoulders */}
        <mesh position={[0, 1.81, 0]} castShadow>
          <sphereGeometry args={[0.262, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
          {mat("#ffffff", 0.8)}
        </mesh>
        <mesh position={[0, 1.6, -0.01]} castShadow>
          <cylinderGeometry args={[0.262, 0.36, 0.5, 32, 1, true, 1.0, Math.PI * 2 - 2.0]} />
          <meshStandardMaterial color="#ffffff" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {[1.955, 1.995].map((y, i) => (
          <mesh key={y} position={[0, y, -0.015]} rotation-x={Math.PI / 2 - 0.12}>
            <torusGeometry args={[0.205 - i * 0.012, 0.024, 8, 32]} />
            {mat(C.ink, 0.4)}
          </mesh>
        ))}
      </Head>
    </group>
  );
}

/** Black gown with a college-colour sash, black hijab and the mortarboard. */
function Gown({ rig, color }: { rig: Rig; color: string }) {
  return (
    <group>
      <Limbs rig={rig} sleeve={C.gown} legs={null} shoe={C.ink} />
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.45, 1.32, 32]} />
        {mat(C.gown, 0.7)}
      </mesh>
      <mesh position={[0, 1.43, 0]} scale={[1, 0.5, 0.86]} castShadow>
        <sphereGeometry args={[0.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        {mat(C.gown, 0.7)}
      </mesh>
      {[-1, 1].map((s) => (
        <Strip key={s} a={[s * 0.11, 1.46, 0.25]} b={[s * 0.15, 0.62, 0.38]} w={0.085} color={color} t={0.016} />
      ))}
      <Head female>
        <mesh position={[0, 2.03, -0.01]}>
          <cylinderGeometry args={[0.2, 0.22, 0.12, 24]} />
          {mat(C.ink, 0.6)}
        </mesh>
        <mesh position={[0, 2.11, -0.01]} rotation-y={Math.PI / 4} castShadow>
          <boxGeometry args={[0.62, 0.035, 0.62]} />
          {mat(C.ink, 0.6)}
        </mesh>
        <mesh position={[0.3, 2.0, 0.05]}>
          <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
          {mat(C.gold, 0.4)}
        </mesh>
        <mesh position={[0.3, 1.88, 0.05]}>
          <cylinderGeometry args={[0.03, 0.018, 0.08, 8]} />
          {mat(C.gold, 0.4)}
        </mesh>
      </Head>
    </group>
  );
}

/** A small companion bounce of confetti when they step out. */
function Confetti({ origin, color, active }: { origin: React.RefObject<THREE.Group | null>; color: string; active: boolean }) {
  const N = 70;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const parts = useRef<{ p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3 }[]>([]);
  const t0 = useRef<number | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const palette = [color, C.gold, C.petrol, C.green, "#ffffff"];
    for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(palette[i % palette.length]));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.count = 0;
  }, [color]);

  useFrame(({ clock }, dt) => {
    const m = mesh.current;
    if (!m) return;
    if (active && t0.current === null && origin.current) {
      t0.current = clock.elapsedTime;
      const o = origin.current.position;
      parts.current = Array.from({ length: N }, () => ({
        p: new THREE.Vector3(o.x, 2.7, o.z),
        v: new THREE.Vector3((Math.random() - 0.5) * 3.2, 3 + Math.random() * 2.6, (Math.random() - 0.2) * 2.2),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12),
      }));
      m.count = N;
    }
    if (t0.current === null) return;
    const age = clock.elapsedTime - t0.current;
    if (age > 3.2) {
      m.count = 0;
      return;
    }
    const step = Math.min(dt, 1 / 30);
    parts.current.forEach((q, i) => {
      q.v.y -= 6.5 * step;
      q.v.multiplyScalar(0.985);
      q.p.addScaledVector(q.v, step);
      if (q.p.y < 0.02) {
        q.p.y = 0.02;
        q.v.set(0, 0, 0);
      }
      q.r.x += q.w.x * step;
      q.r.y += q.w.y * step;
      q.r.z += q.w.z * step;
      dummy.position.copy(q.p);
      dummy.rotation.copy(q.r);
      dummy.scale.setScalar(age > 2.6 ? Math.max(0, 1 - (age - 2.6) / 0.6) : 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
      <planeGeometry args={[0.09, 0.06]} />
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.5} />
    </instancedMesh>
  );
}

/* ---------------------------------------------------------------- motion */

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function Walker({ stage, step = 0, female = false, color = C.green, onDone, still = false }: WalkProps) {
  const graduate = stage === "graduate";
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  // Both outfits are built up front (each with its own limbs) and swapped by visibility,
  // so the change behind the tower costs nothing and cannot hitch the walk.
  const casualRig: Rig = { legL: useRef(null), legR: useRef(null), armL: useRef(null), armR: useRef(null) };
  const formalRig: Rig = { legL: useRef(null), legR: useRef(null), armL: useRef(null), armR: useRef(null) };
  const casual = useRef<THREE.Group>(null);
  const formal = useRef<THREE.Group>(null);

  const [cheering, setCheering] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // arrive: one step closer per answer; graduate: a timed walk behind the tower
  const target = graduate ? GRAD_TO : 4.3 - (Math.min(step, 4) / 4) * 1.9;
  const s = useRef({ x: graduate ? GRAD_FROM : 6.2, from: graduate ? GRAD_FROM : 6.2, t: 0, phase: 0, start: -1, frames: 0, cheerAt: -1, face: -0.9 });

  // a new target restarts the short walk from wherever they stand
  useEffect(() => {
    const st = s.current;
    st.from = st.x;
    st.t = 0;
  }, [target]);

  useFrame(({ clock }, dtRaw) => {
    const st = s.current;
    const r = root.current;
    if (!r) return;
    // the first frames carry shader compiles and uploads: hold still until they pass
    if (st.frames < 3) {
      st.frames++;
      return;
    }
    const dt = Math.min(dtRaw, 0.1); // keep real-time pace on slow phones
    if (st.start < 0) st.start = clock.elapsedTime;

    let moving = false;
    if (still) {
      st.x = target;
      if (graduate && !doneRef.current) {
        doneRef.current = true;
        onDoneRef.current?.();
      }
    } else if (graduate) {
      const p = Math.min(1, (clock.elapsedTime - st.start) / WALK_S);
      st.x = GRAD_FROM + (GRAD_TO - GRAD_FROM) * p;
      moving = p < 1;
      if (p >= 1 && !doneRef.current) {
        doneRef.current = true;
        st.cheerAt = clock.elapsedTime;
        setCheering(true);
        onDoneRef.current?.();
      }
    } else {
      const dur = Math.max(0.6, Math.abs(target - st.from) / 1.6);
      st.t = Math.min(1, st.t + dt / dur);
      st.x = st.from + (target - st.from) * ease(st.t);
      moving = st.t < 1;
    }

    const dressed = graduate && (still || st.x <= 0);
    if (casual.current) casual.current.visible = !dressed;
    if (formal.current) formal.current.visible = dressed;

    // walk cycle
    if (moving) st.phase += dt * 9.5;
    else st.phase += (Math.round(st.phase / Math.PI) * Math.PI - st.phase) * Math.min(1, dt * 10);
    const swing = Math.sin(st.phase);
    const amp = moving ? 1 : 0;
    const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, dt * k);

    // turn toward the walking direction while moving, face the camera when still
    st.face = lerp(st.face, moving ? -0.95 : -0.12, 6);
    r.position.set(st.x, 0, LANE_Z);
    r.rotation.y = st.face;

    let jump = 0;
    let armsUp = 0;
    if (st.cheerAt > 0) {
      const c = clock.elapsedTime - st.cheerAt;
      if (c < 1.3) jump = Math.abs(Math.sin((c / 1.3) * Math.PI * 2)) * 0.32 * (1 - c / 1.3);
      armsUp = c < 0.25 ? c / 0.25 : c < 2.2 ? 1 : Math.max(0, 1 - (c - 2.2) / 0.5);
    }
    if (body.current) body.current.position.y = Math.abs(swing) * 0.045 * amp + jump;

    const legA = swing * 0.55 * amp;
    const armA = swing * 0.5 * amp;
    for (const rig of [casualRig, formalRig]) {
      if (rig.legL.current) rig.legL.current.rotation.x = legA;
      if (rig.legR.current) rig.legR.current.rotation.x = -legA;
      if (rig.armL.current) {
        rig.armL.current.rotation.x = -armA * (1 - armsUp);
        rig.armL.current.rotation.z = -0.08 - armsUp * 2.5;
      }
      if (rig.armR.current) {
        rig.armR.current.rotation.x = armA * (1 - armsUp);
        rig.armR.current.rotation.z = 0.08 + armsUp * 2.5;
      }
    }
  });

  return (
    <>
      <group ref={root} position={[s.current.x, 0, LANE_Z]} scale={1.3}>
        <group ref={body}>
          <group ref={casual} visible={!(still && graduate)}>
            <Casual rig={casualRig} female={female} />
          </group>
          {graduate && (
            <group ref={formal} visible={still}>
              {female ? <Gown rig={formalRig} color={color} /> : <Bisht rig={formalRig} color={color} />}
            </group>
          )}
        </group>
      </group>
      {graduate && !still && <Confetti origin={root} color={color} active={cheering} />}
    </>
  );
}
