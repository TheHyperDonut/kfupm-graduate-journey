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
.g57-c .gc-college {fill:var(--college);transition:fill 220ms;}
.g57-c .gc-screen {transform:translateY(var(--feed));transition:transform 360ms cubic-bezier(.2,.8,.2,1);}
.g57-c .gc-final {opacity:0;}
.g57-c[data-stage=graduate] .gc-screen {transform:translateY(0);animation:gc-feed 3s both;}
.g57-c[data-stage=graduate] .gc-block {animation:gc-register 3s both;}
.g57-c[data-stage=graduate] .gc-keyline {animation:gc-lock 3s both;}
.g57-c[data-stage=graduate] .gc-final {opacity:1;animation:gc-imprint 3s both;}
.g57-c[data-stage=graduate] .gc-before {opacity:0;animation:gc-lift 3s both;}
@keyframes gc-feed {
  0%,10% {transform:translateY(127px);}
  34% {transform:translateY(85px);}
  58% {transform:translateY(45px);}
  83%,100% {transform:translateY(0);}
}
@keyframes gc-register {0%,24% {transform:translate(8px,5px);} 62% {transform:translate(-3px,3px);} 86%,100% {transform:translate(0,0);} }
@keyframes gc-lock {0%,46% {transform:translate(-4px,-2px);} 87%,100% {transform:none;} }
@keyframes gc-lift {0%,64% {opacity:1;} 79%,100% {opacity:0;} }
@keyframes gc-imprint {0%,80% {opacity:0;transform:translateY(4px);} 100% {opacity:1;transform:none;} }
.g57-c[data-g57-rest] * {animation:none!important;transition:none!important;}
@media(prefers-reduced-motion:reduce) {
  .g57-c * {animation:none!important;transition:none!important;}
  .g57-c .gc-screen {transform:translateY(0);}
}
`;

// Batch in Print — the screen progressively inks two hand-drawn Arabic numerals.
export default function IntroC({ stage, step, female = false, color, onDone }: GradWalkProps): JSX.Element {
  const ref = useWelcomeCue(stage, onDone);
  const id = "gc" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const index = questionIndex(step);
  const style: BannerStyle = {
    ...frame,
    background: "#E6F3EC",
    "--college": color ?? GREEN,
    "--feed": 122 - index * 30.5 + "px",
  };
  // The artwork fixes the numeral order irrespective of the surrounding page direction.
  const numerals =
    "M148 51C160 68 196 98 196 132C196 164 174 184 141 184C111 184 89 165 89 138C89 112 111 85 139 57L145 51Z " +
    "M145 89C129 106 114 123 114 138C114 151 125 158 142 158C160 158 170 149 170 135C170 119 157 102 145 89Z " +
    "M203 56L232 51L270 144L309 51L337 55L282 183H258Z";
  const before = stage === "arrive" && index < 2 ? "رحلتنا" : female ? "طالبة" : "طالب";
  return (
    <svg
      ref={ref}
      className="g57-c aspect-[9/5] w-full overflow-hidden"
      viewBox="0 0 450 250"
      aria-hidden="true"
      focusable="false"
      data-stage={stage}
      style={style}
    >
      <style>{css}</style>
      <defs>
        <path id={id + "type"} d={numerals} fillRule="evenodd" clipRule="evenodd" />
        <clipPath id={id + "stencil"}>
          <use href={"#" + id + "type"} />
        </clipPath>
        <pattern
          id={id + "screen"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M0 0V5" stroke="#E6F3EC" strokeWidth="1.25" />
        </pattern>
      </defs>
      <rect width="450" height="250" fill="#E6F3EC" />
      <path d="M28 12H418L432 26V224L418 238H28L16 226V24Z" fill="#00573F" />
      <g fill="none" stroke="#E6F3EC" opacity=".77" strokeWidth="1">
        <path d="M40 43H64M48 34V51M386 43H411M403 34V51M40 200H64M48 192V208M386 200H411M403 192V208" />
        <path d="M41 214H409" />
      </g>
      <g transform="translate(66 32)">
        <path d="M0 0H21V10H0Z" fill="#F6F2E9" />
        <path d="M23 0H44V10H23Z" className="gc-college" stroke="#E6F3EC" strokeWidth=".8" />
        <path d="M46 0H56V10H46Z" fill="#DAC961" />
      </g>
      <text x="350" y="47" fontSize="21" fontWeight="600" textAnchor="middle" direction="rtl" fill="#E6F3EC">
        الدفعة
      </text>
      <g transform="translate(1 5)">
        <g transform="translate(5 4)">
          <use href={"#" + id + "type"} fill="#DAC961" stroke="#DAC961" strokeWidth="2" />
        </g>
        <g className="gc-block">
          <g transform="translate(3 2)">
            <use className="gc-college" href={"#" + id + "type"} stroke="#F6F2E9" strokeWidth="1" />
          </g>
          <use href={"#" + id + "type"} fill="#00573F" />
          <use href={"#" + id + "type"} fill={"url(#" + id + "screen)"} />
          <g clipPath={"url(#" + id + "stencil)"}>
            <g className="gc-screen">
              <rect x="85" y="49" width="260" height="140" fill="#F6F2E9" />
              <path d="M85 52H347" stroke="#DAC961" strokeWidth="3" />
            </g>
          </g>
        </g>
        <use className="gc-keyline" href={"#" + id + "type"} fill="none" stroke="#F6F2E9" strokeWidth="1.6" />
      </g>
      <g direction="rtl" textAnchor="middle" fontSize="18" fontWeight="600" fill="#E6F3EC">
        <text x="76" y="233">
          ٢٠٢٧
        </text>
        <text className="gc-before" x="370" y="233">
          {before}
        </text>
        <text className="gc-final" x="370" y="233">
          {female ? "خريجة" : "خريج"}
        </text>
      </g>
    </svg>
  );
}
