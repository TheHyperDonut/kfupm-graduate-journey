"use client";

import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { celebrateFinale } from "@/lib/celebrate";
import { familyMessages, type FamilyMessage } from "@/lib/familyMessage";
import type { Me } from "@/lib/personalize";
import { shareOrDownload } from "@/lib/shareCard";
import { sfx } from "@/lib/sound";
import { ownerKey } from "@/lib/ticketing";
import type { AppData } from "@/lib/types";
import { num, renderWrappedCard, wrappedFacts, type WrappedFacts } from "@/lib/wrapped";
import { t } from "@/lib/i18n";
import Icon from "../ui/Icon";
import { btn } from "../ui/styles";
import FamilyMessageSlide from "../wrapped/FamilyMessageSlide";

interface Props {
  open: boolean;
  onClose: () => void;
  data: AppData;
  me: Me;
  doneCount: number;
}

const SLIDES = 5;
const DURATION = [7, 7, 9, 14]; // seconds per slide before it moves on; the last one stays
const BG = ["#003e51", "#f6f2e9", "#00573f", "#003e51", "#003e51"];

/**
 * "ملخص رحلتك في البترول": a five-slide story shown after the final station. The fourth
 * slide is the family's message from their ticket page, hidden until now.
 * Tap the left half (forward in RTL) or swipe to move; it plays on its own and
 * stops on the last slide, where the graduate can save or share their card.
 */
export default function KfupmWrapped({ open, onClose, data, me, doneCount }: Props) {
  const reduce = useReducedMotion();
  const f = useMemo(() => wrappedFacts(data, me, doneCount), [data, me, doneCount]);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const finaleShown = useRef(false);
  const [messages, setMessages] = useState<FamilyMessage[] | null>(null);

  const go = useCallback(
    (n: number) => {
      if (n < 0 || n >= SLIDES) return;
      setDir(n > i ? 1 : -1);
      setI(n);
      sfx.swipe();
    },
    [i],
  );

  // reset and celebrate on open
  useEffect(() => {
    if (!open) return;
    setI(0);
    setSaved(null);
    finaleShown.current = false;
    setMessages(null);
    familyMessages(ownerKey(me)).then(setMessages, () => setMessages([]));
    const t = setTimeout(celebrateFinale, 250);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
    };
  }, [open, me]);

  // the closing slide gets its own confetti, once
  useEffect(() => {
    if (open && i === SLIDES - 1 && !finaleShown.current) {
      finaleShown.current = true;
      const t = setTimeout(celebrateFinale, 500);
      return () => clearTimeout(t);
    }
  }, [open, i]);

  // story auto-advance (not with reduced motion, never past the last slide)
  useEffect(() => {
    if (!open || reduce || i >= SLIDES - 1) return;
    const t = setTimeout(() => go(i + 1), DURATION[i] * 1000);
    return () => clearTimeout(t);
  }, [open, reduce, i, go]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") go(i + 1);
      if (e.key === "ArrowRight") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i, go, onClose]);

  const onTap = (e: MouseEvent | TouchEvent | PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("button,a")) return;
    const box = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect?.();
    const x = "clientX" in e ? e.clientX : (e as TouchEvent).changedTouches?.[0]?.clientX ?? 0;
    const mid = box ? box.left + box.width / 2 : window.innerWidth / 2;
    go(x < mid ? i + 1 : i - 1); // RTL: left half moves forward
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 60) go(i + 1);
    else if (info.offset.x < -60) go(i - 1);
  };

  const save = async () => {
    setBusy(true);
    const blob = await renderWrappedCard(f);
    const r = await shareOrDownload(blob, f.title, `${f.title} · الدفعة ${f.batch}`, "kfupm-wrapped.png");
    setSaved(r === "downloaded" ? "انحفظت البطاقة في جهازك" : r === "shared" ? "شاركتها، مبروك" : null);
    setBusy(false);
  };

  const light = i === 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-petrol/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal
          aria-label={f.title}
        >
          <motion.div
            initial={{ scale: 0.96, y: 20 }}
            animate={{ scale: 1, y: 0, backgroundColor: BG[i] }}
            exit={{ scale: 0.96, y: 20 }}
            transition={{ duration: 0.3 }}
            className={`relative flex h-dvh w-full flex-col overflow-hidden sm:h-[min(860px,94dvh)] sm:max-w-[430px] sm:rounded-lg ${light ? "text-ink" : "text-white"}`}
          >
            {/* progress + close */}
            <div className="relative z-20 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <div className="flex gap-1.5" aria-hidden>
                {Array.from({ length: SLIDES }, (_, k) => (
                  <div key={k} className={`h-1 flex-1 overflow-hidden rounded-sm ${light ? "bg-petrol/15" : "bg-white/25"}`}>
                    <motion.div
                      key={`${k}-${i}`}
                      className={`h-full ${light ? "bg-petrol" : "bg-gold"}`}
                      initial={{ width: k < i || (k === i && (reduce || k === SLIDES - 1)) ? "100%" : "0%" }}
                      animate={{ width: k <= i ? "100%" : "0%" }}
                      transition={k === i && !reduce && k < SLIDES - 1 ? { duration: DURATION[k], ease: "linear" } : { duration: 0 }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <p className={`text-xs font-semibold ${light ? "text-ink3" : "text-white/75"}`}>{f.title}</p>
                <button onClick={onClose} className={`grid h-11 w-11 place-items-center rounded-md ${light ? "text-petrol hover:bg-petrol/10" : "text-white hover:bg-white/10"}`} aria-label={t("common.close")}>
                  <Icon name="close" weight="bold" />
                </button>
              </div>
            </div>

            {/* slides */}
            <motion.div
              className="relative z-10 min-h-0 flex-1 overflow-hidden"
              onTap={onTap}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.15}
              dragDirectionLock
              onDragEnd={onDragEnd}
              style={{ touchAction: "pan-y" }}
            >
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: dir * -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * 30 }}
                  transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
                  className="no-scrollbar flex h-full flex-col overflow-y-auto overflow-x-hidden px-6 pb-6 pt-4"
                >
                  {i === 0 && <SlideHello f={f} />}
                  {i === 1 && <SlideNumbers f={f} />}
                  {i === 2 && <SlideBatch f={f} />}
                  {i === 3 && <div className="my-auto"><FamilyMessageSlide messages={messages} firstName={me.firstName} /></div>}
                  {i === 4 && <SlideClosing f={f} busy={busy} saved={saved} onSave={save} onReplay={() => go(0)} onClose={onClose} />}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {i < SLIDES - 1 && (
              <p className={`relative z-20 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs ${light ? "text-ink3" : "text-white/60"}`}>
                اضغط يسار الشاشة أو اسحب للي بعدها
              </p>
            )}
            <div className="brand-stripe relative z-20 shrink-0" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Staggered entry for the lines of a slide. */
const rise = (k: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: 0.15 + k * 0.18, duration: 0.35 },
});

