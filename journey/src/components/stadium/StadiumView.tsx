"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { celebrateStep } from "@/lib/celebrate";
import { buzz } from "@/lib/haptics";
import { sfx } from "@/lib/sound";
import { load, save } from "@/lib/storage";
import {
  arrivalPath,
  computeLayout,
  exitPath,
  findZone,
  guidePath,
  marchStream,
  mySeat,
  pointAt,
  polyLength,
  seatPath,
  type Layout,
} from "@/lib/stadium";
import type { Pt } from "@/lib/types";
import { riyadhDateTime } from "@/lib/time";
import { DAY, NIGHT } from "./theme";
import type { VisualProps } from "../visuals/StationVisual";
import Icon from "../ui/Icon";
import Stadium2D from "./Stadium2D";
import type { SceneSpec } from "./scene";
import { isEn, t, tr, type StringKey } from "@/lib/i18n";

const Stadium3D = dynamic(() => import("./Stadium3D"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-ink3">{t("sd.loading")}</div>,
});

export type StadiumMode = "arrival" | "seat" | "march" | "exit" | "gateSeat";

const layoutCache = new WeakMap<object, Layout>();

function canUse3D(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return false;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return false;
    if ((nav.deviceMemory ?? 8) < 3) return false;
    return true;
  } catch {
    return false;
  }
}

const MODE_COPY: Record<StadiumMode, { title: StringKey; hint: StringKey }> = {
  arrival: { title: "sd.arrival", hint: "sd.arrival.h" },
  seat: { title: "sd.seat", hint: "sd.seat.h" },
  march: { title: "sd.march", hint: "sd.march.h" },
  exit: { title: "sd.exit", hint: "sd.exit.h" },
  gateSeat: { title: "sd.gateSeat", hint: "sd.gateSeat.h" },
};

