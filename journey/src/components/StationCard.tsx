"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { fillTokens, type Me } from "@/lib/personalize";
import { sfx } from "@/lib/sound";
import { stationDetails, type Detail } from "@/lib/stationDetails";
import { load, save } from "@/lib/storage";
import { formatDay, formatDayTime, parseRiyadh, relativeLabel, stationStatus } from "@/lib/time";
import type { AppData, Station } from "@/lib/types";
import StationVisual from "./visuals/StationVisual";
import Countdown from "./ui/Countdown";
import Icon from "./ui/Icon";
import { btnPrimary, btnSecondary, card, sectionTitle } from "./ui/styles";

interface Props {
  data: AppData;
  me: Me;
  station: Station;
  now: Date;
  isToday: boolean;
  done: boolean;
  onToggleDone: () => void;
}

const fade = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } };

export default function StationCard({ data, me, station: s, now, isToday, done, onToggleDone }: Props) {
  const status = stationStatus(s, now);
  const fill = (t: string) => fillTokens(t, me, (iso) => formatDay(parseRiyadh(iso)));
  const details = stationDetails(s, me, data);
  const total = data.stations.stations.length;
  const [checks, setChecks] = useState<boolean[]>(() => load<boolean[]>(`steps:${s.id}`, []));
  const [guestsOpen, setGuestsOpen] = useState(false);

  const toggleStep = (i: number) => {
    const next = [...checks];
    next[i] = !next[i];
    setChecks(next);
    save(`steps:${s.id}`, next);
    if (next[i]) sfx.check();
    const all = s.steps.every((_, k) => next[k]);
    if (all && !done) setTimeout(onToggleDone, 250);
  };

  const statusInfo =
    status === "open"
      ? { text: `مفتوحة · تسكّر ${relativeLabel(parseRiyadh(s.closes_at), now)}`, dot: "bg-green", cls: "text-forest" }
      : status === "upcoming"
        ? { text: `تفتح ${relativeLabel(parseRiyadh(s.opens_at), now)}`, dot: "bg-petrol", cls: "text-petrol" }
        : { text: "خلصت", dot: "bg-line2", cls: "text-ink3" };

  const deadline = s.next_deadline ? parseRiyadh(s.next_deadline.at) : null;
  const guests = s.guests as { arrival?: string; stadium_gates?: Record<string, string>; activities?: string } | undefined;

  return (
    <motion.article variants={fade} initial="hidden" animate="show" className={`${card} overflow-hidden`}>
      <header className="px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          <span className="chamfer chamfer-sm grid h-8 w-8 place-items-center bg-petrol text-sm font-bold text-white">{s.order}</span>
          <span className="text-ink3">
            {s.phase} · المحطة {s.order} من {total}
          </span>
          {isToday && <span className="rounded-sm bg-gold px-1.5 py-0.5 font-semibold text-petrol">محطة اليوم</span>}
          <span className={`ms-auto inline-flex items-center gap-1.5 font-medium ${statusInfo.cls}`}>
            <span className={`h-2 w-2 rounded-full ${statusInfo.dot}`} />
            {statusInfo.text}
          </span>
        </div>
        <h2 className="text-[26px] font-bold leading-snug text-petrol sm:text-[32px]">{s.question}</h2>
        <p className="mt-1 text-sm text-ink3">{s.title}</p>
      </header>

      {status === "upcoming" ? (
        <Locked station={s} now={now} />
      ) : (
        <>
      <div
        className="px-3 sm:px-5"
        onPointerDown={(e) => {
          // let the 3D view / sliders own their drags instead of the station pager
          if ((e.target as HTMLElement).closest("canvas,[data-no-swipe]")) e.stopPropagation();
        }}
      >
        <StationVisual data={data} me={me} station={s} now={now} />
      </div>

      <div className="grid gap-x-8 gap-y-6 px-5 pb-6 pt-5 sm:px-7 md:grid-cols-[1.15fr_1fr]">
        {/* what to do */}
        <div className="space-y-6">
          <p className="leading-relaxed text-ink2">{fill(s.summary)}</p>

          {s.steps.length > 0 && (
            <section>
              <h3 className={sectionTitle}>وش تسوي؟</h3>
              <ul className="divide-y divide-line rounded-md border border-line">
                {s.steps.map((step, i) => (
                  <li key={i}>
                    <button
                      onClick={() => toggleStep(i)}
                      className={`flex w-full items-start gap-3 px-3 py-3 text-start transition-colors ${checks[i] ? "bg-mist" : "hover:bg-sunk"}`}
                      aria-pressed={!!checks[i]}
                    >
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-sm border-2 transition-colors ${checks[i] ? "border-green bg-green text-white" : "border-line2 bg-card"}`}>
                        {checks[i] && <Icon name="check" weight="bold" size={12} />}
                      </span>
                      <span className={`leading-relaxed ${checks[i] ? "text-ink3 line-through decoration-ink3/40" : ""}`}>{fill(step)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {s.bring.length > 0 && (
            <section>
              <h3 className={sectionTitle}>وش تجيب معك؟</h3>
              <ul className="space-y-1.5">
                {s.bring.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <Icon name="checkCircle" size={18} className="shrink-0 text-green" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {s.rules && s.rules.length > 0 && (
            <section>
              <h3 className={sectionTitle}>انتبه</h3>
              <ul className="space-y-1.5 text-sm">
                {s.rules.map((r) => (
                  <li key={r} className="flex gap-2">
                    <Icon name="warning" size={18} className="shrink-0 text-danger" />
                    <span className="text-ink2">{r}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* personal facts + deadline */}
        <div className="space-y-6">
          {details.length > 0 && (
            <section>
              <h3 className={sectionTitle}>لك أنت</h3>
              <dl className="divide-y divide-line rounded-md border border-line">
                {details.map((d) => (
                  <DetailRow key={d.label} d={d} />
                ))}
              </dl>
            </section>
          )}

          {s.note && (
            <p className="flex gap-2 rounded-md bg-sand px-3 py-3 text-sm text-ink2">
              <Icon name="info" size={18} className="shrink-0 text-stone" />
              <span>{s.note}</span>
            </p>
          )}

          {guests && (
            <section className="rounded-md border border-line">
              <button onClick={() => setGuestsOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-3 text-sm font-semibold text-petrol" aria-expanded={guestsOpen}>
                <Icon name="family" size={18} />
                <span className="flex-1 text-start">لضيوفك</span>
                <motion.span animate={{ rotate: guestsOpen ? 180 : 0 }} className="text-ink3">
                  <Icon name="caretDown" weight="bold" size={16} />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {guestsOpen && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                    <div className="space-y-2 border-t border-line px-3 py-3 text-sm">
                      {guests.arrival && <p className="text-ink2">{guests.arrival}</p>}
                      {guests.stadium_gates &&
                        Object.entries(guests.stadium_gates).map(([who, gate]) => (
                          <p key={who} className="flex justify-between gap-2">
                            <span className="text-ink3">{who}</span>
                            <span className="font-medium">{gate}</span>
                          </p>
                        ))}
                      {guests.activities && <p className="text-ink3">{guests.activities}</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}

          {s.next_deadline && deadline && (
            <section className="border-t-2 border-petrol pt-3">
              <p className="text-xs text-ink3">الموعد الجاي</p>
              <p className="font-semibold text-petrol">{s.next_deadline.label}</p>
              <p className="mb-3 text-sm text-ink2">{formatDayTime(deadline)}</p>
              <Countdown target={deadline} now={now} />
            </section>
          )}

          {s.links.length > 0 && (
            <section className="flex flex-col items-start gap-2">
              {s.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-green underline-offset-4 hover:underline">
                  {l.label}
                  <Icon name="external" size={16} />
                </a>
              ))}
            </section>
          )}
        </div>
      </div>

      <footer className="flex flex-col gap-3 border-t border-line bg-sunk px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p className="text-xs text-ink3">المصدر: {s.source}</p>
        <button onClick={onToggleDone} className={done ? btnSecondary : btnPrimary} aria-pressed={done}>
          {done ? (
            <>
              <Icon name="checkCircle" size={18} className="text-green" />
              خلّصتها
            </>
          ) : (
            "خلّصت هالمحطة"
          )}
        </button>
      </footer>
        </>
      )}
    </motion.article>
  );
}

function DetailRow({ d }: { d: Detail }) {
  const iconCls = d.tone === "danger" ? "text-danger" : d.tone === "key" ? "text-green" : "text-ink3";
  return (
    <div className="flex gap-3 px-3 py-2.5">
      <Icon name={d.icon} size={18} className={`mt-0.5 shrink-0 ${iconCls}`} />
      <div className="min-w-0">
        <dt className="text-xs text-ink3">{d.label}</dt>
        <dd>
          {Array.isArray(d.value) ? (
            d.tone === "danger" ? (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {d.value.map((v) => (
                  <span key={v} className="rounded-sm bg-danger-tint px-1.5 py-0.5 text-xs text-danger">
                    {v}
                  </span>
                ))}
              </div>
            ) : (
              d.value.map((v) => (
                <p key={v} className="font-medium leading-relaxed">
                  {v}
                </p>
              ))
            )
          ) : (
            <p className={`leading-relaxed ${d.tone === "key" ? "font-semibold text-ink" : "font-medium"}`}>{d.value}</p>
          )}
        </dd>
      </div>
    </div>
  );
}

/** A station that hasn't opened yet: when it opens and what it's about, nothing to do or change yet. */
function Locked({ station: s, now }: { station: Station; now: Date }) {
  const opens = parseRiyadh(s.opens_at);
  return (
    <div className="border-t border-line bg-sunk px-5 py-8 text-center sm:px-7">
      <span className="chamfer mx-auto mb-3 grid h-14 w-14 place-items-center bg-petrol text-white">
        <Icon name="lock" size={26} />
      </span>
      <p className="text-lg font-bold text-petrol">تنفتح {formatDayTime(opens)}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink2">{s.summary}</p>
      <div className="mt-4 flex justify-center">
        <Countdown target={opens} now={now} />
      </div>
    </div>
  );
}
