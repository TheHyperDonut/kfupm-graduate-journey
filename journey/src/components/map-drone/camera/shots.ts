/**
 * Camera shots for the unified campus map, all computed from data.
 *
 * Every shot is a set of plan points (routes, lots, buildings) that must be on screen,
 * plus an elevation and azimuth. `fit()` solves the target and the distance so the
 * points fill the viewport on both portrait phones and wide desktops.
 *
 * Azimuth: 0 = camera due east of the target, +90 = due south (three.js +z).
 * All shots look from the east / south-east toward the stage at the west end,
 * so moving between them feels like one place.
 */
import * as THREE from "three";
import { pointAt, polyLength } from "@/lib/stadium";
import type { Pt } from "@/lib/types";
import { myDistance } from "../../stadium/scene";
import type { CampusCtx, ShotId } from "../types";

/** Must match the camera fov in CampusScene. */
export const FOV = 42;

export interface Frame {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

/** One stop of a shot: the camera flies to it, waits `hold` seconds, then moves on to the next. */
export interface ShotStep extends Frame {
  hold: number;
}

interface Fit {
  pts: Pt[];
  elev: number;
  azim: number;
  /** Extra metres of margin around the points. */
  pad: number;
  /** Never frame tighter than this half-size (metres). */
  minHalf: number;
  /** Tallest thing in the frame, so roofs and stands are not cut off. */
  tall?: number;
}

const D2R = Math.PI / 180;

const rectPts = (x0: number, x1: number, y0: number, y1: number): Pt[] => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];

/** Outer edge of the stadium bowl, from the track and stands in stadium.json. */
export function bowl(ctx: CampusCtx): Pt[] {
  const st = ctx.data.stadium;
  const r = st.track.inner_radius + st.track.width + 1.5 + st.stands.depth;
  const a = st.track.straight / 2 + r;
  return rectPts(-a, a, -r, r);
}

/** Solves target and position so every point fits the viewport. */
export function fit(f: Fit, aspect: number): Frame {
  const az = f.azim * D2R;
  const el = f.elev * D2R;
  const sa = Math.sin(az);
  const ca = Math.cos(az);
  // screen-right on the ground is (sin az, 0, -cos az); toward-camera is (cos az, 0, sin az)
  let sx0 = Infinity;
  let sx1 = -Infinity;
  let sd0 = Infinity;
  let sd1 = -Infinity;
  for (const p of f.pts) {
    const x = p.x;
    const z = -p.y;
    const sx = x * sa - z * ca;
    const sd = x * ca + z * sa;
    if (sx < sx0) sx0 = sx;
    if (sx > sx1) sx1 = sx;
    if (sd < sd0) sd0 = sd;
    if (sd > sd1) sd1 = sd;
  }
  if (!isFinite(sx0)) {
    sx0 = sx1 = sd0 = sd1 = 0;
  }
  const csx = (sx0 + sx1) / 2;
  const csd = (sd0 + sd1) / 2;
  const target = new THREE.Vector3(sa * csx + ca * csd, 0, -ca * csx + sa * csd);

  const halfW = Math.max(f.minHalf, (sx1 - sx0) / 2 + f.pad);
  const halfH = Math.max(f.minHalf * Math.sin(el), ((sd1 - sd0) / 2 + f.pad) * Math.sin(el) + (f.tall ?? 0) * Math.cos(el) * 0.5);
  const v = (FOV / 2) * D2R;
  const h = Math.atan(Math.tan(v) * aspect);
  // a little extra so the near edge (bigger in perspective) and the overlays never clip
  const dist = Math.max(halfW / Math.tan(h), halfH / Math.tan(v)) * 1.12;
  const pos = new THREE.Vector3(Math.cos(el) * ca, Math.sin(el), Math.cos(el) * sa).multiplyScalar(dist).add(target);
  return { pos, target };
}

const step = (fr: Frame, hold = 0): ShotStep => ({ ...fr, hold });

function gatheringPts(ctx: CampusCtx): Pt[] {
  const b = ctx.data.stadium.buildings.find((x) => x.id === ctx.gatheringId);
  return b ? rectPts(b.x - b.w / 2, b.x + b.w / 2, b.y - b.h / 2, b.y + b.h / 2) : [];
}

function stagePts(ctx: CampusCtx): Pt[] {
  const s = ctx.data.stadium.stage;
  return rectPts(s.x0, s.x1, s.y0, s.y1);
}

function overviewPts(ctx: CampusCtx): Pt[] {
  const c = ctx.campus;
  const pts: Pt[] = [...bowl(ctx)];
  for (const l of c.lots) pts.push(...l.polygon);
  for (const s of c.stops) pts.push(s);
  if (pts.length > 4) return pts;
  const b = c.bounds;
  return rectPts(b.x0 * 0.8, b.x1 * 0.8, b.y0 * 0.8, b.y1 * 0.8);
}

