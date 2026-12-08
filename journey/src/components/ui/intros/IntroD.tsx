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

const stops = [
  [403, 181],
  [341, 148],
  [278, 181],
  [215, 148],
  [151, 181],
  [99, 151],
] as const;
const route = stops.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ");
const distances = [0];
for (let i = 1; i < stops.length; i++) {
  distances.push(distances[i - 1] + Math.hypot(stops[i][0] - stops[i - 1][0], stops[i][1] - stops[i - 1][1]));
}
const total = distances[distances.length - 1];
const css = `
.g57-d .gd-ink {stroke:var(--college);transition:stroke 220ms, stroke-dashoffset 370ms cubic-bezier(.2,.75,.25,1);}
.g57-d .gd-marker {transform:translate(var(--x),var(--y));transition:transform 370ms cubic-bezier(.2,.75,.25,1);}
.g57-d .gd-stop {fill:var(--tile);transition:fill 200ms;}
.g57-d .gd-college {fill:var(--college);transition:fill 220ms;}
.g57-d .gd-flag {transform:scaleY(.15);}
.g57-d .gd-label {opacity:0;}
.g57-d[data-stage=graduate] .gd-label {opacity:1;animation:gd-label 3s both;}
@keyframes gd-label {0%,89% {opacity:0;} 100% {opacity:1;} }
.g57-d[data-stage=graduate] .gd-marker {transform:translate(99px,151px);animation:gd-walk 3s linear both;}
.g57-d[data-stage=graduate] .gd-ink {stroke-dashoffset:0;animation:gd-trace 3s linear both;}
.g57-d[data-stage=graduate] .gd-flag {transform:scaleY(1);animation:gd-unfurl 3s both;}
@keyframes gd-walk {
  0%,7% {transform:translate(403px,181px);} 24% {transform:translate(341px,148px);}
  41% {transform:translate(278px,181px);} 58% {transform:translate(215px,148px);}
  75% {transform:translate(151px,181px);} 90%,100% {transform:translate(99px,151px);}
}
@keyframes gd-trace {0%,7% {stroke-dashoffset:100;} 75% {stroke-dashoffset:17.4255;} 90%,100% {stroke-dashoffset:0;} }
@keyframes gd-unfurl {0%,62% {transform:scaleY(.15);} 78% {transform:scaleY(.36);} 95% {transform:scaleY(1.04);} 100% {transform:scaleY(1);} }
.g57-d[data-g57-rest] * {animation:none!important;transition:none!important;}
@media(prefers-reduced-motion:reduce) {
  .g57-d * {animation:none!important;transition:none!important;}
  .g57-d[data-stage=arrive] .gd-marker {transform:translate(151px,181px);}
  .g57-d[data-stage=arrive] .gd-ink {stroke-dashoffset:17.4255;}
  .g57-d[data-stage=arrive] .gd-stop {fill:#00573F;}
}
`;

function Palm({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + scale + ")"}>
      <path d="M-3 1L-1 -42H2L4 1Z" fill="#66727A" />
      <path d="M-1 -7L2 -10M-1 -17L2 -20M-1 -27L2 -30" stroke="#F6F2E9" strokeWidth="1.1" />
      <path
        d="M0 -39Q-15 -57 -30 -46Q-14 -49 0 -38Q-22 -45 -28 -28Q-15 -39 0 -37Q-10 -34 -12 -16Q-4 -31 1 -37Q12 -32 16 -18Q17 -34 3 -39Q19 -39 29 -28Q22 -46 3 -40Q16 -50 30 -45Q19 -57 2 -41Q9 -57 7 -62Q-1 -53 0 -39Z"
        fill="#00573F"
      />
      <path d="M1 -39Q-4 -57 -17 -60Q-10 -56 1 -39Q13 -49 25 -48Q15 -53 1 -39Z" fill="#008540" />
    </g>
  );
}

