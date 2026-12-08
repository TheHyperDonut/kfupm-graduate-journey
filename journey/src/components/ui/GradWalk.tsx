"use client";

import { useFlag } from "@/lib/flags";
import CalmIntro from "./CalmIntro";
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

/**
 * Banner on onboarding and the welcome screen. Default: "طمّنّا" (intro E), a flat
 * SVG piece that loads instantly. The other designs stay switchable for comparison.
 */
export default function GradWalk(props: GradWalkProps) {
  const calm = useFlag("calm-intro");
  const a = useFlag("intro-a");
  const b = useFlag("intro-b");
  const c = useFlag("intro-c");
  const d = useFlag("intro-d");

  if (a) return <IntroA {...props} />;
  if (b) return <IntroB {...props} />;
  if (c) return <IntroC {...props} />;
  if (d) return <IntroD {...props} />;
  if (calm) return <CalmIntro {...props} />;
  return <IntroE {...props} />;
}
