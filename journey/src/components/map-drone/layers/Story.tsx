"use client";

import { useMemo } from "react";
import { isEn } from "@/lib/i18n";
import type { Pt } from "@/lib/types";
import Label from "../../stadium/Label";
import { centroid, easeInOutCubic } from "../geo";
import type { CampusCtx } from "../types";
import { Bus, Car, Mover, Person, RouteLine, Ring, Shelter } from "./story/actors";
import { clamp01, newSample, Track } from "./story/track";
import Traffic from "./story/Traffic";

/*
 * The story layer: the graduate's own part of the day, per shot.
 * Timelines run on ctx.story (0..1, loops every 9 s, reset on shot change).
 */

const PETROL = "#003e51";
const GREEN = "#008540";
const WHITE = "#ffffff";
const LABEL = 0.034;

const tr = (ar: string, en: string) => (isEn() ? en : ar);
const P = (p: Pt) => ({ x: p.x, y: p.y });

/* timelines */
const drivePhase = (s: number) => easeInOutCubic(clamp01(s / 0.55));
const afterParkPhase = (s: number) => (s < 0.6 ? -1 : clamp01((s - 0.6) / 0.34));
const myBusPhase = (s: number) => easeInOutCubic(clamp01((s - 0.1) / 0.72));
const walkPhase = (s: number) => clamp01(s / 0.85);
const ambientBus = (k: number) => (s: number) => {
  const f = (s + k / 3) % 1;
  return f < 0.04 || f > 0.96 ? -1 : f;
};
const AMBIENT_BUS = [ambientBus(1), ambientBus(2)];

/** `guiding`: the "وديني لمقعدي" walk is on, so the looping walker steps aside. */
export default function Story({ ctx, guiding = false }: { ctx: CampusCtx; guiding?: boolean }) {
  const { shot, routes } = ctx;
  const avoid =
    shot === "parking" ? routes.drive : shot === "buses" ? routes.bus : shot === "gate" ? routes.walkToGate : shot === "exit" ? routes.exit : routes.toSeat;
  return (
    <group>
      {shot !== "march" && <Traffic ctx={ctx} avoid={avoid} />}
      {shot === "parking" && <Parking ctx={ctx} />}
      {shot === "buses" && <Buses ctx={ctx} />}
      {shot === "gate" && !guiding && <Walk ctx={ctx} pts={routes.walkToGate} />}
      {shot === "gate" && <Gate ctx={ctx} />}
      {shot === "seat" && !guiding && <Walk ctx={ctx} pts={routes.toSeat} />}
      {shot === "march" && <RouteLine pts={routes.march} color={ctx.accent} reducedMotion dashed={false} underlayOpacity={0.18} />}
      {shot === "exit" && <Walk ctx={ctx} pts={routes.exit} />}
      {shot === "exit" && <Family ctx={ctx} />}
    </group>
  );
}

/** The graduate on foot, with their route. */
function Walk({ ctx, pts }: { ctx: CampusCtx; pts: Pt[] }) {
  const track = useMemo(() => new Track(pts), [pts]);
  if (pts.length < 2) return null;
  return (
    <>
      <RouteLine pts={pts} color={ctx.accent} reducedMotion={ctx.reducedMotion} />
      <Mover ctx={ctx} track={track} phase={walkPhase} walk>
        <Person color={ctx.palette.you} cap={PETROL} />
      </Mover>
    </>
  );
}

/* ---------------- parking ---------------- */

function Parking({ ctx }: { ctx: CampusCtx }) {
  const lot = ctx.myLot;
  const lotC = useMemo(() => (lot ? centroid(lot.polygon) : undefined), [lot]);
  const stop = ctx.myStop ?? ctx.campus.stops.find((s) => s.id === "303");
  const drive = ctx.routes.drive;

  const carTrack = useMemo(() => {
    const pts = drive.map(P);
    if (lotC) {
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(last.x - lotC.x, last.y - lotC.y) > 8) pts.push(lotC);
    }
    return new Track(pts, ((lot?.rowAngle ?? 0) * Math.PI) / 180);
  }, [drive, lotC, lot?.rowAngle]);

  const walkPts = useMemo(() => (lotC && stop ? [lotC, P(stop)] : []), [lotC, stop]);
  const walkTrack = useMemo(() => new Track(walkPts), [walkPts]);

  if (!lotC && drive.length < 2) return null;
  return (
    <>
      {drive.length > 1 && <RouteLine pts={carTrack.pts} color={ctx.accent} reducedMotion={ctx.reducedMotion} />}
      <Mover ctx={ctx} track={carTrack} phase={drivePhase}>
        <Car body={PETROL} stripe={ctx.palette.you} />
      </Mover>
      {/* the lot's own label ("موقفك P71") comes from the Lots layer */}
      {lotC && <Ring at={lotC} color={ctx.palette.you} radius={14} reducedMotion={ctx.reducedMotion} />}
      {walkPts.length > 1 && stop && (
        <>
          <RouteLine pts={walkPts} color={ctx.accent} reducedMotion={ctx.reducedMotion} underlayOpacity={0.18} width={2.5} />
          <Mover ctx={ctx} track={walkTrack} phase={afterParkPhase} walk>
            <Person color={ctx.palette.you} cap={PETROL} />
          </Mover>
          <Label text={tr("محطتك", "Your stop")} position={[stop.x, 24, -stop.y]} bg={PETROL} fg={WHITE} size={LABEL} />
        </>
      )}
    </>
  );
}

/* ---------------- buses ---------------- */