/** The wide "front of the stage" frame the march opens on and returns to. */
export function marchWide(ctx: CampusCtx, aspect: number): Frame {
  return fit({ pts: [...ctx.routes.march, ...stagePts(ctx)], elev: 40, azim: 14, pad: 10, minHalf: 45, tall: 14 }, aspect);
}

/** The steps of a shot. The last one is where the camera settles (and where "رجّعني" returns to). */
export function planFor(ctx: CampusCtx, aspect: number): ShotStep[] {
  const shot: ShotId = ctx.shot;
  const B = bowl(ctx);
  switch (shot) {
    case "overview":
      return [step(fit({ pts: overviewPts(ctx), elev: 52, azim: 32, pad: 20, minHalf: 160, tall: 30 }, aspect))];

    case "parking": {
      const lot = ctx.myLot?.polygon ?? [];
      const drive = ctx.routes.drive;
      const wide = drive.length > 1 ? [...drive, ...lot] : [...lot, ...B];
      const steps: ShotStep[] = [];
      if (wide.length) steps.push(step(fit({ pts: wide, elev: 50, azim: 30, pad: 25, minHalf: 110, tall: 20 }, aspect), 1.6));
      if (lot.length) steps.push(step(fit({ pts: lot, elev: 48, azim: 30, pad: 18, minHalf: 45, tall: 8 }, aspect)));
      return steps.length ? steps : planFor({ ...ctx, shot: "overview" }, aspect);
    }

    case "buses": {
      const bus = ctx.routes.bus;
      const stops = [ctx.myStop, ctx.myDrop].filter((s): s is NonNullable<typeof s> => !!s);
      // frame the ride itself (not the whole bowl) and look down more, so the route reads on a phone
      const pts = bus.length > 1 ? [...bus, ...stops] : [...stops, ...B];
      const steps: ShotStep[] = [step(fit({ pts, elev: 56, azim: 30, pad: 18, minHalf: 90, tall: 14 }, aspect), 2.2)];
      // then the drone drops down onto the graduate's own stop, with the start of the ride leaving it
      const at = ctx.myStop ?? (bus.length ? bus[0] : undefined);
      if (at) {
        const lead: Pt[] = [];
        for (let d = 0; d <= 60 && bus.length > 1; d += 10) lead.push(pointAt(bus, d));
        const box = rectPts(at.x - 22, at.x + 22, at.y - 22, at.y + 22);
        steps.push(step(fit({ pts: [...box, ...lead], elev: 48, azim: 30, pad: 12, minHalf: 40, tall: 12 }, aspect)));
      }
      return steps;
    }

    case "gate": {
      const gate = ctx.data.stadium.gates.find((g) => g.id === ctx.myGateId);
      // the whole walk in one frame: gathering building, gate, and the march start inside
      const start = ctx.data.stadium.points.march_start;
      const pts = [...gatheringPts(ctx), ...ctx.routes.walkToGate, ...(gate ? [gate] : []), start];
      return [step(fit({ pts: pts.length ? pts : B, elev: 50, azim: 34, pad: 22, minHalf: 70, tall: 24 }, aspect))];
    }

    case "seat": {
      const z = ctx.zone;
      const steps: ShotStep[] = [];
      const wide = z ? [...rectPts(z.x0, z.x1, z.y0, z.y1), ...stagePts(ctx)] : [...ctx.routes.toSeat, ...stagePts(ctx)];
      // settle on the zone with the stage still in frame; the close-up lives in the guided walk
      if (ctx.seat) wide.push(ctx.seat);
      steps.push(step(fit({ pts: wide.length ? wide : B, elev: 52, azim: 20, pad: 14, minHalf: 48, tall: 10 }, aspect)));
      return steps;
    }

    case "march":
      return [step(marchWide(ctx, aspect))];

    case "exit": {
      const pts = [...ctx.routes.exit, ...(ctx.seat ? [ctx.seat] : [])];
      return [step(fit({ pts: pts.length > 1 ? pts : B, elev: 48, azim: 28, pad: 18, minHalf: 70, tall: 16 }, aspect))];
    }
  }
}

/** Where the camera settles for the current shot. */
export function frameFor(ctx: CampusCtx, aspect: number): Frame {
  const p = planFor(ctx, aspect);
  const last = p[p.length - 1];
  return { pos: last.pos, target: last.target };
}

