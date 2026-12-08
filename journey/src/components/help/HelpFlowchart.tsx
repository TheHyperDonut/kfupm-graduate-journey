"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { fillParts, helpValues, type Part } from "@/lib/help";
import type { IconName } from "@/lib/icons";
import type { Me } from "@/lib/personalize";
import { isEn } from "@/lib/i18n";
import { sfx } from "@/lib/sound";

const L = (ar: string, en: string) => (isEn() ? en : ar);
import type { AppData, HelpOption, HelpTopic } from "@/lib/types";
import Icon from "../ui/Icon";
import Sheet from "../ui/Sheet";
import { btnPrimary, btnSecondary } from "../ui/styles";

interface Props {
  data: AppData;
  me: Me;
  /** Jump the journey to a station (help answers point at the station that solves it). */
  onGoToStation: (id: string) => void;
}

/**
 * "محتاج مساعدة؟": a floating button on every station that opens a two-tap
 * decision flowchart (problem → case → steps → who to contact). The tree lives
 * in public/data/help.json and every answer is filled from the graduate's own
 * record (gown room, gathering building, gate, deadlines).
 */
export default function HelpFlowchart({ data, me, onGoToStation }: Props) {
  const [open, setOpen] = useState(false);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [optionId, setOptionId] = useState<string | null>(null);

  const values = useMemo(() => helpValues(data, me), [data, me]);
  const topics = data.help.topics;
  const topic = topics.find((t) => t.id === topicId);
  const option = topic?.options.find((o) => o.id === optionId);

  if (topics.length === 0) return null;

  const openSheet = () => {
    setTopicId(null);
    setOptionId(null);
    setOpen(true);
    sfx.tap();
  };
  const choose = (t: string | null, o: string | null) => {
    setTopicId(t);
    setOptionId(o);
    sfx.tap();
  };
  const level = option ? 2 : topic ? 1 : 0;

  return (
    <>
      <motion.button
        onClick={openSheet}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="chamfer fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] end-4 z-30 inline-flex h-11 items-center gap-2 bg-petrol px-4 text-sm font-semibold text-white transition-colors hover:bg-forest"
        aria-haspopup="dialog"
      >
        <Icon name="help" size={18} className="text-gold" />
        {L("محتاج مساعدة؟", "Need help?")}
      </motion.button>

      <Sheet open={open} onClose={() => setOpen(false)} title={L("محتاج مساعدة؟", "Need help?")}>
        <Breadcrumb topic={topic} option={option} onBack={(l) => (l === 0 ? choose(null, null) : choose(topicId, null))} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${level}-${topicId}-${optionId}`}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.18 }}
            className="pb-2"
          >
            {level === 0 && (
              <>
                <p className="mb-3 text-sm text-ink3">{L("وش المشكلة؟ ضغطتين وتوصل للحل.", "What's wrong? Two taps to the answer.")}</p>
                <div className="grid gap-2">
                  {topics.map((t) => (
                    <Choice key={t.id} icon={t.icon as IconName} title={t.title} hint={t.hint} onClick={() => choose(t.id, null)} />
                  ))}
                </div>
              </>
            )}

            {level === 1 && topic && (
              <Flow>
                <Node kind="start" icon={topic.icon as IconName}>
                  <span className="font-semibold text-petrol">{topic.title}</span>
                </Node>
                <Node kind="branch">
                  <p className="mb-2 text-sm text-ink3">{L("وش اللي صار بالضبط؟", "What happened exactly?")}</p>
                  <div className="grid gap-2">
                    {topic.options.map((o) => (
                      <Choice key={o.id} title={o.title} onClick={() => choose(topic.id, o.id)} compact />
                    ))}
                  </div>
                </Node>
              </Flow>
            )}

            {level === 2 && topic && option && (
              <Answer
                topic={topic}
                option={option}
                values={values.text}
                list={option.list ? values.lists[option.list] : undefined}
                contact={data.help.contacts[topic.contact]}
                stationTitle={data.stations.stations.find((s) => s.id === topic.station)?.title}
                onGo={() => {
                  setOpen(false);
                  onGoToStation(topic.station);
                }}
                onRestart={() => choose(null, null)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </Sheet>
    </>
  );
}

function Breadcrumb({ topic, option, onBack }: { topic?: HelpTopic; option?: HelpOption; onBack: (level: 0 | 1) => void }) {
  if (!topic) return null;
  return (
    <nav aria-label={L("مسار المساعدة", "Help path")} className="mb-4 flex flex-wrap items-center gap-1 text-xs">
      <button onClick={() => onBack(0)} className="rounded-sm px-1 py-0.5 font-semibold text-green hover:bg-mist">
        {L("كل المشاكل", "All problems")}
      </button>
      <Icon name="next" size={12} weight="bold" className="text-ink3" />
      {option ? (
        <>
          <button onClick={() => onBack(1)} className="rounded-sm px-1 py-0.5 font-semibold text-green hover:bg-mist">
            {topic.title}
          </button>
          <Icon name="next" size={12} weight="bold" className="text-ink3" />
          <span className="px-1 text-ink3">{option.title}</span>
        </>
      ) : (
        <span className="px-1 text-ink3">{topic.title}</span>
      )}
    </nav>
  );
}

function Choice({ icon, title, hint, onClick, compact }: { icon?: IconName; title: string; hint?: string; onClick: () => void; compact?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-md border border-line bg-card px-3 text-start transition-colors hover:border-green hover:bg-mist ${compact ? "min-h-12 py-2.5" : "min-h-16 py-3"}`}
    >
      {icon && (
        <span className="chamfer chamfer-sm grid h-10 w-10 shrink-0 place-items-center bg-sky text-petrol">
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        {hint && <span className="block text-xs text-ink3">{hint}</span>}
      </span>
      <Icon name="next" size={16} weight="bold" className="shrink-0 text-ink3" />
    </button>
  );
}

/** Vertical flowchart: nodes on a hairline spine (on the start side, RTL). */
function Flow({ children }: { children: React.ReactNode }) {
  return (
    <ol className="relative space-y-3">
      <span aria-hidden className="absolute bottom-4 start-[15px] top-4 w-px bg-line2" />
      {children}
    </ol>
  );
}

function Node({
  kind,
  icon,
  n,
  children,
}: {
  kind: "start" | "branch" | "step" | "end";
  icon?: IconName;
  n?: number;
  children: React.ReactNode;
}) {
  const marker =
    kind === "start"
      ? "bg-petrol text-white"
      : kind === "end"
        ? "bg-gold text-petrol"
        : kind === "branch"
          ? "bg-sky text-petrol"
          : "bg-green text-white";
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: (n ?? 0) * 0.08 }}
      className="relative flex items-start gap-3"
    >
      <span className={`chamfer chamfer-sm relative z-10 grid h-8 w-8 shrink-0 place-items-center text-sm font-bold ${marker}`}>
        {icon ? <Icon name={icon} size={16} /> : kind === "branch" ? <Icon name="signpost" size={16} /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-1">{children}</div>
    </motion.li>
  );
}