function Octagon({ className }: { className: string }) {
  return <span aria-hidden className={`chamfer pointer-events-none absolute ${className}`} style={{ ["--c" as string]: "29%" }} />;
}

function SlideHello({ f }: { f: WrappedFacts }) {
  return (
    <div className="relative flex flex-1 flex-col justify-center">
      <Octagon className="-end-16 -top-6 h-56 w-56 bg-white/5" />
      <motion.p {...rise(0)} className="mb-3 text-sm font-semibold text-gold">
        الدفعة {f.batch} · {f.ceremonyDate}
      </motion.p>
      <motion.h2 {...rise(1)} className="mb-5 text-[40px] font-bold leading-tight">
        {f.name}
      </motion.h2>
      <motion.div {...rise(2)} className="mb-2 flex items-center gap-3">
        <span className="pennant h-12 w-4 shrink-0" style={{ background: f.college.color }} aria-hidden />
        <span className="text-xl font-semibold">{f.college.name}</span>
      </motion.div>
      <motion.p {...rise(3)} className="text-white/80">
        {[f.major, f.degree].filter(Boolean).join(" · ")}
      </motion.p>
      {f.years && (
        <motion.p {...rise(4)} className="mt-10 border-s-2 border-gold ps-3 text-lg leading-relaxed text-white/90">
          {f.years >= 3 && f.years <= 10 ? `${f.years} سنين` : `${f.years} سنة`} من {f.since} لين اليوم.
          <br />
          خلنا نتذكرها مع بعض.
        </motion.p>
      )}
      {!f.years && (
        <motion.p {...rise(4)} className="mt-10 border-s-2 border-gold ps-3 text-lg leading-relaxed text-white/90">
          رحلة طويلة، وخلصت على المنصة.
          <br />
          خلنا نتذكرها مع بعض.
        </motion.p>
      )}
    </div>
  );
}

