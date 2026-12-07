"use client";

import { useMemo } from "react";
import { useFlags } from "./flags";
import { localizeStation, useLang } from "./i18n";
import { mergeInto } from "./mergeStations";
import type { AppData, Station } from "./types";

/**
 * The station list the journey shows: stations.json (with voice.json), then
 * whichever variants are switched on. Turning a variant off brings the
 * original stations back unchanged.
 */
export function variantStations(data: AppData, flags: Record<string, boolean>): Station[] {
  let list = data.stations.stations;
  const copy = (id: string, fallback: Pick<Station, "title" | "question" | "summary">) => ({ id, ...fallback, ...data.variantCopy?.[id] });

  if (flags["merged-stations"]) {
    // robe appointment + robe pickup → one station
    list = mergeInto(list, ["gown-schedule", "gown-pickup"], copy("gown", { title: "الروب", question: "متى ووين أستلم الروب؟", summary: "" }));
    // gate + seating → one station with one map from the gate to the seat
    list = mergeInto(list, ["gate", "seating"], copy("gate-seat", { title: "من البوابة لمقعدك", question: "من وين أدخل، ووين أجلس؟", summary: "" }));
  }

  if (flags["merged-transport"] && data.transport) {
    const t = data.transport.station;
    list = mergeInto(list, ["parking", "buses"], {
      id: "transport",
      title: t.title,
      question: t.question,
      summary: t.summary,
      steps: t.steps,
      // the lots and the stop depend on residency too, so they come from transport.json, not the gender blocks
      male: null,
      female: null,
      note: data.transport.note,
    });
  }

  return list;
}

export function useStations(data: AppData): Station[] {
  const flags = useFlags();
  const lang = useLang();
  // lang: station wording follows the language (en.json)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => variantStations(data, flags).map(localizeStation), [data, flags, lang]);
}
