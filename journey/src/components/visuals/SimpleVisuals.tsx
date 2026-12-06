"use client";

import { motion } from "framer-motion";
import { formatShort, parseRiyadh, riyadhDateKey, riyadhDateTime } from "@/lib/time";
import Icon from "../ui/Icon";
import type { VisualProps } from "./StationVisual";

const Frame = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative flex h-56 items-center justify-center overflow-hidden rounded-md border border-line bg-sunk sm:h-60 ${className}`}>
    {children}
  </div>
);

/* 1 · graduation status: your record gets verified line by line */
export function VerifyVisual({ me }: VisualProps) {
  const rows = [
    ["الاسم", me.graduate?.name ?? me.profile.name],
    ["الكلية", me.college.short],
    ["الدرجة", me.profile.degree],
    ["الدفعة", "57"],
  ];
  return (
    <Frame>
      <div className="w-[min(88%,360px)] overflow-hidden rounded-md border border-line bg-card">
        <div className="flex items-center gap-2 bg-petrol px-4 py-2.5 text-sm font-semibold text-white">
          <Icon name="cap" size={18} />
          قائمة خريجي الدفعة 57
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
  const wd = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { weekday: "short", timeZone: "Asia/Riyadh" });
  return (
    <Frame>
      <div className="flex overflow-hidden rounded-md border border-line bg-card">
        {days.map((d, i) => {
          const isMine = mine && riyadhDateKey(d) === mine;
          return (
            <div key={i} className={`flex w-14 flex-col items-center border-s border-line py-3 first:border-s-0 sm:w-[72px] ${isMine ? "bg-green text-white" : ""}`}>
              <span className={`text-xs ${isMine ? "text-white/85" : "text-ink3"}`}>{wd.format(d)}</span>
              <span className="tnum text-2xl font-bold">{formatShort(d).split(" ")[0]}</span>
              <span className={`text-xs ${isMine ? "text-white/85" : "text-ink3"}`}>أبريل</span>
              <span className={`mt-1.5 h-4 text-xs font-semibold ${isMine ? "" : "invisible"}`}>يومك</span>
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
            <p className="text-xs text-ink3">موقع الاستلام</p>
            <p className="font-semibold text-petrol">{me.gownLocation ?? "بيتحدد بعدين"}</p>
          </div>
          {me.gownDate && (
            <div>
              <p className="text-xs text-ink3">يومك</p>
              <p className="font-semibold">{formatShort(parseRiyadh(me.gownDate))}</p>
            </div>
          )}
          <p className="flex items-center gap-1.5 text-xs text-ink2">
            <Icon name="id" size={16} className="text-green" />
            جيب بطاقتك الجامعية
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
            تعرف مكانك بالمسيرة
          </li>
          <li className="flex items-center gap-2">
            <Icon name="gift" size={18} className="text-green" />
            تاخذ دعوة زيادة
          </li>
          <li className="flex items-center gap-2">
            <Icon name="stadium" size={18} className="text-green" />
            {m.ceremony.venue}
          </li>
        </ul>
      </div>
    </Frame>
  );
}

/* 7 · buses: a shuttle loops from your pickup point to the stadium */
export function BusVisual({ station, me }: VisualProps) {
  const block = (me.isFemale ? station.female : station.male) as { pickup?: string } | null;
  return (
    <Frame>
      <svg viewBox="0 0 360 160" className="h-full w-full max-w-lg">
        <path id="busroute" d="M40 110 C 110 30, 200 150, 320 60" fill="none" stroke="#ffffff" strokeWidth="16" strokeLinecap="round" />
        <path d="M40 110 C 110 30, 200 150, 320 60" fill="none" stroke="var(--line-2)" strokeWidth="1" strokeDasharray="0" />
        <path d="M40 110 C 110 30, 200 150, 320 60" fill="none" stroke="var(--green)" strokeWidth="2.5" strokeDasharray="6 8">
          <animate attributeName="stroke-dashoffset" from="0" to="-56" dur="1.4s" repeatCount="indefinite" />
        </path>
        <circle cx="40" cy="110" r="8" fill="var(--card)" stroke="var(--green)" strokeWidth="3" />
        <rect x="309" y="49" width="22" height="22" rx="3" fill="var(--petrol)" />
        <text x="40" y="140" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="600">{block?.pickup ?? "محطتك"}</text>
        <text x="320" y="36" textAnchor="middle" fill="var(--petrol)" fontSize="12" fontWeight="700">الاستاد</text>
        <g>
          <animateMotion dur="6s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1">
            <mpath href="#busroute" />
          </animateMotion>
          <rect x="-16" y="-9" width="32" height="18" rx="4" fill="var(--petrol)" />
          <rect x="-12" y="-6" width="7" height="6" rx="1" fill="#cfe0e6" />
          <rect x="-3" y="-6" width="7" height="6" rx="1" fill="#cfe0e6" />
          <rect x="6" y="-6" width="6" height="6" rx="1" fill="#cfe0e6" />
          <circle cx="-9" cy="9" r="3" fill="var(--gray-dark)" />
          <circle cx="9" cy="9" r="3" fill="var(--gray-dark)" />
        </g>
      </svg>
    </Frame>
  );
}