function SlideNumbers({ f }: { f: WrappedFacts }) {
  const tiles = [
    { k: "دورك في المسيرة", v: `${f.march.pos}`, sub: `من ${f.march.total} · ${f.march.group}`, icon: "flag" as const },
    { k: "منطقة جلوسك", v: f.zone, sub: f.seat || "أرض الملعب", icon: "seat" as const, ltr: true },
    { k: "محطات خلّصتها", v: `${f.done}`, sub: `من ${f.stations} محطة`, icon: "checkCircle" as const },
    { k: "بوابتك", v: f.gate, sub: "من هنا دخلت ليلتك", icon: "door" as const, small: true },
  ];
  return (
    <div className="flex flex-1 flex-col justify-center">
      <motion.h2 {...rise(0)} className="mb-1 text-[28px] font-bold leading-tight text-petrol">
        ليلتك بالأرقام
      </motion.h2>
      <motion.p {...rise(1)} className="mb-6 text-ink3">
        كل رقم هنا كان لك أنت.
      </motion.p>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t, k) => (
          <motion.div
            key={t.k}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + k * 0.15, type: "spring", stiffness: 300, damping: 20 }}
            className="chamfer flex min-h-36 flex-col bg-card p-4"
          >
            <Icon name={t.icon} size={20} className="mb-2 text-green" />
            <p className="text-xs text-ink3">{t.k}</p>
            <p
              className={`mt-auto font-bold leading-tight text-petrol ${t.small ? "text-lg" : "tnum text-[32px]"}`}
              dir={t.ltr ? "ltr" : undefined}
              style={t.ltr ? { textAlign: "right" } : undefined}
            >
              {t.v}
            </p>
            <p className="text-xs text-ink3">{t.sub}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function SlideBatch({ f }: { f: WrappedFacts }) {
  return (
    <div className="relative flex flex-1 flex-col justify-center">
      <Octagon className="-start-24 -bottom-10 h-64 w-64 bg-white/5" />
      <motion.p {...rise(0)} className="mb-2 text-sm font-semibold text-gold">
        الدفعة {f.batch}
      </motion.p>
      <motion.p {...rise(1)} className="tnum text-[64px] font-bold leading-none">
        {num(f.batchTotal)}
      </motion.p>
      <motion.p {...rise(2)} className="mb-2 text-lg">
        خريج وخريجة، {f.female ? "وأنتِ وحدة منهم." : "وأنت واحد منهم."}
      </motion.p>
      <motion.p {...rise(3)} className="mb-8 text-white/80">
        منهم {num(f.collegeTotal)} من {f.college.name}.
      </motion.p>
      {f.rector.text && (
        <motion.blockquote {...rise(4)} className="chamfer bg-white/10 p-5">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-gold">
            <Icon name="sealCheck" size={18} />
            {f.rector.title}
          </p>
          <p className="text-lg leading-relaxed">{f.rector.text}</p>
        </motion.blockquote>
      )}
    </div>
  );
}

function SlideClosing({
  f,
  busy,
  saved,
  onSave,
  onReplay,
  onClose,
}: {
  f: WrappedFacts;
  busy: boolean;
  saved: string | null;
  onSave: () => void;
  onReplay: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center">
        <motion.div {...rise(0)} className="chamfer mb-6 grid h-14 w-14 place-items-center bg-gold text-petrol">
          <Icon name="cap" size={30} />
        </motion.div>
        <div className="space-y-3 text-lg leading-relaxed">
          {f.closing.map((l, k) => (
            <motion.p key={l} {...rise(k + 1)} className={k === 0 ? "text-xl font-semibold" : "text-white/90"}>
              {l}
            </motion.p>
          ))}
        </div>
        {f.farewell && (
          <motion.p {...rise(f.closing.length + 1.5)} className="mt-6 text-2xl font-bold text-gold">
            {f.farewell}
          </motion.p>
        )}
      </div>

      <motion.div {...rise(f.closing.length + 2.5)} className="space-y-2 pt-6">
        <button onClick={onSave} disabled={busy} className={`${btn} h-12 w-full bg-gold text-base text-petrol hover:bg-[#cfbd52]`}>
          <Icon name="share" size={18} />
          {busy ? "لحظة…" : "احفظ بطاقتك أو شاركها"}
        </button>
        {saved && <p className="text-center text-sm text-white/80" role="status">{saved}</p>}
        <div className="flex gap-2">
          <button onClick={onReplay} className={`${btn} h-11 flex-1 border border-white/30 text-white hover:bg-white/10`}>
            <Icon name="replay" size={18} />
            من البداية
          </button>
          <button onClick={onClose} className={`${btn} h-11 flex-1 border border-white/30 text-white hover:bg-white/10`}>
            سكّر
          </button>
        </div>
      </motion.div>
    </div>
  );
}
