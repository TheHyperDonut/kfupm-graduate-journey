"use client";

import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { Station } from "@/lib/types";
import { STATION_ICON } from "@/lib/icons";
import Icon from "./ui/Icon";
import { t } from "@/lib/i18n";

interface Props {
  stations: Station[];
  index: number;
  todayIdx: number;
  done: string[];
  unlocked: boolean[];
  /** First station not done yet: the one the graduate is working on. */
  front: number;
  onSelect: (i: number) => void;
}

type State = "done" | "current" | "open" | "locked";

/** Station map: horizontal on phones, a vertical sidebar on large screens. All 11 always visible. */
export default function ProgressRail({ stations, index, todayIdx, done, unlocked, front, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [index]);

  const phases = [...new Set(stations.map((s) => s.phase))];
  const stateOf = (i: number): State =>
    done.includes(stations[i].id) ? "done" : !unlocked[i] ? "locked" : i === front ? "current" : "open";
  const label = (i: number) => {
    const st = stateOf(i);
    const s = stations[i];
    return `${s.order}. ${s.title}${st === "done" ? "، خلصت" : st === "locked" ? "، مقفلة" : st === "current" ? "، دورك" : ""}`;
  };

  return (
    <nav aria-label={t("j.rail")} className="mb-4 lg:sticky lg:top-20 lg:mb-0 lg:self-start">
      {/* phone / tablet: horizontal steps */}
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x items-start overflow-x-auto px-4 pb-1 lg:hidden">
        {stations.map((s, i) => {
          const st = stateOf(i);
          const active = i === index;
          const linkDone = done.includes(s.id) || (i > 0 && done.includes(stations[i - 1].id) && unlocked[i]);
          return (
            <div key={s.id} className="flex snap-center items-start" data-i={i}>
              {i > 0 && <div className={`mt-[19px] h-px w-3 shrink-0 ${linkDone ? "bg-green" : "border-t border-dashed border-line2"}`} />}
              <button onClick={() => onSelect(i)} className="flex w-[62px] shrink-0 flex-col items-center gap-1" aria-current={active ? "step" : undefined} aria-label={label(i)}>
                <Dot n={s.order} id={s.id} state={st} active={active} />
                <span
                  className={`line-clamp-2 text-center text-xs leading-tight ${
                    active ? "font-semibold text-petrol" : st === "locked" ? "text-ink3/70" : "text-ink3"
                  }`}
                >
                  {s.title}
                </span>
                {i === todayIdx && <span className="rounded-sm bg-gold px-1 text-xs font-semibold text-petrol">{t("common.today")}</span>}
              </button>
            </div>
          );
        })}
      </div>

      {/* desktop: vertical list grouped by phase */}
      <div className="hidden overflow-hidden rounded-lg border border-line bg-card lg:block">
        {phases.map((ph) => (
          <div key={ph} className="border-b border-line last:border-b-0">
            <p className="bg-sunk px-4 py-2 text-xs font-semibold text-ink3">{ph}</p>
            {stations.map((s, i) => {
              if (s.phase !== ph) return null;
              const st = stateOf(i);
              return (
                <button
                  key={s.id}
                  onClick={() => onSelect(i)}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={label(i)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors ${i === index ? "bg-mist" : "hover:bg-sunk"}`}
                >
                  <Dot n={s.order} id={s.id} state={st} active={i === index} small />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm ${
                        i === index ? "font-semibold text-forest" : st === "locked" ? "text-ink3" : "font-medium"
                      }`}
                    >
                      {s.title}
                    </span>
                  </span>
                  {i === todayIdx && <span className="shrink-0 rounded-sm bg-gold px-1.5 py-0.5 text-xs font-semibold text-petrol">{t("common.today")}</span>}
                  {st === "current" && i !== todayIdx && <span className="shrink-0 text-xs font-semibold text-green">دورك</span>}
                </button>
              );
            })}
          </div>
        ))}
        <Legend />
      </div>
    </nav>
  );
}

function Dot({ n, id, state, active, small }: { n: number; id: string; state: State; active: boolean; small?: boolean }) {
  const size = small ? "h-7 w-7 text-xs" : "h-[34px] w-[34px] text-sm";
  const pic = STATION_ICON[id];
  const tone = {
    done: "bg-green text-white",
    current: "bg-petrol text-white",
    open: "bg-sky text-petrol",
    locked: "bg-sunk text-ink3",
  }[state];
  return (
    // octagon frame marks the station on screen (a ring would be clipped by the chamfer)
    <span className={`chamfer chamfer-sm relative grid shrink-0 place-items-center p-[2px] transition-colors ${active ? "bg-green" : state === "locked" ? "bg-line" : "bg-transparent"}`}>
      <motion.span
        key={state}
        initial={state === "done" || state === "current" ? { scale: 0.6 } : false}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 18 }}
        className={`chamfer chamfer-sm grid ${size} place-items-center font-bold ${tone}`}
      >
        {state === "done" ? <Icon name="check" weight="bold" size={small ? 14 : 16} /> : state === "locked" ? <Icon name="lock" size={small ? 14 : 16} /> : pic ? <Icon name={pic} size={small ? 15 : 18} /> : n}
      </motion.span>
    </span>
  );
}

function Legend() {
  const items: [State, string][] = [
    ["done", "خلصت"],
    ["current", "دورك"],
    ["locked", "تنفتح بعدها"],
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-xs text-ink3">
      {items.map(([st, l]) => (
        <span key={st} className="inline-flex items-center gap-1.5">
          <span className={`chamfer chamfer-sm inline-block h-3 w-3 ${st === "done" ? "bg-green" : st === "current" ? "bg-petrol" : "bg-line2"}`} />
          {l}
        </span>
      ))}
    </div>
  );
}
