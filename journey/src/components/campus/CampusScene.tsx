"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import CameraDirector from "./camera/CameraDirector";
import Buildings from "./layers/Buildings";
import Ground from "./layers/Ground";
import Lots from "./layers/Lots";
import Roads from "./layers/Roads";
import StadiumLayer from "./layers/StadiumLayer";
import Story from "./layers/Story";
import Vegetation from "./layers/Vegetation";
import type { CampusCtx } from "./types";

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

/**
 * The one campus scene. Every station renders this with a different `ctx.shot`;
 * only the camera and the highlights change.
 */
export default function CampusScene({ ctx, recall, onUserMove }: { ctx: CampusCtx; recall: number; onUserMove: (moved: boolean) => void }) {
  const p = ctx.palette;
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [420, 360, 260], fov: 42, near: 0.5, far: 4000 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={[p.sky]} />
      <fog attach="fog" args={[p.sky, 700, 2600]} />
      <hemisphereLight args={p.hemi} />
      <directionalLight position={[120, 260, 90]} intensity={p.sun} />
      <StoryClock ctx={ctx} />

      <Ground ctx={ctx} />
      <Roads ctx={ctx} />
      <Lots ctx={ctx} />
      <Buildings ctx={ctx} />
      <Vegetation ctx={ctx} />
      <StadiumLayer ctx={ctx} />
      <Story ctx={ctx} />

      <CameraDirector ctx={ctx} recall={recall} onUserMove={onUserMove} />
    </Canvas>
  );
}
