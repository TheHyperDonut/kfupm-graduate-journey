"use client";

import { useMemo } from "react";
import { Flags, Floodlights, Marchers, Screens, SeatBeacon, Seats, Stage, Stands, TrackAndField } from "../../stadium/Stadium3D";
import type { CampusCtx } from "../types";
import { Gates, MarchStart } from "./stadium/Gates";
import { Apron, Canopy, Facade, StageFront, shellColors } from "./stadium/Shell";
import { bowlOf } from "./stadium/shape";

/**
 * The stadium inside the campus: Stadium3D's bowl, field, stage, screens,
 * seats and procession, wrapped in a building that reads from campus
 * distance (facade ring with fins, north canopy, gatehouses, vomitories,
 * paved apron). The venue is the same in every shot; only highlights change.
 */
export default function StadiumLayer({ ctx }: { ctx: CampusCtx }) {
  const { stadium, palette: p, shot } = ctx;
  const st = stadium.st;
  const b = useMemo(() => bowlOf(st), [st]);
  const c = shellColors(ctx.night);

  // the graduate's zone is highlighted only once they are inside
  const focused = shot === "seat" || shot === "march" || shot === "exit";
  const seatScene = useMemo(() => (focused ? stadium : { ...stadium, zone: undefined }), [focused, stadium]);

  return (
    <group>
      <Apron b={b} paving={p.paving} edge={p.asphaltEdge} />
      <Stands st={st} p={p} />
      <TrackAndField st={st} p={p} />
      <Facade st={st} b={b} c={c} night={ctx.night} />
      <Canopy b={b} c={c} night={ctx.night} />
      <Floodlights st={st} night={ctx.night} />
      <Stage scene={stadium} />
      <StageFront st={st} c={c} />
      <Screens st={st} p={p} />
      <Seats scene={seatScene} />
      <Gates st={st} b={b} myGateId={ctx.myGateId} highlight={shot === "gate"} accent={ctx.accent} c={c} petrol={p.petrol} />
      <MarchStart st={st} petrol={p.petrol} showLabel={shot === "gate" || shot === "march"} />
      {shot === "march" && (
        <>
          <Marchers scene={stadium} />
          <Flags scene={stadium} />
        </>
      )}
      {focused && ctx.seat && <SeatBeacon seat={ctx.seat} />}
    </group>
  );
}
