"use client";

import { useMemo } from "react";
import { computeLayout } from "@/lib/stadium";
import { Legend, MarchOrder } from "../stadium/StadiumView";
import { t, tr } from "@/lib/i18n";
import { forMe } from "@/lib/personalize";
import { formatTime, parseRiyadh } from "@/lib/time";
import Icon from "../ui/Icon";
import CampusMap from "../visuals/CampusMap";
import type { VisualProps } from "../visuals/StationVisual";
import type { ShotId } from "./types";

/**
 * The plain facts that used to sit under the old maps, kept under the 3D campus map:
 * lot card and traffic link, bus stop and times, the college legend, the march order.
 * Nothing here draws a map: with the drone map on, the 3D scene is the only map.
 */
export default function CampusExtras(props: VisualProps & { shot: ShotId }) {
  const { data, me, shot } = props;
  const layout = useMemo(() => (shot === "seat" ? computeLayout(data) : null), [shot, data]);
  if (shot === "parking") return <CampusMap {...props} mode="parking" mapless />;
  if (shot === "buses") return <BusFacts {...props} />;
  if (shot === "seat" && layout) return <Legend layout={layout} myZone={me.zone} />;
  if (shot === "march" && me.marchGroup) return <MarchOrder data={data} me={me} />;
  return null;
}

const time = (iso: string) => formatTime(parseRiyadh(iso));

/** Bus facts without BusRoute's line diagram: the 3D map already shows the stop and the ride. */
function BusFacts({ data, station, me }: VisualProps) {
  const hours = data.stations.stations.find((s) => s.id === "buses") ?? station;
  const pickup = forMe<{ pickup?: string }>(station, me)?.pickup;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 rounded-md border border-line bg-card p-3">
        <span className="chamfer chamfer-sm grid h-10 w-10 shrink-0 place-items-center bg-green text-white">
          <Icon name="bus" size={20} />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] text-ink3">{t("v.bus.board")}</p>
          <p className="font-semibold text-petrol">{pickup ? tr(pickup) : t("v.bus.mine")}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-md border border-line bg-card p-3">
          <dt className="text-[13px] text-ink3">{t("v.bus.first")}</dt>
          <dd className="tnum text-lg font-bold text-petrol">{time(hours.opens_at)}</dd>
        </div>
        <div className="rounded-md border border-line bg-card p-3">
          <dt className="text-[13px] text-ink3">{t("v.bus.last")}</dt>
          <dd className="tnum text-lg font-bold text-danger">{time(hours.closes_at)}</dd>
        </div>
      </dl>
    </div>
  );
}
