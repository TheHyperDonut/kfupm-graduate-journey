"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { celebrateStep } from "@/lib/celebrate";
import { buzz } from "@/lib/haptics";
import { isEn, t } from "@/lib/i18n";
import { sfx } from "@/lib/sound";
import { computeLayout, marchStream, pointAt, polyLength, type Layout } from "@/lib/stadium";
import { load, save } from "@/lib/storage";
import { riyadhDateTime } from "@/lib/time";
import { canUse3D } from "@/lib/webgl";
import Icon from "../ui/Icon";
import type { VisualProps } from "../visuals/StationVisual";
import Campus2D from "./Campus2D";
import CampusOverlay, { ShotCard } from "./CampusOverlay";
import { useCampusData } from "./campusData";
import { buildCtx } from "./context";
import type { GuideRun } from "./guide";
import type { ShotId } from "./types";

const CampusScene = dynamic(() => import("./CampusScene"), {
  ssr: false,
  loading: () => <Loading />,
});

const L = (ar: string, en: string) => (isEn() ? en : ar);

function Loading() {
  return <div className="grid h-full place-items-center text-sm text-ink3">{L("لحظات ونجهّز الخريطة", "Getting the map ready")}</div>;
}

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

/**
 * One 3D campus and stadium for every place-based station (issue #32, flag `campus-3d`).
 * Each station passes a shot; the scene stays the same and only the camera and highlights move.
 */
