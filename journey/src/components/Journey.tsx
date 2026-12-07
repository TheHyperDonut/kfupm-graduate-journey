"use client";

import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { celebrateGrand, celebrateStep } from "@/lib/celebrate";
import type { Me } from "@/lib/personalize";
import { setMuted, sfx } from "@/lib/sound";
import { isDone, toggleDoneIds } from "@/lib/mergeStations";
import { load, save } from "@/lib/storage";
import { currentStationIndex, formatDayTime, riyadhDateKey, riyadhDateTime } from "@/lib/time";
import type { AppData } from "@/lib/types";
import { useNow, useOffset } from "@/lib/useNow";
import { useStations } from "@/lib/variants";
import { getLang, setLang, t, tr } from "@/lib/i18n";
import ProgressRail from "./ProgressRail";
import StationCard from "./StationCard";
import TimeMachine from "./TimeMachine";
import MenuSheet from "./MenuSheet";
import JourneyWrap from "./wrapped/JourneyWrap";
import AppBar from "./ui/AppBar";
import Countdown from "./ui/Countdown";
import Icon from "./ui/Icon";
import { btn, btnQuiet, iconBtn } from "./ui/styles";

interface Props {
  data: AppData;
  me: Me;
  onReset: () => void;
}

export default function Journey({ data, me, onReset }: Props) {
  const stations = useStations(data); // stations.json + any variants switched on
  const now = useNow(30_000);
  const offset = useOffset();
  const todayIdx = useMemo(() => currentStationIndex(stations, now), [stations, now]);

  const [rawIndex, setIndex] = useState(todayIdx);
  const index = Math.min(rawIndex, stations.length - 1); // a variant can shorten the list
  const [dir, setDir] = useState(1);
  const [done, setDone] = useState<string[]>(() => load<string[]>("done", []));
  const [timeOpen, setTimeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [wrapOpen, setWrapOpen] = useState(false);
  const [muted, setMutedState] = useState(() => load<boolean>("muted", false));

  useEffect(() => setMuted(muted), [muted]);

  // When the date tool moves the clock, open on that day's station.
  const lastOffset = useRef(offset);
  useEffect(() => {
    if (lastOffset.current !== offset) {
      lastOffset.current = offset;
      setDir(todayIdx >= index ? 1 : -1);
      setIndex(todayIdx);
    }
  }, [offset, todayIdx, index]);

  // Ceremony day greeting (once per simulated/real day).
  const ceremony = riyadhDateTime(data.stations.meta.ceremony.date, data.stations.meta.ceremony.start);
  const isCeremonyDay = riyadhDateKey(now) === data.stations.meta.ceremony.date;
  const greeted = useRef(false);
  useEffect(() => {
    if (isCeremonyDay && !greeted.current) {
      greeted.current = true;
      const t = setTimeout(celebrateGrand, 600);
      return () => clearTimeout(t);
    }
  }, [isCeremonyDay]);

  const goTo = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(stations.length - 1, i));
      if (n === index) return;
      setDir(n > index ? 1 : -1);
      setIndex(n);
      sfx.swipe();
    },
    [index, stations.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      const fwd = getLang() === "en" ? "ArrowRight" : "ArrowLeft"; // forward follows the reading direction
      if (e.key === fwd) goTo(index + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") goTo(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, index]);

  const doneIds = useMemo(() => stations.filter((s) => isDone(s, done)).map((s) => s.id), [stations, done]);

  const toggleDone = (id: string) => {
    const s = stations.find((x) => x.id === id)!;
    const has = isDone(s, done);
    const next = toggleDoneIds(s, done);
    setDone(next);
    save("done", next);
    if (!has) {
      const isLast = id === stations[stations.length - 1].id || stations.every((x) => isDone(x, next));
      if (isLast || id === "certificate") celebrateGrand();
      else celebrateStep();
      // finishing the last station opens the wrap-up, whose final slide is the family's message
      if (id === stations[stations.length - 1].id) setTimeout(() => setWrapOpen(true), 1200);
    }
  };

  // Swipes start only outside maps, the 3D stadium, sliders and form fields,
  // so panning a map never flips the station.
  const swipe = useDragControls();
  const startSwipe = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("[data-no-swipe], canvas, svg, input, textarea, select")) return;
    swipe.start(e);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const dx = getLang() === "en" ? -info.offset.x : info.offset.x; // LTR swipes mirror RTL
    const fast = Math.abs(info.velocity.x) > 400;
    if (dx > 70 || (fast && dx > 20)) goTo(index + 1); // RTL swipe right → next
    else if (dx < -70 || (fast && dx < -20)) goTo(index - 1);
  };

  const station = stations[index];
  const progress = doneIds.length / stations.length;

  return (
    <div className="min-h-dvh pb-24">
      <AppBar batch={data.stations.meta.batch}>
        <button
          onClick={() => {
            setMutedState((m) => {
              save("muted", !m);
              return !m;
            });
          }}
          className={`${iconBtn} text-white hover:bg-white/10`}
          aria-label={muted ? t("j.unmute") : t("j.mute")}
        >
          <Icon name={muted ? "mute" : "sound"} />
        </button>
        <button onClick={() => setMenuOpen(true)} className={`${iconBtn} text-white hover:bg-white/10`} aria-label={t("j.menu")}>
          <Icon name="menu" weight="bold" />
        </button>
      </AppBar>

      {/* who + where they are */}
      <section className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="pennant h-10 w-3 shrink-0" style={{ background: me.college.color }} aria-hidden />
            <div className="min-w-0">
              <p className="truncate font-bold text-petrol">{me.graduate?.name ?? me.profile.name}</p>
              <p className="truncate text-xs text-ink3">
                {me.college.name} · {tr(me.profile.degree)}
              </p>
            </div>
          </div>
          <div className="flex items-end gap-6 sm:gap-8">
            <div className="min-w-32 flex-1 sm:flex-none">
              <p className="mb-1.5 text-xs text-ink3">
                {t("j.done", { n: doneIds.length, total: stations.length })}
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-line sm:w-40">
                <motion.div className="h-full bg-green" initial={false} animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.4 }} />
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs text-ink3">{t("j.toCeremony")}</p>
              <Countdown target={ceremony} now={now} />
            </div>
          </div>
        </div>
      </section>

      {offset !== 0 && (
        <button onClick={() => setTimeOpen(true)} className="w-full border-b border-line bg-sand">
          <span className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-start text-sm text-ink2 lg:px-8">
            <Icon name="clock" size={18} className="shrink-0 text-stone" />
            <span className="flex-1">
              {t("j.viewingAt")} <b className="font-semibold text-ink">{formatDayTime(now)}</b>
            </span>
            <span className="font-semibold text-petrol underline underline-offset-4">{t("j.change")}</span>
          </span>
        </button>
      )}

      <div className="mx-auto max-w-6xl px-4 pt-4 lg:grid lg:grid-cols-[272px_1fr] lg:gap-6 lg:px-8 lg:pt-6">
        <ProgressRail stations={stations} index={index} todayIdx={todayIdx} done={doneIds} now={now} onSelect={goTo} />

        <div className="relative min-w-0">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={station.id}
              custom={dir}
              initial={{ opacity: 0, x: dir * (getLang() === "en" ? 24 : -24) }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * (getLang() === "en" ? -24 : 24) }}
              transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
              drag="x"
              dragControls={swipe}
              dragListener={false}
              onPointerDown={startSwipe}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.12}
              dragDirectionLock
              onDragEnd={onDragEnd}
              style={{ touchAction: "pan-y" }}
            >
              <StationCard
                data={data}
                me={me}
                station={station}
                total={stations.length}
                now={now}
                done={isDone(station, done)}
                onToggleDone={() => toggleDone(station.id)}
              />
            </motion.div>
          </AnimatePresence>
          {index === stations.length - 1 && isDone(station, done) && (
            <button onClick={() => setWrapOpen(true)} className={`${btn} mt-4 h-12 w-full bg-petrol text-base text-white hover:bg-forest`}>
              <Icon name="sealCheck" size={20} className="text-gold" />
              {t("j.openWrap")}
            </button>
          )}
        </div>
      </div>

      {/* bottom nav: a plain bar, not a floating pill */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 lg:px-8">
          <button onClick={() => goTo(index - 1)} disabled={index === 0} className={`${btn} h-11 w-11 shrink-0 border border-line2 bg-card text-petrol hover:bg-sunk`} aria-label={t("j.prev")}>
            <Icon name="prev" weight="bold" />
          </button>
          <button onClick={() => (index === todayIdx ? setTimeOpen(true) : goTo(todayIdx))} className={`${btnQuiet} h-11 flex-1`}>
            <Icon name={index === todayIdx ? "calendar" : "pin"} size={18} />
            {index === todayIdx ? t("j.changeDate") : t("j.backToday")}
          </button>
          <button onClick={() => goTo(index + 1)} disabled={index === stations.length - 1} className={`${btn} h-11 min-w-11 shrink-0 bg-green px-3 text-white hover:bg-forest sm:px-5`} aria-label={t("j.next")}>
            <span className="hidden sm:inline">{t("j.nextShort")}</span>
            <Icon name="next" weight="bold" />
          </button>
        </div>
      </nav>

      <JourneyWrap open={wrapOpen} onClose={() => setWrapOpen(false)} me={me} done={doneIds.length} total={stations.length} />
      <TimeMachine open={timeOpen} onClose={() => setTimeOpen(false)} data={data} now={now} />
      <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} data={data} me={me} onReset={onReset} onOpenTime={() => { setMenuOpen(false); setTimeOpen(true); }} onToggleLang={() => setLang(getLang() === "en" ? "ar" : "en")} />
    </div>
  );
}
