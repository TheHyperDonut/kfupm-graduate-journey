"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { canUse3D } from "@/lib/webgl";
import GradWalk2D from "./GradWalk2D";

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

/** 3D scene where WebGL is available, the flat SVG version everywhere else. */
export default function GradWalk(props: GradWalkProps) {
  const reduce = !!useReducedMotion();
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");
  useEffect(() => setMode(canUse3D() ? "3d" : "2d"), []);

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
