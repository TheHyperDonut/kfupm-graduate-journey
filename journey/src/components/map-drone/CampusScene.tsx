"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PCFShadowMap, Vector3 } from "three";
import Atmosphere from "./Atmosphere";
import CameraDirector from "./camera/CameraDirector";
import type { GuideRun } from "./guide";
import GuideWalk from "./layers/GuideWalk";
import Buildings from "./layers/Buildings";
import Ground from "./layers/Ground";
import Lots from "./layers/Lots";
import RealCampus from "./layers/RealCampus";
import StadiumLayer from "./layers/StadiumLayer";
import Story from "./layers/Story";
import Vegetation from "./layers/Vegetation";
import type { CampusCtx } from "./types";

/**
 * Quality ladder for PerformanceMonitor. Each drop in frame rate takes one step:
 * resolution first, then a smaller shadow map, then no shadows at all.
 */
const QUALITY: { dpr: number; shadow: number }[] = [
  { dpr: 1.5, shadow: 2048 },
  { dpr: 1.25, shadow: 2048 },
  { dpr: 1.25, shadow: 1024 },
  { dpr: 1, shadow: 1024 },
  { dpr: 1, shadow: 0 },
];

/** Touch-first or narrow screen: start lower on the quality ladder. */
function isPhone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
}

/** Seconds for one loop of the shot's story animation (car parks, bus drives, graduate walks). */
const STORY_SECONDS = 9;

function StoryClock({ ctx }: { ctx: CampusCtx }) {
  useEffect(() => {
    ctx.story.current = 0;
  }, [ctx.shot, ctx.story]);
  useFrame((_, dt) => {
    ctx.story.current = (ctx.story.current + Math.min(dt, 0.05) / STORY_SECONDS) % 1;
  });
  return null;
}

/** Tells the DOM north arrow how far north is turned on screen (clockwise degrees). */
function HeadingReporter() {
  const last = useRef(999);
  const dir = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    camera.getWorldDirection(dir);
    if (dir.x * dir.x + dir.z * dir.z < 1e-6) return;
    const bearing = (Math.atan2(dir.x, -dir.z) * 180) / Math.PI; // clockwise from north
    const deg = Math.round(-bearing);
    if (Math.abs(deg - last.current) < 1) return;
    last.current = deg;
    window.dispatchEvent(new CustomEvent("campus:heading", { detail: deg }));
  });
  return null;
}

/**
 * Compile every shader once, before the first frame, instead of one by one while the
 * camera is already flying in (that is what made the opening flight hitch).
 */
function Precompile() {
  const { gl, scene, camera } = useThree();
  useLayoutEffect(() => {
    try {
      gl.compile(scene, camera);
    } catch {
      /* best effort */
    }
  }, [gl, scene, camera]);
  return null;
}

/**
 * The one campus scene. Every station renders this with a different `ctx.shot`;
 * only the camera and the highlights change.
 *
 * Memoised: the app re-renders every second (countdown clock) and the procession
 * clock ticks every frame, but the scene reads the moving parts from refs and the
 * shared scene object, so it only re-renders when ctx, recall or the stage phase change.
 */
function CampusScene({
  ctx,
  recall,
  onUserMove,
  guide = null,
  onGuideProgress,
  onGuideArrive,
  onGuideCancel,
}: {
  ctx: CampusCtx;
  recall: number;
  onUserMove: (moved: boolean) => void;
  beat?: number;
  guide?: GuideRun | null;
  onGuideProgress?: (pct: number) => void;
  onGuideArrive?: () => void;
  onGuideCancel?: () => void;
}) {
  const p = ctx.palette;
  // start sharp; a slow GPU steps down one rung at a time and climbs back when there is headroom.
  // Phones start at 1x with no sun shadows (the shadow pass draws every tree, palm and building a
  // second time) and only earn 1024 shadows back if they hold the frame rate; never past 1x.
  const [floor] = useState(isPhone);
  const [level, setLevel] = useState(() => (floor ? 4 : 0));
  const q = QUALITY[level];
  return (
    <Canvas
      dpr={q.dpr}
      shadows={{ type: PCFShadowMap }}
      camera={{ position: [420, 360, 260], fov: 42, near: 2, far: 5000 }}
      // log depth + a 2 m near plane: the flat layers (ground, roads, lots, track) sit a few cm apart
      // and z-fought into flicker from drone height with a linear buffer
      gl={{ antialias: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }}
    >
      <PerformanceMonitor
        bounds={() => [38, 58]}
        flipflops={4}
        onDecline={() => setLevel((l) => Math.min(QUALITY.length - 1, l + 1))}
        onIncline={() => setLevel((l) => Math.max(floor ? 3 : 0, l - 1))}
      />
      <color attach="background" args={[p.sky]} />
      <Atmosphere p={p} night={ctx.night} shadowSize={q.shadow} />
      <StoryClock ctx={ctx} />
      <HeadingReporter />

      <Ground ctx={ctx} />
      {/* the real campus (OSM, baked from KFUPM-campus.glb) in place of the generated city, roads and blocks */}
      <RealCampus ctx={ctx} />
      <Lots ctx={ctx} />
      <Buildings ctx={ctx} labelsOnly />
      <Vegetation ctx={ctx} />
      <StadiumLayer ctx={ctx} />
      <Story ctx={ctx} guiding={!!guide} />
      {guide && onGuideProgress && onGuideArrive && <GuideWalk ctx={ctx} guide={guide} onProgress={onGuideProgress} onArrive={onGuideArrive} />}

      <CameraDirector ctx={ctx} recall={recall} onUserMove={onUserMove} guide={guide} onGuideCancel={onGuideCancel} />
      <Precompile />
    </Canvas>
  );
}

export default memo(CampusScene);

