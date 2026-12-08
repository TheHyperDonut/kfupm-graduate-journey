"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { useFlag } from "@/lib/flags";
import { canUse3D } from "@/lib/webgl";
import CalmIntro from "./CalmIntro";
import GradWalk2D from "./GradWalk2D";
import IntroA from "./intros/IntroA";
import IntroB from "./intros/IntroB";
import IntroC from "./intros/IntroC";
import IntroD from "./intros/IntroD";
import IntroE from "./intros/IntroE";

export interface GradWalkProps {
  stage: "arrive" | "graduate";
  step?: number;
  female?: boolean;
  color?: string;
  onDone?: () => void;
}

const Scene3D = dynamic(() => import("./GradWalk3D"), { ssr: false, loading: () => null });

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** 3D scene where WebGL is available, the flat SVG version everywhere else; a still card with calm-intro; one of the flat banners with intro-a..e. */
export default function GradWalk(props: GradWalkProps) {
  const reduce = !!useReducedMotion();
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");
  useEffect(() => setMode(canUse3D() ? "3d" : "2d"), []);
  const calm = useFlag("calm-intro");
  // flat banner designs to compare on the live site; the first one switched on wins
  const intro = [
    [useFlag("intro-a"), IntroA],
    [useFlag("intro-b"), IntroB],
    [useFlag("intro-c"), IntroC],
    [useFlag("intro-d"), IntroD],
    [useFlag("intro-e"), IntroE],
  ].find(([on]) => on)?.[1] as ((p: GradWalkProps) => ReactNode) | undefined;

  if (intro) {
    const Intro = intro;
    return <Intro {...props} />;
  }
  if (calm) return <CalmIntro {...props} />;
  if (mode === "2d") return <GradWalk2D {...props} />;
  return (
    <div className="aspect-[9/5] w-full overflow-hidden bg-[#e7eef0]" aria-hidden="true">
      {mode === "3d" && (
        <Fallback fallback={<GradWalk2D {...props} />}>
          <Scene3D {...props} still={reduce} />
        </Fallback>
      )}
    </div>
  );
}
