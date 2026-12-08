"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { easeInOutCubic } from "../geo";
import type { GuideRun } from "../guide";
import { angleDelta, newSample, Track } from "../layers/story/track";
import type { CampusCtx } from "../types";
import { arrivalFrame, chaseFor, makeChase, marchWide, planFor, type Frame, type ShotStep } from "./shots";

/** Seconds for the first fly-in from high above the campus. */
const ARRIVAL_SECONDS = 2.2;
/** Idle sway: amplitude (radians) and angular frequency; peak speed = A * W, about 1.5 degrees a second. */
const SWAY_A = 10 * (Math.PI / 180);
const SWAY_W = 0.15;

type Mode = "fly" | "hold" | "idle" | "follow" | "user" | "guide";

const UP = new THREE.Vector3(0, 1, 0);

interface DirectorState {
  mode: Mode;
  steps: ShotStep[];
  idx: number;
  hold: number;
  t: number;
  dur: number;
  lift: number;
  fromPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toPos: THREE.Vector3;
  toTarget: THREE.Vector3;
  sway: number;
  offset: THREE.Vector3;
  clamp: THREE.Vector3;
  wide: Frame | null;
  chase: ReturnType<typeof makeChase>;
  shot: string;
  started: boolean;
  userMoved: boolean;
  /* guided walk ("وديني لمقعدي") follow-cam */
  gTrack: Track | null;
  gHere: ReturnType<typeof newSample>;
  gAhead: ReturnType<typeof newSample>;
  gHeading: number;
  gPos: THREE.Vector3;
  gTarget: THREE.Vector3;
}

/**
 * The camera for the one campus scene: an arrival fly-in, drone-like eased flights between
 * shots, a follow-cam for the procession, a slow idle sway, and free orbit / pan / pinch.
 * Any touch hands the camera to the user; "رجّعني" (`recall`) flies back to the shot.
 */
