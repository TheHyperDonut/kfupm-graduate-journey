import { isEn } from "@/lib/i18n";
import type { CampusCtx } from "../campus/types";
import { bearing, centroid, fromStadium, type LngLat, metres, stadiumLine, stadiumRect, STADIUM_CENTER } from "./geo";
import places from "./places.json";

const L = (ar: string, en: string) => (isEn() ? en : ar);

export interface Area {
  id: string;
  ring: LngLat[];
  color: string;
  /** The graduate's own lot / zone / building: drawn solid with a white outline. */
  mine?: boolean;
  /** Lift it a few metres (open ground only: a lift inside a building would fight its walls). */
  raise?: boolean;
  /** A real building drawn in this colour in place of the plain OSM block. */
  building?: boolean;
}

export interface Label {
  at: LngLat;
  text: string;
  kind: "me" | "place";
}

export type MoverKind = "car" | "bus" | "walk" | "march";

export interface Shot {
  /** Main route in the college colour. */
  route: LngLat[];
  /** Secondary walk, dashed. */
  walk: LngLat[];
  areas: Area[];
  labels: Label[];
  /** Points the camera must fit. */
  focus: LngLat[];
  /** Compass heading the drone faces when it settles. */
  heading: number;
  pitch: number;
  mover?: { path: LngLat[]; kind: MoverKind };
}

type Ring = number[][];
const ring = (r: Ring | undefined): LngLat[] | undefined => r?.map((p) => [p[0], p[1]] as LngLat);
const LOTS = places.lots as Record<string, Ring>;
const STOPS = places.stops as Record<string, number[]>;
const DRIVE = places.drive as Record<string, Ring>;
const BUS = places.bus as Record<string, Ring>;
const GATE3 = places.gates["3"] as LngLat;

/** Compass heading of the pitch's long axis (stadium x axis). */
const AXIS = 90 - places.stadium.rotation;

function lotRing(ctx: CampusCtx): LngLat[] | undefined {
  const lot = ctx.myLot;
  if (!lot) return undefined;
  return ring(LOTS[lot.id]) ?? stadiumLine(lot.polygon);
}

function stopAt(id: string | undefined, fallback?: { x: number; y: number }): LngLat | undefined {
  const real = id ? STOPS[id] : undefined;
  if (real) return [real[0], real[1]];
  return fallback ? fromStadium(fallback) : undefined;
}

/** The gathering building: B54 from OSM, the other from stadium.json's plan. */
function gathering(ctx: CampusCtx): { ring: LngLat[]; label: string } | undefined {
  const st = ctx.data.stadium;
  const b = st.buildings.find((x) => x.id === ctx.gatheringId);
  if (!b) return undefined;
  const real = ring((places.buildings as Record<string, Ring>)[b.id]);
  return {
    ring: real ?? stadiumRect({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, y0: b.y - b.h / 2, y1: b.y + b.h / 2 }),
    label: b.label,
  };
}

function headingAlong(path: LngLat[]): number {
  if (path.length < 2) return AXIS - 90;
  // look from a little before the end towards the end, so the drone faces where you are going
  const end = path[path.length - 1];
  const from = path[Math.max(0, Math.floor(path.length * 0.4))];
  return bearing(from, end);
}

