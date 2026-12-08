"use client";

import { OrbitControls } from "@react-three/drei";
import type { CampusCtx } from "../types";

/** STUB: replaced by its owner agent. */
export default function CameraDirector({ ctx, recall, onUserMove }: { ctx: CampusCtx; recall: number; onUserMove: (moved: boolean) => void }) {
  void ctx;
  void recall;
  void onUserMove;
  return <OrbitControls makeDefault />;
}
