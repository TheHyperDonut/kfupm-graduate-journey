"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isEn } from "@/lib/i18n";
import { pointAt, polyLength } from "@/lib/stadium";
import type { Pt } from "@/lib/types";
import { stadiumShapePath } from "../stadium/scene";
import type { CampusCtx } from "./types";

/**
 * Flat 2D plan of the campus and stadium: the fallback when WebGL is missing
 * and the "2D" choice. Same data and the same story as the 3D scene: each shot
 * frames its own places and draws the graduate's route like a transit map.
 * Pins and labels are sized in screen pixels, so text never drops under 13px.
 * Drag to pan, pinch or scroll to zoom, double-tap to reframe.
 */

const L = (ar: string, en: string) => (isEn() ? en : ar);

interface VB {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Screen pixels kept clear for the overlay card (top), the march bar (bottom) and the edges. */
const INSET = { top: 116, side: 18, bottom: 28, bottomMarch: 84 };
const MIN_SPAN = 70; // metres: never zoom in further than this on a shot

const svgPath = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${(-p.y).toFixed(2)}`).join("");
const polyPts = (pts: Pt[]) => pts.map((p) => `${p.x},${-p.y}`).join(" ");
const mid = (pts: Pt[]): Pt => {
  let x = 0;
  let y = 0;
  for (const p of pts) {
    x += p.x;
    y += p.y;
  }
  const n = Math.max(1, pts.length);
  return { x: x / n, y: y / n };
};
const spanX = (poly: Pt[]) => Math.max(...poly.map((p) => p.x)) - Math.min(...poly.map((p) => p.x));
const rectPts = (cx: number, cy: number, w: number, h: number): Pt[] => [
  { x: cx - w / 2, y: cy - h / 2 },
  { x: cx + w / 2, y: cy + h / 2 },
];
/** Rough rendered width of a label, for the chamfered tag behind it. */
const textW = (s: string, fs: number) => s.length * fs * 0.56;
const isLotCode = (id: string) => /^P\d/.test(id);

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** The world points a shot must keep in frame. */
function focusPoints(ctx: CampusCtx): Pt[] {
  const st = ctx.data.stadium;
  const a = st.track.straight / 2;
  const R = st.track.inner_radius + st.track.width + st.stands.depth;
  const stadiumBox: Pt[] = [
    { x: -a - R, y: -R },
    { x: a + R, y: R },
  ];
  const gather = st.buildings.find((b) => b.id === ctx.gatheringId);
  const gatherBox = gather ? rectPts(gather.x, gather.y, gather.w, gather.h) : [];
  const gate = st.gates.find((g) => g.id === ctx.myGateId);
  const lot = ctx.myLot?.polygon ?? [];
  const r = ctx.routes;
  const pts: Pt[] = [];
  switch (ctx.shot) {
    case "parking":
      pts.push(...lot, ...r.drive);
      if (r.drive.length < 2 && gate) pts.push(gate);
      break;
    case "buses":
      pts.push(...r.bus);
      if (ctx.myStop) pts.push(ctx.myStop);
      if (ctx.myDrop) pts.push(ctx.myDrop);
      if (!pts.length) pts.push(...lot, ...gatherBox);
      break;
    case "gate":
      pts.push(...r.walkToGate, ...gatherBox);
      if (gate) pts.push(gate);
      break;
    case "seat":
      if (ctx.zone) pts.push({ x: ctx.zone.x0, y: ctx.zone.y0 }, { x: ctx.zone.x1, y: ctx.zone.y1 });
      if (ctx.seat) pts.push(ctx.seat);
      pts.push(...r.toSeat);
      break;
    case "march":
      pts.push(...r.march, { x: st.stage.x0, y: st.stage.y0 }, { x: st.stage.x1, y: st.stage.y1 });
      break;
    case "exit":
      pts.push(...r.exit);
      break;
    default:
      pts.push(...stadiumBox, ...lot, ...gatherBox);
  }
  return pts.length ? pts : stadiumBox;
}

/** Fits a world box into the free part of a W x H viewport. */
function fit(b: { x0: number; x1: number; y0: number; y1: number }, W: number, H: number, bottom: number): VB {
  const iw = Math.max(60, W - INSET.side * 2);
  const ih = Math.max(60, H - INSET.top - bottom);
  const bw = Math.max(MIN_SPAN, b.x1 - b.x0);
  const bh = Math.max(MIN_SPAN * 0.6, b.y1 - b.y0);
  const mpp = Math.max(bw / iw, bh / ih);
  const cx = (b.x0 + b.x1) / 2;
  const cy = -(b.y0 + b.y1) / 2; // svg y
  return { x: cx - (INSET.side + iw / 2) * mpp, y: cy - (INSET.top + ih / 2) * mpp, w: W * mpp, h: H * mpp };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function Campus2D({ ctx }: { ctx: CampusCtx }) {
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const W = size.w || 360;
  const H = size.h || 420;
  const bottom = ctx.shot === "march" ? INSET.bottomMarch : INSET.bottom;

  /* ---- framing: recomputed only when the focus box or the viewport changes ---- */
  const fp = focusPoints(ctx);
  const fx0 = Math.min(...fp.map((p) => p.x));
  const fx1 = Math.max(...fp.map((p) => p.x));
  const fy0 = Math.min(...fp.map((p) => p.y));
  const fy1 = Math.max(...fp.map((p) => p.y));
  const target = useMemo(() => fit({ x0: fx0, x1: fx1, y0: fy0, y1: fy1 }, W, H, bottom), [fx0, fx1, fy0, fy1, W, H, bottom]);

  const [vb, setVb] = useState<VB>(target);
  const vbRef = useRef(vb);
  useEffect(() => {
    vbRef.current = vb;
  }, [vb]);
  const reduced = ctx.reducedMotion;
  const measured = size.w > 0;
  useEffect(() => {
    const from = vbRef.current;
    if (reduced || !measured) {
      setVb(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (tm: number) => {
      const k = ease(Math.min(1, (tm - t0) / 700));
      setVb({
        x: from.x + (target.x - from.x) * k,
        y: from.y + (target.y - from.y) * k,
        w: from.w + (target.w - from.w) * k,
        h: from.h + (target.h - from.h) * k,
      });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced, measured]);

  /* the 2D plan is always north-up; the overlay's compass listens for this */
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("campus:heading", { detail: 0 }));
  }, []);

  /* ---- pan / zoom ---- */
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ vb: VB; x: number; y: number; d: number } | null>(null);
  const zoomAt = (v: VB, f: number, wx: number, wy: number): VB => {
    const w = Math.min(4000, Math.max(30, v.w * f));
    const k = w / v.w;
    return { x: wx - (wx - v.x) * k, y: wy - (wy - v.y) * k, w, h: v.h * k };
  };
  const toWorld = (cx: number, cy: number, v: VB) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: v.x + ((cx - r.left) / r.width) * v.w, y: v.y + ((cy - r.top) / r.height) * v.h };
  };
  const startGesture = () => {
    const ps = [...pointers.current.values()];
    const c = mid(ps);
    const d = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0;
    gesture.current = { vb: vbRef.current, x: c.x, y: c.y, d };
  };

  /* ---- scale + colours ---- */
  const mpp = vb.w / W; // metres per screen pixel
  const px = (n: number) => n * mpp;

  const pal = ctx.palette;
  const st = ctx.data.stadium;
  const campus = ctx.campus;
  const shot = ctx.shot;
  const halo = pal.night ? pal.sky : "#ffffff";
  const ink = pal.night ? "#dfe6e9" : "#21272a";
  const ink3 = pal.night ? "#9aa7ad" : "#66727a";
  const petrol = pal.night ? "#5d8c9b" : pal.petrol;

  const a = st.track.straight / 2;
  const T = st.track;
  const R = T.inner_radius + T.width + st.stands.depth;
  const gather = st.buildings.find((b) => b.id === ctx.gatheringId);
  const gate = st.gates.find((g) => g.id === ctx.myGateId);
  const myExit = st.exits.find((e) => e.name === ctx.me.exit) ?? st.exits.find((e) => e.gender === ctx.me.profile.gender);
  const meet = campus.meeting[ctx.me.profile.gender];

  /* ---- the graduate's route for this shot ---- */
  const r = ctx.routes;
  const route: Pt[] =
    shot === "parking" ? r.drive : shot === "buses" ? r.bus : shot === "gate" ? r.walkToGate : shot === "seat" ? r.toSeat : shot === "march" ? r.march : shot === "exit" ? r.exit : [];

  const marchLen = useMemo(() => polyLength(st.march_route), [st.march_route]);
  const head = ctx.stadium.head;

  const seatShot = shot === "seat";
  const showZones = shot !== "parking" && shot !== "buses";
  const gateLabel = `${L("البوابة", "Gate")} ${ctx.myGateId}`;

  return (
    <div ref={wrapRef} className="relative h-full w-full touch-none select-none" dir="ltr">
      <style>{`
        @keyframes c2d-flow { to { stroke-dashoffset: calc(var(--p) * -1px); } }
        @keyframes c2d-pulse { 0%,100% { opacity: .5; } 50% { opacity: 0; } }
        .c2d-flow { animation: c2d-flow 1s linear infinite; }
        .c2d-pulse { animation: c2d-pulse 1.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .c2d-flow, .c2d-pulse { animation: none; } }
      `}</style>
      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full cursor-grab active:cursor-grabbing"
        role="img"
        aria-label={L("خريطة الجامعة والملعب", "Campus and stadium map")}
        onWheel={(e) => {
          const p = toWorld(e.clientX, e.clientY, vb);
          setVb(zoomAt(vb, e.deltaY > 0 ? 1.12 : 0.89, p.x, p.y));
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          startGesture();
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId) || !gesture.current || !svgRef.current) return;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const g = gesture.current;
          const ps = [...pointers.current.values()];
          const c = mid(ps);
          const s = g.vb.w / svgRef.current.getBoundingClientRect().width;
          let v: VB = { ...g.vb, x: g.vb.x - (c.x - g.x) * s, y: g.vb.y - (c.y - g.y) * s };
          if (ps.length > 1 && g.d > 0) {
            const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
            const w = toWorld(c.x, c.y, v);
            v = zoomAt(v, g.d / Math.max(1, d), w.x, w.y);
          }
          setVb(v);
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          if (pointers.current.size) startGesture();
          else gesture.current = null;
        }}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId);
          gesture.current = null;
        }}
        onDoubleClick={() => setVb(target)}
      >
        {/* ground */}
        <rect
          x={campus.bounds.x0 - 2000}
          y={-campus.bounds.y1 - 2000}
          width={campus.bounds.x1 - campus.bounds.x0 + 4000}
          height={campus.bounds.y1 - campus.bounds.y0 + 4000}
          fill={pal.sand}
        />
        {campus.plazas.map((p, i) => (
          <polygon key={`pz${i}`} points={polyPts(p)} fill={pal.paving} />
        ))}
        {campus.lawns.map((p, i) => (
          <polygon key={`lw${i}`} points={polyPts(p)} fill={pal.lawn} opacity={0.85} />
        ))}

        {/* roads: casing first, then carriageways and footways */}
        {campus.roads
          .filter((rd) => rd.kind !== "footway" && rd.path.length > 1)
          .map((rd) => (
            <path key={`rc${rd.id}`} d={svgPath(rd.path)} fill="none" stroke={pal.asphaltEdge} strokeWidth={Math.max(rd.width, px(2)) + px(2)} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        {campus.roads
          .filter((rd) => rd.path.length > 1)
          .map((rd) => (
            <path
              key={`rr${rd.id}`}
              d={svgPath(rd.path)}
              fill="none"
              stroke={rd.kind === "footway" ? pal.paving : pal.asphalt}
              strokeWidth={Math.max(rd.width, px(rd.kind === "footway" ? 1.5 : 2))}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

        {/* parking lots */}
        {campus.lots.map((l) => {
          const mine = l.id === ctx.myLot?.id;
          const showId = !mine && isLotCode(l.id) && spanX(l.polygon) / mpp > 34;
          return (
            <g key={l.id}>
              <polygon points={polyPts(l.polygon)} fill={pal.lot} stroke={mine ? pal.you : pal.lotMark} strokeWidth={mine ? 3 : 1} vectorEffect="non-scaling-stroke" />
              {showId && (
                <Txt p={mid(l.polygon)} mpp={mpp} size={13} fill={ink3} halo={pal.lot} weight={700}>
                  {l.id}
                </Txt>
              )}
            </g>
          );
        })}

        {/* buildings */}
        {campus.buildings.map((b) => (
          <polygon
            key={b.id}
            points={polyPts(b.footprint)}
            fill={b.label ? pal.building : pal.buildingDim}
            stroke={pal.night ? pal.buildingRoof : pal.asphaltEdge}
            strokeWidth={0.75}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {st.buildings.map((b) => {
          const mine = b.id === ctx.gatheringId && (shot === "gate" || shot === "buses" || shot === "overview");
          return (
            <rect
              key={b.id}
              x={b.x - b.w / 2}
              y={-b.y - b.h / 2}
              width={b.w}
              height={b.h}
              fill={mine ? petrol : pal.building}
              stroke={pal.night ? pal.buildingRoof : pal.asphaltEdge}
              strokeWidth={0.75}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {campus.buildings
          .filter((b) => b.label && b.footprint.length > 2)
          .map((b) => {
            const label = (isEn() && b.en) || b.label!;
            if (spanX(b.footprint) / mpp < textW(label, 13) + 6) return null;
            return (
              <Txt key={`bl${b.id}`} p={mid(b.footprint)} mpp={mpp} size={13} fill={ink} halo={pal.building}>
                {label}
              </Txt>
            );
          })}

        {/* palms */}
        {campus.palms.map((p, i) => (
          <circle key={`pm${i}`} cx={p.x} cy={-p.y} r={Math.max(1.6, px(1.6))} fill={pal.palmLeaf} />
        ))}

        {/* stadium */}
        <path d={stadiumShapePath(a, R)} fill={pal.standA} stroke={pal.dimSeat} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {Array.from({ length: st.stands.tiers }, (_, i) => (
          <path
            key={`tier${i}`}
            d={stadiumShapePath(a, T.inner_radius + T.width + (st.stands.depth * (i + 1)) / (st.stands.tiers + 1))}
            fill="none"
            stroke={pal.standB}
            strokeWidth={0.6}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path d={stadiumShapePath(a, T.inner_radius + T.width)} fill={pal.track} />
        <path d={stadiumShapePath(a, T.inner_radius)} fill={pal.infield} />
        <rect x={-st.field.w / 2} y={-st.field.h / 2} width={st.field.w} height={st.field.h} fill={pal.pitch} stroke="rgba(255,255,255,.55)" strokeWidth={1} vectorEffect="non-scaling-stroke" />

        {/* seat zones in college colours */}
        {showZones &&
          ctx.layout.zones.map((z) => {
            const mine = z.code === ctx.zone?.code;
            return (
              <rect
                key={z.code}
                x={z.x0}
                y={-z.y1}
                width={z.x1 - z.x0}
                height={z.y1 - z.y0}
                fill={z.college.color}
                fillOpacity={seatShot ? (mine ? 1 : 0.28) : 0.8}
                stroke={mine && seatShot ? pal.you : "none"}
                strokeWidth={mine && seatShot ? 2.5 : 0}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

        {/* stage */}
        <rect x={st.stage.x0} y={-st.stage.y1} width={st.stage.x1 - st.stage.x0} height={st.stage.y1 - st.stage.y0} fill={pal.petrol} />
        {(st.stage.y1 - st.stage.y0) / mpp > 64 && (
          <Txt p={{ x: (st.stage.x0 + st.stage.x1) / 2, y: (st.stage.y0 + st.stage.y1) / 2 }} mpp={mpp} size={13} fill="#ffffff" weight={700} rotate={-90}>
            {L("المنصة", "Stage")}
          </Txt>
        )}

        {/* faint context routes */}
        {shot !== "march" && <path d={svgPath(st.march_route)} fill="none" stroke={petrol} strokeOpacity={0.22} strokeWidth={px(3)} strokeLinejoin="round" />}
        {(shot === "buses" || shot === "overview") &&
          campus.busRoutes
            .filter((b) => b.id !== ctx.myBus?.id && b.path.length > 1)
            .map((b) => <path key={`bus${b.id}`} d={svgPath(b.path)} fill="none" stroke={petrol} strokeOpacity={0.3} strokeWidth={px(3)} strokeLinejoin="round" strokeLinecap="round" />)}
        {shot === "overview" &&
          [r.drive, r.bus, r.walkToGate].map((p, i) =>
            p.length > 1 ? <path key={`ov${i}`} d={svgPath(p)} fill="none" stroke={ctx.accent} strokeOpacity={0.75} strokeWidth={px(3)} strokeLinejoin="round" strokeLinecap="round" /> : null,
          )}

        {/* gates */}
        {st.gates.map((g) => {
          const mine = g.id === ctx.myGateId && shot !== "march" && shot !== "exit";
          return (
            <g key={`g${g.id}`} transform={`translate(${g.x} ${-g.y}) scale(${mpp})`}>
              <circle r={mine ? 11 : 9} fill={mine ? pal.you : pal.night ? "#46525a" : "#66727a"} stroke={mine ? pal.petrol : halo} strokeWidth={2} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700} fill={mine ? pal.petrol : "#ffffff"}>
                {g.id}
              </text>
            </g>
          );
        })}

        {/* bus stops */}
        {(shot === "buses" || shot === "overview") &&
          campus.stops.map((s) => (
            <g key={`s${s.id}`} transform={`translate(${s.x} ${-s.y}) scale(${mpp})`}>
              <rect x={-6} y={-6} width={12} height={12} fill={pal.green} stroke={halo} strokeWidth={2} />
            </g>
          ))}

        {/* the graduate's route */}
        {route.length > 1 && <Route pts={route} mpp={mpp} color={ctx.accent} halo={halo} animate={!reduced} />}

        {/* procession */}
        {shot === "march" &&
          ctx.marchers.map((m, i) => {
            const d = head - m.offset;
            if (m.isMe || d < 0 || d > marchLen) return null;
            const p = pointAt(st.march_route, d);
            return <circle key={`m${i}`} cx={p.x} cy={-p.y} r={Math.max(0.8, px(3.5))} fill={m.college.color} stroke={halo} strokeWidth={0.75} vectorEffect="non-scaling-stroke" />;
          })}

        {renderMarkers()}
      </svg>
    </div>
  );

  function renderMarkers(): ReactNode[] {
    const out: ReactNode[] = [];
    const pin = (key: string, p: Pt | undefined, label: string, tone: "you" | "main", pulse = false) => {
      if (p) out.push(<Pin key={key} p={p} mpp={mpp} label={label} tone={tone} pal={{ you: pal.you, petrol: pal.petrol, halo }} pulse={pulse && !reduced} />);
    };
    const lotC = ctx.myLot ? mid(ctx.myLot.polygon) : undefined;
    const lotName = ctx.myLot && isLotCode(ctx.myLot.id) ? `${L("موقفك", "Your lot")} ${ctx.myLot.id}` : L("موقفك", "Your lot");
    const gatherLabel = gather ? `${L("التجمّع", "Gather")} · ${isEn() ? `B${gather.label.replace(/\D+/g, "")}` : gather.label}` : "";
    const seatLabel = L("مقعدك", "Your seat");

    switch (shot) {
      case "parking":
        if (r.drive.length > 1) pin("in", r.drive[0], L("المدخل", "Entrance"), "main");
        if (r.drive.length < 2) pin("gate", gate, gateLabel, "main");
        pin("lot", lotC, lotName, "you", true);
        break;
      case "buses":
        pin("drop", ctx.myDrop, L("تنزل هنا", "Get off here"), "main");
        pin("stop", ctx.myStop, L("تركب هنا", "Board here"), "you", true);
        break;
      case "gate":
        if (gather) pin("gather", { x: gather.x, y: gather.y }, gatherLabel, "main");
        pin("gate", gate, gateLabel, "you", true);
        break;
      case "seat":
        if (ctx.zone) pin("zone", { x: (ctx.zone.x0 + ctx.zone.x1) / 2, y: ctx.zone.y1 }, ctx.zone.code, "main");
        pin("seat", ctx.seat, seatLabel, "you", true);
        break;
      case "march": {
        pin("start", st.points.march_start, L("البداية", "Start"), "main");
        pin("cert", st.points.certificate, L("قدّام المنصة", "At the stage"), "main");
        const me = ctx.marchers.find((m) => m.isMe);
        const d = me ? head - me.offset : -1;
        if (me && d >= 0 && d <= marchLen) pin("me", pointAt(st.march_route, d), ctx.me.isFemale ? L("أنتِ", "You") : L("أنت", "You"), "you");
        break;
      }
      case "exit":
        if (myExit) pin("exit", myExit, ctx.me.exit || myExit.name, "main");
        if (meet) pin("meet", meet, L("أهلك هنا", "Family here"), "you", true);
        break;
      default:
        if (gather) pin("gather", { x: gather.x, y: gather.y }, gatherLabel, "main");
        pin("lot", lotC, lotName, "you");
        pin("seat", ctx.seat, seatLabel, "you");
    }
    return out;
  }
}

/** A thick transit-map line with a moving dash showing which way to go. */
function Route({ pts, mpp, color, halo, animate }: { pts: Pt[]; mpp: number; color: string; halo: string; animate: boolean }) {
  const d = svgPath(pts);
  const dash = 7 * mpp;
  const gap = 11 * mpp;
  const start = pts[0];
  return (
    <g pointerEvents="none">
      <path d={d} fill="none" stroke={halo} strokeWidth={11 * mpp} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={6 * mpp} strokeLinejoin="round" strokeLinecap="round" />
      <path
        d={d}
        fill="none"
        stroke={halo}
        strokeOpacity={0.9}
        strokeWidth={2 * mpp}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${gap}`}
        className={animate ? "c2d-flow" : undefined}
        style={{ ["--p" as string]: dash + gap }}
      />
      <circle cx={start.x} cy={-start.y} r={5 * mpp} fill={halo} stroke={color} strokeWidth={2.5 * mpp} />
    </g>
  );
}

