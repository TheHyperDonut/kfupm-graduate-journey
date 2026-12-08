"use client";

import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { celebrateGrand, celebrateStep } from "@/lib/celebrate";
import { frontierIndex, unlockedFlags } from "@/lib/progress";
import type { Me } from "@/lib/personalize";
import { setMuted, sfx } from "@/lib/sound";
import { isDone, toggleDoneIds } from "@/lib/mergeStations";
import { load, save } from "@/lib/storage";
import { currentStationIndex, formatDayTime, riyadhDateKey, riyadhDateTime } from "@/lib/time";
import type { AppData } from "@/lib/types";
import { useNow, useOffset } from "@/lib/useNow";
import { useStations } from "@/lib/variants";
import { getLang, setLang, t, tr } from "@/lib/i18n";
import { useFlag } from "@/lib/flags";
import ProgressRail from "./ProgressRail";
import StationCard from "./StationCard";
import TimeMachine from "./TimeMachine";
import MenuSheet from "./MenuSheet";
import HelpFlowchart from "./help/HelpFlowchart";
import KfupmWrapped from "./journey/KfupmWrapped";
import MiiAvatar from "./avatar/MiiAvatar";
import MiiStudio from "./avatar/MiiStudio";
import CollegeCup from "./competition/CollegeCup";
import Sheet from "./ui/Sheet";
import { graduateFor, useSavedMii } from "@/lib/social";
import AppBar from "./ui/AppBar";
import Countdown from "./ui/Countdown";
import Icon from "./ui/Icon";
import { btn, btnQuiet, iconBtn } from "./ui/styles";

interface Props {
  data: AppData;
  me: Me;
  onReset: () => void;
  /** secure-login variant: "edit my data" becomes "log out". */
  secure?: boolean;
}

