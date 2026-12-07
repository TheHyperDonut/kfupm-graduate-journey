"use client";

import { Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { pointAt, polyLength } from "@/lib/stadium";
import type { Pt, StadiumFile } from "@/lib/types";
import { myDistance, type SceneSpec } from "./scene";
import type { Palette } from "./theme";
import Icon from "../ui/Icon";
import Label from "./Label";
import { t, tr } from "@/lib/i18n";

/* 2D plan (x east, y north) → 3D (x, up, z = -y) */
const v3 = (p: Pt, h = 0) => new THREE.Vector3(p.x, h, -p.y);

function stadiumShape(a: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-a, r);
  s.absarc(-a, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return s;
}
function ringShape(a: number, r0: number, r1: number) {
  const s = stadiumShape(a, r1);
  const hole = new THREE.Path();
  const h = stadiumShape(a, r0);
  hole.setFromPoints(h.getPoints(48));
  s.holes.push(hole);
  return s;
}

/**
 * Framing per mode: what to look at, how much of the world must fit across
 * the view (metres, half-width), and the viewing angle. Distance is solved
 * from the real field of view, so phones (portrait) and desktops both fit.
 * Default azimuth looks from the east toward the stage in the west.
 */
interface Shot {
  target: [number, number, number];
  half: number;
  elev: number; // degrees above the horizon
  azim: number; // degrees; 0 = camera due east of target, +90 = south
}
const SHOTS: Record<SceneSpec["mode"], Shot> = {
  arrival: { target: [70, 0, 60], half: 150, elev: 62, azim: 35 },
  seat: { target: [8, 0, 0], half: 58, elev: 52, azim: 18 },
  march: { target: [4, 0, 0], half: 68, elev: 62, azim: 22 },
  exit: { target: [0, 0, 8], half: 120, elev: 60, azim: 30 },
  gateSeat: { target: [70, 0, 60], half: 150, elev: 62, azim: 35 },
};
const FOV = 42;

function shotPosition(shot: Shot, target: THREE.Vector3, aspect: number) {
  const v = THREE.MathUtils.degToRad(FOV) / 2;
  const h = Math.atan(Math.tan(v) * aspect);
  const dist = (shot.half / Math.tan(Math.min(v, h))) * 1.02;
  const el = THREE.MathUtils.degToRad(shot.elev);
  const az = THREE.MathUtils.degToRad(shot.azim);
  return target.clone().add(new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(dist));
}

export default function Stadium3D({ scene }: { scene: SceneSpec }) {
  const [focusSeat, setFocusSeat] = useState(0);
  const [follow, setFollow] = useState(true);
  const p = scene.palette;
  const following = scene.mode === "march" && follow;
  return (
    <div className="relative h-full w-full">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [180, 160, 120], fov: FOV, near: 0.5, far: 2500 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[p.sky]} />
        <hemisphereLight args={p.hemi} />
        <directionalLight position={[60, 140, 40]} intensity={p.sun} />
        {p.night && <Floodlights />}

        <Ground p={p} />
        <Stands st={scene.st} p={p} />
        <TrackAndField st={scene.st} p={p} />
        <Stage scene={scene} />
        <Screens st={scene.st} p={p} />
        <Seats scene={scene} />
        {scene.showCampus && <Campus st={scene.st} gatheringId={scene.gatheringId} />}
        <RouteLines scene={scene} />
        {scene.mode === "march" ? <Marchers scene={scene} /> : <Walker scene={scene} />}
        {scene.seat && (scene.mode === "seat" || scene.mode === "march" || scene.mode === "gateSeat") && <SeatBeacon seat={scene.seat} />}

        <CameraRig scene={scene} focusSeat={focusSeat} following={following} />
      </Canvas>

      {scene.mode === "march" && (
        <button
          onClick={() => setFollow((f) => !f)}
          className="absolute bottom-16 right-3 z-10 flex items-center gap-1.5 rounded-md bg-petrol px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b5266]"
        >
          <Icon name={follow ? "map" : "walk"} size={16} />
          {t(follow ? "sd.top" : "sd.walk")}
        </button>
      )}
      {scene.seat && !following && (
        <button
          onClick={() => setFocusSeat((n) => n + 1)}
          className="absolute bottom-16 left-3 z-10 flex items-center gap-1.5 rounded-md bg-petrol px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b5266]"
        >
          <Icon name="target" size={16} />
          {t("sd.takeMe")}
        </button>
      )}
      <p data-march={scene.mode === "march"} className="pointer-events-none absolute bottom-16 right-3 z-10 hidden data-[march=true]:!hidden rounded-md border border-line bg-card/95 px-3 py-1.5 text-xs text-ink3 sm:block">
        {t("sd.drag")}
      </p>
    </div>
  );
}

