"use client";

import type { Me } from "@/lib/personalize";
import type { AppData, Station } from "@/lib/types";
import { CalendarVisual, GownVisual, RehearsalVisual, VerifyVisual } from "./SimpleVisuals";
import GuestTickets from "./GuestTickets";
import BusRoute from "./BusRoute";
import CampusMap from "./CampusMap";
import TransportVisual from "./TransportVisual";
import StadiumView from "../stadium/StadiumView";

export interface VisualProps {
  data: AppData;
  me: Me;
  station: Station;
  now: Date;
}

/** Picks the illustration for a station; unknown stations get none. */
export default function StationVisual(props: VisualProps) {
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
    case "transport":
      return <TransportVisual {...props} />;
    case "gate":
      return <StadiumView {...props} mode="arrival" />;
    // merged-stations variant (#16)
    case "gown":
      return (
        <div className="space-y-3">
          <CalendarVisual {...props} />
          <GownVisual {...props} />
        </div>
      );
    case "gate-seat":
      return <StadiumView {...props} mode="gateSeat" />;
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
