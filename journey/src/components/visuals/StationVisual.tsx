"use client";

import type { Me } from "@/lib/personalize";
import type { AppData, Station } from "@/lib/types";
import { CalendarVisual, GownVisual, RehearsalVisual, VerifyVisual } from "./SimpleVisuals";
import GuestTickets from "./GuestTickets";
import BusRoute from "./BusRoute";
import CampusMap from "./CampusMap";
import StadiumView from "../stadium/StadiumView";
import { useFlag } from "@/lib/flags";
import dynamic from "next/dynamic";
import type { ShotId } from "../campus/types";
import CampusExtras from "../campus/CampusExtras";
import DroneExtras from "../map-drone/CampusExtras";
import MapsLinks from "../map-drone/MapsLinks";

// lazy: the campus scene and its data load only when a place station opens
const CampusView = dynamic(() => import("../campus/CampusView"), { ssr: false });
const SatelliteMap = dynamic(() => import("../map-satellite/SatelliteMap"), { ssr: false });
const DroneView = dynamic(() => import("../map-drone/CampusView"), { ssr: false });
const Google3DView = dynamic(() => import("../map-google3d/Google3DView"), { ssr: false });

const CAMPUS_SHOTS: Record<string, ShotId> = {
  parking: "parking",
  buses: "buses",
  gate: "gate",
  seating: "seat",
  certificate: "march",
  after: "exit",
};

export interface VisualProps {
  data: AppData;
  me: Me;
  station: Station;
  now: Date;
}

/** Picks the illustration for a station; unknown stations get none. */
export default function StationVisual(props: VisualProps) {
  const campus3d = useFlag("campus-3d");
  const satellite = useFlag("map-satellite");
  const drone = useFlag("map-drone");
  const google3d = useFlag("map-google3d");
  const shot = CAMPUS_SHOTS[props.station.id];
  // the Google map shows the drone map itself when there is no key
  if (google3d && shot)
    return (
      <div className="space-y-3">
        <Google3DView {...props} shot={shot} />
        <MapsLinks {...props} shot={shot} />
        <DroneExtras {...props} shot={shot} />
      </div>
    );
  if (satellite && shot)
    return (
      <div className="space-y-3">
        <SatelliteMap {...props} shot={shot} />
        <MapsLinks {...props} shot={shot} />
        <CampusExtras {...props} shot={shot} />
      </div>
    );
  if (drone && shot)
    return (
      <div className="space-y-3">
        <DroneView {...props} shot={shot} />
        <MapsLinks {...props} shot={shot} />
        <DroneExtras {...props} shot={shot} />
      </div>
    );
  if (campus3d && shot)
    return (
      <div className="space-y-3">
        <CampusView {...props} shot={shot} />
        <MapsLinks {...props} shot={shot} />
        <CampusExtras {...props} shot={shot} />
      </div>
    );
  switch (props.station.id) {
    case "graduation-status":
      return <VerifyVisual {...props} />;
    case "gown-schedule":
      return <CalendarVisual {...props} />;
    case "gown-pickup":
      return <GownVisual {...props} />;
    case "invitations":
      return <GuestTickets {...props} />;
    case "rehearsal":
      return <RehearsalVisual {...props} />;
    case "parking":
      return <CampusMap {...props} mode="parking" />;
    case "buses":
      return <BusRoute {...props} />;
    case "gate":
      return <StadiumView {...props} mode="arrival" />;
    case "seating":
      return <StadiumView {...props} mode="seat" />;
    case "certificate":
      return <StadiumView {...props} mode="march" />;
    case "after":
      return <StadiumView {...props} mode="exit" />;
    default:
      return null;
  }
}
