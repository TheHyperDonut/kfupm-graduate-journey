"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isEn } from "@/lib/i18n";
import { computeLayout, type Layout } from "@/lib/stadium";
import { canUse3D } from "@/lib/webgl";
import { useCampusData } from "../campus/campusData";
import { ShotCard } from "../campus/CampusOverlay";
import { buildCtx } from "../campus/context";
import type { CampusCtx, ShotId } from "../campus/types";
import Icon from "../ui/Icon";
import type { VisualProps } from "../visuals/StationVisual";
import { buildShot } from "./shots";

/**
 * One real-campus map for every place station (flag `map-google3d`): Google
 * Photorealistic 3D Tiles of KFUPM, with each station flying a drone shot to the
 * graduate's lot, bus stop, gate, seat, march or exit.
 *
 * The key is read at build time from NEXT_PUBLIC_GOOGLE_MAPS_KEY. Without a key, on a
 * device that can't run WebGL, or if Google refuses (bad key, quota used up), it shows
 * the drone map (map-drone) instead.
 */

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";

const GoogleScene = dynamic(() => import("./GoogleScene"), { ssr: false, loading: () => <Loading /> });
const Fallback = dynamic(() => import("../map-drone/CampusView"), { ssr: false });

const L = (ar: string, en: string) => (isEn() ? en : ar);

function Loading() {
  return <div className="grid h-full place-items-center text-sm text-ink3">{L("لحظات ونجهّز الخريطة", "Getting the map ready")}</div>;
}

/** Local check without a key: `?g3d=test` in a development build draws the overlay on a flat ground. */
function testMode() {
  return process.env.NODE_ENV === "development" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("g3d") === "test";
}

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

const layoutCache = new WeakMap<object, Layout>();

/** The procession has no stage visit and no certificates: the march card says only that. */
function Card({ ctx, className }: { ctx: CampusCtx; className?: string }) {
  if (ctx.shot !== "march") return <ShotCard ctx={ctx} className={className} />;
  const { me } = ctx;
  return (
    <div className={`chamfer border border-line bg-card px-3 py-2.5 ${className ?? ""}`}>
      <p className="text-[15px] font-bold leading-snug text-petrol">{L("مسيرة كليتك", "Your college's march")}</p>
      <p className="mt-0.5 text-[13px] leading-snug text-ink2">
        {me.marchTotal
          ? L(
              `ترتيب كليتك ${me.marchPosition} من ${me.marchTotal}، امشِ مع كليتك على الخط`,
              `Your college is ${me.marchPosition} of ${me.marchTotal}; walk the line with them`,
            )
          : L("امشِ مع كليتك على الخط", "Walk the line with your college")}
      </p>
    </div>
  );
}

export default function Google3DView(props: VisualProps & { shot: ShotId }) {
  const { data, me, shot: shotId } = props;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => setReady((!!KEY || testMode()) && canUse3D()), []);

  const campus = useCampusData();
  const reducedMotion = useReducedMotion();
  const story = useRef(0);
  const ctx = useMemo(() => {
    if (!campus) return null;
    let layout = layoutCache.get(data);
    if (!layout) {
      layout = computeLayout(data);
      layoutCache.set(data, layout);
    }
    return buildCtx({ data, me, campus, layout, shot: shotId, night: false, reducedMotion, head: 0, certAt: 0, story });
  }, [campus, data, me, shotId, reducedMotion]);
  const shot = useMemo(() => (ctx ? buildShot(ctx) : null), [ctx]);

  const [recall, setRecall] = useState(0);
  const [moved, setMoved] = useState(false);
  const [credits, setCredits] = useState("");
  const [progress, setProgress] = useState(0);
  const onFail = useCallback(() => setFailed(true), []);
  const onProgress = useCallback((p: number) => setProgress((old) => (Math.abs(old - p) > 0.05 || p >= 1 ? p : old)), []);

  if (ready === false || failed) return <Fallback {...props} />;

  const loading = !!KEY && progress < 0.35;
  return (
    <div className="space-y-3">
      {ctx && <Card ctx={ctx} className="sm:hidden" />}
      <div className="relative overflow-hidden rounded-md border border-line bg-[#dfe6ea]">
        <div className="h-[58vh] max-h-[560px] min-h-[360px] w-full" data-no-swipe>
          {ready && shot && ctx ? (
            <GoogleScene
              apiKey={KEY}
              shot={shot}
              accent={ctx.accent}
              reducedMotion={reducedMotion}
              recall={recall}
              onUserMove={setMoved}
              onAttributions={setCredits}
              onProgress={onProgress}
              onFail={onFail}
            />
          ) : (
            <Loading />
          )}
        </div>

        {ctx && <Card ctx={ctx} className="pointer-events-none absolute start-3 top-3 z-[5] hidden max-w-[19rem] sm:block" />}

        {ready && loading && (
          // covers the canvas until the first tiles are in, so nobody sees a half-built, empty map
          <div className="pointer-events-none absolute inset-0 z-[5] grid place-items-center bg-[#c9d8e2]" role="status">
            <span className="border border-line bg-card px-3 py-2 text-[13px] text-ink2">{L("نحمّل صور الحرم", "Loading the campus")}</span>
          </div>
        )}

        {moved && (
          <button
            onClick={() => {
              setRecall((n) => n + 1);
              setMoved(false);
            }}
            className="absolute inset-x-0 bottom-12 z-10 mx-auto flex h-11 w-fit items-center gap-1.5 rounded-md bg-petrol px-3 text-[13px] font-semibold text-white hover:bg-[#0b5266]"
          >
            <Icon name="target" size={16} />
            {L("رجّعني", "Back to view")}
          </button>
        )}

        {/* Google's required attribution: the "Google Maps" mark plus the data credits of the tiles on screen */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] flex items-center gap-2 bg-card/85 px-2 py-1 text-[13px] leading-5" dir="ltr">
          <span className="shrink-0 font-semibold text-ink2" style={{ fontFamily: "Roboto, Arial, sans-serif" }}>
            Google Maps
          </span>
          <span className="min-w-0 flex-1 truncate text-ink3" title={credits}>
            {credits || (KEY ? "" : "test ground, no tiles")}
          </span>
          <span className="shrink-0 text-ink3" dir="rtl">
            {L("المسارات والأسماء من خرائط الحفل", "Routes and labels: ceremony maps")}
          </span>
        </div>
      </div>
    </div>
  );
}
