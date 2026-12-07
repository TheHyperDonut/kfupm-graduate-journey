import type { Layout, Marcher, Zone } from "@/lib/stadium";
import type { Pt, StadiumFile } from "@/lib/types";
import type { StadiumMode } from "./StadiumView";
import type { Palette } from "./theme";

/** Everything a stadium renderer (2D or 3D) needs for one frame. */
export interface SceneSpec {
  st: StadiumFile;
  mode: StadiumMode;
  layout: Layout;
  zone?: Zone;
  seat?: Pt;
  path: Pt[];
  head: number; // metres along `path` (personal walk) or the march route
  marchers: Marcher[];
  showCampus: boolean;
  gatheringId: string;
  exitName: string;
  palette: Palette;
  /** Metres along `path` where certificates are handed out (march mode). */
  certAt: number;
  /** How far behind the head of the procession the graduate walks (march mode). */
  myOffset: number;
  myName: string;
  myCollege: string;
}

/** The graduate's own distance along the march route. */
export const myDistance = (s: SceneSpec) => s.head - s.myOffset;

/** Track outline ("stadium" shape) as SVG path, centred at 0,0, y up → we flip in the renderer. */
export function stadiumShapePath(halfStraight: number, r: number): string {
  const a = halfStraight;
  return `M ${-a} ${-r} L ${a} ${-r} A ${r} ${r} 0 0 1 ${a} ${r} L ${-a} ${r} A ${r} ${r} 0 0 1 ${-a} ${-r} Z`;
}
