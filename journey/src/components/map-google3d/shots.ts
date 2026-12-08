/**
 * What each map station shows on the real campus: the route, the labels and the
 * drone shot that frames them. Everything comes from the same CampusCtx the
 * campus-3d map uses, so positions stay in one place (campus.json / stadium.json).
 */
import { isEn } from "@/lib/i18n";
import type { Pt } from "@/lib/types";
import { centroid } from "../campus/geo";
import type { CampusCtx, ShotId } from "../campus/types";
import { xz } from "./warp";

const L = (ar: string, en: string) => (isEn() ? en : ar);

export interface MapLabel {
  at: Pt;
  text: string;
  /** "me": the graduate's own place (college colour); "place": context; "stop": a bus stop pin. */
  kind: "me" | "place" | "stop";
}

export interface Shot {
  id: ShotId;
  route: Pt[];
  /** A closed outline to highlight (the lot, the seating zone). */
  area?: Pt[];
  labels: MapLabel[];
  /** Plan points that must be on screen when the flight ends. */
  focus: Pt[];
  /** Degrees above the horizon. */
  elev: number;
  /** Camera bearing, degrees clockwise from north (where the drone sits, looking back). */
  bearing: number;
  /** Never frame tighter than this half-size in metres. */
  minHalf: number;
  /** Optional last leg: after showing the whole route, the drone settles on this spot. */
  finale?: { at: Pt; minHalf: number; elev: number; focus?: Pt[] };
}

const rect = (r: { x0: number; x1: number; y0: number; y1: number }): Pt[] => [
  { x: r.x0, y: r.y0 },
  { x: r.x1, y: r.y0 },
  { x: r.x1, y: r.y1 },
  { x: r.x0, y: r.y1 },
];

export function buildShot(ctx: CampusCtx): Shot {
  const st = ctx.data.stadium;
  const { routes, me } = ctx;
  const gate = st.gates.find((g) => g.id === ctx.myGateId);
  const gathering = st.buildings.find((b) => b.id === ctx.gatheringId);
  const stadiumLabel: MapLabel = { at: { x: 0, y: 0 }, text: L("الاستاد", "Stadium"), kind: "place" };
  const gateLabel: MapLabel | null = gate ? { at: gate, text: L(`البوابة ${gate.id}`, `Gate ${gate.id}`), kind: "place" } : null;

  switch (ctx.shot) {
    case "parking": {
      const lot = ctx.myLot;
      const code = lot && /^P\d/.test(lot.id) ? lot.id : "";
      const route = routes.drive;
      const labels: MapLabel[] = [stadiumLabel];
      if (lot) labels.push({ at: centroid(lot.polygon), text: code ? L(`موقفك ${code}`, `Your lot ${code}`) : isEn() ? lot.en : lot.label, kind: "me" });
      if (route.length > 1) labels.push({ at: route[0], text: L("مدخل الجامعة", "Campus entrance"), kind: "place" });
      return {
        id: "parking",
        route,
        area: lot?.polygon,
        labels,
        focus: [...route, ...(lot?.polygon ?? []), { x: 0, y: 0 }],
        elev: 42,
        bearing: 200,
        minHalf: 160,
        finale: lot ? { at: centroid(lot.polygon), focus: lot.polygon, minHalf: 70, elev: 40 } : undefined,
      };
    }
    case "buses": {
      const route = routes.bus;
      const labels: MapLabel[] = [stadiumLabel];
      if (ctx.myStop) labels.push({ at: ctx.myStop, text: L(`تركب من ${ctx.myStop.label}`, `Board at ${ctx.myStop.en}`), kind: "me" });
      if (ctx.myDrop) labels.push({ at: ctx.myDrop, text: L("تنزل هنا", "Get off here"), kind: "place" });
      // every stop this graduate's buses use, so they can see the other pickups too
      const gender = ctx.gender;
      const used = new Set<string>();
      for (const r of ctx.campus.busRoutes) if (r.groups.some((g) => g.startsWith(`${gender}-`))) used.add(r.from);
      for (const st0 of ctx.campus.stops) {
        if (!used.has(st0.id) || st0.id === ctx.myStop?.id) continue;
        labels.push({ at: st0, text: isEn() ? st0.en : st0.label, kind: "stop" });
      }
      return {
        id: "buses",
        route,
        labels,
        focus: [...route, ...labels.filter((l) => l.kind !== "place").map((l) => l.at)],
        elev: 45,
        bearing: 190,
        minHalf: 180,
        finale: ctx.myStop ? { at: ctx.myStop, minHalf: 75, elev: 38 } : undefined,
      };
    }
    case "gate": {
      const route = routes.walkToGate;
      const labels: MapLabel[] = [];
      if (gathering)
        labels.push({ at: gathering, text: L(`تجمّع ب${gathering.label}`, `Gather at ${gathering.label.replace(/\D+/g, "Building ")}`), kind: "me" });
      if (gateLabel) labels.push(gateLabel);
      return { id: "gate", route, labels, focus: [...route, ...(gathering ? [gathering] : [])], elev: 48, bearing: 150, minHalf: 110 };
    }
    case "seat": {
      const zone = ctx.zone;
      const route = routes.toSeat;
      const labels: MapLabel[] = [];
      const at = ctx.seat ?? (zone ? { x: (zone.x0 + zone.x1) / 2, y: (zone.y0 + zone.y1) / 2 } : { x: 0, y: 0 });
      labels.push({
        at,
        text:
          me.row && me.seat
            ? L(`مقعدك · الصف ${me.row}`, `Your seat · row ${me.row}`)
            : zone
              ? L(`منطقتك ${zone.code}`, `Your zone ${zone.code}`)
              : L("مقعدك", "Your seat"),
        kind: "me",
      });
      if (gateLabel) labels.push(gateLabel);
      return { id: "seat", route, area: zone ? rect(zone) : undefined, labels, focus: [...route, at], elev: 55, bearing: 125, minHalf: 95 };
    }
    case "march": {
      const route = routes.march;
      const p = st.points;
      const labels: MapLabel[] = [
        { at: p.march_start, text: L("تبدأ المسيرة هنا", "The march starts here"), kind: "me" },
        { at: p.march_exit, text: L("وتطلع من هنا", "And leaves here"), kind: "place" },
      ];
      return { id: "march", route, labels, focus: route, elev: 50, bearing: 135, minHalf: 100 };
    }
    case "exit":
    default: {
      const route = routes.exit;
      const meet = ctx.campus.meeting[me.profile.gender];
      const ex = st.exits.find((e) => e.gender === me.profile.gender) ?? st.exits[0];
      const labels: MapLabel[] = [];
      if (ex) labels.push({ at: ex, text: me.exit || ex.name, kind: "place" });
      if (meet) labels.push({ at: meet, text: L("أهلك يستنونك هنا", "Your family waits here"), kind: "me" });
      return { id: "exit", route, labels, focus: route.length ? route : [{ x: 0, y: 0 }], elev: 45, bearing: 160, minHalf: 110 };
    }
  }
}

