"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { isEn } from "@/lib/i18n";
import { computeLayout, type Layout } from "@/lib/stadium";
import { load, save } from "@/lib/storage";
import { canUse3D } from "@/lib/webgl";
import Icon from "../ui/Icon";
import type { VisualProps } from "../visuals/StationVisual";
import Campus2D from "../campus/Campus2D";
import { useCampusData } from "../campus/campusData";
import { buildCtx } from "../campus/context";
import type { CampusCtx, ShotId } from "../campus/types";
import { attach, detach, fly, imageryCredit, show } from "./engine";
import { buildShot } from "./shots";

const L = (ar: string, en: string) => (isEn() ? en : ar);
const layoutCache = new WeakMap<object, Layout>();

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!m) return;
    setR(m.matches);
    const on = () => setR(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return r;
}

const STEPS: { id: ShotId; ar: string; en: string }[] = [
  { id: "parking", ar: "الموقف", en: "Parking" },
  { id: "buses", ar: "الباص", en: "Bus" },
  { id: "gate", ar: "البوابة", en: "Gate" },
  { id: "seat", ar: "المقعد", en: "Seat" },
  { id: "march", ar: "المسيرة", en: "March" },
  { id: "exit", ar: "الطلعة", en: "Exit" },
];

function copy(ctx: CampusCtx): { title: string; hint: string } {
  const { me, shot } = ctx;
  const g = ctx.data.stadium.gathering[me.profile.gender];
  const gLabel = g?.label ?? me.gathering;
  switch (shot) {
    case "parking": {
      const id = ctx.myLot?.id ?? "";
      const code = /^P\d/.test(id) ? id : "";
      return {
        title: code ? L(`موقفك ${code}`, `Your lot: ${code}`) : ctx.myLot ? (isEn() ? ctx.myLot.en : ctx.myLot.label) : L("وين توقف", "Where to park"),
        hint: L("تابع الخط لين توصل موقفك", "Follow the line to your lot"),
      };
    }
    case "buses":
      return {
        title: ctx.myStop ? L(`باصك من ${ctx.myStop.label}`, `Your bus: ${ctx.myStop.en}`) : L("باصك", "Your bus"),
        hint: L(`ينزّلك جنب ${gLabel}`, `Drops you by ${gLabel}`),
      };
    case "gate":
      return {
        title: L(`تجمّع ب${gLabel}`, `Gather at ${gLabel}`),
        hint: L(`بعدها تدخل من البوابة ${ctx.myGateId}`, `Then in through gate ${ctx.myGateId}`),
      };
    case "seat":
      return {
        title: ctx.zone ? L(`منطقتك ${ctx.zone.code}`, `Your zone: ${ctx.zone.code}`) : L("مقعدك", "Your seat"),
        hint: me.row && me.seat ? L(`الصف ${me.row} · المقعد ${me.seat}`, `Row ${me.row} · Seat ${me.seat}`) : L("امشِ مع الخط لين توصل", "Follow the line"),
      };
    case "march":
      return {
        title: L("مسيرة كليتك قدّام المنصة", "Your college marches past the stage"),
        hint: me.marchTotal
          ? L(`ترتيب كليتك ${me.marchPosition} من ${me.marchTotal}`, `Your college is ${me.marchPosition} of ${me.marchTotal}`)
          : L("تمشي مع كليتك وترجع لمقعدك", "Walk with your college, then back to your seat"),
      };
    case "exit":
      return { title: me.exit || L("الطلعة", "Way out"), hint: L("أهلك يستنونك عند نقطة اللقاء", "Your family waits at the meeting point") };
    default:
      return { title: L("خريطة يومك", "Your day on the map"), hint: L("من الموقف لين المنصة", "From parking to the stage") };
  }
}

