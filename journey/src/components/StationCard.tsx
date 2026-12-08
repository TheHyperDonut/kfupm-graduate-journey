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
import RobeAlbum from "./album/RobeAlbum";
import MemoryBoard from "./board/MemoryBoard";
import SafeBoundary from "./ui/SafeBoundary";
import { graduateFor } from "@/lib/social";
import { setSimulatedTime } from "@/lib/useNow";
import { t, tr } from "@/lib/i18n";
import { useFlag } from "@/lib/flags";
import Icon from "./ui/Icon";
import { btnPrimary, btnSecondary, card, sectionTitle } from "./ui/styles";

interface Props {
  data: AppData;
  me: Me;
  station: Station;
  /** stations in the journey as shown (variants can merge some) */
  total: number;
  now: Date;

  done: boolean;
  onToggleDone: () => void;
  /** Visible and readable, but can't be ticked off until `waitFor` is done. */
  locked?: boolean;
  /** Judges' preview (?unlock): show a station's content even before its date. */
  preview?: boolean;
  waitFor?: Station;
  onGoTo?: (id: string) => void;
}

const fade = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } };

export default function StationCard({ data, me, station: s, total, now, done, onToggleDone, locked = false, preview = false, waitFor, onGoTo }: Props) {
  const status = stationStatus(s, now);
  const fill = (t: string) => fillTokens(t, me, (iso) => formatDay(parseRiyadh(iso)));
  const details = stationDetails(s, me, data);
  const [checks, setChecks] = useState<boolean[]>(() => load<boolean[]>(`steps:${s.id}`, []));
  const [guestsOpen, setGuestsOpen] = useState(false);
  // The robe album is the fun bit after pickup: open once the station is done.
  const [albumOpen, setAlbumOpen] = useState<boolean | null>(null);
  const lean = useFlag("lean"); // variant: no robe album
  // the album shows in the judges preview too, even before the earlier stations are ticked
  const showAlbum = s.id === "gown-pickup" && (!locked || preview) && !lean;
  const albumIsOpen = albumOpen ?? done;

  const toggleStep = (i: number) => {
    if (locked) return;
    const next = [...checks];
    next[i] = !next[i];
    setChecks(next);
    save(`steps:${s.id}`, next);
    if (next[i]) sfx.check();
    const all = s.steps.every((_, k) => next[k]);
    if (all && !done) setTimeout(onToggleDone, 250);
  };

  // one time cue per screen: the header owns the ceremony countdown; here only plain text
  const statusInfo =
    status === "open"
      ? { text: s.next_deadline ? t("st.openNow") : t("st.open", { when: relativeLabel(parseRiyadh(s.closes_at), now) }), dot: "bg-green", cls: "text-forest" }
      : status === "closed"
        ? { text: t("st.closed"), dot: "bg-line2", cls: "text-ink3" }
        : null;

  const deadline = s.next_deadline ? parseRiyadh(s.next_deadline.at) : null;
  const guests = s.guests as { arrival?: string; stadium_gates?: Record<string, string>; activities?: string } | undefined;

  return (
    <motion.article variants={fade} initial="hidden" animate="show" className={`${card} overflow-hidden`}>
      <header className="px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          <span className="chamfer chamfer-sm grid h-8 w-8 place-items-center bg-petrol text-sm font-bold text-white">{s.order}</span>
          <span className="text-ink3">
            {t("st.position", { phase: s.phase, n: s.order, total })}
          </span>
          {locked && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-sunk px-1.5 py-0.5 font-semibold text-ink3">
              <Icon name="lock" size={14} />
              {t("st.preview")}
            </span>
          )}
          {status === "upcoming" && preview && (
            <span className="ms-auto inline-flex items-center gap-1.5 font-medium text-ink3">
              <Icon name="clock" size={14} />
              {t("st.unlocks", { when: formatDayTime(parseRiyadh(s.opens_at)) })}
            </span>
          )}
          {statusInfo && (
            <span className={`ms-auto inline-flex items-center gap-1.5 font-medium ${statusInfo.cls}`}>
              <span className={`h-2 w-2 rounded-full ${statusInfo.dot}`} />
              {statusInfo.text}
            </span>
          )}
        </div>
        <h2 className="text-[26px] font-bold leading-snug text-petrol sm:text-[32px]">{s.question}</h2>
        <p className="mt-1 text-sm text-ink3">{s.title}</p>
        {locked && waitFor && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 flex items-center gap-3 rounded-md border border-line bg-sunk px-3 py-3"
          >
            <span className="chamfer chamfer-sm grid h-9 w-9 shrink-0 place-items-center bg-line text-ink3">
              <Icon name="lock" size={18} />
            </span>
            <p className="min-w-0 flex-1 text-sm leading-snug text-ink2">
              {t("st.waitFor")} <b className="font-semibold text-petrol">«{waitFor.title}»</b>.
            </p>
            {onGoTo && (
              <button onClick={() => onGoTo(waitFor.id)} className="-my-2 min-h-11 shrink-0 px-2 text-sm font-semibold text-green underline-offset-4 hover:underline">
                {t("st.takeMe")}
              </button>
            )}
          </motion.div>
        )}
      </header>

      {status === "upcoming" && !preview ? (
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
        <SafeBoundary
          resetKey={`${s.id}:${Math.floor(+now / 3_600_000)}`}
          fallback={<p className="chamfer bg-sand px-4 py-6 text-center text-sm text-ink2">ما قدرنا نعرض هالجزء الحين. غيّر المحطة أو التاريخ ويرجع.</p>}
        >
          <StationVisual data={data} me={me} station={s} now={now} />
        </SafeBoundary>
      </div>

      <div className="grid gap-x-8 gap-y-6 px-5 pb-6 pt-5 sm:px-7 md:grid-cols-[1.15fr_1fr]">
        {/* what to do */}
        <div className="space-y-6">
          <p className="leading-relaxed text-ink2">{fill(s.summary)}</p>

          {s.steps.length > 0 && (
            <section>
              <h3 className={sectionTitle}>{t("st.todo")}</h3>
              <ul className="divide-y divide-line rounded-md border border-line">
                {s.steps.map((step, i) => (
                  <li key={i}>
                    <button
                      onClick={() => toggleStep(i)}
                      disabled={locked}
                      className={`flex w-full items-start gap-3 px-3 py-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${checks[i] ? "bg-mist" : locked ? "" : "hover:bg-sunk"}`}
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
              <h3 className={sectionTitle}>{t("st.bring")}</h3>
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
              <h3 className={sectionTitle}>{t("st.rules")}</h3>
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
              <h3 className={sectionTitle}>{t("st.forYou")}</h3>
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
              <span>{tr(s.note)}</span>
            </p>
          )}

          {guests && (
            <section className="rounded-md border border-line">
              <button onClick={() => setGuestsOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-3 text-sm font-semibold text-petrol" aria-expanded={guestsOpen}>
                <Icon name="family" size={18} />
                <span className="flex-1 text-start">{t("st.guests")}</span>
                <motion.span animate={{ rotate: guestsOpen ? 180 : 0 }} className="text-ink3">
                  <Icon name="caretDown" weight="bold" size={16} />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {guestsOpen && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                    <div className="space-y-2 border-t border-line px-3 py-3 text-sm">
                      {guests.arrival && <p className="text-ink2">{tr(guests.arrival)}</p>}
                      {guests.stadium_gates &&
                        Object.entries(guests.stadium_gates).map(([who, gate]) => (
                          <p key={who} className="flex justify-between gap-2">
                            <span className="text-ink3">{tr(who)}</span>
                            <span className="font-medium">{tr(gate)}</span>
                          </p>
                        ))}
                      {guests.activities && <p className="text-ink3">{tr(guests.activities)}</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}

          {s.next_deadline && deadline && deadline > now && (
            <section className="border-t-2 border-petrol pt-3">
              <p className="text-xs text-ink3">{t("st.nextDeadline")}</p>
              <p className="font-semibold text-petrol">{s.next_deadline.label}</p>
              <p className="text-sm text-ink2">
                {formatDayTime(deadline)} · {relativeLabel(deadline, now)}
              </p>
            </section>
          )}

          {s.links.length > 0 && (
            <section className="flex flex-col items-start gap-2">
              {s.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green underline-offset-4 hover:underline">
                  {tr(l.label)}
                  <Icon name="external" size={16} />
                </a>
              ))}
            </section>
          )}
        </div>
      </div>

      {showAlbum && (
        <section className="border-t border-line px-5 py-5 sm:px-7">
          <button onClick={() => setAlbumOpen(!albumIsOpen)} className="flex w-full items-center gap-3 text-start" aria-expanded={albumIsOpen}>
            <span className="chamfer chamfer-sm grid h-10 w-10 shrink-0 place-items-center bg-gold text-petrol">
              <Icon name="shirt" size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-petrol">{t("st.album")}</span>
              <span className="block text-sm text-ink3">{done ? t("st.albumDone") : t("st.albumTodo")}</span>
            </span>
            <motion.span animate={{ rotate: albumIsOpen ? 180 : 0 }} className="text-ink3">
              <Icon name="caretDown" weight="bold" size={18} />
            </motion.span>
          </button>
          <AnimatePresence initial={false}>
            {albumIsOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
                // photos, filters and the composer own their gestures, not the station pager
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="pt-4">
                  <RobeAlbum graduate={graduateFor(me)} graduates={data.graduates} colleges={data.colleges.colleges} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )}

      {/* memory board: send the link while inviting guests; it opens after the ceremony */}
      {s.id === "invitations" && (!locked || preview) && <MemoryBoard me={me} open={false} />}
      {s.id === "after" && (status !== "upcoming" || preview) && <MemoryBoard me={me} open />}

      <footer className="flex flex-col gap-3 border-t border-line bg-sunk px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p className="text-xs text-ink3">{t("st.source", { source: s.source })}</p>
        {locked ? (
          <span className={`${btnSecondary} pointer-events-none text-ink3`}>
            <Icon name="lock" size={18} />
            {t("st.afterStation", { n: waitFor?.order ?? "" })}
          </span>
        ) : (
        <button onClick={onToggleDone} className={done ? btnSecondary : btnPrimary} aria-pressed={done}>
          {done ? (
            <>
              <Icon name="checkCircle" size={18} className="text-green" />
              {t("st.isDone")}
            </>
          ) : (
            t("st.markDone")
          )}
        </button>
        )}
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
      <p className="text-lg font-bold text-petrol">{t("st.unlocks", { when: formatDayTime(opens) })}</p>
      <p className="text-sm font-medium text-ink3">{relativeLabel(opens, now)}</p>
      <p className="mx-auto mt-3 max-w-sm text-sm text-ink2">{s.summary}</p>
      {/* One tap to see the station as it will be on its day (judges open the site months early). */}
      <button type="button" onClick={() => setSimulatedTime(opens)} className={`${btnSecondary} mt-5`}>
        <Icon name="calendar" size={18} />
        {t("st.previewDay")}
      </button>
    </div>
  );
}
