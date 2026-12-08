"use client";

import { useEffect, useRef } from "react";
import { isEn } from "@/lib/i18n";
import type { CampusCtx, ShotId } from "./types";

/**
 * DOM layer over the 3D or 2D map: what this place means for you (title + hint),
 * where it sits in the day (step strip), a north arrow and the map attribution.
 * Only the map's own buttons take pointer events; this layer never blocks them.
 *
 * The north arrow follows `window` CustomEvent "campus:heading" (detail = degrees
 * the map's north is rotated clockwise on screen). Campus2D sends 0; the 3D
 * camera can send its own heading.
 */

const L = (ar: string, en: string) => (isEn() ? en : ar);

const STEPS: { id: ShotId; ar: string; en: string }[] = [
  { id: "parking", ar: "الموقف", en: "Parking" },
  { id: "buses", ar: "الباص", en: "Bus" },
  { id: "gate", ar: "البوابة", en: "Gate" },
  { id: "seat", ar: "المقعد", en: "Seat" },
  { id: "march", ar: "المسيرة", en: "March" },
  { id: "exit", ar: "الطلعة", en: "Exit" },
];

/** "17:00" → "5 العصر" / "5 pm". */
function sayTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h)) return hhmm;
  const h12 = h % 12 || 12;
  const t = m ? `${h12}:${String(m).padStart(2, "0")}` : `${h12}`;
  if (isEn()) return `${t} ${h < 12 ? "am" : "pm"}`;
  const part = h < 5 ? "الفجر" : h < 12 ? "الصبح" : h < 15 ? "الظهر" : h < 18 ? "العصر" : h < 19 ? "المغرب" : "الليل";
  return `${t} ${part}`;
}

function copy(ctx: CampusCtx): { title: string; hint: string } {
  const { me, shot } = ctx;
  const st = ctx.data.stadium;
  const g = st.gathering[me.profile.gender];
  const gLabel = g?.label ?? me.gathering;
  const gEn = `Building ${gLabel.replace(/\D+/g, "")}`;
  switch (shot) {
    case "parking": {
      const lot = ctx.myLot;
      const code = lot && /^P\d/.test(lot.id) ? lot.id : "";
      return {
        title: code ? L(`موقفك ${code}`, `Your lot: ${code}`) : lot ? (isEn() ? lot.en : lot.label) : L("وين توقف", "Where to park"),
        hint: L("ادخل من البوابة وامشِ مع الخط", "Drive in and follow the line"),
      };
    }
    case "buses":
      return {
        title: ctx.myStop ? L(`باصك من ${ctx.myStop.label}`, `Your bus: ${ctx.myStop.en}`) : L("باصك", "Your bus"),
        hint: L(`ينزّلك جنب ${gLabel}`, `Drops you by ${gEn}`),
      };
    case "gate":
      return {
        title: L(`تجمّع ب${gLabel}`, `Gather at ${gEn}`),
        hint: g?.deadline
          ? L(`قبل ${sayTime(g.deadline)}، وبعدها البوابة ${ctx.myGateId}`, `Before ${sayTime(g.deadline)}, then gate ${ctx.myGateId}`)
          : L(`وبعدها البوابة ${ctx.myGateId}`, `Then gate ${ctx.myGateId}`),
      };
    case "seat":
      return {
        title: ctx.zone ? L(`منطقتك ${ctx.zone.code}`, `Your zone: ${ctx.zone.code}`) : L("مقعدك", "Your seat"),
        hint:
          me.row && me.seat
            ? L(`الصف ${me.row} · المقعد ${me.seat}`, `Row ${me.row} · Seat ${me.seat}`)
            : L("امشِ مع الخط لين توصل", "Follow the line to your seat"),
      };
    case "march":
      return {
        title: L("مسيرة كليتك قدّام المنصة", "Your college marches past the stage"),
        hint: me.marchTotal
          ? L(`ترتيب كليتك ${me.marchPosition} من ${me.marchTotal}`, `Your college is ${me.marchPosition} of ${me.marchTotal}`)
          : L("امشِ مع كليتك قدّام المنصة", "Walk with your college past the stage"),
      };
    case "exit":
      return {
        title: me.exit || L("الطلعة", "Way out"),
        hint: L("أهلك يستنونك عند نقطة اللقاء", "Your family waits at the meeting point"),
      };
    default:
      return { title: L("خريطة يومك", "Your day on the map"), hint: L("من الموقف لين المنصة", "From parking to the stage") };
  }
}

/** Title, personal hint and where this place sits in the day. */
export function ShotCard({ ctx, className = "" }: { ctx: CampusCtx; className?: string }) {
  const { title, hint } = copy(ctx);
  const idx = STEPS.findIndex((s) => s.id === ctx.shot);
  return (
    <div className={`chamfer border border-line bg-card px-3 py-2.5 ${className}`}>
      <p className="text-[15px] font-bold leading-snug text-petrol">{title}</p>
      <p className="mt-0.5 text-[13px] leading-snug text-ink2">{hint}</p>
      {idx >= 0 && (
        <ol className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[13px] leading-6" aria-label={L(`الخطوة ${idx + 1} من ${STEPS.length}: ${STEPS[idx].ar}`, `Step ${idx + 1} of ${STEPS.length}: ${STEPS[idx].en}`)}>
          {STEPS.map((s, i) => (
            <li key={s.id} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-line2" aria-hidden>·</span>}
              <span className={i === idx ? "font-bold text-green" : i < idx ? "text-ink2" : "text-ink3"} aria-current={i === idx ? "step" : undefined}>
                {L(s.ar, s.en)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function CampusOverlay({ ctx }: { ctx: CampusCtx }) {
  // the real campus layer is OpenStreetMap data (ODbL), so it always carries the credit
  const attribution = ctx.campus.attribution?.trim() || "© OpenStreetMap, Microsoft";
  const march = ctx.shot === "march";

  const arrow = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const deg = Number((e as CustomEvent).detail);
      if (arrow.current && Number.isFinite(deg)) arrow.current.style.transform = `rotate(${deg}deg)`;
    };
    window.addEventListener("campus:heading", on);
    return () => window.removeEventListener("campus:heading", on);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-[5]">
      {/* what this place means for you (on phones it sits above the map instead, see CampusView) */}
      <ShotCard ctx={ctx} className="absolute start-3 top-3 hidden max-w-[19rem] sm:block" />

      {/* north arrow + attribution */}
      <div className={`absolute start-3 flex items-end gap-2 ${march ? "bottom-[4.25rem]" : "bottom-3"}`}>
        <div className="chamfer-sm chamfer grid h-11 w-11 shrink-0 place-items-center border border-line bg-card" role="img" aria-label={L("الشمال", "North")}>
          <svg ref={arrow} viewBox="-12 -12 24 24" width="30" height="30" style={{ transition: "transform .3s ease-out" }} aria-hidden>
            <path d="M0 -10 L5 3 L0 0.5 L-5 3 Z" fill="#003e51" />
            <path d="M0 10 L5 3 L0 0.5 L-5 3 Z" fill="#c4cad1" />
          </svg>
        </div>
        {attribution && <span className="bg-card/85 px-1.5 text-[13px] leading-6 text-ink3">{attribution}</span>}
      </div>
    </div>
  );
}
