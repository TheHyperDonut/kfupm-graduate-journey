"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { isEn } from "@/lib/i18n";
import Label from "../../stadium/Label";
import { GUIDE_SPEED, type GuideRun } from "../guide";
import type { CampusCtx } from "../types";
import { Person, RouteLine } from "./story/actors";
import { angleDelta, newSample, Track } from "./story/track";

/** The graduate walking gate 3 → seat for "وديني لمقعدي"; the camera follows `guide.dist`. */
export default function GuideWalk({
  ctx,
  guide,
  onProgress,
  onArrive,
}: {
  ctx: CampusCtx;
  guide: GuideRun;
  onProgress: (pct: number) => void;
  onArrive: () => void;
}) {
  const track = useMemo(() => new Track(guide.path), [guide.path]);
  const ref = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const st = useMemo(() => ({ s: newSample(), heading: NaN, pct: -1 }), []);
  const cb = useRef({ onProgress, onArrive });
  useEffect(() => {
    cb.current = { onProgress, onArrive };
  });

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (!guide.arrived) {
      guide.dist = ctx.reducedMotion ? guide.len : Math.min(guide.len, guide.dist + GUIDE_SPEED * dt);
      const pct = Math.round((guide.dist / Math.max(1, guide.len)) * 100);
      if (pct !== st.pct) {
        st.pct = pct;
        cb.current.onProgress(pct);
      }
      if (guide.dist >= guide.len) {
        guide.arrived = true;
        cb.current.onArrive();
      }
    }
    const g = ref.current;
    if (!g) return;
    track.at(guide.dist, st.s);
    g.position.set(st.s.x, 0, -st.s.y);
    if (Number.isNaN(st.heading)) st.heading = st.s.a;
    else st.heading += angleDelta(st.heading, st.s.a) * (1 - Math.pow(0.0005, dt));
    g.rotation.y = st.heading;
    if (body.current) body.current.position.y = guide.arrived ? 0 : Math.abs(Math.sin(state.clock.elapsedTime * 9)) * 0.35;
  });

  return (
    <group>
      <RouteLine pts={guide.path} color={ctx.palette.green} reducedMotion={ctx.reducedMotion} width={4} underlayOpacity={0.35} />
      <group ref={ref}>
        <group ref={body}>
          <Person color={ctx.palette.you} cap={ctx.palette.petrol} />
        </group>
        <Label text={isEn() ? "You" : "أنت"} position={[0, 6, 0]} bg={ctx.palette.petrol} fg="#ffffff" size={0.034} />
      </group>
    </group>
  );
}
