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
.g57-b .gb-yarn { opacity:var(--made); transform:translateY(var(--slack)); transition:transform 340ms cubic-bezier(.18,.8,.2,1),opacity 270ms; }
.g57-b .gb-college { fill:var(--college); transition:fill 240ms; }
.g57-b .gb-centre { transform:scale(.80); }
.g57-b .gb-knot { opacity:0; }
.g57-b[data-stage=graduate] .gb-yarn { opacity:1; transform:translateY(0); animation:gb-weave 720ms var(--beat) cubic-bezier(.18,.77,.22,1) both; }
.g57-b[data-stage=graduate] .gb-centre { transform:scale(1); animation:gb-lock 3s both; }
.g57-b[data-stage=graduate] .gb-knot { opacity:1; animation:gb-knot 3s both; }
@keyframes gb-weave { from {opacity:0;transform:translateY(-12px);} to {opacity:1;transform:translateY(0);} }
@keyframes gb-lock { 0%,65% {transform:scale(.8);} 82% {transform:scale(.88);} 95% {transform:scale(1.07);} 100% {transform:scale(1);} }
@keyframes gb-knot { 0%,72% {opacity:0;} 100% {opacity:1;} }
.g57-b[data-g57-rest] * {animation:none!important;transition:none!important;}
@media(prefers-reduced-motion:reduce) {
  .g57-b * {animation:none!important;transition:none!important;}
  .g57-b .gb-yarn {opacity:1;transform:none;}
}
`;

// College Weave — each answer threads two opposite links of an eightfold rosette.
export default function IntroB({ stage, step, color, onDone }: GradWalkProps): JSX.Element {
  const ref = useWelcomeCue(stage, onDone);
  const id = "gb" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const index = questionIndex(step);
  const style: BannerStyle = { ...frame, background: "#003E51", "--college": color ?? GREEN };
  const link = "M-9 -84H9L19 -74V-46L9 -36H-9L-19 -46V-74Z";
  return (
    <svg
      ref={ref}
      className="g57-b aspect-[9/5] w-full overflow-hidden"
      viewBox="0 0 450 250"
      aria-hidden="true"
      focusable="false"
      data-stage={stage}
      style={style}
    >
      <style>{css}</style>
      <defs>
        <pattern id={id + "weft"} width="8" height="6" patternUnits="userSpaceOnUse">
          <path d="M1 1H4M5 4H8" stroke="#E5EDF0" strokeWidth=".8" opacity=".12" />
        </pattern>
        <pattern id={id + "edge"} x="-19" width="38" height="38" patternUnits="userSpaceOnUse">
          <path
            d="M-2 -8H2L8 -2V2L2 8H-2L-8 2V-2ZM16 8H22L30 16V22L22 30H16L8 22V16ZM36 30H40L46 36V40L40 46H36L30 40V36Z"
            stroke="#E6F3EC"
            fill="none"
            opacity=".72"
          />
          <path d="M15 17L17 15H21L23 17V21L21 23H17L15 21Z" fill="#DAC961" />
          <path d="M0 14L5 19L0 24M38 14L33 19L38 24" stroke="#008540" strokeWidth="3" fill="none" />
        </pattern>
      </defs>
      <rect width="450" height="250" fill="#003E51" />
      <rect width="450" height="250" fill={"url(#" + id + "weft)"} />
      {[40, 410].map((x) => (
        <g key={x} transform={"translate(" + x + " 0)"}>
          <rect x="-19" width="38" height="250" fill="#00573F" />
          <rect x="-19" width="38" height="250" fill={"url(#" + id + "edge)"} />
          <path d="M-24 0V250M24 0V250" stroke="#DAC961" opacity=".8" />
          <path d="M-29 0V250M29 0V250" stroke="#E6F3EC" opacity=".5" strokeDasharray="2 4" />
        </g>
      ))}
      <g transform="translate(225 125)">
        {/* The two offset octagons are the warp visible before the coloured threads arrive. */}
        <path d="M-39 -96H39L96 -39V39L39 96H-39L-96 39V-39Z" stroke="#E6F3EC" opacity=".52" fill="none" />
        <path
          d="M-42 -102H42L102 -42V42L42 102H-42L-102 42V-42Z"
          stroke="#DAC961"
          opacity=".65"
          strokeDasharray="2.5 4"
          fill="none"
        />
        {Array.from({ length: 8 }, (_, n) => {
          const pair = n % 4;
          const filled = index > pair;
          const yarnStyle: BannerStyle = {
            "--made": filled ? 1 : 0,
            "--slack": filled ? "0px" : "-9px",
            "--beat": 140 + pair * 460 + "ms",
          };
          return (
            <g key={n} transform={"rotate(" + (90 - n * 45) + ")"} style={yarnStyle}>
              <path d={link} fill="#00573F" stroke="#E6F3EC" strokeWidth="1.2" />
              <path
                d="M-6 -77H6L12 -71V-49L6 -43H-6L-12 -49V-71Z"
                fill="none"
                stroke="#E6F3EC"
                opacity=".54"
                strokeDasharray="2 3"
              />
              <g className="gb-yarn">
                <path
                  d={link}
                  fill={pair % 2 === 0 ? "#E6F3EC" : "#008540"}
                  stroke="#F6F2E9"
                  strokeWidth="1.2"
                />
                <path
                  className="gb-college"
                  d="M-6 -77H6L12 -71V-49L6 -43H-6L-12 -49V-71Z"
                  stroke="#F6F2E9"
                  strokeWidth=".9"
                />
                <path d="M-4 -68H4L7 -65V-56L4 -53H-4L-7 -56V-65Z" fill="#003E51" />
                <path d="M0 -65V-57" stroke="#DAC961" strokeWidth="1.6" />
              </g>
              <path
                d="M-5 -41H5L9 -37V-24L5 -20H-5L-9 -24V-37Z"
                fill="#00573F"
                stroke="#DAC961"
                strokeWidth="1.2"
              />
              <path d="M-2 -37H2V-24H-2Z" fill="#E6F3EC" />
            </g>
          );
        })}
        <g className="gb-centre">
          <path d="M-13 -31H13L31 -13V13L13 31H-13L-31 13V-13Z" fill="#F6F2E9" />
          <path className="gb-college" d="M-11 -27H11L27 -11V11L11 27H-11L-27 11V-11Z" />
          <path d="M-8 -20H8L20 -8V8L8 20H-8L-20 8V-8Z" fill="#003E51" stroke="#F6F2E9" />
          <path d="M-5 -12H5L12 -5V5L5 12H-5L-12 5V-5Z" fill="none" stroke="#DAC961" strokeWidth="1.7" />
          <g className="gb-knot">
            <path d="M-7 -17H7L17 -7V7L7 17H-7L-17 7V-7Z" fill="#DAC961" />
            <text x="0" y="7" textAnchor="middle" fill="#003E51" fontSize="21" fontWeight="700">
              ٥٧
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
}