export default function CameraDirector({
  ctx,
  recall,
  onUserMove,
  guide = null,
  onGuideCancel,
}: {
  ctx: CampusCtx;
  recall: number;
  onUserMove: (moved: boolean) => void;
  guide?: GuideRun | null;
  onGuideCancel?: () => void;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((st) => st.camera);
  const size = useThree((st) => st.size);
  const aspect = size.width / Math.max(1, size.height);

  const ctxRef = useRef(ctx);
  const moveRef = useRef(onUserMove);
  const guideRef = useRef(guide);
  const cancelRef = useRef(onGuideCancel);
  useEffect(() => {
    ctxRef.current = ctx;
    moveRef.current = onUserMove;
    guideRef.current = guide;
    cancelRef.current = onGuideCancel;
  });

  // all per-frame state lives in one object; nothing in useFrame allocates
  const state = useRef<DirectorState>({
    mode: "idle",
    steps: [],
    idx: 0,
    hold: 0,
    t: 0,
    dur: 1,
    lift: 0,
    fromPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    sway: 0,
    offset: new THREE.Vector3(),
    clamp: new THREE.Vector3(),
    wide: null,
    chase: makeChase(),
    shot: "",
    started: false,
    userMoved: false,
    gTrack: null,
    gHere: newSample(),
    gAhead: newSample(),
    gHeading: NaN,
    gPos: new THREE.Vector3(),
    gTarget: new THREE.Vector3(),
  });

  // the moves, built once; they only touch the state object, the camera and the controls
  const director = useMemo(() => {
    const setMoved = (m: boolean) => {
      const s = state.current;
      if (s.userMoved === m) return;
      s.userMoved = m;
      moveRef.current(m);
    };

    /** Called when the camera reaches step `s.idx`. */
    const arrive = () => {
      const s = state.current;
      const rm = ctxRef.current.reducedMotion;
      const last = s.idx >= s.steps.length - 1;
      if (!last && !rm) {
        s.mode = "hold";
        s.hold = s.steps[s.idx].hold;
        return;
      }
      if (!last) {
        // reduced motion: cut straight to the settled frame
        s.idx = s.steps.length - 1;
        const c = controls.current;
        if (c) {
          camera.position.copy(s.steps[s.idx].pos);
          c.target.copy(s.steps[s.idx].target);
          c.update();
        }
      }
      s.sway = 0;
      s.mode = ctxRef.current.shot === "march" && !rm ? "follow" : "idle";
    };

    /** Eased flight from where the camera is now to step `i`. */
    const flyTo = (i: number, fixedDur?: number) => {
      const s = state.current;
      const c = controls.current;
      const st = s.steps[i];
      if (!c || !st) return;
      s.idx = i;
      s.fromPos.copy(camera.position);
      s.fromTarget.copy(c.target);
      s.toPos.copy(st.pos);
      s.toTarget.copy(st.target);
      const d = s.fromPos.distanceTo(s.toPos) + s.fromTarget.distanceTo(s.toTarget) * 0.5;
      if (ctxRef.current.reducedMotion || d < 0.05) {
        camera.position.copy(s.toPos);
        c.target.copy(s.toTarget);
        c.update();
        arrive();
        return;
      }
      s.dur = fixedDur ?? THREE.MathUtils.clamp(0.9 + d / 450, 1, 2.5);
      // a drone climbs on long moves; short reframes barely lift
      s.lift = Math.min(260, d * 0.22);
      s.t = 0;
      s.mode = "fly";
    };

    return { setMoved, flyTo, arrive };
  }, [camera]);

  // (re)plan when the shot, the graduate's places, the campus data or the viewport change.
  // ctx itself changes every frame of the march, so only these keys matter.
  const key = [
    ctx.shot,
    ctx.myLot?.id,
    ctx.myBus?.id,
    ctx.zone?.code,
    ctx.seat ? `${ctx.seat.x},${ctx.seat.y}` : "",
    ctx.gatheringId,
    ctx.routes.drive.length,
    ctx.routes.bus.length,
    ctx.routes.exit.length,
    ctx.campus.lots.length,
    ctx.campus.stops.length,
    ctx.campus.bounds.x0,
    ctx.campus.bounds.x1,
    ctx.campus.bounds.y0,
    ctx.campus.bounds.y1,
  ].join("|");

  useEffect(() => {
    const s = state.current;
    const c = controls.current;
    if (!c) return;
    const cx = ctxRef.current;
    s.steps = planFor(cx, aspect);
    s.wide = cx.shot === "march" ? marchWide(cx, aspect) : null;
    if (!s.steps.length) return;

    if (!s.started) {
      // first visit: start high above the campus and fly in
      s.started = true;
      s.shot = cx.shot;
      const a = arrivalFrame(cx, aspect);
      camera.position.copy(a.pos);
      c.target.copy(a.target);
      c.update();
      director.flyTo(0, ARRIVAL_SECONDS);
      return;
    }
    if (s.shot !== cx.shot) {
      // new station: fly over to the new shot
      s.shot = cx.shot;
      director.setMoved(false);
      director.flyTo(0);
      return;
    }
    // same shot, new viewport or data: quietly reframe unless the user has the camera
    if (s.mode === "user" || s.mode === "follow" || s.mode === "hold") return;
    if (s.mode === "fly") {
      // mid-flight (also React's dev double effect): retarget without restarting the flight
      const st = s.steps[Math.min(s.idx, s.steps.length - 1)];
      s.toPos.copy(st.pos);
      s.toTarget.copy(st.target);
      return;
    }
    director.flyTo(Math.min(s.idx, s.steps.length - 1), 0.8);
  }, [key, aspect, camera, director]);

  // "رجّعني": fly back to the settled frame of the shot (the march resumes following)
  const lastRecall = useRef(recall);
  useEffect(() => {
    if (recall === lastRecall.current) return;
    lastRecall.current = recall;
    director.setMoved(false);
    director.flyTo(state.current.steps.length - 1);
  }, [recall, director]);

  // a guided walk starts: ride behind the walker; it stops: fly back to the shot
  const guideRun = guide?.run ?? 0;
  useEffect(() => {
    const s = state.current;
    const g = guideRef.current;
    if (g && guideRun) {
      s.gTrack = new Track(g.path);
      s.gHeading = NaN;
      s.mode = "guide";
      director.setMoved(false);
      return;
    }
    if (s.gTrack) {
      s.gTrack = null;
      if (s.mode !== "user") director.flyTo(Math.max(0, s.steps.length - 1));
    }
  }, [guideRun, director]);

  useFrame((_, rawDt) => {
    const c = controls.current;
    if (!c) return;
    const s = state.current;
    const dt = Math.min(rawDt, 0.05);
    const cx = ctxRef.current;

    switch (s.mode) {
      case "fly": {
        s.t = Math.min(1, s.t + dt / s.dur);
        const e = easeInOutCubic(s.t);
        camera.position.lerpVectors(s.fromPos, s.toPos, e);
        camera.position.y += s.lift * Math.sin(Math.PI * e);
        c.target.lerpVectors(s.fromTarget, s.toTarget, e);
        c.update();
        if (s.t >= 1) director.arrive();
        return;
      }
      case "hold": {
        s.hold -= dt;
        if (s.hold <= 0) director.flyTo(s.idx + 1);
        return;
      }
      case "follow": {
        // ride with the graduate's marcher; between turns, hold the wide stage frame
        const on = chaseFor(cx, s.chase);
        const goalPos = on ? s.chase.pos : s.wide?.pos;
        const goalTarget = on ? s.chase.target : s.wide?.target;
        if (!goalPos || !goalTarget) return;
        const k = 1 - Math.pow(on ? 0.06 : 0.3, dt);
        camera.position.lerp(goalPos, k);
        c.target.lerp(goalTarget, k);
        c.update();
        return;
      }
      case "guide": {
        const g = guideRef.current;
        const tr = s.gTrack;
        if (!g || !tr) {
          s.mode = "idle";
          return;
        }
        tr.at(g.dist, s.gHere);
        tr.at(g.dist + 16, s.gAhead);
        const want = Math.atan2(s.gAhead.y - s.gHere.y, s.gAhead.x - s.gHere.x);
        // ease the heading so corners turn the camera instead of snapping it
        if (Number.isNaN(s.gHeading) || !Number.isFinite(want)) s.gHeading = Number.isFinite(want) ? want : s.gHere.a;
        else if (Math.hypot(s.gAhead.x - s.gHere.x, s.gAhead.y - s.gHere.y) > 0.5) s.gHeading += angleDelta(s.gHeading, want) * (1 - Math.pow(0.002, dt));
        const dx = Math.cos(s.gHeading);
        const dy = Math.sin(s.gHeading);
        if (g.arrived) {
          // settle just behind and above the seat
          s.fromPos.copy(camera.position);
          s.fromTarget.copy(c.target);
          s.toPos.set(s.gHere.x - dx * 14, 11, -(s.gHere.y - dy * 14));
          s.toTarget.set(s.gHere.x, 0.6, -s.gHere.y);
          s.idx = Math.max(0, s.steps.length - 1);
          s.gTrack = null;
          if (cx.reducedMotion) {
            camera.position.copy(s.toPos);
            c.target.copy(s.toTarget);
            c.update();
            s.mode = "idle";
            return;
          }
          s.t = 0;
          s.dur = 1.3;
          s.lift = 0;
          s.mode = "fly";
          return;
        }
        // three.js z = -plan y
        s.gPos.set(s.gHere.x - dx * 16, 9, -(s.gHere.y - dy * 16));
        s.gTarget.set(s.gHere.x + dx * 12, 1.5, -(s.gHere.y + dy * 12));
        const k = 1 - Math.pow(0.02, dt);
        camera.position.lerp(s.gPos, k);
        c.target.lerp(s.gTarget, k);
        c.update();
        return;
      }
      case "idle": {
        if (cx.reducedMotion) return;
        // slow sway around the target so the scene feels alive without drifting off the frame
        const before = Math.sin(s.sway * SWAY_W);
        s.sway += dt;
        const angle = SWAY_A * (Math.sin(s.sway * SWAY_W) - before);
        s.offset.subVectors(camera.position, c.target).applyAxisAngle(UP, angle);
        camera.position.addVectors(c.target, s.offset);
        c.update();
        return;
      }
      case "user": {
        // keep the target on the campus so a pan can never lose the map
        const b = cx.campus.bounds;
        s.clamp.set(
          THREE.MathUtils.clamp(c.target.x, b.x0, b.x1),
          THREE.MathUtils.clamp(c.target.y, 0, 60),
          THREE.MathUtils.clamp(c.target.z, -b.y1, -b.y0),
        );
        if (!s.clamp.equals(c.target)) {
          s.offset.subVectors(s.clamp, c.target);
          camera.position.add(s.offset);
          c.target.copy(s.clamp);
          c.update();
        }
        if (camera.position.y < 3) camera.position.y = 3;
        return;
      }
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      screenSpacePanning={false}
      enableRotate
      enableZoom
      rotateSpeed={0.7}
      panSpeed={0.9}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI / 2.2}
      minDistance={8}
      maxDistance={2300}
      onStart={() => {
        if (state.current.mode === "guide") {
          state.current.gTrack = null;
          cancelRef.current?.();
        }
        state.current.mode = "user";
        director.setMoved(true);
      }}
    />
  );
}
