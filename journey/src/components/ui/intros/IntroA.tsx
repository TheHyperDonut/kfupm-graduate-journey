"use client";

import { useId, useLayoutEffect, useRef, type CSSProperties, type JSX } from "react";

export interface GradWalkProps {
  stage: "arrive" | "graduate";
  step?: number;
  female?: boolean;
  color?: string;
  onDone?: () => void;
}

const GREEN = "#008540";
const CLIMAX_MS = 3000;
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function useWelcomeCue(stage: GradWalkProps["stage"], onDone: GradWalkProps["onDone"]) {
  const svgRef = useRef<SVGSVGElement>(null);
  const callback = useRef(onDone);
  const fired = useRef(false);

  useLayoutEffect(() => {
    callback.current = onDone;
  }, [onDone]);

  // Start the cue at commit, alongside the CSS timeline. Strict Mode can replay
  // this effect while preserving refs; a genuine return to arrive rearms it.
  useLayoutEffect(() => {
    if (stage === "arrive") {
      svgRef.current?.removeAttribute("data-g57-rest");
      fired.current = false;
      return;
    }
    if (fired.current) return;

    const preference = window.matchMedia(MOTION_QUERY);
    // eslint-disable-next-line prefer-const -- assigned after finish() may already have run
    let timer: number | undefined;
    function finish() {
      window.clearTimeout(timer);
      if (fired.current) return;
      fired.current = true;
      svgRef.current?.setAttribute("data-g57-rest", "");
      callback.current?.();
    }
    function onPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) finish();
    }
    if (preference.matches) {
      finish();
      return;
    }
    timer = window.setTimeout(finish, CLIMAX_MS);
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener("change", onPreferenceChange);
    };
  }, [stage]);
  return svgRef;
}

function questionIndex(step = 0) {
  return Number.isFinite(step) ? Math.max(0, Math.min(4, Math.trunc(step))) : 0;
}

type BannerStyle = CSSProperties & { [key: `--${string}`]: string | number };

const frame: CSSProperties = {
  display: "block",
  width: "100%",
  height: "auto",
  aspectRatio: "9 / 5",
  overflow: "hidden",
  fontFamily: "var(--font-plex, 'IBM Plex Sans Arabic'), sans-serif",
};

const css = `
.g57-a .ga-paper { transform: translateY(var(--rise)); transition: transform 420ms cubic-bezier(.2,.78,.2,1); }
.g57-a .ga-lower { transform: translateY(0); }
.g57-a .ga-college { fill: var(--college); transition: fill 240ms; }
.g57-a .ga-sign { opacity: 0; }
.g57-a .ga-edition {opacity:var(--edition);transition:opacity 230ms;}
.g57-a[data-stage=graduate] .ga-edition {opacity:1;}
.g57-a .ga-title { opacity: 1; }
.g57-a .ga-stamp { transform-origin: 0px 36px; }
.g57-a[data-stage=graduate] .ga-paper { transform: translateY(-61px); animation: ga-draw 3s both; }
.g57-a[data-stage=graduate] .ga-lower { transform: translateY(14px); animation: ga-open 3s both; }
.g57-a[data-stage=graduate] .ga-title { opacity: 0; animation: ga-title 3s both; }
.g57-a[data-stage=graduate] .ga-sign { opacity: 1; animation: ga-sign 3s both; }
.g57-a[data-stage=graduate] .ga-stamp { animation: ga-impress 3s both; }
@keyframes ga-draw {
  0%,12% { transform: translateY(-28px); }
  52% { transform: translateY(-44px); }
  83% { transform: translateY(-64px); }
  100% { transform: translateY(-61px); }
}
@keyframes ga-open {
  0%,10% { transform: translateY(0); }
  68% { transform: translateY(16px); }
  100% { transform: translateY(14px); }
}
@keyframes ga-title { 0%,52% { opacity:1; } 70%,100% { opacity:0; } }
@keyframes ga-sign { 0%,67% { opacity:0; } 91%,100% { opacity:1; } }
@keyframes ga-impress { 0%,72% { transform:scale(1); } 83% { transform:scale(.82); } 94% { transform:scale(1.12); } 100% { transform:scale(1); } }
.g57-a[data-g57-rest] * { animation:none!important; transition:none!important; }
@media (prefers-reduced-motion:reduce) {
  .g57-a * { animation:none!important; transition:none!important; }
  .g57-a .ga-edition {opacity:1;}
  .g57-a[data-stage=arrive] .ga-paper { transform:translateY(-54px); }
}
`;