function Card({ ctx, className = "" }: { ctx: CampusCtx; className?: string }) {
  const { title, hint } = copy(ctx);
  const idx = STEPS.findIndex((s) => s.id === ctx.shot);
  return (
    <div className={`chamfer border border-line bg-card px-3 py-2.5 ${className}`}>
      <p className="text-[15px] font-bold leading-snug text-petrol">{title}</p>
      <p className="mt-0.5 text-[13px] leading-snug text-ink2">{hint}</p>
      {idx >= 0 && (
        <ol className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[13px] leading-6" aria-label={L(`الخطوة ${idx + 1} من ${STEPS.length}`, `Step ${idx + 1} of ${STEPS.length}`)}>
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

/**
 * One satellite map of the real KFUPM campus for every place station (flag `map-satellite`).
 * Each station only changes the drone shot, the highlights and the route.
 */
export default function SatelliteMap({ data, me, shot }: VisualProps & { shot: ShotId }) {
  const campus = useCampusData();
  const reduced = useReducedMotion();
  const layout = useMemo(() => {
    let l = layoutCache.get(data);
    if (!l) {
      l = computeLayout(data);
      layoutCache.set(data, l);
    }
    return l;
  }, [data]);
  const story = useRef(0);
  const ctx = useMemo(
    () => (campus ? buildCtx({ data, me, campus, layout, shot, night: false, reducedMotion: reduced, head: 0, certAt: 0, story }) : null),
    [campus, data, me, layout, shot, reduced],
  );
  const spec = useMemo(() => (ctx ? buildShot(ctx) : null), [ctx]);

  const [view, setView] = useState<"3d" | "2d" | null>(null);
  useEffect(() => {
    setView(load<"3d" | "2d" | null>("view", null) ?? (canUse3D() ? "3d" : "2d"));
  }, []);
  const pick = (v: "3d" | "2d") => {
    setView(v);
    save("view", v);
  };

  const box = useRef<HTMLDivElement>(null);
  const [moved, setMoved] = useState(false);
  const [failed, setFailed] = useState(false);
  const live = view === "3d" && !failed;

  useEffect(() => {
    if (!live || !box.current) return;
    try {
      attach(box.current, () => setMoved(true));
    } catch {
      setFailed(true);
      return;
    }
    return () => detach();
  }, [live]);

  useEffect(() => {
    if (!live || !spec || !ctx) return;
    setMoved(false);
    show(spec, ctx.accent, reduced);
  }, [live, spec, ctx, reduced]);

  return (
    <div className="space-y-3">
      {ctx && <Card ctx={ctx} className="sm:hidden" />}
      <div className="relative overflow-hidden rounded-md border border-line bg-[#d9cfbd]">
        <div ref={box} className="relative h-[58vh] max-h-[560px] min-h-[360px] w-full" data-no-swipe>
          {!ctx || !view ? (
            <div className="grid h-full place-items-center text-sm text-ink3">{L("لحظات ونجهّز الخريطة", "Getting the map ready")}</div>
          ) : !live ? (
            <Campus2D ctx={ctx} />
          ) : null}
        </div>

        {ctx && <Card ctx={ctx} className="pointer-events-none absolute start-3 top-3 z-10 hidden max-w-[19rem] sm:block" />}

        <div className="absolute end-3 top-3 z-10 flex overflow-hidden rounded-md border border-line bg-card text-[13px]" role="tablist" aria-label={L("طريقة العرض", "View")}>
          {(["3d", "2d"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => pick(v)}
              className={`h-11 min-w-11 px-3 font-semibold ${view === v ? "bg-petrol text-white" : "text-ink2 hover:bg-sunk"}`}
            >
              {v === "3d" ? L("جوّي", "Aerial") : "2D"}
            </button>
          ))}
        </div>

        {live && (
          <p className="pointer-events-none absolute bottom-2 left-2 z-10 max-w-[70%] bg-card/85 px-1.5 text-[13px] leading-6 text-ink3" dir="ltr">
            {imageryCredit()} · © OpenStreetMap
          </p>
        )}

        {live && moved && (
          <button
            onClick={() => {
              setMoved(false);
              fly(true);
            }}
            className="absolute inset-x-0 bottom-12 z-10 mx-auto flex h-11 w-fit items-center gap-1.5 rounded-md bg-petrol px-3 text-[13px] font-semibold text-white hover:bg-[#0b5266]"
          >
            <Icon name="target" size={16} />
            {L("رجّعني", "Back to view")}
          </button>
        )}
      </div>
    </div>
  );
}
