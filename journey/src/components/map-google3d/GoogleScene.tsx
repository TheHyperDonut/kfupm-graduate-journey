"use client";

import { Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Raycaster, Vector3, type Mesh, type Object3D } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { easeInOutCubic } from "../campus/geo";
import Icon from "../ui/Icon";
import { camPos, FOV, poses, type Pose, type Shot } from "./shots";
import { googleTiles } from "./tiles";
import { densify, xz } from "./warp";

const D2R = Math.PI / 180;
const FLIGHT_S = 6.5;
const DRIFT_DEG_S = 1.4;
const SKY = "#c9d8e2";

/** Where the camera was when the last station's map closed, so the next one flies on from there. */
let lastPose: Pose | null = null;

export interface SceneProps {
  apiKey: string;
  shot: Shot;
  accent: string;
  reducedMotion: boolean;
  recall: number;
  onUserMove: (moved: boolean) => void;
  onAttributions: (text: string) => void;
  onProgress: (p: number) => void;
  onFail: () => void;
}

/* ---------------- ground ---------------- */

const ray = new Raycaster();
(ray as Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
const DOWN = new Vector3(0, -1, 0);

function hitY(root: Object3D, x: number, z: number, from: number): number | null {
  ray.set(new Vector3(x, from, z), DOWN);
  ray.far = 5000;
  const hit = ray.intersectObject(root, true)[0];
  return hit ? hit.point.y : null;
}

/* ---------------- tiles ---------------- */

function Tiles({
  apiKey,
  rootRef,
  onGround,
  onAttributions,
  onProgress,
  onFail,
  onLoaded,
}: {
  apiKey: string;
  rootRef: { current: Object3D | null };
  onGround: (y: number) => void;
  onAttributions: (t: string) => void;
  onProgress: (p: number) => void;
  onFail: () => void;
  onLoaded: () => void;
}) {
  const s = useMemo(() => googleTiles(apiKey), [apiKey]);
  const { camera, gl } = useThree();
  const frameN = useRef(0);
  const groundFound = useRef(false);

  useEffect(() => {
    const { tiles } = s;
    rootRef.current = tiles.group;
    tiles.setCamera(camera);
    tiles.setResolutionFromRenderer(camera, gl);
    const fail = () => onFail();
    if (s.failed) onFail();
    s.listeners.add(fail);
    const end = () => {
      const parts = tiles
        .getAttributions()
        .filter((a) => a.type === "string")
        .map((a) => String(a.value));
      onAttributions(parts.join("; "));
      onLoaded();
    };
    tiles.addEventListener("tiles-load-end", end);
    return () => {
      s.listeners.delete(fail);
      tiles.removeEventListener("tiles-load-end", end);
      tiles.deleteCamera(camera);
      rootRef.current = null;
    };
  }, [s, camera, gl, rootRef, onAttributions, onFail, onLoaded]);

  useFrame(() => {
    const { tiles } = s;
    camera.updateMatrixWorld();
    tiles.setResolutionFromRenderer(camera, gl);
    tiles.update();
    frameN.current++;
    if (frameN.current % 15 === 0) {
      onProgress(tiles.loadProgress);
      // the pitch is flat: its height is the ground for the whole overlay
      if (!groundFound.current) {
        const y = hitY(tiles.group, 0, 0, 3000);
        if (y !== null) {
          groundFound.current = true;
          onGround(y);
        }
      }
    }
  });

  // the plugin's frame has +x west and +z north; turn it to the app's x east, z south
  return (
    <group rotation-y={Math.PI}>
      <primitive object={s.tiles.group} dispose={null} />
    </group>
  );
}

/** Stand-in ground for local testing without a key (development builds only). */
function TestGround() {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.1}>
      <planeGeometry args={[4000, 4000]} />
      <meshBasicMaterial color="#cdbf9f" />
    </mesh>
  );
}

/* ---------------- overlay: route, outline, labels ---------------- */

function useDraped(pts: [number, number][], heights: (x: number, z: number) => number, version: number, lift: number) {
  return useMemo(
    () => pts.map(([x, z]) => new Vector3(x, heights(x, z) + lift, z)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pts, version, lift],
  );
}