/** High above the campus, looking down: where the first flight of a visit starts. */
export function arrivalFrame(ctx: CampusCtx, aspect: number): Frame {
  const o = fit({ pts: overviewPts(ctx), elev: 52, azim: 32, pad: 20, minHalf: 160 }, aspect);
  const dist = Math.min(2100, o.pos.distanceTo(o.target) * 1.35);
  const el = 74 * D2R;
  const az = 70 * D2R;
  const pos = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(dist).add(o.target);
  return { pos, target: o.target };
}

/**
 * Where a station's drone reveal starts: lower, farther out and swung round to one side
 * of the settled frame, so the glide in orbits past the buildings and the near
 * roofs slide across the far ones (parallax) before it settles.
 */
export function revealFrame(settled: Frame): Frame {
  const off = settled.pos.clone().sub(settled.target);
  const dist = off.length();
  const el = Math.asin(THREE.MathUtils.clamp(off.y / Math.max(dist, 1e-6), -1, 1));
  const az = Math.atan2(off.z, off.x);
  const el2 = Math.max(16 * D2R, el - 17 * D2R);
  const az2 = az - 38 * D2R;
  const d2 = dist * 1.45;
  const pos = new THREE.Vector3(Math.cos(el2) * Math.cos(az2), Math.sin(el2), Math.cos(el2) * Math.sin(az2)).multiplyScalar(d2).add(settled.target);
  return { pos, target: settled.target.clone() };
}

/* ---------------- march follow-cam (no per-frame allocation) ---------------- */

export interface Chase {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  here: Pt;
  ahead: Pt;
  dir: THREE.Vector3;
  stagePos: THREE.Vector3;
  stageTarget: THREE.Vector3;
  route: Pt[] | null;
  len: number;
}

export const makeChase = (): Chase => ({
  pos: new THREE.Vector3(),
  target: new THREE.Vector3(),
  here: { x: 0, y: 0 },
  ahead: { x: 0, y: 0 },
  dir: new THREE.Vector3(),
  stagePos: new THREE.Vector3(),
  stageTarget: new THREE.Vector3(),
  route: null,
  len: 0,
});

function sampleInto(pts: Pt[], d: number, out: Pt): Pt {
  let left = Math.max(0, d);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 0;
      out.x = a.x + (b.x - a.x) * t;
      out.y = a.y + (b.y - a.y) * t;
      return out;
    }
    left -= seg;
  }
  const last = pts[pts.length - 1];
  out.x = last?.x ?? 0;
  out.y = last?.y ?? 0;
  return out;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Writes the follow-cam pose for the graduate's own marcher into `ch.pos` / `ch.target`.
 * Behind and above them along the route; as they pass the front of the stage it swings
 * round to face the stage. Returns false while they are not on the route yet (or are done).
 */
export function chaseFor(ctx: CampusCtx, ch: Chase): boolean {
  const route = ctx.routes.march;
  if (route.length < 2 || !ctx.marchers.some((m) => m.isMe)) return false;
  if (ch.route !== route) {
    ch.route = route;
    ch.len = polyLength(route);
  }
  const d = myDistance(ctx.stadium);
  if (d < 0 || d > ch.len + 4) return false;
  const here = sampleInto(route, Math.min(d, ch.len), ch.here);
  const ahead = sampleInto(route, Math.min(ch.len, d + 8), ch.ahead);
  ch.dir.set(ahead.x - here.x, 0, -(ahead.y - here.y));
  if (ch.dir.lengthSq() < 1e-4) {
    const prev = sampleInto(route, Math.max(0, d - 8), ch.ahead);
    ch.dir.set(here.x - prev.x, 0, -(here.y - prev.y));
  }
  if (ch.dir.lengthSq() < 1e-4) ch.dir.set(-1, 0, 0);
  ch.dir.normalize();

  // a drone tracking shot: well behind and above, tilted about 45 degrees, so the
  // graduate's college block reads in context instead of filling the phone
  ch.pos.set(here.x, 0, -here.y).addScaledVector(ch.dir, -48);
  ch.pos.y = 52;
  ch.target.set(here.x, 0, -here.y).addScaledVector(ch.dir, 8);

  // in front of the stage: east of the marcher, looking at the stage over their shoulder
  const s = ctx.data.stadium.stage;
  ch.stagePos.set(here.x + 62, 34, -here.y + 20);
  // aim between the stage and the graduate so both stay in the frame
  ch.stageTarget.set((s.x0 + s.x1) / 2, 4, -(s.y0 + s.y1) / 2).lerp(ch.target.set(here.x, 0, -here.y), 0.4);
  ch.target.set(here.x, 0, -here.y).addScaledVector(ch.dir, 8);
  const w = 1 - smooth(10, 30, Math.abs(d - ctx.stadium.certAt));
  if (w > 0) {
    ch.pos.lerp(ch.stagePos, w);
    ch.target.lerp(ch.stageTarget, w);
  }
  return true;
}