/* ---------------- camera ---------------- */

function CameraRig({ scene, focusSeat, following }: { scene: SceneSpec; focusSeat: number; following: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const first = useRef(true);

  // frame the mode's subject (the graduate's zone in seat mode)
  useEffect(() => {
    const shot = SHOTS[scene.mode];
    const z = scene.zone;
    const target = scene.mode === "seat" && z ? new THREE.Vector3((z.x0 + z.x1) / 2 - 8, 0, -(z.y0 + z.y1) / 2) : new THREE.Vector3(...shot.target);
    const pos = shotPosition(shot, target, aspect);
    if (first.current && controls.current) {
      // start a bit wider and glide in: a small "arrival" moment
      first.current = false;
      camera.position.copy(shotPosition({ ...shot, half: shot.half * 1.6, azim: shot.azim + 35 }, target, aspect));
      controls.current.target.copy(target);
    }
    goal.current = { pos, target };
  }, [scene.mode, scene.zone, aspect, camera, following]);

  useEffect(() => {
    if (!focusSeat || !scene.seat) return;
    const s = v3(scene.seat);
    goal.current = { pos: shotPosition({ target: [0, 0, 0], half: 12, elev: 40, azim: 25 }, s, aspect), target: s };
  }, [focusSeat, scene.seat, aspect]);

  const len = useMemo(() => polyLength(scene.path), [scene.path]);
  const chase = useMemo(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), dir: new THREE.Vector3() }), []);

  useFrame((_, dt) => {
    const c = controls.current;
    if (following && c) {
      // ride just behind and above the graduate, looking along the route
      const d = Math.max(0, Math.min(myDistance(scene), len));
      const here = pointAt(scene.path, d);
      const ahead = pointAt(scene.path, Math.min(len, d + 8));
      const dir = chase.dir.set(ahead.x - here.x, 0, -(ahead.y - here.y));
      if (dir.lengthSq() < 1e-4) dir.set(Math.cos(here.angle), 0, -Math.sin(here.angle));
      dir.normalize();
      if (Math.abs(d - scene.certAt) < 22) {
        // at the stage: swing round to face the big screen showing their name
        chase.pos.copy(v3(here)).add(new THREE.Vector3(18, 9, 0));
        chase.target.set(scene.st.stage.x0, 6, 0);
      } else {
        chase.pos.copy(v3(here)).addScaledVector(dir, -12).add(new THREE.Vector3(0, 24, 0));
        chase.target.copy(v3(here)).addScaledVector(dir, 14);
      }
      const k = 1 - Math.pow(0.05, dt);
      camera.position.lerp(chase.pos, k);
      c.target.lerp(chase.target, k);
      c.update();
      goal.current = null;
      return;
    }
    const g = goal.current;
    if (!g || !c) return;
    const k = 1 - Math.pow(0.02, dt);
    camera.position.lerp(g.pos, k);
    c.target.lerp(g.target, k);
    c.update();
    if (camera.position.distanceTo(g.pos) < 0.5 && c.target.distanceTo(g.target) < 0.3) goal.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      enabled={!following}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2.15}
      minDistance={12}
      maxDistance={700}
      onStart={() => (goal.current = null)}
    />
  );
}

/* ---------------- static scenery ---------------- */

function Ground({ p }: { p: Palette }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.05}>
      <planeGeometry args={[1400, 1400]} />
      <meshStandardMaterial color={p.ground} roughness={1} />
    </mesh>
  );
}