/** Pixel-sized pin with a chamfered label tag above it. */
function Pin({ p, mpp, label, tone, pal, pulse }: { p: Pt; mpp: number; label: string; tone: "you" | "main"; pal: { you: string; petrol: string; halo: string }; pulse: boolean }) {
  const fs = tone === "you" ? 14 : 13;
  const w = textW(label, fs) + 18;
  const y1 = tone === "you" ? -16 : -13; // bottom edge of the tag
  const y0 = y1 - 26;
  const c = 5;
  const x0 = -w / 2;
  const x1 = w / 2;
  const tag = [
    [x0 + c, y0],
    [x1 - c, y0],
    [x1, y0 + c],
    [x1, y1 - c],
    [x1 - c, y1],
    [x0 + c, y1],
    [x0, y1 - c],
    [x0, y0 + c],
  ]
    .map((q) => q.join(","))
    .join(" ");
  return (
    <g transform={`translate(${p.x} ${-p.y}) scale(${mpp})`} pointerEvents="none">
      {pulse && <circle r={18} fill={pal.you} className="c2d-pulse" />}
      {tone === "you" ? (
        <>
          <circle r={9} fill={pal.you} stroke={pal.petrol} strokeWidth={2.5} />
          <circle r={3} fill={pal.petrol} />
        </>
      ) : (
        <circle r={6.5} fill={pal.petrol} stroke={pal.halo} strokeWidth={2.5} />
      )}
      <polygon points={tag} fill={pal.petrol} stroke={tone === "you" ? pal.you : pal.halo} strokeWidth={tone === "you" ? 2 : 1} />
      <text x={0} y={(y0 + y1) / 2} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight={700} fill="#ffffff" direction="rtl">
        {label}
      </text>
    </g>
  );
}

/** Plain pixel-sized text at a world point (lot ids, building names). */
function Txt({ p, mpp, size, fill, halo, weight = 600, rotate = 0, children }: { p: Pt; mpp: number; size: number; fill: string; halo?: string; weight?: number; rotate?: number; children: ReactNode }) {
  return (
    <g transform={`translate(${p.x} ${-p.y}) scale(${mpp}) rotate(${rotate})`} pointerEvents="none">
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size}
        fontWeight={weight}
        fill={fill}
        stroke={halo}
        strokeWidth={halo ? 3 : 0}
        paintOrder="stroke"
        strokeLinejoin="round"
        direction="rtl"
      >
        {children}
      </text>
    </g>
  );
}