/** Short items as chips, sentences as a list. */
function ListBlock({ items }: { items: string[] }) {
  if (items.some((v) => v.length > 24))
    return (
      <ul className="mt-2 space-y-1.5 text-sm">
        {items.map((v) => (
          <li key={v} className="flex gap-2">
            <Icon name="warning" size={16} className="mt-0.5 shrink-0 text-danger" />
            <span className="text-ink2">{v}</span>
          </li>
        ))}
      </ul>
    );
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((v) => (
        <span key={v} className="rounded-sm bg-danger-tint px-1.5 py-0.5 text-xs text-danger">
          {v}
        </span>
      ))}
    </div>
  );
}

function Parts({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.strong ? (
          <b key={i} className="font-semibold text-petrol">
            {p.text}
          </b>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function Answer({
  topic,
  option,
  values,
  list,
  contact,
  stationTitle,
  onGo,
  onRestart,
}: {
  topic: HelpTopic;
  option: HelpOption;
  values: Record<string, string>;
  list?: string[];
  contact?: AppData["help"]["contacts"][string];
  stationTitle?: string;
  onGo: () => void;
  onRestart: () => void;
}) {
  return (
    <div>
      <Flow>
        <Node kind="start" icon={topic.icon as IconName}>
          <span className="text-sm text-ink3">{topic.title}</span>
          <span className="block font-semibold text-petrol">{option.title}</span>
        </Node>
        {option.steps.map((st, i) => (
          <Node key={i} kind="step" n={i + 1}>
            <p className="leading-relaxed text-ink2">
              <Parts parts={fillParts(st, values)} />
            </p>
            {list && list.length > 0 && st.trim().endsWith(":") && <ListBlock items={list} />}
          </Node>
        ))}
        {contact && (
          <Node kind="end" icon="phone" n={option.steps.length + 1}>
            <p className="text-xs text-ink3">{L("للحين ما انحلت؟", "Still not solved?")}</p>
            <p className="font-semibold text-petrol">{contact.name}</p>
            <p className="text-sm text-ink3">{contact.how}</p>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1 text-sm font-semibold text-green underline-offset-4 hover:underline" dir="ltr">
                  <Icon name="mail" size={16} />
                  {contact.email}
                </a>
              )}
              {contact.url && (
                <a href={contact.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-green underline-offset-4 hover:underline">
                  {L("الموقع", "Website")}
                  <Icon name="external" size={16} />
                </a>
              )}
            </div>
          </Node>
        )}
      </Flow>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        {stationTitle && (
          <button onClick={onGo} className={`${btnPrimary} flex-1`}>
            <Icon name="pin" size={18} />
            {L(`افتح محطة «${stationTitle}»`, `Open the "${stationTitle}" station`)}
          </button>
        )}
        <button onClick={onRestart} className={`${btnSecondary} flex-1`}>
          {L("مشكلة ثانية", "Another problem")}
        </button>
      </div>
    </div>
  );
}
