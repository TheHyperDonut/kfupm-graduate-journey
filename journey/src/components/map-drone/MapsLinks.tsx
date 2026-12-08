"use client";

import { useMemo } from "react";
import { isEn } from "@/lib/i18n";
import type { Pt } from "@/lib/types";
import places from "../map-satellite/places.json";
import { fromStadium, type LngLat } from "../map-satellite/geo";
import Icon from "../ui/Icon";
import type { VisualProps } from "../visuals/StationVisual";
import { busFor, lotFor, stopById, useCampusData } from "./campusData";
import { centroid } from "./geo";
import type { ShotId } from "./types";

/**
 * "افتحه في قوقل ماب": one tap opens the real spot (lot, bus stop, gathering building,
 * gate, stadium, family meeting point) in Google Maps, with directions from wherever the
 * graduate is. Real coordinates come from places.json (OpenStreetMap); anything not there
 * is placed from the campus map's metres with the same georeference as the satellite map.
 */

const L = (ar: string, en: string) => (isEn() ? en : ar);
type Target = { ar: string; en: string; at: LngLat };

const P = places as unknown as {
  stadium: { center: LngLat };
  lots: Record<string, LngLat[]>;
  stops: Record<string, LngLat>;
  gates: Record<string, LngLat>;
  buildings: Record<string, LngLat[]>;
};

const mid = (pts: LngLat[]): LngLat => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const real = (pts: LngLat[] | undefined, fallback?: Pt): LngLat | undefined => (pts?.length ? mid(pts) : fallback ? fromStadium(fallback) : undefined);

/** Directions to the spot (Google Maps universal link, no key, opens the app on phones). */
export const mapsUrl = ([lng, lat]: LngLat) => `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`;

export default function MapsLinks({ data, me, shot }: VisualProps & { shot: ShotId }) {
  const campus = useCampusData();
  const targets = useMemo<Target[]>(() => {
    const out: Target[] = [];
    const push = (ar: string, en: string, at?: LngLat) => at && out.push({ ar, en, at });
    const stadium: Target = { ar: "الملعب", en: "The stadium", at: P.stadium.center };
    const gate = P.gates["3"];
    const st = data.stadium;
    const gathering = st.buildings.find((b) => b.id === me.gatheringId);
    const gatherAt = real(P.buildings[`B${gathering?.label.replace(/\D+/g, "") ?? ""}`], gathering);
    if (shot === "parking" && campus) {
      const lot = lotFor(data, me, campus);
      if (lot) push(`موقفك ${lot.id}`, `Your lot ${lot.id}`, real(P.lots[lot.id], centroid(lot.polygon)));
    }
    if ((shot === "parking" || shot === "buses") && campus) {
      const bus = busFor(me, campus);
      const from = stopById(campus, bus?.from);
      const to = stopById(campus, bus?.to);
      if (from) push("محطة الباص", "Bus stop", P.stops[from.id] ?? fromStadium(from));
      if (shot === "buses" && to) push("وين تنزل", "Drop-off", P.stops[to.id] ?? fromStadium(to));
    }
    if (shot === "gate" || shot === "buses") push(`مبنى التجمع ${gathering?.label ?? ""}`.trim(), "Gathering building", gatherAt);
    if (shot === "gate" || shot === "seat") push("البوابة 3", "Gate 3", gate);
    if (shot === "seat" || shot === "march") out.push(stadium);
    if (shot === "exit") {
      const meet = campus?.meeting[me.profile.gender];
      push("نقطة لقاء الأهل", "Family meeting point", meet ? fromStadium(meet) : undefined);
      out.push(stadium);
    }
    return out;
  }, [campus, data, me, shot]);

  if (!targets.length) return null;
  return (
    <div className="flex flex-wrap gap-2" aria-label={L("افتح في خرائط قوقل", "Open in Google Maps")}>
      {targets.map((t) => (
        <a
          key={t.en}
          href={mapsUrl(t.at)}
          target="_blank"
          rel="noopener noreferrer"
          className="chamfer chamfer-sm inline-flex min-h-11 items-center gap-2 border border-line bg-card px-3 text-[13px] font-semibold text-petrol hover:bg-sunk"
        >
          <Icon name="pin" size={18} className="text-green" />
          <span>{L(`${t.ar} في قوقل ماب`, `${t.en} in Google Maps`)}</span>
        </a>
      ))}
    </div>
  );
}