function Route({
  shot,
  accent,
  heights,
  version,
  reducedMotion,
}: {
  shot: Shot;
  accent: string;
  heights: (x: number, z: number) => number;
  version: number;
  reducedMotion: boolean;
}) {
  const flat = useMemo(() => densify(shot.route.map(xz), 8), [shot]);
  const pts = useDraped(flat, heights, version, 2.5);
  const dot = useRef<Mesh>(null);
  const len = useMemo(() => {
    let l = 0;
    for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]);
    return l;
  }, [pts]);
  const tmp = useMemo(() => new Vector3(), []);

  useFrame((state) => {
    if (dot.current && pts.length > 1) {
      // the graduate walks the line, start to end, then again
      const d = reducedMotion ? len : (state.clock.elapsedTime * 22) % (len + 40);
      let left = Math.min(d, len);
      for (let i = 1; i < pts.length; i++) {
        const seg = pts[i].distanceTo(pts[i - 1]);
        if (left <= seg || i === pts.length - 1) {
          tmp.lerpVectors(pts[i - 1], pts[i], seg ? Math.min(1, left / seg) : 0);
          break;
        }
        left -= seg;
      }
      dot.current.position.copy(tmp).setY(tmp.y + 1.5);
    }
  });

  if (pts.length < 2) return null;
  return (
    <group renderOrder={10}>
      <Line points={pts} color="#003e51" lineWidth={9} depthTest={false} transparent opacity={0.9} renderOrder={10} />
      <Line points={pts} color={accent} lineWidth={5} depthTest={false} transparent renderOrder={11} />
      <mesh ref={dot} renderOrder={12}>
        <sphereGeometry args={[4, 20, 14]} />
        <meshBasicMaterial color="#ffffff" depthTest={false} transparent />
      </mesh>
    </group>
  );
}

function Area({ shot, accent, heights, version }: { shot: Shot; accent: string; heights: (x: number, z: number) => number; version: number }) {
  const flat = useMemo(() => (shot.area ? densify([...shot.area, shot.area[0]].map(xz), 6) : []), [shot]);
  const pts = useDraped(flat, heights, version, 2);
  if (pts.length < 3) return null;
  return <Line points={pts} color={accent} lineWidth={4} depthTest={false} transparent renderOrder={9} />;
}

/** Moves the DOM labels to their spots on screen every frame (plain DOM: no nested React roots). */
function LabelProjector({ shot, heights, els }: { shot: Shot; heights: (x: number, z: number) => number; els: { current: (HTMLDivElement | null)[] } }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new Vector3(), []);
  const spots = useMemo(() => shot.labels.map((l) => xz(l.at)), [shot]);
  const group = useRef<Object3D>(null);
  useFrame(() => {
    const gy = group.current?.parent?.position.y ?? 0;
    spots.forEach(([x, z], i) => {
      const el = els.current[i];
      if (!el) return;
      v.set(x, gy + heights(x, z) + 3, z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3) {
        el.style.visibility = "hidden";
        return;
      }
      el.style.visibility = "visible";
      const px = ((v.x + 1) / 2) * size.width;
      el.style.transform = `translate(${px}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -100%)`;
      // the pin stays on its spot; only the name slides in from the edge so it is never cut off
      const chip = el.firstElementChild as HTMLElement | null;
      if (chip) {
        const half = chip.offsetWidth / 2 + 8;
        const shift = Math.min(size.width - half, Math.max(half, px)) - px;
        chip.style.transform = `translateX(${shift}px)`;
      }
    });
  });
  return <object3D ref={group} />;
}

/** Dark text on light college colours, white on dark ones. */
function inkOn(hex: string): string {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  if (!Number.isFinite(n)) return "#ffffff";
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return l > 0.28 ? "#003e51" : "#ffffff";
}