// Stage Route — an architectural route read from right to left, ending on the dais.
export default function IntroD({ stage, step, color, onDone }: GradWalkProps): JSX.Element {
  const ref = useWelcomeCue(stage, onDone);
  const id = "gd" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const index = questionIndex(step);
  const [x, y] = stops[index];
  const style: BannerStyle = {
    ...frame,
    background: "#E5EDF0",
    "--college": color ?? GREEN,
    "--x": x + "px",
    "--y": y + "px",
  };
  return (
    <svg
      ref={ref}
      className="g57-d aspect-[9/5] w-full overflow-hidden"
      viewBox="0 0 450 250"
      aria-hidden="true"
      focusable="false"
      data-stage={stage}
      style={style}
    >
      <style>{css}</style>
      <defs>
        <pattern id={id + "paving"} width="46" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 0L46 24M0 24L46 0" fill="none" stroke="#66727A" strokeWidth=".65" opacity=".25" />
        </pattern>
      </defs>
      <rect width="450" height="250" fill="#E5EDF0" />
      <path d="M0 83L71 48L114 60L190 34L254 61L313 45L360 68L425 47L450 58V136H0Z" fill="#DDE1E6" />
      <path d="M0 102L74 77L130 93L230 64L308 88L382 63L450 85V142H0Z" fill="#E6F3EC" />
      <path d="M0 112L116 98L246 111L372 94L450 110V250H0Z" fill="#F6F2E9" />
      <path d="M0 163L140 102L279 127L361 102L450 129V250H0Z" fill={"url(#" + id + "paving)"} />
      {/* Pointed arcade. Its oblique local axes follow one edge of the plaza. */}
      <g transform="matrix(1 .20 0 1 235 62)">
        <path d="M0 0L19 -12H132L114 0Z" fill="#F6F2E9" stroke="#66727A" strokeWidth=".8" />
        <path d="M114 0L132 -12V37L114 50Z" fill="#DDE1E6" stroke="#66727A" strokeWidth=".8" />
        <path d="M0 0H114V50H0Z" fill="#F6F2E9" stroke="#66727A" strokeWidth=".9" />
        <path d="M0 6H114" stroke="#66727A" strokeWidth=".7" />
        {[6, 34, 62, 90].map((k) => (
          <g key={k} transform={"translate(" + k + " 0)"}>
            <path d="M0 50V31Q0 22 10 14Q20 22 20 31V50Z" fill="#66727A" />
            <path d="M3 50V32Q3 24 12 17Q20 24 20 32V50Z" fill="#003E51" />
          </g>
        ))}
      </g>
      <Palm x={386} y={127} scale={0.89} />
      <Palm x={414} y={126} scale={0.59} />
      <Palm x={179} y={99} scale={0.63} />
      {/* Raised stage, roof fascia and three stone treads. */}
      <g strokeLinejoin="round">
        <path d="M28 134L93 100L160 133L96 168Z" fill="#E6F3EC" stroke="#66727A" strokeWidth=".9" />
        <path d="M28 134L96 168V177L28 143Z" fill="#DDE1E6" stroke="#66727A" strokeWidth=".8" />
        <path d="M96 168L160 133V142L96 177Z" fill="#F6F2E9" stroke="#66727A" strokeWidth=".8" />
        <path
          d="M94 164L145 137L152 141L100 169ZM100 170L152 142L159 146L107 175ZM107 176L159 148L166 152L114 181Z"
          fill="#F6F2E9"
          stroke="#66727A"
          strokeWidth=".75"
        />
        <path d="M38 65L88 38L142 64V123L94 148L38 120Z" fill="#00573F" />
        <path d="M38 65L88 38V96L38 123Z" fill="#003E51" />
        <path d="M45 71V115M53 67V112M61 62V108M69 58V104M77 54V101" stroke="#E6F3EC" opacity=".31" />
        <g transform="matrix(1 -.52 0 1 102 99)">
          <g className="gd-flag">
            <path d="M0 0H40V40L34 46H6L0 40Z" fill="#F6F2E9" />
            <path className="gd-college" d="M3 2H37V38L32 43H8L3 38Z" />
            <path d="M8 7H32V31H8Z" fill="#F6F2E9" />
            <text
              className="gd-label"
              x="20"
              y="26"
              textAnchor="middle"
              fill="#00573F"
              fontWeight="700"
              fontSize="18"
            >
              ٥٧
            </text>
            <path d="M8 35H32" stroke="#F6F2E9" />
          </g>
        </g>
        <path d="M34 64L86 36L149 66L96 94Z" fill="#F6F2E9" stroke="#66727A" strokeWidth="1" />
        <path d="M34 64L96 94V100L34 70Z" fill="#DDE1E6" stroke="#66727A" strokeWidth=".9" />
        <path d="M96 94L149 66V72L96 100Z" fill="#E6F3EC" stroke="#66727A" strokeWidth=".9" />
        <path d="M35 68V130L39 132V70Z" fill="#3F4A50" />
        <path d="M94 98V157L98 159V98Z" fill="#3F4A50" />
      </g>
      <path d={route} fill="none" stroke="#DDE1E6" strokeWidth="9" strokeLinejoin="round" />
      <path d={route} fill="none" stroke="#66727A" strokeWidth="1.3" strokeDasharray="3 4" />
      <path
        className="gd-ink"
        d={route}
        fill="none"
        pathLength="100"
        strokeWidth="4.2"
        strokeDasharray="100 100"
        strokeLinecap="butt"
        strokeLinejoin="round"
        strokeDashoffset={100 * (1 - distances[index] / total)}
      />
      {stops.slice(0, 5).map(([sx, sy], n) => (
        <g key={n} transform={"translate(" + sx + " " + sy + ")"}>
          <path
            className="gd-stop"
            style={{ "--tile": n <= index || stage === "graduate" ? "#00573F" : "#F6F2E9" } as BannerStyle}
            d="M-2 -5H2L6 -2V2L2 5H-2L-6 2V-2Z"
            stroke="#66727A"
            strokeWidth=".9"
          />
        </g>
      ))}
      <g className="gd-marker">
        <path d="M0 1L-10 -10V-21L-5 -26H5L10 -21V-10Z" fill="#003E51" stroke="#F6F2E9" strokeWidth="2" />
        <path
          className="gd-college"
          d="M-4 -21H4L6 -19V-15L4 -13H-4L-6 -15V-19Z"
          stroke="#F6F2E9"
          strokeWidth="1.2"
        />
      </g>
    </svg>
  );
}