export function buildShot(ctx: CampusCtx): Shot {
  const { me, shot, accent } = ctx;
  const st = ctx.data.stadium;
  const stadiumLabel: Label = { at: STADIUM_CENTER, text: L("الاستاد", "Stadium"), kind: "place" };

  switch (shot) {
    case "parking": {
      const lot = lotRing(ctx);
      const id = ctx.myLot?.id ?? "";
      const route = ring(DRIVE[id]) ?? stadiumLine(ctx.routes.drive);
      const code = /^P\d/.test(id) ? id : isEn() ? (ctx.myLot?.en ?? "Your lot") : (ctx.myLot?.label ?? "موقفك");
      const stop = stopAt(ctx.myStop?.id, ctx.myStop);
      const labels: Label[] = [stadiumLabel];
      if (lot) labels.push({ at: centroid(lot), text: L(`موقفك ${code}`, `Your lot ${code}`), kind: "me" });
      if (stop && ctx.myStop) labels.push({ at: stop, text: isEn() ? ctx.myStop.en : ctx.myStop.label, kind: "place" });
      return {
        route,
        walk: lot && stop ? [centroid(lot), stop] : [],
        areas: lot ? [{ id, ring: lot, color: accent, mine: true, raise: true }] : [],
        labels,
        focus: [...(lot ?? []), ...route.slice(Math.floor(route.length * 0.5))],
        heading: headingAlong(route),
        pitch: 55,
        mover: route.length > 1 ? { path: route, kind: "car" } : undefined,
      };
    }

    case "buses": {
      const route = ring(BUS[ctx.myBus?.id ?? ""]) ?? stadiumLine(ctx.routes.bus);
      const from = stopAt(ctx.myStop?.id, ctx.myStop);
      const to = stopAt(ctx.myDrop?.id, ctx.myDrop);
      const g = gathering(ctx);
      const labels: Label[] = [stadiumLabel];
      // every pickup stop of this ceremony (men and women have separate ones), the graduate's own on top
      const side = ctx.gender;
      const pickups = new Set(ctx.campus.busRoutes.filter((r) => r.groups.some((k) => k.startsWith(`${side}-`))).map((r) => r.from));
      for (const id of pickups) {
        if (id === ctx.myStop?.id) continue;
        const st = ctx.campus.stops.find((x) => x.id === id);
        const at = stopAt(id, st);
        if (st && at) labels.push({ at, text: isEn() ? st.en : st.label, kind: "place" });
      }
      if (to) labels.push({ at: to, text: L("ينزّلك هنا", "Drops you here"), kind: "place" });
      if (from && ctx.myStop) labels.push({ at: from, text: L(`تركب من ${ctx.myStop.label}`, `Board at ${ctx.myStop.en}`), kind: "me" });
      // the drone settles on your stop, facing the stadium, with the road route running off ahead of it
      const near = from ? route.filter((p) => metres(p, from) < 320) : route;
      const target = from ?? route[0];
      return {
        route,
        walk: to && g ? [to, centroid(g.ring)] : [],
        areas: g ? [{ id: "gathering", ring: g.ring, color: accent, building: true }] : [],
        labels,
        focus: target ? [target, ...near] : route,
        heading: target ? bearing(target, STADIUM_CENTER) : headingAlong(route),
        pitch: 60,
        mover: route.length > 1 ? { path: route, kind: "bus" } : undefined,
      };
    }

    case "gate": {
      const g = gathering(ctx);
      const drop = stopAt(ctx.myDrop?.id, ctx.myDrop);
      const gc = g ? centroid(g.ring) : undefined;
      const path = [drop, gc, GATE3].filter(Boolean) as LngLat[];
      const deadline = st.gathering[me.profile.gender]?.deadline;
      const labels: Label[] = [stadiumLabel, { at: GATE3, text: L(`البوابة ${ctx.myGateId}`, `Gate ${ctx.myGateId}`), kind: "place" }];
      if (g && gc) labels.push({ at: gc, text: deadline ? L(`تجمّع ب${g.label}`, "Gather here") : g.label, kind: "me" });
      return {
        route: path,
        walk: [],
        areas: g ? [{ id: "gathering", ring: g.ring, color: accent, mine: true, building: true }] : [],
        labels,
        focus: [...path, ...(g?.ring ?? []), STADIUM_CENTER],
        heading: headingAlong(path),
        pitch: 55,
        mover: path.length > 1 ? { path, kind: "walk" } : undefined,
      };
    }

    case "seat": {
      const mine = ctx.zone;
      // separate ceremonies: only this graduate's side of the stadium is seated tonight
      const zones = ctx.layout.zones.filter((z) => z.gender === me.profile.gender);
      const route = stadiumLine(ctx.routes.toSeat);
      const areas: Area[] = zones.map((z) => ({ id: z.code, ring: stadiumRect(z), color: z.college.color, mine: z.code === mine?.code }));
      const labels: Label[] = [];
      if (mine) labels.push({ at: centroid(stadiumRect(mine)), text: L(`منطقتك ${mine.code}`, `Your zone ${mine.code}`), kind: "me" });
      labels.push({ at: fromStadium({ x: (st.stage.x0 + st.stage.x1) / 2, y: 0 }), text: L("المنصة", "Stage"), kind: "place" });
      if (route[0]) labels.push({ at: route[0], text: L(`البوابة ${ctx.myGateId}`, `Gate ${ctx.myGateId}`), kind: "place" });
      const north = mine ? (mine.y0 + mine.y1) / 2 > 0 : me.isFemale;
      return {
        route,
        walk: [],
        areas,
        labels,
        focus: [...route, ...(mine ? stadiumRect(mine) : []), STADIUM_CENTER],
        // look across the pitch at your own stand
        heading: north ? AXIS - 90 : AXIS + 90,
        pitch: 58,
        mover: route.length > 1 ? { path: route, kind: "walk" } : undefined,
      };
    }

    case "march": {
      const route = stadiumLine(st.march_route);
      const stage = fromStadium({ x: (st.stage.x0 + st.stage.x1) / 2, y: (st.stage.y0 + st.stage.y1) / 2 });
      const stageRing = stadiumRect(st.stage);
      return {
        route,
        walk: [],
        areas: [{ id: "stage", ring: stageRing, color: "#003E51" }],
        labels: [
          { at: stage, text: L("المنصة", "Stage"), kind: "place" },
          { at: fromStadium(st.points.march_start), text: L(`كليتك تبدأ هنا`, "Your college starts here"), kind: "me" },
        ],
        focus: [...route, ...stageRing],
        // from the far end, facing the stage
        heading: AXIS + 180,
        pitch: 56,
        mover: { path: route, kind: "march" },
      };
    }

    case "exit": {
      const route = stadiumLine(ctx.routes.exit);
      const meet = ctx.campus.meeting[me.profile.gender];
      const exit = st.exits.find((x) => x.gender === me.profile.gender);
      const labels: Label[] = [];
      if (exit) labels.push({ at: fromStadium(exit), text: exit.name, kind: "place" });
      if (meet) labels.push({ at: fromStadium(meet), text: isEn() ? meet.en : meet.label, kind: "me" });
      return {
        route,
        walk: [],
        areas: [],
        labels,
        // the whole bowl, so the exit reads against the stadium it leaves
        focus: [...route, ...stadiumRect({ x0: -110, x1: 110, y0: -75, y1: 75 })],
        heading: headingAlong(route),
        pitch: 55,
        mover: route.length > 1 ? { path: route, kind: "walk" } : undefined,
      };
    }

    default: {
      const lot = lotRing(ctx);
      return {
        route: [],
        walk: [],
        areas: [],
        labels: [stadiumLabel],
        focus: [STADIUM_CENTER, ...(lot ?? [])],
        heading: AXIS - 90,
        pitch: 50,
      };
    }
  }
}

