"use client";

import { motion } from "framer-motion";
import { forMe } from "@/lib/personalize";
import Icon from "../ui/Icon";
import type { VisualProps } from "./StationVisual";

/**
 * Parking station: the stadium neighbourhood from stadium.json with the
 * nearest lots highlighted, plus the graduate's own assigned lot.
 */
export default function CampusMap({ data, me, station }: VisualProps & { mode: "parking" }) {
  const st = data.stadium;
  const mine = forMe<{ parking?: string }>(station, me)?.parking;
  const vb = { x: -230, y: -150, w: 440, h: 300 };
  const sim = process.env.NEXT_PUBLIC_TRAFFIC_SIM_URL ?? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/traffic/index.html`;

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-md border border-line bg-[#eef1ec]">
        <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="h-60 w-full sm:h-72" role="img" aria-label="خريطة المواقف القريبة من الاستاد">
          {/* roads (schematic) */}
          <path d="M -230 40 C -120 60, -60 110, 0 105 S 160 90, 210 40" stroke="#ffffff" strokeWidth="9" fill="none" />
          <path d="M 120 -150 C 120 -60, 90 20, 120 150" stroke="#ffffff" strokeWidth="9" fill="none" />
          <path d="M -230 -40 L 210 -40" stroke="#ffffff" strokeWidth="7" fill="none" />
          {/* stadium */}
          <ellipse cx="0" cy="0" rx="108" ry="68" fill="#d9dae4" />
          <ellipse cx="0" cy="0" rx="85" ry="46" fill="#b65a45" />
          <ellipse cx="0" cy="0" rx="74" ry="36" fill="#4f9a5c" />
          <text x="0" y="4" fill="#fff" fontSize="12" textAnchor="middle" fontWeight="700">الاستاد (36)</text>

          {st.parking.map((p, i) => (
            <motion.g key={p.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + i * 0.12 }} style={{ transformOrigin: `${p.x}px ${-p.y}px` }}>
              <rect x={p.x - p.w / 2} y={-p.y - p.h / 2} width={p.w} height={p.h} rx="5" fill="#e5edf0" stroke="#003e51" strokeWidth="1" />
              <text x={p.x} y={-p.y + 4} fontSize="15" fill="#003e51" textAnchor="middle" fontWeight="700">
                {p.label}
              </text>
            </motion.g>
          ))}
          {st.gates.map((g) => (
            <g key={g.id}>
              <circle cx={g.x} cy={-g.y} r="9" fill={g.id === 3 ? "#008540" : "#66727a"} />
              <text x={g.x} y={-g.y + 4.5} fontSize="12" textAnchor="middle" fill="#fff" fontWeight="700">
                {g.id}
              </text>
            </g>
          ))}
          {st.buildings.map((b) => (
            <g key={b.id}>
              <rect x={b.x - b.w / 2} y={-b.y - b.h / 2} width={b.w} height={b.h} rx="3" fill={b.id === me.gatheringId ? "#dac961" : "#c4cad1"} />
              <text x={b.x} y={-b.y + 5} fontSize="14" textAnchor="middle" fill={b.id === me.gatheringId ? "#003e51" : "#3f4a50"} fontWeight="700">
                {b.label}
              </text>
            </g>
          ))}
        </svg>
        <div className="absolute right-3 top-3 rounded-md border border-line bg-card px-3 py-2 text-xs">
          <p className="text-ink3">أقرب المواقف للاستاد</p>
          <p className="font-semibold text-petrol">{st.parking.map((p) => p.id.replace("P", "")).join(" · ")}</p>
        </div>
      </div>
      {mine && (
        <div className="flex items-center gap-3 rounded-md bg-mist p-3 text-sm">
          <Icon name="car" size={22} className="shrink-0 text-green" />
          <span>
            موقفك المخصص: <b>{mine}</b>. بعيد؟ اركب الباص.
          </span>
        </div>
      )}
      {sim && (
        <a href={sim} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-md border border-line bg-card p-3 text-sm font-semibold text-green hover:bg-mist">
          <Icon name="traffic" size={18} />
          شوف زحمة يوم الحفل
          <Icon name="external" size={16} />
        </a>
      )}
    </div>
  );
}
