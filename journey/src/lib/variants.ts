"use client";

import { useMemo } from "react";
import { useFlags } from "./flags";
import { localizeStation, useLang } from "./i18n";
import type { AppData, Station } from "./types";

/**
 * The station list the journey shows: stations.json (with voice.json), then
 * whichever variants are switched on. Turning a variant off brings the
 * original stations back unchanged.
 */
export function variantStations(data: AppData, flags: Record<string, boolean>): Station[] {
  void flags; // no station variants right now: every station from stations.json stands on its own
  return data.stations.stations;
}

export function useStations(data: AppData): Station[] {
  const flags = useFlags();
  const lang = useLang();
  // lang: station wording follows the language (en.json)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => variantStations(data, flags).map(localizeStation), [data, flags, lang]);
}
