import type { MutableRefObject } from "react";
import type { Me } from "@/lib/personalize";
import { exitPath, findZone, guidePath, marchStream, mySeat, type Layout } from "@/lib/stadium";
import type { AppData, Pt } from "@/lib/types";
import type { SceneSpec } from "../stadium/scene";
import type { StadiumMode } from "../stadium/StadiumView";
import { busFor, lotFor, stopById, transportKey } from "./campusData";
import { centroid } from "./geo";
import { CAMPUS_DAY, CAMPUS_NIGHT } from "./palette";
import type { CampusCtx, CampusData, ShotId } from "./types";

export const SHOT_MODE: Record<ShotId, StadiumMode> = {
  overview: "arrival",
  parking: "arrival",
  buses: "arrival",
  gate: "arrival",
  seat: "seat",
  march: "march",
  exit: "exit",
};

/** Builds everything the layers need from the app data, the graduate and the shot. */
export function buildCtx(args: {
  data: AppData;
  me: Me;
  campus: CampusData;
  layout: Layout;
  shot: ShotId;
  night: boolean;
  reducedMotion: boolean;
  head: number;
  certAt: number;
  story: MutableRefObject<number>;
}): CampusCtx {
  const { data, me, campus, layout, shot, night, head, certAt } = args;
  const st = data.stadium;
  const seat = mySeat(layout, me);
  const zone = findZone(layout, me.zone);
  const transport = transportKey(me);
  const myLot = lotFor(data, me, campus);
  const myBus = busFor(me, campus);
  const myStop = stopById(campus, myBus?.from);
  const myDrop = stopById(campus, myBus?.to);
  const marchers = shot === "march" ? marchStream(data, me) : [];
  const meMarcher = marchers.find((m) => m.isMe);
  const gathering = st.buildings.find((b) => b.id === me.gatheringId);

  const lotC = myLot ? centroid(myLot.polygon) : undefined;
  const walkStart: Pt | undefined = myDrop ?? lotC;
  const gatherPts = walkStart ? campus.walkFromStop[myDrop?.id ?? ""] ?? [walkStart] : [];
  const walkToGate: Pt[] = [...gatherPts];
  if (gathering) walkToGate.push({ x: gathering.x, y: gathering.y + gathering.h / 2 });
  walkToGate.push(...st.entry_path);

  const toSeat = seat ? guidePath(data, seat) : [...st.entry_path];
  const meet = campus.meeting[me.profile.gender];
  const exit = [...exitPath(data, me, seat), ...(meet ? [{ x: meet.x, y: meet.y }] : [])];

  const palette = night ? CAMPUS_NIGHT : CAMPUS_DAY;
  const mode = SHOT_MODE[shot];
  const stadium: SceneSpec = {
    st,
    mode,
    layout,
    zone,
    seat,
    path: mode === "march" ? st.march_route : mode === "seat" ? toSeat : mode === "exit" ? exit : walkToGate,
    head,
    marchers,
    showCampus: false, // the campus layers replace Stadium3D's simple campus
    gatheringId: me.gatheringId,
    exitName: me.exit,
    guidePath: toSeat,
    seatLabel: me.row && me.seat ? `الصف ${me.row} · المقعد ${me.seat}` : undefined,
    accent: me.college.color,
    accentName: me.college.short,
    celebrate: false,
    palette,
    certAt,
    myOffset: meMarcher?.offset ?? 0,
    myName: me.graduate?.name ?? me.profile.name,
    myCollege: me.college.name,
  };
  const myPos = head - (meMarcher?.offset ?? 0);
  stadium.celebrate = shot === "march" && !!meMarcher && myPos >= certAt && myPos < certAt + 60;

  return {
    data,
    me,
    campus,
    layout,
    shot,
    palette,
    night,
    reducedMotion: args.reducedMotion,
    accent: me.college.color,
    gender: me.isFemale ? "female" : "male",
    transport,
    myLot,
    myStop,
    myDrop,
    myBus,
    myGateId: 3,
    gatheringId: me.gatheringId,
    zone,
    seat,
    routes: {
      drive: (myLot && campus.driveIn[myLot.id]) || [],
      bus: myBus?.path ?? [],
      walkToGate,
      toSeat,
      march: st.march_route,
      exit,
    },
    marchers,
    stadium,
    story: args.story,
  };
}
