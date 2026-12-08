"use client";

import { useMemo, useRef, useState } from "react";
import { pointAt, polyLength } from "@/lib/stadium";
import type { Pt, StadiumFile } from "@/lib/types";
import Icon from "../ui/Icon";
import { stadiumShapePath, type SceneSpec } from "./scene";
import { t } from "@/lib/i18n";

/**
 * Lightweight top-down SVG stadium: the required 2D minimum and the fallback
 * on weak devices. Pinch/scroll to zoom, drag to pan, double-tap to reset.
 */
export default function Stadium2D({ scene }: { scene: SceneSpec }) {
  const st = scene.st;
  const { layout, zone, seat, path, head, marchers, showCampus, mode, palette: pal } = scene;

  const base = showCampus ? { x: -130, y: -150, w: 330, h: 260 } : { x: -75, y: -58, w: 150, h: 116 };
  const [vb, setVb] = useState(base);
  const drag = useRef<{ x: number; y: number; vb: typeof vb } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pinch = useRef<{ d: number; vb: typeof vb } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const baseKey = `${showCampus}`;
  const lastKey = useRef(baseKey);
  if (lastKey.current !== baseKey) {
    lastKey.current = baseKey;
    setVb(base);
  }

  const toSvg = (p: Pt) => ({ x: p.x, y: -p.y });
  const pathD = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p.x} ${-p.y}`).join(" ");

  const walker = useMemo(() => (path.length > 1 && mode !== "march" ? pointAt(path, head) : null), [path, head, mode]);
  const routeLen = useMemo(() => polyLength(path), [path]);

  if (!st) return null;
  const T = st.track;
  const a = T.straight / 2;

  const zoom = (factor: number, cx?: number, cy?: number) => {
    setVb((v) => {
      const w = Math.min(base.w * 1.6, Math.max(18, v.w * factor));
      const h = (w * base.h) / base.w;
      const px = cx ?? v.x + v.w / 2;
      const py = cy ?? v.y + v.h / 2;
      return { x: px - ((px - v.x) * w) / v.w, y: py - ((py - v.y) * h) / v.h, w, h };
    });
  };

  const clientToSvg = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: vb.x + ((cx - r.left) / r.width) * vb.w, y: vb.y + ((cy - r.top) / r.height) * vb.h };
  };

  return (
    <div className="relative h-full w-full touch-none select-none">
      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full cursor-grab active:cursor-grabbing"
        onWheel={(e) => {
          const p = clientToSvg(e.clientX, e.clientY);
          zoom(e.deltaY > 0 ? 1.12 : 0.89, p.x, p.y);
        }}
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 2) {
            const [p1, p2] = [...pointers.current.values()];
            pinch.current = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y), vb };
            drag.current = null;
          } else drag.current = { x: e.clientX, y: e.clientY, vb };
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId)) return;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const r = svgRef.current!.getBoundingClientRect();
          if (pinch.current && pointers.current.size === 2) {
            const [p1, p2] = [...pointers.current.values()];
            const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
            const f = pinch.current.d / d;
            const v0 = pinch.current.vb;
            const w = Math.min(base.w * 1.6, Math.max(18, v0.w * f));
            const h = (w * base.h) / base.w;
            setVb({ x: v0.x + (v0.w - w) / 2, y: v0.y + (v0.h - h) / 2, w, h });
          } else if (drag.current) {
            const d = drag.current;
            const scale = d.vb.w / r.width;
            setVb({ ...d.vb, x: d.vb.x - (e.clientX - d.x) * scale, y: d.vb.y - (e.clientY - d.y) * scale * (d.vb.h / d.vb.w) * (r.width / r.height) });
          }
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          if (pointers.current.size < 2) pinch.current = null;
          drag.current = null;
        }}
        onDoubleClick={() => setVb(base)}
        role="img"
        aria-label={t("sd.2d")}
      >
        <defs>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#dac961" stopOpacity="0.9" />
            <stop offset="1" stopColor="#dac961" stopOpacity="0" />
          </radialGradient>
        </defs>

        {showCampus && <Campus st={st} gatheringId={scene.gatheringId} />}

        {/* stands */}
        <path d={stadiumShapePath(a, T.inner_radius + T.width + st.stands.depth)} fill={pal.standA} stroke={pal.dimSeat} strokeWidth="0.6" />
        {[...Array(st.stands.tiers)].map((_, i) => (
          <path key={i} d={stadiumShapePath(a, T.inner_radius + T.width + (st.stands.depth * (i + 1)) / (st.stands.tiers + 1))} fill="none" stroke="#c4cad1" strokeWidth="0.35" />
        ))}
        {/* track + field */}
        <path d={stadiumShapePath(a, T.inner_radius + T.width)} fill={pal.track} />
        <path d={stadiumShapePath(a, T.inner_radius)} fill={pal.infield} />
        <rect x={-st.field.w / 2} y={-st.field.h / 2} width={st.field.w} height={st.field.h} fill={pal.pitch} stroke="rgba(255,255,255,.7)" strokeWidth="0.3" />

        {/* stage + VIP */}
        <rect x={st.stage.x0} y={-st.stage.y1} width={st.stage.x1 - st.stage.x0} height={st.stage.y1 - st.stage.y0} rx="1.5" fill="#003e51" />
        <text x={(st.stage.x0 + st.stage.x1) / 2} y={0} fill="#fff" fontSize="3.2" textAnchor="middle" dominantBaseline="middle" transform={`rotate(-90 ${(st.stage.x0 + st.stage.x1) / 2} 0)`}>
          {st.stage.label}
        </text>
        <rect x={st.vip.x0} y={-st.vip.y1} width={st.vip.x1 - st.vip.x0} height={st.vip.y1 - st.vip.y0} rx="1" fill="#c4cad1" />

        {/* screens */}
        {st.screens.xs.map((x) => (
          <g key={x}>
            <rect x={x - 2} y={-st.screens.y_north - 0.6} width="4" height="1.2" fill="#373938" />
            <rect x={x - 2} y={-st.screens.y_south - 0.6} width="4" height="1.2" fill="#373938" />
          </g>
        ))}

        {/* zones */}
        {layout.zones.map((z) => {
          const mine = zone?.code === z.code;
          return (
            <g key={z.code} opacity={zone && !mine ? 0.5 : 1}>
              <rect x={z.x0} y={-z.y1} width={z.x1 - z.x0} height={z.y1 - z.y0} rx="0.6" fill={z.college.color} fillOpacity={mine ? 1 : 0.75} stroke={mine ? "#003e51" : "none"} strokeWidth={mine ? 0.7 : 0} />
              {z.x1 - z.x0 > 9 && z.y1 - z.y0 > 3 && (
                <text x={(z.x0 + z.x1) / 2} y={-(z.y0 + z.y1) / 2} fontSize="2.2" fill="#ffffff" fontWeight="700" paintOrder="stroke" stroke="rgba(0,0,0,.35)" strokeWidth="0.4" textAnchor="middle" dominantBaseline="middle">
                  {z.code}
                </text>
              )}
            </g>
          );
        })}

        {/* march route */}
        <path d={pathD(st.march_route)} fill="none" stroke="#003e51" strokeOpacity={mode === "march" ? 0.35 : 0.15} strokeWidth="2.4" strokeLinejoin="round" />
        <Point p={st.points.march_gate} label={st.points.march_gate.label} color="#aa8a00" />
        <Point p={st.points.march_start} label={st.points.march_start.label} color="#008540" />
        {mode === "march" && <Point p={st.points.certificate} label={t("sd.certShort")} color="#dac961" />}

        {/* personal path */}
        {path.length > 1 && mode !== "march" && (
          <>
            <path d={pathD(path)} fill="none" stroke="#003e51" strokeOpacity="0.18" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            <path
              d={pathD(path)}
              fill="none"
              stroke="#003e51"
              strokeWidth="1"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={`${routeLen} ${routeLen}`}
              strokeDashoffset={routeLen - Math.min(head, routeLen)}
            />
          </>
        )}

        {/* procession dots */}
        {mode === "march" &&
          marchers.map((m, i) => {
            const d = head - m.offset;
            if (d < 0 || d > routeLen) return null;
            const p = pointAt(path, d);
            return m.isMe ? (
              <g key={i}>
                <circle cx={p.x} cy={-p.y} r="5" fill="url(#glow)" />
                <circle cx={p.x} cy={-p.y} r="1.4" fill="#dac961" stroke="#003e51" strokeWidth="0.5" />
                <text x={p.x} y={-p.y - 3} fontSize="2.6" fill="#003e51" textAnchor="middle" fontWeight="700" paintOrder="stroke" stroke="#fff" strokeWidth="0.8">
                  {t("sd.you")}
                </text>
              </g>
            ) : (
              <circle key={i} cx={p.x} cy={-p.y} r="0.75" fill={m.college.color} />
            );
          })}

        {/* seat pin */}
        {seat && (mode === "seat" || mode === "march" || mode === "gateSeat") && (
          <g transform={`translate(${seat.x} ${-seat.y})`}>
            <circle r="4" fill="url(#glow)">
              <animate attributeName="r" values="3;5.5;3" dur="1.6s" repeatCount="indefinite" />
            </circle>
            <circle r="1.1" fill="#dac961" stroke="#003e51" strokeWidth="0.45" />
          </g>
        )}

        {walker && (
          <g transform={`translate(${walker.x} ${-walker.y})`}>
            <circle r="4.5" fill="url(#glow)" />
            <circle r="1.5" fill="#dac961" stroke="#003e51" strokeWidth="0.6" />
          </g>
        )}
      </svg>

      <div className="absolute bottom-16 left-3 flex flex-col gap-1.5">
        <button onClick={() => zoom(0.75)} className="grid h-11 w-11 place-items-center rounded-md border border-line bg-card text-lg text-petrol" aria-label={t("sd.zoomIn")}>+</button>
        <button onClick={() => zoom(1.33)} className="grid h-11 w-11 place-items-center rounded-md border border-line bg-card text-lg text-petrol" aria-label={t("sd.zoomOut")}>−</button>
        {zone && (
          <button
            onClick={() => {
              const cx = (zone.x0 + zone.x1) / 2;
              const cy = -(zone.y0 + zone.y1) / 2;
              const w = 40;
              const h = (w * base.h) / base.w;
              setVb({ x: cx - w / 2, y: cy - h / 2, w, h });
            }}
            className="grid h-11 w-11 place-items-center rounded-md bg-petrol text-white"
            aria-label={t("sd.toSeat")}
          >
            <Icon name="target" size={18} />
          </button>
        )}
      </div>
    </div>
  );

  function Point({ p, label, color }: { p: Pt; label: string; color: string }) {
    const s = toSvg(p);
    return (
      <g>
        <circle cx={s.x} cy={s.y} r="1.6" fill={color} />
        <text x={s.x} y={s.y - 2.6} fontSize="2.4" fill="#21272a" textAnchor="middle" paintOrder="stroke" stroke="#ffffff" strokeWidth="0.8">
          {label}
        </text>
      </g>
    );
  }
}

function Campus({ st, gatheringId }: { st: StadiumFile; gatheringId: string }) {
  return (
    <g>
      {st.parking.map((p) => (
        <g key={p.id}>
          <rect x={p.x - p.w / 2} y={-p.y - p.h / 2} width={p.w} height={p.h} rx="3" fill="#e5edf0" stroke="#003e51" strokeOpacity="0.6" strokeWidth="0.6" />
          <text x={p.x} y={-p.y} fontSize="5" fill="#003e51" fontWeight="700" textAnchor="middle" dominantBaseline="middle">
            {p.label}
          </text>
        </g>
      ))}
      {st.buildings.map((b) => {
        const mine = b.id === gatheringId;
        return (
          <g key={b.id}>
            <rect x={b.x - b.w / 2} y={-b.y - b.h / 2} width={b.w} height={b.h} rx="2" fill={mine ? "#dac961" : "#c4cad1"} />
            <text x={b.x} y={-b.y} fontSize="5" fill={mine ? "#003e51" : "#3f4a50"} fontWeight="700" textAnchor="middle" dominantBaseline="middle">
              {b.label}
            </text>
          </g>
        );
      })}
      {st.gates.map((g) => (
        <g key={g.id}>
          <circle cx={g.x} cy={-g.y} r="4" fill={g.id === 3 ? "#008540" : "#66727a"} stroke="#fff" strokeWidth="0.6" />
          <text x={g.x} y={-g.y} fontSize="4" fill="#fff" fontWeight="700" textAnchor="middle" dominantBaseline="central">
            {g.id}
          </text>
          <text x={g.x} y={-g.y - 6.5} fontSize="4.2" fill="#21272a" textAnchor="middle" paintOrder="stroke" stroke="#fff" strokeWidth="1">
            {g.name}
          </text>
        </g>
      ))}
      {st.exits.map((e) => (
        <text key={e.name} x={e.x} y={-e.y} fontSize="4.2" fill="#a61b29" fontWeight="600" textAnchor="middle" paintOrder="stroke" stroke="#fff" strokeWidth="1">
          {e.name}
        </text>
      ))}
    </g>
  );
}