function Stands({ st, p }: { st: StadiumFile; p: Palette }) {
  const geos = useMemo(() => {
    const a = st.track.straight / 2;
    const r0 = st.track.inner_radius + st.track.width + 1.5;
    const tiers = st.stands.tiers;
    const step = st.stands.depth / tiers;
    return Array.from({ length: tiers }, (_, i) => {
      const g = new THREE.ExtrudeGeometry(ringShape(a, r0 + i * step, r0 + (i + 1) * step), { depth: 1.2 + i * 1.6, bevelEnabled: false, curveSegments: 32 });
      return g;
    });
  }, [st]);
  return (
    <group rotation-x={-Math.PI / 2}>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={i % 2 ? p.standA : p.standB} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function TrackAndField({ st, p }: { st: StadiumFile; p: Palette }) {
  const { track, ringGeo, fieldGeo } = useMemo(() => {
    const a = st.track.straight / 2;
    return {
      track: st.track,
      ringGeo: new THREE.ShapeGeometry(ringShape(a, st.track.inner_radius, st.track.inner_radius + st.track.width), 48),
      fieldGeo: new THREE.ShapeGeometry(stadiumShape(a, st.track.inner_radius), 48),
    };
  }, [st]);
  void track;
  return (
    <group>
      <mesh geometry={ringGeo} rotation-x={-Math.PI / 2} position-y={0.02}>
        <meshStandardMaterial color={p.track} roughness={0.95} />
      </mesh>
      <mesh geometry={fieldGeo} rotation-x={-Math.PI / 2} position-y={0.01}>
        <meshStandardMaterial color={p.infield} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
        <planeGeometry args={[st.field.w, st.field.h]} />
        <meshStandardMaterial color={p.pitch} roughness={1} />
      </mesh>
    </group>
  );
}

function Stage({ scene }: { scene: SceneSpec }) {
  const st = scene.st;
  const s = st.stage;
  const w = s.x1 - s.x0;
  const d = s.y1 - s.y0;
  const cx = (s.x0 + s.x1) / 2;
  const v = st.vip;
  return (
    <group>
      <mesh position={[cx, 1, 0]}>
        <boxGeometry args={[w, 2, d]} />
        <meshStandardMaterial color="#003e51" />
      </mesh>
      {/* back wall with three glowing screens */}
      <mesh position={[s.x0 + 0.5, 7, 0]}>
        <boxGeometry args={[1, 12, d + 6]} />
        <meshStandardMaterial color="#0b3442" />
      </mesh>
      {[-10, 10].map((z) => (
        <mesh key={z} position={[s.x0 + 1.1, 7.5, z]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[7, 4.5]} />
          <meshBasicMaterial color="#00573f" toneMapped={false} />
        </mesh>
      ))}
      <BigScreen scene={scene} position={[s.x0 + 1.12, 7.8, 0]} />
      {/* pylons */}
      {[-(d / 2 + 3.5), d / 2 + 3.5].map((z) => (
        <mesh key={z} position={[s.x0 + 2, 8, z]}>
          <boxGeometry args={[2, 16, 2]} />
          <meshStandardMaterial color="#dac961" />
        </mesh>
      ))}
      <Label text={s.label} position={[cx, 16, 0]} bg="#003e51" fg="#ffffff" size={0.032} />
      {/* VIP block */}
      <mesh position={[(v.x0 + v.x1) / 2, 0.4, 0]}>
        <boxGeometry args={[v.x1 - v.x0, 0.8, v.y1 - v.y0]} />
        <meshStandardMaterial color="#c4cad1" />
      </mesh>
    </group>
  );
}

function Screens({ st, p }: { st: StadiumFile; p: Palette }) {
  return (
    <group>
      {st.screens.xs.flatMap((x) =>
        [st.screens.y_north, st.screens.y_south].map((y) => (
          <group key={`${x}${y}`} position={[x, 0, -y]}>
            <mesh position-y={2}>
              <boxGeometry args={[0.3, 4, 0.3]} />
              <meshStandardMaterial color="#373938" />
            </mesh>
            <mesh position-y={4.6} rotation-y={y > 0 ? 0 : Math.PI}>
              <planeGeometry args={[4, 2.4]} />
              <meshBasicMaterial color={p.screen} toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

/* ---------------- seats ---------------- */

function Seats({ scene }: { scene: SceneSpec }) {
  const { layout, zone } = scene;
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = layout.seats.length;

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const dim = new THREE.Color(scene.palette.dimSeat);
    layout.seats.forEach((s, i) => {
      o.position.set(s.x, 0.35, -s.y);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const z = layout.zones[s.zone];
      c.set(z.college.color);
      if (zone && z.code !== zone.code) c.lerp(dim, 0.55);
      m.setColorAt(i, c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [layout, zone, scene.palette]);

  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.55, 0.7, 0.55]} />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      {zone && <ZoneHalo scene={scene} />}
    </group>
  );
}

function ZoneHalo({ scene }: { scene: SceneSpec }) {
  const z = scene.zone!;
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.opacity = 0.25 + Math.sin(clock.elapsedTime * 3) * 0.12;
  });
  const w = z.x1 - z.x0 + 1.4;
  const h = z.y1 - z.y0 + 1.4;
  return (
    <group position={[(z.x0 + z.x1) / 2, 0.06, -(z.y0 + z.y1) / 2]}>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={mat} color="#dac961" transparent opacity={0.45} toneMapped={false} />
      </mesh>
      <Label text={`${z.code} · ${z.college.short}`} position={[0, 4, 0]} bg="#003e51" fg="#ffffff" size={0.036} />
    </group>
  );
}

function SeatBeacon({ seat }: { seat: Pt }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = (clock.elapsedTime % 1.6) / 1.6;
    ring.current.scale.setScalar(0.6 + t * 2.4);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 1 - t;
  });
  return (
    <group position={[seat.x, 0, -seat.y]}>
      <mesh position-y={5}>
        <cylinderGeometry args={[0.15, 0.45, 10, 12, 1, true]} />
        <meshBasicMaterial color="#003e51" transparent opacity={0.6} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={1.2}>
        <sphereGeometry args={[0.6, 20, 20]} />
        <meshBasicMaterial color="#dac961" toneMapped={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.1}>
        <ringGeometry args={[0.9, 1.2, 32]} />
        <meshBasicMaterial color="#003e51" transparent toneMapped={false} />
      </mesh>
      <Label text={t("sd.seat")} position={[0, 11.5, 0]} bg="#dac961" fg="#003e51" size={0.038} />
    </group>
  );
}

/* ---------------- campus ---------------- */

function Campus({ st, gatheringId }: { st: StadiumFile; gatheringId: string }) {
  return (
    <group>
      {st.parking.map((p) => (
        <group key={p.id} position={[p.x, 0.05, -p.y]}>
          <mesh rotation-x={-Math.PI / 2}>
            <planeGeometry args={[p.w, p.h]} />
            <meshStandardMaterial color="#e5edf0" />
          </mesh>
          <Label text={p.label} position={[0, 3, 0]} bg="#ffffff" fg="#003e51" size={0.03} />
        </group>
      ))}
      {st.buildings.map((b) => {
        const mine = b.id === gatheringId;
        return (
          <group key={b.id} position={[b.x, 0, -b.y]}>
            <mesh position-y={6}>
              <boxGeometry args={[b.w, 12, b.h]} />
              <meshStandardMaterial color={mine ? "#dac961" : "#c4cad1"} />
            </mesh>
            <Label text={mine ? t("sd.gatherAt", { place: tr(b.label) }) : tr(b.label)} position={[0, 16, 0]} bg={mine ? "#dac961" : "#ffffff"} fg={mine ? "#003e51" : "#3f4a50"} size={0.034} />
          </group>
        );
      })}
      {st.gates.map((g) => (
        <group key={g.id} position={[g.x, 0, -g.y]}>
          <mesh position-y={2.5}>
            <boxGeometry args={[5, 5, 1]} />
            <meshStandardMaterial color={g.id === 3 ? "#008540" : "#66727a"} />
          </mesh>
          <Label text={`${g.id} · ${g.name}`} position={[0, 8, 0]} bg={g.id === 3 ? "#008540" : "#ffffff"} fg={g.id === 3 ? "#ffffff" : "#21272a"} size={0.03} />
        </group>
      ))}
    </group>
  );
}

/* ---------------- motion ---------------- */

function RouteLines({ scene }: { scene: SceneSpec }) {
  const march = useMemo(() => scene.st.march_route.map((p) => v3(p, 0.25)), [scene.st]);
  const personal = useMemo(() => (scene.mode !== "march" && scene.path.length > 1 ? scene.path.map((p) => v3(p, 0.45)) : null), [scene.path, scene.mode]);
  const dash = useRef<{ material: { dashOffset: number } } | null>(null);
  useFrame((_, dt) => {
    if (dash.current) dash.current.material.dashOffset -= dt * 6;
  });
  return (
    <group>
      <Line points={march} color="#003e51" lineWidth={scene.mode === "march" ? 5 : 2} transparent opacity={scene.mode === "march" ? 0.45 : 0.18} />
      {personal && (
        <>
          <Line points={personal} color="#003e51" lineWidth={6} transparent opacity={0.15} />
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <Line ref={dash as any} points={personal} color="#003e51" lineWidth={2.5} dashed dashSize={2.5} gapSize={1.8} />
        </>
      )}
      {scene.mode === "march" && (
        <Label text={t("sd.certPoint")} position={v3(scene.st.points.certificate, 6)} bg="#dac961" fg="#003e51" size={0.034} />
      )}
      {(scene.mode === "arrival" || scene.mode === "march" || scene.mode === "gateSeat") && <Label text={scene.st.points.march_start.label} position={v3(scene.st.points.march_start, 4)} bg="#008540" fg="#ffffff" size={0.03} />}
    </group>
  );
}

function Walker({ scene }: { scene: SceneSpec }) {
  const ref = useRef<THREE.Group>(null);
  const len = useMemo(() => polyLength(scene.path), [scene.path]);
  useFrame(() => {
    if (!ref.current || scene.path.length < 2) return;
    const p = pointAt(scene.path, Math.min(scene.head, len));
    ref.current.position.set(p.x, 0, -p.y);
  });
  if (scene.path.length < 2) return null;
  return (
    <group ref={ref}>
      <mesh position-y={1.4}>
        <capsuleGeometry args={[0.7, 1.2, 6, 12]} />
        <meshStandardMaterial color="#dac961" />
      </mesh>
      <Label text={t("sd.you")} position={[0, 5, 0]} bg="#003e51" fg="#ffffff" size={0.034} />
    </group>
  );
}

function Marchers({ scene }: { scene: SceneSpec }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const meRef = useRef<THREE.Group>(null);
  const { marchers, path } = scene;
  const len = useMemo(() => polyLength(path), [path]);
  const o = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c = new THREE.Color();
    marchers.forEach((mm, i) => m.setColorAt(i, c.set(mm.college.color)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [marchers]);

  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    marchers.forEach((mm, i) => {
      const d = scene.head - mm.offset;
      const visible = d >= 0 && d <= len;
      const p = pointAt(path, Math.max(0, Math.min(d, len)));
      o.position.set(p.x, visible ? 0.9 + Math.abs(Math.sin(clock.elapsedTime * 6 + i)) * 0.15 : -50, -p.y);
      o.scale.setScalar(visible ? 1 : 0.001);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (mm.isMe && meRef.current) {
        meRef.current.position.set(p.x, 0, -p.y);
        meRef.current.visible = visible;
      }
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, marchers.length]}>
        <capsuleGeometry args={[0.45, 0.8, 4, 8]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
      <group ref={meRef} visible={false}>
        <mesh position-y={1.6}>
          <capsuleGeometry args={[0.8, 1.4, 6, 12]} />
          <meshStandardMaterial color="#dac961" />
        </mesh>
        <Label text={t("sd.you")} position={[0, 5.5, 0]} bg="#003e51" fg="#ffffff" size={0.038} />
      </group>
    </group>
  );
}

/* ---------------- night + big screen ---------------- */

function Floodlights() {
  const corners: [number, number][] = [
    [-70, 52],
    [70, 52],
    [-70, -52],
    [70, -52],
  ];
  return (
    <group>
      {corners.map(([x, y]) => (
        <group key={`${x}${y}`} position={[x, 0, -y]}>
          <mesh position-y={14}>
            <boxGeometry args={[0.8, 28, 0.8]} />
            <meshStandardMaterial color="#3a4a51" />
          </mesh>
          <mesh position-y={28.5}>
            <boxGeometry args={[5, 2.2, 1]} />
            <meshBasicMaterial color="#fff6d8" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <directionalLight position={[-60, 80, -50]} intensity={0.9} color="#fff3d6" />
      <directionalLight position={[60, 80, 50]} intensity={0.9} color="#fff3d6" />
    </group>
  );
}

function drawScreen(ctx: CanvasRenderingContext2D, W: number, H: number, lines: { text: string; size: number; color: string }[]) {
  ctx.fillStyle = "#003e51";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#008540";
  ctx.fillRect(0, H - 14, W, 14);
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const total = lines.reduce((a, l) => a + l.size * 1.3, 0);
  let y = (H - total) / 2;
  for (const l of lines) {
    ctx.font = `700 ${l.size}px ${font}`;
    ctx.fillStyle = l.color;
    y += l.size * 0.65;
    ctx.fillText(l.text, W / 2, y, W - 60);
    y += l.size * 0.65;
  }
}

/** Centre screen behind the stage: the batch title, then the graduate's name on their turn. */
function BigScreen({ scene, position }: { scene: SceneSpec; position: [number, number, number] }) {
  const d = myDistance(scene);
  const myTurn = scene.mode === "march" && d > scene.certAt - 30 && d < scene.certAt + 25;
  const { myName, myCollege } = scene;
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 600;
    drawScreen(
      canvas.getContext("2d")!,
      canvas.width,
      canvas.height,
      myTurn
        ? [
            { text: t("sd.screen.congrats"), size: 64, color: "#dac961" },
            { text: myName, size: 112, color: "#ffffff" },
            { text: myCollege, size: 52, color: "#cfe3d8" },
          ]
        : [
            { text: t("sd.screen.title"), size: 88, color: "#ffffff" },
            { text: t("sd.screen.uni"), size: 50, color: "#cfe3d8" },
          ],
    );
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [myTurn, myName, myCollege]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={position} rotation-y={Math.PI / 2}>
      <planeGeometry args={[12, 7]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}