export default function Journey({ data, me, onReset, secure }: Props) {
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
  const [muted, setMutedState] = useState(() => load<boolean>("muted", false));
  const [previewAll, setPreviewAll] = useState(() => load<boolean>("previewAll", false));
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [toast, setToast] = useState<{ i: number; text: string } | null>(null);
  const [social, setSocial] = useState<"studio" | "cup" | null>(null);
  const lean = useFlag("lean"); // variant: no College Cup
  const grad = useMemo(() => graduateFor(me), [me]);
  const mii = useSavedMii(grad.graduate_id);

  // Smart unlocking: the date tool or the judges' switch opens everything.
  const preview = previewAll || offset !== 0;
  const doneIds = useMemo(() => stations.filter((s) => isDone(s, done)).map((s) => s.id), [stations, done]);
  const unlocked = useMemo(() => unlockedFlags(stations, doneIds, todayIdx, preview), [stations, doneIds, todayIdx, preview]);
  const front = frontierIndex(stations, doneIds);
  const lastId = stations[stations.length - 1].id;

  const togglePreview = (on: boolean) => {
    setPreviewAll(on);
    save("previewAll", on);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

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

  const toggleDone = (id: string) => {
    const s = stations.find((x) => x.id === id)!;
    const has = isDone(s, done);
    const next = toggleDoneIds(s, done);
    setDone(next);
    save("done", next);
    if (has) return;
    if (id === lastId) {
      // the finale: KFUPM Wrapped brings its own confetti and sound, and the family's message
      setTimeout(() => setWrappedOpen(true), 700);
      return;
    }
    const nextIds = stations.filter((x) => isDone(x, next)).map((x) => x.id);
    if (id === "certificate" || nextIds.length === stations.length) celebrateGrand();
    else celebrateStep();
    // tell them what just opened
    const before = unlockedFlags(stations, doneIds, todayIdx, preview);
    const after = unlockedFlags(stations, nextIds, todayIdx, preview);
    const opened = after.findIndex((u, k) => u && !before[k]);
    const target = opened !== -1 ? opened : frontierIndex(stations, nextIds);
    if (target < stations.length && target !== index) {
      setToast({ i: target, text: opened !== -1 ? t("j.opened", { n: stations[target].order, title: stations[target].title }) : t("j.left", { title: stations[target].title }) });
    }
  };

  const goToId = (id: string) => {
    const k = stations.findIndex((s) => s.id === id);
    if (k !== -1) goTo(k);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    <div className="min-h-dvh pb-48">
      <AppBar batch={data.stations.meta.batch}>
        <button
          onClick={() => setSocial("studio")}
          className={`${iconBtn} overflow-hidden text-white hover:bg-white/10`}
          aria-label={t("j.studio")}
        >
          {mii ? <MiiAvatar config={mii} size={34} title={t("j.myAvatar")} className="chamfer chamfer-sm" /> : <Icon name="user" size={24} />}
        </button>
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
            {mii ? (
              <button onClick={() => setSocial("studio")} className="shrink-0" aria-label={t("j.editAvatar")}>
                <MiiAvatar config={mii} size={44} title={t("j.myAvatar")} className="chamfer chamfer-sm" />
              </button>
            ) : (
              <span className="pennant h-10 w-3 shrink-0" style={{ background: me.college.color }} aria-hidden />
            )}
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
          <span className="mx-auto flex min-h-11 max-w-6xl items-center gap-2 px-4 py-2 text-start text-sm text-ink2 lg:px-8">
            <Icon name="clock" size={18} className="shrink-0 text-stone" />
            <span className="flex-1">
              {t("j.viewingAt")} <b className="font-semibold text-ink">{formatDayTime(now)}</b>
            </span>
            <span className="font-semibold text-petrol underline underline-offset-4">{t("j.change")}</span>
          </span>
        </button>
      )}

      {previewAll && offset === 0 && (
        <div className="w-full border-b border-line bg-sand">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm text-ink2 lg:px-8">
            <Icon name="unlock" size={18} className="shrink-0 text-stone" />
            <span className="flex-1">{t("j.previewAll")}</span>
            <button onClick={() => togglePreview(false)} className="-my-2 min-h-11 shrink-0 px-2 font-semibold text-petrol underline underline-offset-4">
              {t("j.lockAgain")}
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 pt-4 lg:grid lg:grid-cols-[272px_1fr] lg:gap-6 lg:px-8 lg:pt-6">
        <ProgressRail stations={stations} index={index} todayIdx={todayIdx} done={doneIds} unlocked={unlocked} front={front} onSelect={goTo} />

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
                locked={!unlocked[index]}
                preview={previewAll}
                waitFor={stations[front]}
                onGoTo={goToId}
              />
            </motion.div>
          </AnimatePresence>

          {station.id === lastId && <WrappedCta ready={isDone(station, done) || preview} onOpen={() => setWrappedOpen(true)} />}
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

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed inset-x-4 bottom-[calc(8rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center gap-3 rounded-md border border-line bg-card px-3 py-3"
            role="status"
          >
            <span className="chamfer chamfer-sm grid h-9 w-9 shrink-0 place-items-center bg-green text-white">
              <Icon name="unlock" size={18} />
            </span>
            <span className="min-w-0 flex-1 text-sm font-medium text-ink">{toast.text}</span>
            <button
              onClick={() => {
                goTo(toast.i);
                setToast(null);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`${btn} h-11 shrink-0 bg-green px-4 text-sm text-white hover:bg-forest`}
            >
              {t("j.go")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <HelpFlowchart data={data} me={me} onGoToStation={goToId} />
      <KfupmWrapped open={wrappedOpen} onClose={() => setWrappedOpen(false)} data={data} me={me} doneCount={doneIds.length} />

      <TimeMachine open={timeOpen} onClose={() => setTimeOpen(false)} data={data} now={now} previewAll={previewAll} onPreviewAll={togglePreview} />
      <MenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        data={data}
        me={me}
        onReset={onReset}
        secure={secure}
        onOpenTime={() => { setMenuOpen(false); setTimeOpen(true); }}
        onOpenSocial={(which) => { setMenuOpen(false); setSocial(which); }}
        onToggleLang={() => setLang(getLang() === "en" ? "ar" : "en")}
      />

      <Sheet open={social === "studio"} onClose={() => setSocial(null)} title={t("j.studio")}>
        <div className="pb-4">
          <MiiStudio graduate={grad} graduates={data.graduates} colleges={data.colleges.colleges} />
        </div>
      </Sheet>
      <Sheet open={social === "cup" && !lean} onClose={() => setSocial(null)} title={t("j.cup")}>
        <div className="pb-4">
          <CollegeCup graduate={grad} graduates={data.graduates} colleges={data.colleges.colleges} completedStationIds={doneIds} />
        </div>
      </Sheet>
    </div>
  );
}

/** Under the last station: the door to "ملخص رحلتك في البترول". */
function WrappedCta({ ready, onOpen }: { ready: boolean; onOpen: () => void }) {
  return (
    <section className="mt-4 flex flex-col gap-3 overflow-hidden rounded-lg bg-petrol p-5 text-white sm:flex-row sm:items-center">
      <span className="chamfer grid h-12 w-12 shrink-0 place-items-center bg-gold text-petrol">
        <Icon name={ready ? "cap" : "lock"} size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{t("wr.title")}</p>
        <p className="text-sm text-white/75">
          {ready ? t("wr.ready") : t("wr.locked")}
        </p>
      </div>
      <button onClick={onOpen} disabled={!ready} className={`${btn} h-11 shrink-0 bg-gold px-5 text-petrol hover:bg-[#cfbd52]`}>
        <Icon name="confetti" size={18} />
        {t("wr.cta")}
      </button>
    </section>
  );
}
