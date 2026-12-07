"use client";

import { useMemo } from "react";
import { useFlags } from "./flags";
import { mergeInto } from "./mergeStations";
import type { AppData, Station } from "./types";

/**
 * The station list the journey shows: stations.json (with voice.json), then
 * whichever variants are switched on. Turning a variant off brings the
 * original stations back unchanged.
 */
export function variantStations(data: AppData, flags: Record<string, boolean>): Station[] {
  let list = data.stations.stations;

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
  return useMemo(() => variantStations(data, flags), [data, flags]);
}
