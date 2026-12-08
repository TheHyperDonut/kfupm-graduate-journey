import type { Pt } from "@/lib/types";

/**
 * One "وديني لمقعدي" walk: gate 3 → the graduate's seat. A plain mutable object shared by
 * the walker (which advances `dist`) and the camera (which follows it), so the walk runs
 * every frame without React re-renders.
 */
export interface GuideRun {
  run: number;
  path: Pt[];
  len: number;
  /** Metres walked so far. */
  dist: number;
  arrived: boolean;
}

/** Walking speed of the guided walk, metres per second (brisk, sped up for the demo). */
export const GUIDE_SPEED = 12;