/* ---------------- framing ---------------- */

export const FOV = 40;
const D2R = Math.PI / 180;

export interface Pose {
  /** Ground point the drone looks at (x east, z south). */
  tx: number;
  tz: number;
  dist: number;
  elev: number; // degrees
  bearing: number; // degrees clockwise from north
}

/** Solves the drone pose so the shot's points fill a viewport of this aspect. */
export function frame(shot: Shot, aspect: number): Pose {
  const pts = shot.focus.map(xz);
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const [x, z] of pts) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const tx = (x0 + x1) / 2;
  const tz = (z0 + z1) / 2;
  let r = 0;
  for (const [x, z] of pts) r = Math.max(r, Math.hypot(x - tx, z - tz));
  const half = Math.max(shot.minHalf, r * 1.15 + 30);
  const t = Math.tan((FOV / 2) * D2R);
  // portrait phones: the narrow side is horizontal
  const dist = half / (t * Math.min(1, aspect)) / (0.65 + 0.35 * Math.sin(shot.elev * D2R));
  return { tx, tz, dist, elev: shot.elev, bearing: shot.bearing };
}

/** The drone's stops for a shot: the whole route, then (if any) the graduate's own spot up close. */
export function poses(shot: Shot, aspect: number): Pose[] {
  const wide = frame(shot, aspect);
  if (!shot.finale) return [wide];
  const f = shot.finale;
  const [x, z] = xz(f.at);
  // sit on the far side of the spot from the stadium, so the stadium is in the background
  const bearing = (Math.atan2(x, -z) * 180) / Math.PI;
  const near = frame({ ...shot, focus: f.focus ?? [f.at], minHalf: f.minHalf, elev: f.elev, bearing }, aspect);
  return [wide, near];
}

/** Camera position for a pose. */
export function camPos(p: Pose, groundY = 0): [number, number, number] {
  const e = p.elev * D2R;
  const b = p.bearing * D2R;
  return [p.tx + Math.sin(b) * Math.cos(e) * p.dist, groundY + Math.sin(e) * p.dist, p.tz - Math.cos(b) * Math.cos(e) * p.dist];
}
