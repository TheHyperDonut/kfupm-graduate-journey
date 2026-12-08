"use client";

import { motion } from "framer-motion";
import { formatShort, formatWeekdayShort, parseRiyadh, riyadhDateKey, riyadhDateTime } from "@/lib/time";
import Icon from "../ui/Icon";
import type { VisualProps } from "./StationVisual";
import { t, tr } from "@/lib/i18n";

const Frame = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative flex h-56 items-center justify-center overflow-hidden rounded-md border border-line bg-sunk sm:h-60 ${className}`}>
    {children}
  </div>
);

/* 1 · graduation status: your record gets verified line by line */
export function VerifyVisual({ me }: VisualProps) {
  const rows = [
    [t("v.name"), me.graduate?.name ?? me.profile.name],
    [t("v.college"), me.college.short],
    [t("v.degree"), tr(me.profile.degree)],
    [t("v.batch"), "57"],
  ];
  return (
    <Frame>
      <div className="w-[min(88%,360px)] overflow-hidden rounded-md border border-line bg-card">
        <div className="flex items-center gap-2 bg-petrol px-4 py-2.5 text-sm font-semibold text-white">
          <Icon name="cap" size={18} />
          {t("v.list")}
        </div>
        {rows.map(([k, v], i) => (
          <div key={k} className="flex items-center justify-between border-t border-line px-4 py-2 text-sm first:border-t-0">
            <span className="text-ink3">{k}</span>
            <span className="flex items-center gap-2 font-medium">
              {v}
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 + i * 0.2 }} className="text-green">
                <Icon name="checkCircle" size={18} />
              </motion.span>
            </span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* 2 · gown schedule: the pickup window with your day marked */
export function CalendarVisual({ data, me }: VisualProps) {
  const st = data.stations.stations.find((s) => s.id === "gown-pickup");
  const start = parseRiyadh(st?.opens_at ?? "2027-04-04T08:30");
  const end = parseRiyadh(st?.closes_at ?? "2027-04-08T17:00");
  const days: Date[] = [];
  for (let d = new Date(+start); d <= end; d = new Date(+d + 86_400_000)) days.push(d);
  const mine = me.gownDate;
  return (
    <Frame>
      <div className="flex overflow-hidden rounded-md border border-line bg-card">
        {days.map((d, i) => {
          const isMine = mine && riyadhDateKey(d) === mine;
          return (
            <div key={i} className={`flex w-14 flex-col items-center border-s border-line py-3 first:border-s-0 sm:w-[72px] ${isMine ? "bg-green text-white" : ""}`}>
              <span className={`text-xs ${isMine ? "text-white/85" : "text-ink3"}`}>{formatWeekdayShort(d)}</span>
              <span className="tnum text-2xl font-bold">{formatShort(d).split(" ")[0]}</span>
              <span className={`text-xs ${isMine ? "text-white/85" : "text-ink3"}`}>{t("v.april")}</span>
              <span className={`mt-1.5 h-4 text-xs font-semibold ${isMine ? "" : "invisible"}`}>{t("v.yourDay")}</span>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}

/* 3 · gown pickup: where to go and when */
export function GownVisual({ me }: VisualProps) {
  return (
    <Frame>
      <div className="flex w-[min(88%,380px)] items-stretch overflow-hidden rounded-md border border-line bg-card">
        <div className="grid w-24 shrink-0 place-items-center bg-petrol text-white">
          <Icon name="shirt" size={44} />
        </div>
        <div className="space-y-2 p-4">
          <div>
            <p className="text-xs text-ink3">{t("v.pickupAt")}</p>
            <p className="font-semibold text-petrol">{me.gownLocation ?? t("v.tbd")}</p>
          </div>
          {me.gownDate && (
            <div>
              <p className="text-xs text-ink3">{t("v.yourDay")}</p>
              <p className="font-semibold">{formatShort(parseRiyadh(me.gownDate))}</p>
            </div>
          )}
          <p className="flex items-center gap-1.5 text-xs text-ink2">
            <Icon name="id" size={16} className="text-green" />
            {t("v.bringId")}
          </p>
        </div>
      </div>
    </Frame>
  );
}


/* 5 · rehearsal: the date, and what attending earns you */
export function RehearsalVisual({ data }: VisualProps) {
  const m = data.stations.meta;
  const d = riyadhDateTime(m.rehearsal.date, m.rehearsal.start);
  const [day, ...month] = formatShort(d).split(" ");
  return (
    <Frame>
      <div className="flex items-center gap-5">
        <div className="w-28 overflow-hidden rounded-md border border-line bg-card text-center">
          <p className="bg-petrol py-1 text-xs font-semibold text-white">{month.join(" ")}</p>
          <p className="tnum py-1 text-4xl font-bold text-petrol">{day}</p>
          <p className="tnum border-t border-line py-1 text-xs text-ink2" dir="ltr">
            {m.rehearsal.start} – {m.rehearsal.end}
          </p>
        </div>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Icon name="flag" size={18} className="text-green" />
            {t("v.rehearsal.place")}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="gift" size={18} className="text-green" />
            {t("v.rehearsal.invite")}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="stadium" size={18} className="text-green" />
            {tr(m.ceremony.venue)}
          </li>
        </ul>
      </div>
    </Frame>
  );
}
