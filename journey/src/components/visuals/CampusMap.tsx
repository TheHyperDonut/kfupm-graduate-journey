"use client";

import { forMe } from "@/lib/personalize";
import Icon from "../ui/Icon";
import type { VisualProps } from "./StationVisual";
import { t, tr } from "@/lib/i18n";

const to12h = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${t(h < 12 ? "v.am" : "v.pm")}`;
};

/**
 * Parking station: the graduate's own lot first, then a clean schematic of the
 * stadium with the nearest lots, the gates and their gathering building.
 * The view box is fitted to the drawn items so nothing is clipped, and every
 * label sits inside or right under its own shape so nothing overlaps.
 */
/** `mapless`: only the lot card and the traffic link, for under the 3D campus map (campus-3d). */
export default function CampusMap({ data, me, station, parking, mapless }: VisualProps & { mode: "parking"; parking?: string; mapless?: boolean }) {
  const st = data.stadium;
  // "P71 note…": the lot id, then what it is. The transport variant passes its own.
  const raw = parking ?? forMe<{ parking?: string }>(station, me)?.parking ?? "";
  const [lot, ...rest] = raw.split(" ");
  const lotNote = rest.join(" ");
  const onMap = st.parking.some((p) => p.id === lot);
  const gather = st.gathering[me.profile.gender];
  const sim = process.env.NEXT_PUBLIC_TRAFFIC_SIM_URL ?? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/traffic/index.html`;

  // fit the view to everything drawn (plan y is north-up; SVG y is down)
  const boxes = [
    ...st.parking.map((p) => ({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: -p.y - p.h / 2, y1: -p.y + p.h / 2 })),
    ...st.buildings.map((b) => ({ x0: b.x - b.w / 2 - 12, x1: b.x + b.w / 2 + 12, y0: -b.y - b.h / 2, y1: -b.y + b.h / 2 + 30 })),
    ...st.gates.map((g) => ({ x0: g.x - 10, x1: g.x + 10, y0: -g.y - 10, y1: -g.y + 10 })),
    { x0: -110, x1: 110, y0: -70, y1: 70 },
  ];
  const pad = 10;
  const x0 = Math.min(...boxes.map((b) => b.x0)) - pad;
  const x1 = Math.max(...boxes.map((b) => b.x1)) + pad;
  const y0 = Math.min(...boxes.map((b) => b.y0)) - pad;
  const y1 = Math.max(...boxes.map((b) => b.y1)) + pad;

  return (
    <div className="space-y-3">
      {/* 1. your lot */}
      <div className="flex items-center gap-3 rounded-md border border-line bg-card p-3">
        <span className="chamfer grid h-14 w-14 shrink-0 place-items-center bg-petrol text-xl font-bold text-white" dir="ltr">
          {lot || "P"}
        </span>
        <div className="min-w-0">
          <p className="text-xs text-ink3">{t("v.map.lot")}</p>
          <p className="font-semibold leading-snug text-petrol">{tr(lotNote || raw)}</p>
          {!onMap && lot && !mapless && <p className="mt-0.5 text-sm text-ink2">{t("v.map.far")}</p>}
        </div>
      </div>

      {/* 2. map */}
      {!mapless && (<>
      <div className="overflow-hidden rounded-md border border-line bg-[#eef1ec]" data-no-swipe>
        <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="block h-auto w-full" role="img" aria-label={t("v.map.aria")}>
          <path d={`M ${x0} 40 C -120 60, -60 110, 0 105 S 160 90, ${x1} 40`} stroke="#ffffff" strokeWidth="9" fill="none" />
          <path d={`M 120 ${y0} C 120 -60, 90 20, 120 ${y1}`} stroke="#ffffff" strokeWidth="9" fill="none" />

          <ellipse cx="0" cy="0" rx="108" ry="68" fill="#d9dae4" />
          <ellipse cx="0" cy="0" rx="85" ry="46" fill="#b65a45" />
          <ellipse cx="0" cy="0" rx="74" ry="36" fill="#4f9a5c" />
          <text x="0" y="7" fill="#fff" fontSize="22" textAnchor="middle" fontWeight="700">{t("v.map.stadium")}</text>

          {st.parking.map((p) => (
            <g key={p.id}>
              <rect x={p.x - p.w / 2} y={-p.y - p.h / 2} width={p.w} height={p.h} rx="5" fill={p.id === lot ? "#003e51" : "#ffffff"} stroke="#003e51" strokeWidth="1.5" />
              <text x={p.x} y={-p.y + 8} fontSize="24" fill={p.id === lot ? "#ffffff" : "#003e51"} textAnchor="middle" fontWeight="700" direction="ltr">
                {p.id}
              </text>
            </g>
          ))}

          {st.buildings.map((b) => {
            const mine = b.id === gather.building;
            return (
              <g key={b.id}>
                <rect x={b.x - b.w / 2} y={-b.y - b.h / 2} width={b.w} height={b.h} rx="3" fill={mine ? "#dac961" : "#c4cad1"} />
                {mine ? (
                  <text x={b.x} y={-b.y + b.h / 2 + 22} fontSize="20" textAnchor="middle" fill="#003e51" fontWeight={700}>
                    {t("v.map.gather", { place: tr(b.label) })}
                  </text>
                ) : (
                  <text x={b.x} y={-b.y + 7} fontSize="19" textAnchor="middle" fill="#3f4a50" fontWeight={600}>
                    {b.label.replace(/\D/g, "")}
                  </text>
                )}
              </g>
            );
          })}

          {st.gates.map((g) => (
            <g key={g.id}>
              <circle cx={g.x} cy={-g.y} r="13" fill={g.id === 3 ? "#008540" : "#66727a"} stroke="#fff" strokeWidth="2" />
              <text x={g.x} y={-g.y + 6.5} fontSize="18" textAnchor="middle" fill="#fff" fontWeight="700">
                {g.id}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* 3. legend */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink2">
        <li className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-sm border-2 border-petrol bg-white" />
          {t("v.map.nearest")}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-full bg-green" />
          {t("v.map.gate")}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-sm bg-gold" />
          {t("v.map.gatherBy", { time: to12h(gather.deadline) })}
        </li>
      </ul>
      </>)}

      {sim && (
        <a href={sim} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-md border border-line bg-card p-3 text-sm font-semibold text-green hover:bg-mist">
          <Icon name="traffic" size={18} />
          {t("v.map.traffic")}
          <Icon name="external" size={16} />
        </a>
      )}
    </div>
  );
}
