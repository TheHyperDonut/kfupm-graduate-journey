"use client";

import { motion } from "framer-motion";
import { formatShort, formatWeekdayShort, parseRiyadh, riyadhDateKey, riyadhDateTime } from "@/lib/time";
import type { IconName } from "@/lib/icons";
import Icon from "../ui/Icon";
import type { VisualProps } from "./StationVisual";
import { t, tr } from "@/lib/i18n";

interface Fact {
  label: string;
  value: React.ReactNode;
  icon?: IconName;
}

/**
 * The "pass": a station's key facts laid flat on the card, like a boarding pass.
 * College-colour edge, an icon tile, the main fact in big type, then a dashed
 * tear line and the smaller facts. No grey frame, no nested card.
 */
function Pass({
  icon,
  eyebrow,
  title,
  subtitle,
  facts = [],
  accent,
  children,
}: {
  icon: IconName;
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  facts?: Fact[];
  accent: string;
  children?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex overflow-hidden rounded-md border border-line bg-card"
    >
      <span className="w-1.5 shrink-0" style={{ background: accent }} aria-hidden />
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <div className="flex items-start gap-3.5">
          <span className="chamfer grid h-14 w-14 shrink-0 place-items-center bg-petrol text-gold">
            <Icon name={icon} size={28} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-green">
              {eyebrow}
            </p>
            <p className="mt-0.5 text-[26px] font-bold leading-tight text-petrol">{title}</p>
            {subtitle && <p className="mt-0.5 text-[15px] font-medium text-ink2">{subtitle}</p>}
          </div>
        </div>
        {children}
        {facts.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-y-3 border-t border-dashed border-line2 pt-3.5">
            {facts.map((f, i) => (
              <div key={i} className={`min-w-0 ${i % 2 ? "border-s border-line ps-3" : "pe-3"}`}>
                <dt className="flex items-center gap-1.5 text-[13px] text-ink3">
                  {f.icon && <Icon name={f.icon} size={15} className="text-green" />}
                  {f.label}
                </dt>
                <dd className="mt-0.5 font-semibold text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </motion.div>
  );
}

const Check = ({ i }: { i: number }) => (
  <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.18 }} className="inline-flex text-green">
    <Icon name="checkCircle" size={17} />
  </motion.span>
);

/* 1 · graduation status: your record, checked line by line */
export function VerifyVisual({ me }: VisualProps) {
  const rows: [string, string][] = [
    [t("v.college"), me.college.short],
    [t("v.degree"), tr(me.profile.degree)],
    [t("v.batch"), "57"],
  ];
  return (
    <Pass
      icon="cap"
      accent={me.college.color}
      eyebrow={t("v.list")}
      title={me.graduate?.name ?? me.profile.name}
      facts={rows.map(([label, v], i) => ({
        label,
        value: (
          <span className="flex items-center gap-1.5">
            {v}
            <Check i={i} />
          </span>
        ),
      }))}
    />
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
    <Pass
      icon="calendarCheck"
      accent={me.college.color}
      eyebrow={t("d.gownDay")}
      title={mine ? formatShort(parseRiyadh(mine)) : t("v.tbd")}
      subtitle={mine ? formatWeekdayShort(parseRiyadh(mine)) : undefined}
    >
      <div className="mt-4 flex border-t border-dashed border-line2 pt-3.5">
        {days.map((d, i) => {
          const isMine = mine && riyadhDateKey(d) === mine;
          return (
            <div
              key={i}
              className={`flex flex-1 flex-col items-center py-1.5 ${isMine ? "chamfer chamfer-sm bg-green text-white" : "text-ink2"}`}
            >
              <span className={`text-[13px] ${isMine ? "text-white" : "text-ink3"}`}>{formatWeekdayShort(d)}</span>
              <span className="tnum text-xl font-bold">{formatShort(d).split(" ")[0]}</span>
            </div>
          );
        })}
      </div>
    </Pass>
  );
}

/* 3 · gown pickup: where to go and when */
export function GownVisual({ me }: VisualProps) {
  // "مبنى 68، غرفة 1-002" → building big, room on its own line (keeps "1-002" from breaking)
  const [place, ...rest] = me.gownLocation?.split(/[،,]\s*/) ?? [];
  const room = rest.join("، ");
  return (
    <Pass
      icon="shirt"
      accent={me.college.color}
      eyebrow={t("v.pickupAt")}
      title={place ?? t("v.tbd")}
      subtitle={
        room &&
        room.split(/(\d[\d\-/]*)/).map((part, i) =>
          i % 2 ? (
            <bdi key={i} dir="ltr" className="tnum">
              {part}
            </bdi>
          ) : (
            part
          ),
        )
      }
      facts={[
        ...(me.gownDate ? [{ label: t("d.yourDay"), value: formatShort(parseRiyadh(me.gownDate)), icon: "calendar" as const }] : []),
        { label: t("v.bring"), value: t("v.bringIdShort"), icon: "id" },
      ]}
    />
  );
}

/* 5 · rehearsal: the date, and what attending earns you */
export function RehearsalVisual({ data, me }: VisualProps) {
  const m = data.stations.meta;
  const d = riyadhDateTime(m.rehearsal.date, m.rehearsal.start);
  return (
    <Pass
      icon="stadium"
      accent={me.college.color}
      eyebrow={t("d.time")}
      title={formatShort(d)}
      subtitle={
        <span className="tnum" dir="ltr">
          {m.rehearsal.start} – {m.rehearsal.end}
        </span>
      }
      facts={[
        { label: t("d.place"), value: tr(m.ceremony.venue), icon: "pin" },
        { label: t("v.rehearsal.why"), value: t("v.rehearsal.invite"), icon: "gift" },
      ]}
    />
  );
}