function LabelLayer({ shot, accent, els }: { shot: Shot; accent: string; els: { current: (HTMLDivElement | null)[] } }) {
  const ink = inkOn(accent);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden={false}>
      {shot.labels.map((l, i) => {
        const me = l.kind === "me";
        return (
          <div
            key={`${shot.id}-${i}`}
            ref={(el) => {
              els.current[i] = el;
            }}
            className="absolute left-0 top-0 flex flex-col items-center"
            style={{ visibility: "hidden", zIndex: me ? 2 : 1 }}
          >
            <span
              dir="auto"
              className={`chamfer-sm chamfer flex items-center gap-1 whitespace-nowrap border px-2.5 py-1 text-[13px] font-bold leading-5 ${me ? "border-transparent" : l.kind === "stop" ? "border-transparent bg-petrol text-white" : "border-line bg-card text-petrol"}`}
              style={me ? { background: accent, color: ink } : undefined}
            >
              {(l.kind === "stop" || (me && shot.id === "buses")) && <Icon name="bus" size={14} />}
              {l.text}
            </span>
            <span className="h-5 w-0.5" style={{ background: me ? accent : "#003e51" }} />
            <span className="h-2.5 w-2.5 rounded-full border-2 border-white" style={{ background: me ? accent : "#003e51" }} />
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- drone camera ---------------- */

const lerpAngle = (a: number, b: number, t: number) => {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * t;
};

function poseFromCamera(cam: Vector3, target: Vector3): Pose {
  const o = cam.clone().sub(target);
  const dist = Math.max(1, o.length());
  return {
    tx: target.x,
    tz: target.z,
    dist,
    elev: Math.asin(Math.min(1, Math.max(-1, o.y / dist))) / D2R,
    bearing: Math.atan2(o.x, -o.z) / D2R,
  };
}

function Drone({
  shot,
  groundY,
  reducedMotion,
  recall,
  onUserMove,
}: {
  shot: Shot;
  groundY: number;
  reducedMotion: boolean;
  recall: number;
  onUserMove: (m: boolean) => void;
}) {
  const { camera, size } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const aspect = size.width / Math.max(1, size.height);
  // the wide view of the route, then (bus, parking) the graduate's own spot up close
  const legs = useMemo(() => poses(shot, aspect), [shot, aspect]);
  const goal = legs[legs.length - 1];
  const flight = useRef<{ from: Pose; to: Pose; t: number; arc: number; secs: number } | null>(null);
  const queue = useRef<Pose[]>([]);
  const hold = useRef(0);
  const pose = useRef<Pose | null>(null);
  const userDriving = useRef(false);
  const target = useMemo(() => new Vector3(), []);

  const fly = (from: Pose | null, route: Pose[]) => {
    userDriving.current = false;
    onUserMove(false);
    const to = reducedMotion ? route[route.length - 1] : route[0];
    queue.current = reducedMotion ? [] : route.slice(1);
    hold.current = 0;
    if (!from || reducedMotion) {
      // first open: rise in from a high, wide view; reduced motion: cut straight to the shot
      if (reducedMotion) {
        flight.current = null;
        pose.current = { ...to };
        return;
      }
      from = { ...to, dist: to.dist * 2.4, elev: 72, bearing: to.bearing - 70 };
    }
    const travel = Math.hypot(to.tx - from.tx, to.tz - from.tz);
    flight.current = { from, to, t: 0, arc: Math.min(0.5, travel / 1200), secs: FLIGHT_S };
    pose.current = { ...from };
  };

  // a new station (or a resized viewport) starts a flight from wherever the drone is
  useEffect(() => {
    fly(pose.current ?? lastPose, legs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [legs]);

  // "رجّعني"
  useEffect(() => {
    if (!recall) return;
    fly(poseFromCamera(camera.position, controls.current?.target ?? target), [goal]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recall]);

  useEffect(
    () => () => {
      if (pose.current) lastPose = { ...pose.current };
    },
    [],
  );

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const c = controls.current;
    if (userDriving.current) {
      if (c) pose.current = poseFromCamera(camera.position, c.target);
      return;
    }
    const f = flight.current;
    let p = pose.current;
    if (!p) return;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.secs);
      const k = easeInOutCubic(f.t);
      p = {
        tx: f.from.tx + (f.to.tx - f.from.tx) * k,
        tz: f.from.tz + (f.to.tz - f.from.tz) * k,
        dist: (f.from.dist + (f.to.dist - f.from.dist) * k) * (1 + f.arc * Math.sin(Math.PI * k)),
        elev: f.from.elev + (f.to.elev - f.from.elev) * k,
        bearing: lerpAngle(f.from.bearing, f.to.bearing, k),
      };
      if (f.t >= 1) flight.current = null;
    } else if (queue.current.length) {
      // a short look at the whole route, then down to the graduate's spot
      hold.current += dt;
      if (hold.current > 1.4) {
        const next = queue.current.shift()!;
        hold.current = 0;
        flight.current = { from: { ...p }, to: next, t: 0, arc: 0, secs: 4.5 };
      }
    } else if (!reducedMotion) {
      // a slow drone orbit around the place once it has arrived
      p = { ...p, bearing: p.bearing + DRIFT_DEG_S * dt };
    }
    pose.current = p;
    const [x, y, z] = camPos(p, groundY);
    camera.position.set(x, y, z);
    target.set(p.tx, groundY, p.tz);
    camera.lookAt(target);
    if (c) c.target.copy(target);
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.12}
      minDistance={60}
      maxDistance={1800}
      maxPolarAngle={80 * D2R}
      screenSpacePanning={false}
      onStart={() => {
        userDriving.current = true;
        flight.current = null;
        onUserMove(true);
      }}
      onChange={() => {
        // keep people over the campus: no wandering off to load the rest of the world
        const t = controls.current?.target;
        if (!t) return;
        const r = Math.hypot(t.x, t.z);
        if (r > 1100) t.multiplyScalar(1100 / r);
        t.y = groundY;
      }}
    />
  );
}

/* ---------------- scene ---------------- */

export default function GoogleScene(props: SceneProps) {
  const { apiKey, shot, accent, reducedMotion, recall, onUserMove, onAttributions, onProgress, onFail } = props;
  const [groundY, setGroundY] = useState(0);
  const [version, setVersion] = useState(0);
  const tilesRoot = useRef<Object3D | null>(null);
  const test = !apiKey;
  const labelEls = useRef<(HTMLDivElement | null)[]>([]);

  // heights above the pitch, read off the loaded tiles; refreshed as finer tiles arrive
  const heights = useMemo(() => {
    const cache = new Map<string, number>();
    return (x: number, z: number) => {
      const root = tilesRoot.current;
      if (!root) return 0;
      const k = `${Math.round(x)}:${Math.round(z)}`;
      const c = cache.get(k);
      if (c !== undefined) return c;
      const y = hitY(root, x, z, groundY + 600);
      // ignore roofs and trees that are way above the street (the line would float)
      const h = y === null ? 0 : Math.max(-30, Math.min(25, y - groundY));
      cache.set(k, h);
      return h;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groundY, version]);

  const lastBump = useRef(0);
  const onLoaded = useMemo(
    () => () => {
      const now = performance.now();
      if (now - lastBump.current < 1500) return;
      lastBump.current = now;
      setVersion((v) => (v < 6 ? v + 1 : v));
    },
    [],
  );

  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{ fov: FOV, near: 2, far: 30000, position: [0, 900, 900] }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }}
      >
        {/* hazy Gulf sky; the fog melts the far tiles into it so the horizon never ends in a hard edge */}
        <color attach="background" args={[SKY]} />
        <fog attach="fog" args={[SKY, 2200, 9000]} />
        {test ? (
          <TestGround />
        ) : (
          <Tiles
            apiKey={apiKey}
            rootRef={tilesRoot}
            onGround={setGroundY}
            onAttributions={onAttributions}
            onProgress={onProgress}
            onFail={onFail}
            onLoaded={onLoaded}
          />
        )}
        <group position-y={groundY}>
          <Area shot={shot} accent={accent} heights={heights} version={version} />
          <Route shot={shot} accent={accent} heights={heights} version={version} reducedMotion={reducedMotion} />
          <LabelProjector shot={shot} heights={heights} els={labelEls} />
        </group>
        <Drone shot={shot} groundY={groundY} reducedMotion={reducedMotion} recall={recall} onUserMove={onUserMove} />
      </Canvas>
      <LabelLayer shot={shot} accent={accent} els={labelEls} />
    </div>
  );
}
