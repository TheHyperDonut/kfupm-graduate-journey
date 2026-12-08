"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import type { CampusCtx } from "../types";
import type { Pt } from "@/lib/types";
import { bbox } from "../geo";
import { ccw, flatGeometry, mergeAll, pointInPoly } from "./build/geom";
import { loadCampusMask } from "./RealCampus";

/** Share of a lawn (sampled on a 3 m grid) that lies on a real building, road, car park or the stadium. */
function blockedShare(poly: Pt[], blocked: (x: number, y: number) => boolean): number {
  const bb = bbox(poly);
  let n = 0;
  let hit = 0;
  for (let x = bb.x0 + 1.5; x < bb.x1; x += 3)
    for (let y = bb.y0 + 1.5; y < bb.y1; y += 3) {
      if (!pointInPoly({ x, y }, poly)) continue;
      n++;
      if (blocked(x, y)) hit++;
    }
  return n ? hit / n : 1;
}

/** Margin of open desert around campus.bounds; the scene fog swallows its edge. */
const MARGIN = 3200;
/**
 * Sand ground, paved plazas and lawns. Flat fills; the sand carries a very
 * faint speckle so large open areas do not read as a blank plane.
 */
export default function Ground({ ctx }: { ctx: CampusCtx }) {
  const { campus, palette: p } = ctx;
  const b = campus.bounds;

  const plane = useMemo(() => {
    const w = b.x1 - b.x0 + MARGIN * 2;
    const h = b.y1 - b.y0 + MARGIN * 2;
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(-Math.PI / 2);
    // a few cm below everything else so the stadium field and lawns never z-fight with it from drone height
    g.translate((b.x0 + b.x1) / 2, -0.08, -(b.y0 + b.y1) / 2);
    return { g, w, h };
  }, [b.x0, b.x1, b.y0, b.y1]);
  useEffect(() => () => plane.g.dispose(), [plane]);


  /* plan lawns are schematic: wait for the real footprint and drop any that would paint over a road or building */
  const [mask, setMask] = useState<((x: number, y: number) => boolean) | null>(null);
  useEffect(() => {
    let live = true;
    loadCampusMask(campus).then(
      (m) => live && setMask(() => m),
      () => live && setMask(() => () => false),
    );
    return () => {
      live = false;
    };
  }, [campus]);

  const shapes = useMemo(
    () => ({
      plazas: mergeAll((campus.plazas ?? []).filter((q) => q.length > 2).map((q) => flatGeometry(ccw(q), 0.015))),
      lawns: mask
        ? mergeAll((campus.lawns ?? []).filter((q) => q.length > 2 && blockedShare(q, mask) < 0.2).map((q) => flatGeometry(ccw(q), 0.025)))
        : null,
    }),
    [campus.plazas, campus.lawns, mask],
  );
  useEffect(
    () => () => {
      shapes.plazas?.dispose();
      shapes.lawns?.dispose();
    },
    [shapes],
  );

  return (
    <group>
      <mesh geometry={plane.g}>
        {/* plain white ground (by request); greenery carries the colour */}
        <meshStandardMaterial color={p.sand} roughness={1} metalness={0} />
      </mesh>
      {shapes.plazas && (
        <mesh geometry={shapes.plazas}>
          <meshStandardMaterial color={p.paving} roughness={0.95} metalness={0} />
        </mesh>
      )}
      {shapes.lawns && (
        <mesh geometry={shapes.lawns}>
          <meshStandardMaterial color={p.lawn} roughness={1} metalness={0} />
        </mesh>
      )}
    </group>
  );
}