export default function CampusView({ data, me, now, shot }: VisualProps & { shot: ShotId }) {
  const campus = useCampusData();
  const reducedMotion = useReducedMotion();
  const layout = useMemo(() => {
    let l = layoutCache.get(data);
    if (!l) {
      l = computeLayout(data);
      layoutCache.set(data, l);
    }
    return l;
  }, [data]);

  const [view, setView] = useState<"3d" | "2d" | null>(null);
  useEffect(() => {
    const saved = load<"3d" | "2d" | null>("view", null);
    setView(saved ?? (canUse3D() ? "3d" : "2d"));
  }, []);
  const switchView = (v: "3d" | "2d") => {
    setView(v);
    save("view", v);
  };

  /* ---- procession clock (march shot), same pacing as StadiumView ---- */
  const route = data.stadium.march_route;
  const marchers = useMemo(() => (shot === "march" ? marchStream(data, me) : []), [shot, data, me]);
  const routeLen = useMemo(() => polyLength(route), [route]);
  const tail = marchers.length ? marchers[marchers.length - 1].offset : 0;
  const total = routeLen + tail;
  const meMarcher = marchers.find((m) => m.isMe);
  const certAt = useMemo(() => {
    const cert = data.stadium.points.certificate;
    let best = 0;
    let bestD = Infinity;
    for (let d = 0; d <= routeLen; d += 0.5) {
      const p = pointAt(route, d);
      const dd = Math.hypot(p.x - cert.x, p.y - cert.y);
      if (dd < bestD) {
        bestD = dd;
        best = d;
      }
    }
    return best;
  }, [data, route, routeLen]);
  const [playing, setPlaying] = useState(shot === "march");
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const shown = useRef(0);
  const syncRef = useRef<(p: number) => void>(() => {});
  useEffect(() => {
    if (shot !== "march" || !playing || !total) return;
    let raf = 0;
    let last = performance.now();
    const tick = (tm: number) => {
      const dt = Math.min(0.05, (tm - last) / 1000);
      last = tm;
      const p = Math.min(1, progressRef.current + (dt * 9) / total);
      progressRef.current = p;
      // the 3D scene reads the head straight from the shared scene object every frame;
      // React state (slider, cheer, stage screen) only needs ~10 updates a second
      syncRef.current(p);
      if (view === "2d" || tm - shown.current > 100 || p >= 1) {
        shown.current = tm;
        setProgress(p);
      }
      if (p >= 1) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shot, playing, total, view]);
  useEffect(() => {
    if (shot !== "march" || !playing) return;
    let n = 0;
    const id = setInterval(() => sfx.beat(n++), 500);
    return () => clearInterval(id);
  }, [shot, playing]);
  const head = progress * total;
  const myPos = head - (meMarcher?.offset ?? 0);
  const [cheered, setCheered] = useState(false);
  useEffect(() => {
    if (shot !== "march" || !meMarcher) return;
    if (!cheered && myPos >= certAt && myPos < certAt + 20) {
      setCheered(true);
      celebrateStep({ x: 0.5, y: 0.4 });
      sfx.fanfare();
      buzz([80, 50, 80, 50, 220]);
    }
    if (cheered && myPos < certAt - 5) setCheered(false);
  }, [shot, meMarcher, myPos, certAt, cheered]);

  /* ---- day or night: the ceremony evening is shown at night ---- */
  const meta = data.stations.meta;
  const start = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);
  const autoNight = +now > +start - 3 * 3600_000 && +now < +start + 8 * 3600_000;
  const [nightPick, setNightPick] = useState<boolean | null>(null);
  const night = nightPick ?? autoNight;

  const story = useRef(0);
  // Built once per shot / theme, NOT per frame: rebuilding it re-rendered every layer
  // and rebuilt route geometry 60 times a second during the procession.
  const ctx = useMemo(
    () => (campus ? buildCtx({ data, me, campus, layout, shot, night, reducedMotion, head: progressRef.current * total, certAt, story }) : null),
    [campus, data, me, layout, shot, night, reducedMotion, total, certAt],
  );
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const myOffset = meMarcher?.offset ?? 0;
  function syncHead(p: number) {
    const sc = ctxRef.current?.stadium;
    if (!sc) return;
    const h = p * total;
    const mine = h - myOffset;
    sc.head = h;
    sc.celebrate = shot === "march" && !!meMarcher && mine >= certAt && mine < certAt + 60;
  }
  syncRef.current = syncHead;
  // coarse phase of the procession: re-render the scene only when the stage should change
  const stagePhase = shot !== "march" || !meMarcher ? 0 : myPos >= certAt && myPos < certAt + 60 ? 2 : myPos > certAt - 30 && myPos < certAt + 25 ? 1 : 0;

  const [recall, setRecall] = useState(0);
  const [moved, setMoved] = useState(false);

  /* ---- "وديني لمقعدي": walk gate 3 → seat with the camera behind you ---- */
  const [guide, setGuide] = useState<GuideRun | null>(null);
  const [guidePct, setGuidePct] = useState(0);
  const [arrived, setArrived] = useState(false);
  useEffect(() => setGuide(null), [shot, view]);
  const canGuide = view === "3d" && (shot === "seat" || shot === "gate") && !!ctx?.seat && (ctx?.routes.toSeat.length ?? 0) > 1;
  const startGuide = () => {
    if (!ctx) return;
    const path = ctx.routes.toSeat;
    setArrived(false);
    setGuidePct(0);
    setMoved(false);
    setGuide({ run: performance.now(), path, len: polyLength(path), dist: 0, arrived: false });
  };
  const onGuideArrive = useCallback(() => {
    setArrived(true);
    sfx.arrive();
    buzz([60, 40, 120]);
  }, []);
  const onGuideCancel = useCallback(() => setGuide(null), []);

  return (
    <div className="space-y-3">
      {/* phones: the card sits above the map so it never covers the gate, stop or seat labels */}
      {ctx && <ShotCard ctx={ctx} className="sm:hidden" />}
      <div className="relative overflow-hidden rounded-md border border-line" style={{ background: ctx?.palette.sky ?? "#e8ece6" }}>
        <div className="h-[58vh] max-h-[560px] min-h-[360px] w-full" data-no-swipe>
          {!ctx || !view ? (
            <Loading />
          ) : view === "3d" ? (
            <CampusScene
              ctx={ctx}
              recall={recall}
              onUserMove={setMoved}
              beat={stagePhase}
              guide={guide}
              onGuideProgress={setGuidePct}
              onGuideArrive={onGuideArrive}
              onGuideCancel={onGuideCancel}
            />
          ) : (
            <Campus2D ctx={ctx} />
          )}
        </div>

        {ctx && <CampusOverlay ctx={ctx} />}

        <div className="absolute end-3 top-3 z-10 flex shrink-0 gap-1.5">
          <button
            onClick={() => setNightPick(!night)}
            aria-pressed={night}
            className={`h-11 min-w-11 rounded-md border px-3 text-[13px] font-semibold ${night ? "border-petrol bg-petrol text-white" : "border-line bg-card text-ink2 hover:bg-sunk"}`}
          >
            {night ? L("ليل", "Night") : L("نهار", "Day")}
          </button>
          <div className="flex overflow-hidden rounded-md border border-line bg-card text-[13px]" role="tablist" aria-label={L("طريقة العرض", "View")}>
            {(["3d", "2d"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => switchView(v)}
                className={`h-11 min-w-11 px-3 font-semibold ${view === v ? "bg-petrol text-white" : "text-ink2 hover:bg-sunk"}`}
              >
                {v === "3d" ? "3D" : "2D"}
              </button>
            ))}
          </div>
        </div>

        {canGuide && !guide && (
          <button
            onClick={startGuide}
            className="absolute inset-x-0 bottom-3 z-10 mx-auto flex h-11 w-fit items-center gap-1.5 rounded-md bg-green px-4 text-[13px] font-semibold text-white hover:bg-forest"
          >
            <Icon name="walk" size={16} />
            {t("sd.takeMe")}
          </button>
        )}

        {guide && (
          <div className="absolute inset-x-3 bottom-3 z-10 border border-line bg-card p-3 sm:inset-x-auto sm:end-3 sm:w-80" role="status" aria-live="polite">
            {!arrived ? (
              <>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-petrol">
                  <Icon name="walk" size={18} className="text-green" />
                  {t("sd.guideFrom")}
                </p>
                <div className="mb-1 h-1.5 w-full overflow-hidden bg-line">
                  <div className="h-full bg-green" style={{ width: `${guidePct}%` }} />
                </div>
                <button onClick={() => setGuide(null)} className="-mb-2 min-h-11 text-[13px] font-semibold text-petrol underline underline-offset-4">
                  {t("sd.stop")}
                </button>
              </>
            ) : (
              <>
                <p className="flex items-center gap-2 text-sm font-semibold text-petrol">
                  <Icon name="sealCheck" size={18} className="text-green" />
                  {t("sd.arrived")}
                </p>
                {me.row && me.seat && <p className="tnum mt-0.5 text-sm text-ink2">{L(`الصف ${me.row} · المقعد ${me.seat}`, `Row ${me.row} · Seat ${me.seat}`)}</p>}
                <div className="mt-1 flex gap-4">
                  <button onClick={startGuide} className="-mb-2 min-h-11 text-[13px] font-semibold text-petrol underline underline-offset-4">
                    {t("sd.again")}
                  </button>
                  <button onClick={() => setGuide(null)} className="-mb-2 min-h-11 text-[13px] font-semibold text-petrol underline underline-offset-4">
                    {t("sd.ok")}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {view === "3d" && moved && !guide && (
          <button
            onClick={() => {
              setRecall((n) => n + 1);
              setMoved(false);
            }}
            className={`absolute ${canGuide || shot === "march" ? "bottom-[4.25rem]" : "bottom-3"} inset-x-0 z-10 mx-auto flex h-11 w-fit items-center gap-1.5 rounded-md bg-petrol px-3 text-[13px] font-semibold text-white hover:bg-[#0b5266]`}
          >
            <Icon name="target" size={16} />
            {L("رجّعني", "Back to view")}
          </button>
        )}

        {shot === "march" && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-3 border-t border-line bg-card/95 px-3 py-2" data-no-swipe onPointerDown={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                if (progressRef.current >= 1) {
                  progressRef.current = 0;
                  syncHead(0);
                  setProgress(0);
                }
                setPlaying((p) => !p);
              }}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-green text-white hover:bg-forest"
              aria-label={playing ? L("وقّف", "Pause") : L("شغّل", "Play")}
            >
              <Icon name={playing ? "pause" : "play"} size={18} />
            </button>
            <input
              type="range"
              className="timeline flex-1"
              min={0}
              max={1}
              step={0.001}
              value={progress}
              style={{ ["--p" as string]: `${progress * 100}%` }}
              onChange={(e) => {
                setPlaying(false);
                progressRef.current = Number(e.target.value);
                syncHead(progressRef.current);
                setProgress(progressRef.current);
              }}
              aria-label={L("تقدّم المسيرة", "Procession progress")}
              dir="rtl"
            />
          </div>
        )}
      </div>
    </div>
  );
}