export default function StadiumView({ data, me, mode, now }: VisualProps & { mode: StadiumMode }) {
  const layout = useMemo(() => {
    let l = layoutCache.get(data);
    if (!l) {
      l = computeLayout(data);
      layoutCache.set(data, l);
    }
    return l;
  }, [data]);

  const seat = useMemo(() => mySeat(layout, me), [layout, me]);
  const zone = findZone(layout, me.zone);

  const [view, setView] = useState<"3d" | "2d" | null>(null);
  useEffect(() => {
    const saved = load<"3d" | "2d" | null>("view", null);
    setView(saved ?? (canUse3D() ? "3d" : "2d"));
  }, []);
  const switchView = (v: "3d" | "2d") => {
    setView(v);
    save("view", v);
  };

  const path: Pt[] = useMemo(() => {
    if (mode === "arrival" || mode === "gateSeat") return arrivalPath(data, me, seat);
    if (mode === "seat") return seat ? seatPath(data, seat) : [];
    if (mode === "exit") return exitPath(data, me, seat);
    return data.stadium.march_route;
  }, [mode, data, me, seat]);

  const guide = useMemo(() => (seat ? guidePath(data, seat) : []), [data, seat]);
  const marchers = useMemo(() => (mode === "march" ? marchStream(data, me) : []), [mode, data, me]);

  /* ---- shared animation clock (0..1 progress for the personal path; metres for the march head) ---- */
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const routeLen = useMemo(() => polyLength(path), [path]);
  const tailLen = marchers.length ? marchers[marchers.length - 1].offset : 0;
  const total = mode === "march" ? routeLen + tailLen : routeLen;
  const speed = mode === "march" ? 9 : mode === "arrival" || mode === "gateSeat" ? 45 : 20; // metres per second (sped up)
  const meMarcher = marchers.find((m) => m.isMe);
  const certAt = useMemo(() => {
    // distance along the route where the certificate point sits
    const cert = data.stadium.points.certificate;
    let best = 0;
    let bestD = Infinity;
    for (let d = 0; d <= routeLen; d += 0.5) {
      const p = pointAt(path, d);
      const dd = Math.hypot(p.x - cert.x, p.y - cert.y);
      if (dd < bestD) {
        bestD = dd;
        best = d;
      }
    }
    return best;
  }, [data, path, routeLen]);
  const [gotCert, setGotCert] = useState(false);

  // marching cadence while the procession plays
  useEffect(() => {
    if (mode !== "march" || !playing) return;
    let n = 0;
    const id = setInterval(() => sfx.beat(n++), 500);
    return () => clearInterval(id);
  }, [mode, playing]);

  useEffect(() => {
    if (!playing || !total) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      let p = progressRef.current + (dt * speed) / total;
      if (p > 1) p = mode === "march" ? 1 : 0;
      progressRef.current = p;
      setProgress(p);
      if (mode === "march" && p >= 1) setPlaying(false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total, speed, mode]);

  const head = progress * total; // metres travelled by the head of the procession / the walker
  const myPos = mode === "march" && meMarcher ? head - meMarcher.offset : head;

  useEffect(() => {
    if (mode !== "march") return;
    if (!gotCert && myPos >= certAt && myPos < certAt + 20) {
      setGotCert(true);
      celebrateStep({ x: 0.5, y: 0.4 });
      sfx.fanfare();
      buzz([80, 50, 80, 50, 220]);
    }
    if (myPos < certAt - 5 && gotCert) setGotCert(false);
  }, [mode, myPos, certAt, gotCert]);

  // The ceremony starts at 8 pm: from an hour before sunset on the day, show the stadium at night.
  const meta = data.stations.meta;
  const start = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);
  const autoNight = +now > +start - 3 * 3600_000 && +now < +start + 8 * 3600_000;
  const [nightPick, setNightPick] = useState<boolean | null>(null);
  const night = nightPick ?? autoNight;

  const scene: SceneSpec = {
    st: data.stadium,
    mode,
    layout,
    zone,
    seat,
    path,
    head,
    marchers,
    showCampus: mode === "arrival" || mode === "exit" || mode === "gateSeat",
    gatheringId: me.gatheringId,
    exitName: me.exit,
    guidePath: guide,
    seatLabel: me.row && me.seat ? `الصف ${me.row} · المقعد ${me.seat}` : undefined,
    accent: me.college.color,
    accentName: me.college.short,
    celebrate: mode === "march" && !!meMarcher && myPos >= certAt && myPos < certAt + 60,
    palette: night ? NIGHT : DAY,
    certAt,
    myOffset: mode === "march" && meMarcher ? meMarcher.offset : 0,
    myName: me.graduate?.name ?? me.profile.name,
    myCollege: me.college.name,
  };

  const copy = MODE_COPY[mode];
  const scrub = (v: number) => {
    progressRef.current = v;
    setProgress(v);
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-md border border-line" style={{ background: scene.palette.sky }}>
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
          <div className="rounded-md border border-line bg-card/95 px-3 py-2">
            <p className="text-sm font-semibold text-petrol">{t(copy.title)}</p>
            <p className="text-xs text-ink3">{t(copy.hint)}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
          <button
            onClick={() => setNightPick(!night)}
            aria-pressed={night}
            className={`h-11 min-w-11 rounded-md border px-3 text-[13px] font-semibold ${night ? "border-petrol bg-petrol text-white" : "border-line bg-card text-ink2 hover:bg-sunk"}`}
          >
            {t(night ? "sd.night" : "sd.day")}
          </button>
          <div className="flex shrink-0 overflow-hidden rounded-md border border-line bg-card text-xs" role="tablist" aria-label={t("sd.view")}>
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
        </div>

        <div className="h-[56vh] max-h-[520px] min-h-[340px] w-full" data-no-swipe={view === "2d" ? true : undefined}>
          {view === "3d" && <Stadium3D key={mode} scene={scene} />}
          {view === "2d" && <Stadium2D scene={scene} />}
        </div>

        <AnimatePresence>
          {mode === "march" && gotCert && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute inset-x-0 bottom-16 z-10 mx-auto flex w-fit items-center gap-2 rounded-md bg-petrol px-4 py-2 text-sm font-semibold text-white"
            >
              <Icon name="flag" size={18} className="text-gold" />
              {t("sd.cert")}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-3 border-t border-line bg-card/95 px-3 py-2" data-no-swipe onPointerDown={(e) => e.stopPropagation()}>
          <button
            onClick={() => {
              if (progressRef.current >= 1) scrub(0);
              setPlaying((p) => !p);
            }}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-green text-white hover:bg-forest"
            aria-label={t(playing ? "sd.pause" : "sd.play")}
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
              scrub(Number(e.target.value));
            }}
            aria-label={t("sd.progress")}
            dir="rtl"
          />
        </div>
      </div>

      {mode === "march" && me.marchGroup && <MarchOrder data={data} me={me} />}
      {(mode === "seat" || mode === "gateSeat") && <Legend layout={layout} myZone={me.zone} />}
    </div>
  );
}

export function MarchOrder({ data, me }: Pick<VisualProps, "data" | "me">) {
  const g = me.marchGroup!;
  return (
    <div className="rounded-md border border-line p-4">
      <p className="text-[13px] font-semibold text-petrol">{t("sd.order", { group: tr(g.id) })}</p>
      <p className="mb-3 text-xs text-ink3">{tr(g.flag)}</p>
      <ol className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {g.order.map((code, i) => {
          const c = data.colleges.colleges.find((x) => x.code === code)!;
          const mine = code === me.college.code;
          return (
            <motion.li
              key={code}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.04 }}
              className={`flex min-w-28 shrink-0 flex-col border-t-4 px-2.5 pb-2.5 pt-2 ${mine ? "bg-mist" : "bg-sunk"}`}
              style={{ borderTopColor: c.color }}
            >
              <span className="tnum text-lg font-bold text-petrol">{i + 1}</span>
              <span className="text-xs font-medium leading-snug">{isEn() ? c.en : c.short}</span>
              {mine && <span className="mt-1 text-xs font-semibold text-forest">{t("sd.yourCollege")}</span>}
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

export function Legend({ layout, myZone }: { layout: Layout; myZone: string }) {
  const cols = [...new Map(layout.zones.map((z) => [z.college.code, z.college])).values()];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-md border border-line px-3 py-2.5 text-xs">
      {cols.map((c) => (
        <span key={c.code} className={`flex items-center gap-1.5 ${myZone.startsWith(c.code) ? "font-semibold text-petrol" : "text-ink2"}`}>
          <span className="pennant h-3.5 w-2" style={{ background: c.color }} />
          {isEn() ? c.en : c.short}
        </span>
      ))}
    </div>
  );
}
