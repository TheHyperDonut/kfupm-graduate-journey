/**
 * Shared contract for the unified 3D campus map (issue #32).
 *
 * Coordinates: metres in the stadium plan frame of `stadium.json`:
 * x east, y north, centre of the pitch at (0,0). In three.js this is
 * (x, up, z = -y); use `v3()` from ./geo.
 *
 * Every layer receives one `CampusCtx` and decides from `ctx.shot` what to
 * show, highlight and animate. Layers never fetch data themselves.
 */
import type { MutableRefObject } from "react";
import type { Me } from "@/lib/personalize";
import type { Layout, Marcher, Zone } from "@/lib/stadium";
import type { AppData, Pt } from "@/lib/types";
import type { SceneSpec } from "../stadium/scene";
import type { CampusPalette } from "./palette";

/* ---------------- campus.json ---------------- */

export type BuildingKind = "academic" | "sports" | "residence" | "service" | "mosque" | "landmark" | "school";

export interface CampusBuilding {
  id: string;
  /** Arabic label; omit for unlabelled background buildings. */
  label?: string;
  en?: string;
  /** Closed polygon, counter-clockwise, no repeated last point. */
  footprint: Pt[];
  /** Metres above ground. */
  height: number;
  kind: BuildingKind;
}

export type RoadKind = "highway" | "primary" | "secondary" | "service" | "footway";

export interface CampusRoad {
  id: string;
  name?: string;
  en?: string;
  kind: RoadKind;
  /** Carriageway width in metres. */
  width: number;
  /** Centre line. */
  path: Pt[];
}

export interface CampusLot {
  /** Matches the ids the stations use: "P71", "P74", "P1", "P54", "P60", "P59", "سكن-ذكر", "سكن-أنثى". */
  id: string;
  label: string;
  en: string;
  polygon: Pt[];
  /** Direction of the parking rows, degrees from east (counter-clockwise). */
  rowAngle?: number;
  /** Rough fill 0..1 used to scatter parked cars. */
  fill?: number;
}

export interface CampusStop {
  id: string; // "303", "P1-stop", "female-housing-stop", "male-housing-stop", "stadium-drop-male", "stadium-drop-female"
  label: string;
  en: string;
  x: number;
  y: number;
}

export interface CampusBusRoute {
  id: string;
  /** transport.json group keys this route serves. */
  groups: ("male-commuter" | "male-resident" | "female-commuter" | "female-resident")[];
  from: string; // CampusStop id
  to: string; // CampusStop id (drop-off at the stadium)
  path: Pt[];
}

export interface CampusData {
  note: string;
  attribution: string;
  /** World extent to draw the ground, in metres. */
  bounds: { x0: number; x1: number; y0: number; y1: number };
  buildings: CampusBuilding[];
  roads: CampusRoad[];
  lots: CampusLot[];
  stops: CampusStop[];
  busRoutes: CampusBusRoute[];
  /** Landscaping. */
  palms: Pt[];
  lawns: Pt[][];
  /** Plazas / paved hardscape polygons around the stadium. */
  plazas: Pt[][];
  /** Driving route from the campus entrance to each lot (for the parking shot), keyed by lot id. */
  driveIn: Record<string, Pt[]>;
  /** Walk from each drop-off stop to the graduate gathering building, keyed by stop id. */
  walkFromStop: Record<string, Pt[]>;
  /** Family meeting points outside the exits, keyed by gender value "ذكر" | "أنثى". */
  meeting: Record<string, { x: number; y: number; label: string; en: string }>;
  /** Optional: the KFUPM water tower / landmark positions for orientation. */
  landmarks: { id: string; label: string; en: string; x: number; y: number; kind: "tower" | "minaret" | "sign" }[];
}

/* ---------------- shots ---------------- */

export type ShotId = "overview" | "parking" | "buses" | "gate" | "seat" | "march" | "exit";

/** Camera framing for one shot. Distance is solved from `half` and the viewport, like Stadium3D. */
export interface ShotFrame {
  target: [number, number, number]; // three.js coords
  half: number; // metres that must fit across the narrow side, half-width
  elev: number; // degrees above the horizon
  azim: number; // degrees; 0 = camera due east of target, +90 = south
}

/* ---------------- the context every layer receives ---------------- */

export type TransportKey = "male-commuter" | "male-resident" | "female-commuter" | "female-resident";

export interface CampusRoutes {
  /** Campus entrance → the graduate's lot. */
  drive: Pt[];
  /** The graduate's bus: pickup stop → stadium drop-off. */
  bus: Pt[];
  /** Drop-off / lot → gathering building → gate → march start. */
  walkToGate: Pt[];
  /** Gate → seat (the existing guidePath). */
  toSeat: Pt[];
  /** stadium.json march_route. */
  march: Pt[];
  /** Seat → exit → family meeting point. */
  exit: Pt[];
}

export interface CampusCtx {
  data: AppData;
  me: Me;
  campus: CampusData;
  layout: Layout;
  shot: ShotId;
  palette: CampusPalette;
  night: boolean;
  reducedMotion: boolean;
  /** Graduate's college colour (highlights lot, routes, zone, marchers). */
  accent: string;
  gender: "male" | "female";
  transport: TransportKey;
  myLot?: CampusLot;
  myStop?: CampusStop;
  myDrop?: CampusStop;
  myBus?: CampusBusRoute;
  /** stadium.json gate the graduate enters (gate 3 for graduates). */
  myGateId: number;
  gatheringId: string;
  zone?: Zone;
  seat?: Pt;
  routes: CampusRoutes;
  marchers: Marcher[];
  /** The ready-made stadium SceneSpec, so Stadium3D's parts (Seats, Stage, Marchers...) drop in unchanged. */
  stadium: SceneSpec;
  /** 0..1 shared clock for the current shot's story animation (looping walker / bus / car). */
  story: MutableRefObject<number>;
}
