"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { isEn, tr } from "@/lib/i18n";
import Label from "../../stadium/Label";
import type { CampusCtx } from "../types";
import { buildCampus, minaretLandmark, signPylon, waterTower, type WallKey } from "./build/buildings";
import { lerpHex, mergeAll } from "./build/geom";
import { arcade, residenceFacade, windowBand } from "./build/textures";

const WALL_KEYS: WallKey[] = ["academic", "arcade", "residence", "plain", "mosque"];

/**
 * Campus buildings and landmarks. Footprints are extruded and merged per
 * facade type (one draw call each), with a cornice/parapet ring, a recessed
 * roof, rooftop plant, arcades and window bands painted from small canvases.
 */
/** `labelsOnly`: the real campus draws the blocks; keep just the gathering label. */
export default function Buildings({ ctx, labelsOnly = false }: { ctx: CampusCtx; labelsOnly?: boolean }) {
  const { campus, palette: p, night, shot, gatheringId, accent } = ctx;
  const st = ctx.data.stadium;

  const built = useMemo(() => buildCampus(campus, st, gatheringId), [campus, st, gatheringId]);
  useEffect(
    () => () => {
      WALL_KEYS.forEach((k) => built.walls[k]?.dispose());
      built.roofs?.dispose();
      built.caps?.dispose();
      built.accentCap?.dispose();
    },
    [built],
  );

  const tex = useMemo(
    () => ({ win: windowBand(), winMask: windowBand(true), res: residenceFacade(), resMask: residenceFacade(true), arc: arcade() }),
    [],
  );
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);

  const mats = useMemo(() => {
    const lit = night ? "#ffd8a0" : "#000000";
    const glow = night ? 0.22 : 0;
    const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...extra });
    return {
      academic: std(p.building, { map: tex.win, emissive: lit, emissiveMap: tex.winMask, emissiveIntensity: glow }),
      arcade: std(p.building, { map: tex.arc }),
      residence: std(lerpHex(p.building, p.buildingRoof, 0.55), { map: tex.res, emissive: lit, emissiveMap: tex.resMask, emissiveIntensity: glow * 1.2 }),
      plain: std(lerpHex(p.building, p.buildingDim, 0.45)),
      mosque: std(lerpHex(p.building, p.buildingRoof, 0.7)),
      roof: std(lerpHex(p.buildingRoof, p.buildingDim, 0.55)),
      cap: std(p.buildingRoof),
      accent: std(accent),
      unit: std(lerpHex(p.buildingDim, "#7d878c", night ? 0.15 : 0.3)),
      tower: std(night ? p.buildingRoof : "#f2eee6", { roughness: 0.8 }),
      trim: std(lerpHex(p.petrol, p.building, 0.2), { side: THREE.DoubleSide }),
    };
  }, [p, night, accent, tex]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  /* rooftop plant */
  const units = useRef<THREE.InstancedMesh>(null);
  const unitGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  useEffect(() => () => unitGeo.dispose(), [unitGeo]);
  useLayoutEffect(() => {
    const m = units.current;
    if (!m) return;
    built.units.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [built]);

  /* landmarks */
  const marks = useMemo(() => {
    const body: THREE.BufferGeometry[] = [];
    const trim: THREE.BufferGeometry[] = [];
    const stone: THREE.BufferGeometry[] = [];
    const labels: { text: string; pos: [number, number, number] }[] = [];
    for (const l of campus.landmarks ?? []) {
      if (l.kind === "tower") {
        const t = waterTower(l.x, l.y);
        body.push(t.body);
        trim.push(t.trim);
        labels.push({ text: isEn() ? l.en || "Water tower" : l.label || "برج المياه", pos: [l.x, 72, -l.y] });
      } else if (l.kind === "minaret") stone.push(...minaretLandmark(l.x, l.y));
      else trim.push(...signPylon(l.x, l.y));
    }
    return { body: mergeAll(body), trim: mergeAll(trim), stone: mergeAll(stone), labels };
  }, [campus.landmarks]);
  useEffect(
    () => () => {
      marks.body?.dispose();
      marks.trim?.dispose();
      marks.stone?.dispose();
    },
    [marks],
  );

  /* labels: gathering building (gold) on arrival shots, a few named buildings on the wide shots */
  const labels = useMemo(() => {
    const en = isEn();
    const wide = shot === "overview" || shot === "parking";
    const out: { key: string; text: string; pos: [number, number, number]; mine: boolean }[] = [];
    const mine = built.infos.find((b) => b.id === gatheringId);
    if (mine && (shot === "overview" || shot === "buses" || shot === "gate")) {
      const name = en ? mine.en || tr(mine.label ?? "") : (mine.label ?? "");
      out.push({ key: mine.id, text: en ? `Gather here · ${name}` : `تجمّعك هنا · ${name}`, pos: [mine.at.x, mine.top + 7, -mine.at.y], mine: true });
    }
    if (wide && !labelsOnly) {
      const named = built.infos
        .filter((b) => b.label && b.id !== gatheringId)
        .sort((a, b) => b.area - a.area)
        .slice(0, 6 - out.length);
      for (const b of named) {
        out.push({ key: b.id, text: en ? b.en || tr(b.label!) : b.label!, pos: [b.at.x, b.top + 5, -b.at.y], mine: false });
      }
    }
    return out;
  }, [built, shot, gatheringId, labelsOnly]);

  if (labelsOnly)
    return (
      <group>
        {labels.map((l) => (
          <Label key={l.key} text={l.text} position={l.pos} bg={l.mine ? p.you : "#ffffff"} fg={l.mine ? p.petrol : "#3f4a50"} size={l.mine ? 0.036 : 0.03} />
        ))}
      </group>
    );

  return (
    <group>
      {WALL_KEYS.map((k) => {
        const g = built.walls[k];
        return g ? <mesh key={k} geometry={g} material={mats[k]} /> : null;
      })}
      {built.roofs && <mesh geometry={built.roofs} material={mats.roof} />}
      {built.caps && <mesh geometry={built.caps} material={mats.cap} />}
      {built.accentCap && <mesh geometry={built.accentCap} material={mats.accent} />}
      {built.units.length > 0 && <instancedMesh key={built.units.length} ref={units} args={[unitGeo, mats.unit, built.units.length]} />}

      {marks.body && <mesh geometry={marks.body} material={mats.tower} />}
      {marks.trim && <mesh geometry={marks.trim} material={mats.trim} />}
      {marks.stone && <mesh geometry={marks.stone} material={mats.cap} />}

      {labels.map((l) => (
        <Label key={l.key} text={l.text} position={l.pos} bg={l.mine ? p.you : "#ffffff"} fg={l.mine ? p.petrol : "#3f4a50"} size={l.mine ? 0.036 : 0.03} />
      ))}
      {shot === "overview" &&
        marks.labels.map((l, i) => <Label key={`lm${i}`} text={l.text} position={l.pos} bg="#ffffff" fg={p.petrol} size={0.03} />)}
    </group>
  );
}
