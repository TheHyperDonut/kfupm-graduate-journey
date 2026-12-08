"use client";

import { useEffect, useState } from "react";
import { forMe, type Me } from "@/lib/personalize";
import type { AppData } from "@/lib/types";
import type { CampusBusRoute, CampusData, CampusLot, CampusStop, TransportKey } from "./types";

const BASE = process.env.NEXT_PUBLIC_DATA_URL ?? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/data`;
let cached: Promise<CampusData> | null = null;

/** campus.json is fetched only when a campus station opens, never on first page load. */
export function loadCampus(): Promise<CampusData> {
  if (!cached) {
    cached = fetch(`${BASE}/campus.json`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`campus.json ${r.status}`);
      return r.json() as Promise<CampusData>;
    });
    cached.catch(() => (cached = null));
  }
  return cached;
}

export function useCampusData(): CampusData | null {
  const [c, setC] = useState<CampusData | null>(null);
  useEffect(() => {
    let live = true;
    loadCampus().then((d) => live && setC(d), () => {});
    return () => {
      live = false;
    };
  }, []);
  return c;
}

export function transportKey(me: Me): TransportKey {
  return `${me.isFemale ? "female" : "male"}-${me.profile.resident ? "resident" : "commuter"}` as TransportKey;
}

/** The graduate's lot: the parking station's own answer first ("P71 ..."), else housing for residents. */
export function lotFor(data: AppData, me: Me, campus: CampusData): CampusLot | undefined {
  const key = transportKey(me);
  if (key.endsWith("resident")) {
    const id = me.isFemale ? "سكن-أنثى" : "سكن-ذكر";
    const hit = campus.lots.find((l) => l.id === id);
    if (hit) return hit;
  }
  const st = data.stations.stations.find((s) => s.id === "parking");
  const raw = st ? (forMe<{ parking?: string }>(st, me)?.parking ?? "") : "";
  // "P71 للطلاب الساكنين خارج الجامعة" -> "P71"
  const id = (raw.match(/P\d+/i)?.[0] ?? raw.split(" ")[0]).toUpperCase();
  const fromStation = campus.lots.find((l) => l.id === id);
  if (fromStation) return fromStation;
  const first = data.transport?.groups?.[key]?.lots?.[0]?.id;
  return campus.lots.find((l) => l.id === first) ?? campus.lots[0];
}

export function busFor(me: Me, campus: CampusData): CampusBusRoute | undefined {
  const key = transportKey(me);
  const gender = key.split("-")[0];
  return (
    campus.busRoutes.find((r) => r.groups.includes(key)) ??
    campus.busRoutes.find((r) => r.groups.some((g) => g.startsWith(`${gender}-`)))
  );
}

export function stopById(campus: CampusData, id?: string): CampusStop | undefined {
  return id ? campus.stops.find((s) => s.id === id) : undefined;
}