// Family Invitation — a folded envelope with a college-colour seal.
export default function IntroA({ stage, step, color, onDone }: GradWalkProps): JSX.Element {
  const ref = useWelcomeCue(stage, onDone);
  const id = "ga" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const index = questionIndex(step);
  const style: BannerStyle = {
    ...frame,
    background: "#F6F2E9",
    "--college": color ?? GREEN,
    "--edition": index >= 3 ? 1 : 0,
    "--rise": -6 - index * 12 + "px",
  };
  return (
    <svg
      ref={ref}
      className="g57-a aspect-[9/5] w-full overflow-hidden"
      viewBox="0 0 450 250"
      aria-hidden="true"
      focusable="false"
      data-stage={stage}
      style={style}
    >
      <style>{css}</style>
      <defs>
        <pattern
          id={id + "ruling"}
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0V9" stroke="#00573F" strokeWidth="1" opacity=".27" />
        </pattern>
      </defs>
      <rect width="450" height="250" fill="#F6F2E9" />
      {/* Two corners of the stationery underneath, printed with parallel rules. */}
      <path d="M0 0H103L0 103ZM450 250H352L450 152Z" fill="#E6F3EC" />
      <path d="M0 0H90L0 90ZM450 250H365L450 165Z" fill={"url(#" + id + "ruling)"} />
      <path d="M0 110L110 0M342 250L450 142" stroke="#00573F" opacity=".38" fill="none" />
      <g transform="translate(225 136) rotate(-7) scale(.96)">
        <g className="ga-lower">
          <path d="M-118 -26L-7 -93Q0 -98 7 -93L118 -26V71H-118Z" fill="#00573F" />
          <path d="M-108 -26L0 -88L108 -26" stroke="#DAC961" strokeWidth="1.3" fill="none" />
          <path d="M-113 -24L0 -87L113 -24V67H-113Z" fill={"url(#" + id + "ruling)"} />
        </g>
        <g className="ga-paper">
          <path d="M-96 -57L-90 -63H91L97 -57V64H-96Z" fill="#E5EDF0" stroke="#3F4A50" strokeWidth=".8" />
          <path d="M-101 -53L-95 -59H86L92 -53V71H-101Z" fill="#F6F2E9" stroke="#66727A" strokeWidth=".8" />
          <path d="M-94 -50L-91 -53H82L85 -50V62H-94Z" fill="none" stroke="#00573F" strokeWidth=".9" />
          <path d="M-84 -42H-54M45 -42H75" stroke="#DAC961" strokeWidth="2" />
          <g transform="translate(-4 -40)" stroke="#00573F" fill="none" strokeWidth="1.25">
            <path d="M-11 1L0 -4L11 1L0 6ZM-7 4V8Q0 13 7 8V4M11 1V8" />
          </g>
          <g textAnchor="middle" direction="rtl" fill="#00573F" fontSize="24" fontWeight="700">
            <text className="ga-title" x="-4" y="2">
              حفل التخرّج
            </text>
            <text className="ga-sign" x="-4" y="2">
              فرحتنا بكم
            </text>
          </g>
          <path d="M-66 14H59" stroke="#DAC961" strokeWidth="1.3" />
          <text
            className="ga-edition"
            x="-4"
            y="40"
            textAnchor="middle"
            direction="rtl"
            fontSize="19"
            fill="#3F4A50"
          >
            الدفعة ٥٧
          </text>
        </g>
        <g className="ga-lower">
          <path d="M-118 -27L0 34L118 -27V73L112 79H-112L-118 73Z" fill="#00573F" />
          <path d="M-118 -27L0 34L-115 76L-118 73Z" fill="#008540" />
          <path d="M118 -27L0 34L114 77L118 73Z" fill="#003E51" />
          <path className="ga-college" d="M9 30L118 -27V-19L20 34Z" />
          <path d="M12 32L117 -22" fill="none" stroke="#F6F2E9" strokeWidth=".95" />
          <path d="M-115 76L-10 19Q0 13 10 19L115 76L112 79H-112Z" fill="#00573F" />
          <path d="M-113 71L-8 15M9 16L113 71" fill="none" stroke="#DAC961" opacity=".65" strokeWidth="1" />
          <g className="ga-stamp">
            <path d="M-10 13H10L23 26V46L10 59H-10L-23 46V26Z" fill="#F6F2E9" />
            <path className="ga-college" d="M-9 16H9L20 27V45L9 56H-9L-20 45V27Z" />
            <path d="M-7 21H7L15 29V43L7 51H-7L-15 43V29Z" fill="#F6F2E9" />
            <text x="0" y="43" textAnchor="middle" fill="#00573F" fontSize="19" fontWeight="700">
              ٥٧
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
}
