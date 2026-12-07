"use client";

import { useEffect, useRef } from "react";
import { stationStatus } from "@/lib/time";
import type { Station } from "@/lib/types";
import { STATION_ICON } from "@/lib/icons";
import Icon from "./ui/Icon";
import { t } from "@/lib/i18n";

interface Props {
  stations: Station[];
  index: number;
  todayIdx: number;
  done: string[];
  now: Date;
  onSelect: (i: number) => void;
}

/** Station map: horizontal on phones, a vertical sidebar on large screens. */
export default function ProgressRail({ stations, index, todayIdx, done, now, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [index]);

  const phases = [...new Set(stations.map((s) => s.phase))];

  return (
    <nav aria-label={t("j.rail")} className="mb-4 lg:sticky lg:top-20 lg:mb-0 lg:self-start">
      {/* phone / tablet: horizontal steps */}
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x items-start overflow-x-auto px-4 pb-1 lg:hidden">
        {stations.map((s, i) => {
          const isDone = done.includes(s.id);
          const active = i === index;
          return (
            <div key={s.id} className="flex snap-center items-start" data-i={i}>
              {i > 0 && <div className={`mt-[17px] h-px w-3 shrink-0 ${isDone || done.includes(stations[i - 1].id) ? "bg-green" : "bg-line2"}`} />}
              <button onClick={() => onSelect(i)} className="flex w-[60px] shrink-0 flex-col items-center gap-1" aria-current={active ? "step" : undefined} aria-label={`${s.order}. ${s.title}`}>
                <Dot n={s.order} id={s.id} active={active} done={isDone} closed={stationStatus(s, now) === "closed"} locked={stationStatus(s, now) === "upcoming"} />
                <span className={`line-clamp-2 text-center text-xs leading-tight ${active ? "font-semibold text-petrol" : "text-ink3"}`}>{s.title}</span>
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
            {stations.map((s, i) =>
              s.phase !== ph ? null : (
                <button
                  key={s.id}
                  onClick={() => onSelect(i)}
                  aria-current={i === index ? "step" : undefined}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors ${i === index ? "bg-mist" : "hover:bg-sunk"}`}
                >
                  <Dot n={s.order} id={s.id} active={i === index} done={done.includes(s.id)} closed={stationStatus(s, now) === "closed"} locked={stationStatus(s, now) === "upcoming"} small />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm ${i === index ? "font-semibold text-forest" : "font-medium"}`}>{s.title}</span>
                  </span>
                  {i === todayIdx && <span className="shrink-0 rounded-sm bg-gold px-1.5 py-0.5 text-xs font-semibold text-petrol">{t("common.today")}</span>}
                </button>
              ),
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}

function Dot({ n, id, active, done, closed, locked, small }: { n: number; id: string; active: boolean; done: boolean; closed: boolean; locked?: boolean; small?: boolean }) {
  const size = small ? "h-7 w-7 text-xs" : "h-[34px] w-[34px] text-sm";
  const pic = STATION_ICON[id];
  const tone = done
    ? "bg-green text-white"
    : active
      ? "bg-petrol text-white"
      : closed || locked
        ? "bg-sunk text-ink3"
        : "bg-sky text-petrol";
  return (
    <span className="relative shrink-0">
      <span className={`chamfer chamfer-sm grid ${size} place-items-center font-bold transition-colors ${tone}`}>
        {done ? <Icon name="check" weight="bold" size={small ? 14 : 16} /> : pic ? <Icon name={pic} size={small ? 15 : 18} /> : n}
      </span>
      {locked && !active && !done && (
        <span className="absolute -bottom-1 -left-1 grid h-4 w-4 place-items-center rounded-full border border-card bg-petrol text-white" aria-hidden>
          <Icon name="lock" size={10} />
        </span>
      )}
    </span>
  );
}
