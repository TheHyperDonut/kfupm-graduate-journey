"use client";

import { useNow } from "@/lib/useNow";
import { remaining } from "@/lib/time";
import { getLang, t } from "@/lib/i18n";

/**
 * Live countdown. Uses the journey's clock (which the date tool can move) so
 * judges can scrub time and watch it change. Plain tabular numerals, no tiles.
 */
export default function Countdown({ target, big = false, now: nowProp }: { target: Date; big?: boolean; now?: Date }) {
  const live = useNow(1000);
  const now = nowProp ?? live;
  const r = remaining(target, now);

  if (r.past) {
    return <p className={big ? "text-2xl font-bold text-green" : "text-sm font-semibold text-green"}>{t("cd.now")}</p>;
  }

  const units = [
    { v: r.days, l: t("cd.d") },
    { v: r.hours, l: t("cd.h") },
    { v: r.minutes, l: t("cd.m") },
    { v: r.seconds, l: t("cd.s") },
  ];

  return (
    <div className={`flex items-start ${big ? "gap-2" : "gap-1"}`} dir={getLang() === "en" ? "ltr" : "rtl"} role="timer" aria-live="off">
      {units.map((u, i) => (
        <div key={u.l} className="flex items-start">
          {i > 0 && <span className={`text-line2 ${big ? "me-2 text-3xl" : "me-1 text-sm"} leading-none`}>:</span>}
          <div className="flex flex-col items-center">
            <span className={`tnum font-bold leading-none text-petrol ${big ? "text-4xl" : "text-base"}`}>{String(u.v).padStart(2, "0")}</span>
            <span className={`text-ink3 ${big ? "mt-1.5 text-xs" : "mt-0.5 text-xs"}`}>{u.l}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
