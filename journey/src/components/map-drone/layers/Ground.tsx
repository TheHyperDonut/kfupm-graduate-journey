"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { CampusCtx } from "../types";
import { ccw, flatGeometry, mergeAll } from "./build/geom";
import { desertTexture } from "./build/textures";

/** Margin of open desert around campus.bounds; the scene fog swallows its edge. */
const MARGIN = 3200;
/** Metres per tile of the desert texture; a second, 7.3x larger sample hides the repeat. */
const TILE = 140;

/** Breaks up tiling: the same texture sampled at a much larger scale modulates the colour. */
function macroVariation(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
    {
      float macro = texture2D(map, vMapUv * 0.137 + vec2(0.31, 0.17)).r;
      float mid = texture2D(map, vMapUv * 0.41 + vec2(0.7, 0.4)).r;
      diffuseColor.rgb *= mix(0.9, 1.07, smoothstep(0.78, 0.95, macro)) * mix(0.96, 1.03, mid);
    }`,
  );
}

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

  const sand = useMemo(() => {
    const t = desertTexture();
    t.repeat.set(plane.w / TILE, plane.h / TILE);
    return t;
  }, [plane.w, plane.h]);
  useEffect(() => () => sand.dispose(), [sand]);

  const shapes = useMemo(
    () => ({
      plazas: mergeAll((campus.plazas ?? []).filter((q) => q.length > 2).map((q) => flatGeometry(ccw(q), 0.015))),
      lawns: mergeAll((campus.lawns ?? []).filter((q) => q.length > 2).map((q) => flatGeometry(ccw(q), 0.025))),
    }),
    [campus.plazas, campus.lawns],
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
        <meshStandardMaterial color={p.sand} map={sand} roughness={1} metalness={0} onBeforeCompile={macroVariation} />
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
