"use client";

import { motion } from "framer-motion";
import { useNow } from "@/lib/useNow";
import { formatDayTime, riyadhDateTime } from "@/lib/time";
import type { AppData, Station } from "@/lib/types";
import AppBar from "./ui/AppBar";
import Countdown from "./ui/Countdown";
import Icon from "./ui/Icon";
import { btnQuiet, card } from "./ui/styles";
import type { IconName } from "@/lib/icons";

export type GuestType = "family" | "single" | "access";
export interface GuestProfile {
  type: GuestType;
  host?: string;
}

/** Keys of `guests.stadium_gates` in stations.json, per guest type. */
const GATE_KEY: Record<GuestType, string> = {
  family: "الضيوف العوائل",
  single: "الضيوف الأفراد",
  access: "الضيوف من ذوي الإعاقة",
};
export const GUEST_LABEL: Record<GuestType, string> = {
  family: "جاي مع عائلتي",
  single: "جاي لحالي",
  access: "من ذوي الإعاقة أو معي واحد منهم",
};

/** The guest's side of the ceremony: when to come, which gate, where to park, the rules. */
export default function GuestJourney({ data, guest, onReset }: { data: AppData; guest: GuestProfile; onReset: () => void }) {
  const now = useNow(1000);
  const meta = data.stations.meta;
  const by = (id: string) => data.stations.stations.find((s) => s.id === id) as Station;
  const gateSt = by("gate");
  const guests = gateSt.guests as { arrival: string; stadium_gates: Record<string, string>; activities: string };
  const gateName = guests.stadium_gates[GATE_KEY[guest.type]];
  const gateId = Number(gateName.match(/\d+/)?.[0] ?? 1);
  const gate = data.stadium.gates.find((g) => g.id === gateId)!;
  // nearest lot to their gate
  const lot = [...data.stadium.parking].sort((a, b) => Math.hypot(a.x - gate.x, a.y - gate.y) - Math.hypot(b.x - gate.x, b.y - gate.y))[0];
  const start = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);
  const doors = riyadhDateTime(meta.ceremony.date, "17:00");
  const rules = by("invitations").rules ?? [];

  return (
    <div className="min-h-dvh pb-10">
      <AppBar batch={meta.batch}>
        <button onClick={onReset} className={`${btnQuiet} text-white hover:bg-white/10`}>
          <Icon name="edit" size={18} />
          غيّر
        </button>
      </AppBar>

      <div className="mx-auto max-w-xl space-y-4 px-4 pt-5">
        <section className={`${card} p-5`}>
          <p className="text-sm font-medium text-green">{guest.host ? `بدعوة من ${guest.host}` : "ضيف الحفل"}</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight text-petrol">حيّاك في حفل تخرج الدفعة {meta.batch}</h1>
          <p className="mt-1 text-ink2">{formatDayTime(start)} · {meta.ceremony.venue}</p>
          <div className="mt-4">
            <p className="mb-1 text-xs text-ink3">حتى الحفل</p>
            <Countdown target={start} now={now} />
          </div>
        </section>

        <Block icon="clock" title="متى توصل؟" delay={0.05}>
          <Facts
            rows={[
              ["يفتح الاستقبال", formatDayTime(doors).split("، ").pop()!],
              ["يبدأ الحفل", formatDayTime(start).split("، ").pop()!],
            ]}
          />
          <p className="mt-3 text-sm text-ink2">تعال بدري. من 5 العصر فيه معارض وأكل ومنطقة تصوير خلف الاستاد.</p>
        </Block>

        <Block icon="door" title="من وين تدخل؟" delay={0.1}>
          <div className="flex items-center gap-3">
            <span className="chamfer grid h-14 w-14 shrink-0 place-items-center bg-green text-2xl font-bold text-white">{gateId}</span>
            <div>
              <p className="text-lg font-bold text-petrol">{gateName}</p>
              <p className="text-sm text-ink3">{GUEST_LABEL[guest.type]}</p>
            </div>
          </div>
          <GateMap data={data} gateId={gateId} lotId={lot.id} />
        </Block>

        <Block icon="car" title="وين توقف؟" delay={0.15}>
          <p className="text-ink2">
            أقرب موقف لبوابتك: <b className="text-petrol" dir="ltr">{lot.id}</b>
          </p>
          <p className="mt-2 text-sm text-ink2">فيه عربات توصل كبار السن من مواقف الضيوف للاستاد، وباصات من محطة 303.</p>
        </Block>

        <Block icon="ticket" title="دعوتك" delay={0.2}>
          <p className="mb-3 text-sm text-ink2">تذكرتك توصلك من الخريج على واتساب عبر Vibook. افتحها عند البوابة.</p>
          <ul className="space-y-2">
            {rules.map((r) => (
              <li key={r} className="flex gap-2 text-sm text-ink">
                <Icon name="warning" size={18} className="mt-0.5 shrink-0 text-danger" />
                {r}
              </li>
            ))}
          </ul>
        </Block>
      </div>
    </div>
  );
}

