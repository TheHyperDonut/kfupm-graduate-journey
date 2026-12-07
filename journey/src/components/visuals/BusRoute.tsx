"use client";

import { motion, useReducedMotion } from "framer-motion";
import { forMe } from "@/lib/personalize";
import { parseRiyadh } from "@/lib/time";
import Icon from "../ui/Icon";
import type { VisualProps } from "./StationVisual";

const time = (iso: string) =>
  parseRiyadh(iso).toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" });

/** Buses station: one clear route card, from the graduate's pickup point to their stadium gate. */
export default function BusRoute({ data, station, me, pickup: pickupOverride, from }: VisualProps & { pickup?: string; from?: string }) {
  const reduce = useReducedMotion();
  // bus hours come from the buses station, also when a variant merges it into another
  const hours = data.stations.stations.find((s) => s.id === "buses") ?? station;
  const pickup = pickupOverride ?? forMe<{ pickup?: string }>(station, me)?.pickup ?? "محطتك";
  const stops = [
    { name: pickup, tag: from ? `تركب من هنا · ${from}` : "تركب من هنا", icon: "bus" as const, mine: true },
    { name: `الاستاد · ${me.gate}`, tag: "تنزل هنا", icon: "stadium" as const, mine: false },
  ];

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-line bg-card p-4">
        <div className="relative">
          {/* the line between the two stops, with a bus riding it */}
          <div className="absolute bottom-7 right-[19px] top-7 w-1 rounded-full bg-line" aria-hidden />
          {!reduce && (
            <motion.div
              className="absolute right-[13px] grid h-4 w-4 place-items-center rounded-sm bg-green"
              aria-hidden
              initial={{ top: 44 }}
              animate={{ top: ["44px", "calc(100% - 60px)"] }}
              transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 0.6, ease: "easeInOut" }}
            />
          )}
          <ol className="space-y-14">
            {stops.map((s) => (
              <li key={s.tag} className="relative flex items-center gap-3">
                <span className={`chamfer chamfer-sm grid h-10 w-10 shrink-0 place-items-center ${s.mine ? "bg-green text-white" : "bg-petrol text-white"}`}>
                  <Icon name={s.icon} size={20} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-ink3">{s.tag}</p>
                  <p className="font-semibold text-petrol">{s.name}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-md border border-line bg-card p-3">
          <dt className="text-xs text-ink3">أول باص</dt>
          <dd className="tnum text-lg font-bold text-petrol">{time(hours.opens_at)}</dd>
        </div>
        <div className="rounded-md border border-line bg-card p-3">
          <dt className="text-xs text-ink3">آخر تجمّع</dt>
          <dd className="tnum text-lg font-bold text-danger">{time(hours.closes_at)}</dd>
        </div>
      </dl>
    </div>
  );
}
