"use client";

import { useMemo } from "react";
import { computeLayout } from "@/lib/stadium";
import { Legend, MarchOrder } from "../stadium/StadiumView";
import BusRoute from "../visuals/BusRoute";
import CampusMap from "../visuals/CampusMap";
import type { VisualProps } from "../visuals/StationVisual";
import type { ShotId } from "./types";

/**
 * The plain facts that used to sit under the old maps, kept under the 3D campus map:
 * lot card and traffic link, bus stops and times, the college legend, the march order.
 */
export default function CampusExtras(props: VisualProps & { shot: ShotId }) {
  const { data, me, shot } = props;
  const layout = useMemo(() => (shot === "seat" ? computeLayout(data) : null), [shot, data]);
  if (shot === "parking") return <CampusMap {...props} mode="parking" mapless />;
  if (shot === "buses") return <BusRoute {...props} />;
  if (shot === "seat" && layout) return <Legend layout={layout} myZone={me.zone} />;
  if (shot === "march" && me.marchGroup) return <MarchOrder data={data} me={me} />;
  return null;
}