function Block({ icon, title, delay, children }: { icon: IconName; title: string; delay: number; children: React.ReactNode }) {
  return (
    <motion.section className={`${card} p-5`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.25 }}>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-petrol">
        <Icon name={icon} size={22} className="text-green" />
        {title}
      </h2>
      {children}
    </motion.section>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {rows.map(([k, v]) => (
        <div key={k} className="rounded-md border border-line bg-sunk p-3">
          <dt className="text-xs text-ink3">{k}</dt>
          <dd className="tnum text-lg font-bold text-petrol">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Small schematic: the stadium, all four gates, the guest's gate and nearest lot highlighted. */
function GateMap({ data, gateId, lotId }: { data: AppData; gateId: number; lotId: string }) {
  const st = data.stadium;
  return (
    <div className="mt-4 overflow-hidden rounded-md border border-line bg-[#eef1ec]" data-no-swipe>
      <svg viewBox="-240 -150 470 312" className="block h-auto w-full" role="img" aria-label="بوابتك وأقرب موقف">
        <ellipse cx="0" cy="0" rx="108" ry="68" fill="#d9dae4" />
        <ellipse cx="0" cy="0" rx="85" ry="46" fill="#b65a45" />
        <ellipse cx="0" cy="0" rx="74" ry="36" fill="#4f9a5c" />
        <text x="0" y="7" fill="#fff" fontSize="22" textAnchor="middle" fontWeight="700">الاستاد</text>
        {st.parking.map((p) => (
          <g key={p.id} opacity={p.id === lotId ? 1 : 0.45}>
            <rect x={p.x - p.w / 2} y={-p.y - p.h / 2} width={p.w} height={p.h} rx="5" fill={p.id === lotId ? "#003e51" : "#ffffff"} stroke="#003e51" strokeWidth="1.5" />
            <text x={p.x} y={-p.y + 8} fontSize="24" textAnchor="middle" fontWeight="700" fill={p.id === lotId ? "#fff" : "#003e51"} direction="ltr">
              {p.id}
            </text>
          </g>
        ))}
        {st.gates.map((g) => {
          const mine = g.id === gateId;
          return (
            <g key={g.id}>
              {mine && (
                <circle cx={g.x} cy={-g.y} r="14" fill="#008540" opacity="0.3">
                  <animate attributeName="r" values="14;26;14" dur="1.8s" repeatCount="indefinite" />
                </circle>
              )}
              <circle cx={g.x} cy={-g.y} r={mine ? 16 : 12} fill={mine ? "#008540" : "#9aa3a9"} stroke="#fff" strokeWidth="2" />
              <text x={g.x} y={-g.y + 7} fontSize={mine ? 20 : 16} textAnchor="middle" fill="#fff" fontWeight="700">
                {g.id}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