function Buses({ ctx }: { ctx: CampusCtx }) {
  const path = ctx.routes.bus;
  const track = useMemo(() => new Track(path), [path]);
  const ends = useMemo(() => {
    if (path.length < 2) return null;
    const s = newSample();
    const a0 = track.at(0, s).a;
    const a1 = track.at(track.len, s).a;
    const from = ctx.myStop ? P(ctx.myStop) : P(path[0]);
    const to = ctx.myDrop ? P(ctx.myDrop) : P(path[path.length - 1]);
    return { from, to, a0, a1 };
  }, [path, track, ctx.myStop, ctx.myDrop]);
  if (!ends) return null;
  const p = ctx.palette;
  // shelters sit beside the kerb, to the right of the bus
  const side = (at: Pt, a: number, k = 9): Pt => ({ x: at.x + Math.sin(a) * k, y: at.y - Math.cos(a) * k });
  const from = side(ends.from, ends.a0);
  const to = side(ends.to, ends.a1);
  return (
    <>
      <RouteLine pts={path} color={ctx.accent} reducedMotion={ctx.reducedMotion} />
      {AMBIENT_BUS.map((ph, i) => (
        <Mover key={i} ctx={ctx} track={track} phase={ph}>
          <Bus color={p.bus} roof={p.buildingRoof} />
        </Mover>
      ))}
      <Mover ctx={ctx} track={track} phase={myBusPhase}>
        <Bus color={p.bus} roof={p.buildingRoof} stripe={p.you} />
      </Mover>
      <Shelter at={from} angle={ends.a0} roof={PETROL} wall={p.paving} />
      <Shelter at={to} angle={ends.a1} roof={PETROL} wall={p.paving} />
      <OtherStops ctx={ctx} />
      <Ring at={ends.from} color={p.you} radius={10} reducedMotion={ctx.reducedMotion} />
      <Label
        text={ctx.myStop ? tr(`اركب من هنا · ${ctx.myStop.label}`, `Board here · ${ctx.myStop.en}`) : tr("اركب من هنا", "Board here")}
        position={[from.x, 12, -from.y]}
        bg={PETROL}
        fg={WHITE}
        size={LABEL}
      />
      <Label text={tr("انزل هنا", "Get off here")} position={[to.x, 12, -to.y]} bg={GREEN} fg={WHITE} size={LABEL} />
    </>
  );
}

/**
 * The rest of the bus network for the graduate's own ceremony (men and women ride
 * separate buses): the other routes as thin lines on the roads, and a shelter with a
 * name tag at every other stop, so the graduate sees where their stop sits among them.
 */
function OtherStops({ ctx }: { ctx: CampusCtx }) {
  const { campus, gender, myBus } = ctx;
  const mine = (g: string) => g.startsWith(`${gender}-`);
  const routes = campus.busRoutes.filter((r) => r.id !== myBus?.id && r.groups.some(mine) && r.path.length > 1);
  const ids = new Set<string>();
  for (const r of campus.busRoutes) if (r.groups.some(mine)) [r.from, r.to].forEach((id) => ids.add(id));
  const stops = campus.stops.filter((st) => ids.has(st.id) && st.id !== ctx.myStop?.id && st.id !== ctx.myDrop?.id);
  return (
    <>
      {routes.map((r) => (
        <RouteLine key={r.id} pts={r.path} color={PETROL} reducedMotion dashed={false} underlayOpacity={0.35} width={2} />
      ))}
      {stops.map((st) => (
        <group key={st.id}>
          <Shelter at={st} angle={0} roof={PETROL} wall={ctx.palette.paving} />
          <Label text={tr(st.label, st.en)} position={[st.x, 11, -st.y]} bg={WHITE} fg={PETROL} size={LABEL * 0.9} />
        </group>
      ))}
    </>
  );
}

/* ---------------- gate ---------------- */

function Gate({ ctx }: { ctx: CampusCtx }) {
  const gate = ctx.data.stadium.gates.find((g) => g.id === ctx.myGateId);
  if (!gate) return null;
  return (
    <>
      <Ring at={gate} color={ctx.palette.you} radius={8} reducedMotion={ctx.reducedMotion} />
      <Label text={tr("بوابتك", "Your gate")} position={[gate.x, 10, -gate.y]} bg={ctx.palette.you} fg={PETROL} size={LABEL} />
    </>
  );
}

/* ---------------- exit: family ---------------- */

const FAMILY: { dx: number; dy: number; color: string; scale: number }[] = [
  { dx: -4.5, dy: 3, color: "#f4f4f2", scale: 1.45 },
  { dx: 0, dy: 5, color: "#2a2f33", scale: 1.35 },
  { dx: 4, dy: 3.2, color: "#2f4a63", scale: 0.95 },
  { dx: 5.8, dy: -0.5, color: "#6d2b2b", scale: 0.8 },
];

function Family({ ctx }: { ctx: CampusCtx }) {
  const meet = ctx.campus.meeting[ctx.me.profile.gender];
  if (!meet) return null;
  return (
    <>
      <Ring at={meet} color={ctx.palette.you} radius={11} reducedMotion={ctx.reducedMotion} />
      {FAMILY.map((f, i) => (
        <group key={i} position={[meet.x + f.dx, 0, -(meet.y + f.dy)]}>
          <Person color={f.color} scale={f.scale} />
        </group>
      ))}
      <Label text={tr("أهلك يستنونك هنا", "Your family waits here")} position={[meet.x, 11, -meet.y]} bg={ctx.palette.you} fg={PETROL} size={LABEL} />
    </>
  );
}
