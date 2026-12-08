"use client";

import { useId, useLayoutEffect, useRef, type CSSProperties, type JSX } from "react";
import { useLang } from "@/lib/i18n";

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
.g57-e .ge-accent { fill:var(--college); transition:fill 220ms ease-out; }
.g57-e .ge-scene { opacity:0; transition:opacity 300ms ease-in-out; }
.g57-e[data-stage=arrive] [data-active=true] { opacity:1; }
.g57-e .ge-wave-ink { transform:scaleX(var(--played));transform-origin:428px 205px;transition:transform 320ms ease-in-out; }
.g57-e .ge-reply { opacity:0; }
.g57-e .ge-family { opacity:1; }
.g57-e[data-stage=graduate] .ge-scene { transition:none; }
.g57-e[data-stage=graduate] .ge-home { animation:ge-home 3s linear both; }
.g57-e[data-stage=graduate] .ge-night { animation:ge-night 3s linear both; }
.g57-e[data-stage=graduate] .ge-stage { opacity:1;animation:ge-stage 3s ease-in-out both; }
.g57-e[data-stage=graduate] .ge-family { opacity:0;animation:ge-family 3s ease-in-out both; }
.g57-e[data-stage=graduate] .ge-reply { opacity:1;animation:ge-reply 3s ease-out both; }
.g57-e[data-stage=graduate] .ge-wave-ink { transform:scaleX(1);animation:ge-listen 3s linear both; }
@keyframes ge-home { 0%,30% {opacity:1} 39%,100% {opacity:0} }
@keyframes ge-night { 0%,29% {opacity:0} 39%,55% {opacity:1} 68%,100% {opacity:0} }
@keyframes ge-stage { 0%,54% {opacity:0} 68%,100% {opacity:1} }
@keyframes ge-family { 0%,54% {opacity:1} 70%,100% {opacity:0} }
@keyframes ge-reply { 0%,77% {opacity:0;transform:translateY(4px)} 100% {opacity:1;transform:none} }
@keyframes ge-listen { 0% {transform:scaleX(.21)} 65%,100% {transform:scaleX(1)} }
.g57-e[data-g57-rest] * { animation:none!important;transition:none!important; }
@media(prefers-reduced-motion:reduce) {
  .g57-e * { animation:none!important;transition:none!important; }
  .g57-e[data-stage=arrive] .ge-scene {opacity:0;}
  .g57-e[data-stage=arrive] .ge-ready {opacity:1;}
  .g57-e .ge-wave-ink {transform:scaleX(1);}
}
`;

// Repeated objects tie the memories together. All coordinates below belong to
// a 198 × 224 illustration; its outer mat and the type stay still during a cut.
function Satchel() {
  return (
    <g strokeLinejoin="round">
      <path d="M-11 -56Q-13 -72 0 -73Q11 -73 12 -61" fill="none" stroke="#21272A" strokeWidth="5" />
      <path d="M19 -51Q41 -53 37 -17Q34 -6 23 -2" fill="none" stroke="#3F4A50" strokeWidth="6" />
      <path
        d="M-37 -6L-34 -41Q-31 -63 -8 -65L7 -65Q26 -64 29 -44L33 -3L26 3H-28Z"
        fill="#003E51"
        stroke="#21272A"
        strokeWidth="1.4"
      />
      <path d="M14 -63Q23 -58 24 -44L29 1H23L19 -42Q18 -57 10 -63Z" fill="#3F4A50" />
      <path d="M-26 -39Q-24 -56 -8 -58H4Q14 -58 17 -47" stroke="#E5EDF0" strokeWidth="1.3" fill="none" />
      <path
        d="M-27 -19L-22 -27H11L18 -22L19 -6H-28Z"
        className="ge-accent"
        stroke="#E5EDF0"
        strokeWidth="1.15"
      />
      <path d="M-24 -23H13M-14 -23V-17" stroke="#F6F2E9" fill="none" strokeWidth="1.4" />
      <path d="M-11 -49H2L5 -46V-40H-13V-47Z" fill="#E6F3EC" />
      <path d="M-7 -45H0" fill="none" stroke="#66727A" strokeWidth="1" />
    </g>
  );
}

function Palm() {
  return (
    <g>
      <path d="M-2 2L-1 -33H1L3 2Z" fill="#66727A" />
      <path
        d="M0 -32Q-12 -48 -25 -41Q-12 -41 0 -31Q-17 -37 -24 -24Q-10 -32 0 -30Q-8 -26 -8 -15Q-2 -26 1 -30Q11 -26 14 -18Q14 -29 3 -31Q17 -33 23 -23Q20 -36 3 -33Q13 -41 23 -39Q13 -46 2 -34Q7 -44 5 -48Q0 -42 0 -32Z"
        fill="#00573F"
      />
    </g>
  );
}

function Doorway() {
  return (
    <g>
      <path d="M0 0H198V224H0Z" fill="#E6F3EC" />
      <path d="M98 0H174V156H98Z" fill="#E5EDF0" />
      <path d="M97 121L132 108L165 114L181 110V156H97Z" fill="#DDE1E6" />
      <g transform="translate(159 145) scale(.8)">
        <Palm />
      </g>
      <path d="M0 0H86V162L0 190Z" fill="#DDE1E6" />
      <path d="M0 0H11V181L0 185Z" fill="#E5EDF0" />
      <path d="M11 147L81 129V141L11 160Z" fill="#F2F4F8" />
      <path d="M79 0H95V166H79Z" fill="#66727A" />
      <path d="M83 0H91V166H83Z" fill="#F6F2E9" />
      <path d="M166 0H198V174H166Z" fill="#3F4A50" />
      <path d="M93 -10L139 9V136L93 161Z" fill="#00573F" stroke="#003E51" />
      <path
        d="M100 3L132 16V54L100 48ZM100 58L132 61V119L100 135Z"
        fill="none"
        stroke="#E6F3EC"
        strokeOpacity=".55"
        strokeWidth="1.1"
      />
      <path d="M130 76L123 75" stroke="#DAC961" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 175L92 151L169 137L198 149V224H0Z" fill="#E5EDF0" />
      <path d="M93 151L167 137L193 145L116 163Z" fill="#F6F2E9" />
      <path d="M120 160L179 145L198 151L153 214L49 224Z" fill="#F6F2E9" />
      <path d="M0 196L114 167M175 192L198 186M29 224L64 215" fill="none" stroke="#66727A" opacity=".4" />
      <path d="M9 184L85 165L120 182L40 206Z" fill="#E6F3EC" stroke="#66727A" strokeWidth=".8" />
      <g transform="translate(62 183) rotate(-6) scale(.99)">
        <Satchel />
      </g>
      {/* The pair left by the threshold dates the picture to an ordinary morning. */}
      <g transform="translate(122 186) rotate(-9)">
        <path d="M-3 -7L3 -13L13 -10L15 -5L28 -3L31 1L29 4L-3 2Z" fill="#F6F2E9" stroke="#66727A" />
        <path d="M-13 1L-8 -6L3 -4L7 2L18 4L20 8L17 10L-13 7Z" fill="#F6F2E9" stroke="#66727A" />
        <path
          d="M-12 5L17 8M-3 -1L2 0M1 1L6 2M0 0L28 2M7 -7L13 -6"
          fill="none"
          stroke="#66727A"
          strokeWidth="1.1"
        />
      </g>
    </g>
  );
}

function CampusGate() {
  return (
    <g>
      <path d="M0 0H198V224H0Z" fill="#E5EDF0" />
      <path d="M0 148L62 123L98 131L150 104L198 116V178H0Z" fill="#DDE1E6" />
      <g transform="translate(85 155) scale(1.35)">
        <Palm />
      </g>
      <path d="M0 166L198 144V224H0Z" fill="#E6F3EC" />
      <path
        d="M0 0H198V43C175 48 156 62 151 83V149L132 153V87C132 73 115 55 101 49C83 58 68 76 68 93V168L41 176V101C41 81 25 66 0 58Z"
        fill="#F6F2E9"
        stroke="#66727A"
        strokeWidth="1.2"
      />
      <path d="M0 17L198 2M0 23L198 8" stroke="#66727A" opacity=".6" />
      <path
        d="M68 93C68 76 83 58 101 49L108 53C88 63 77 80 77 97V166L68 168ZM151 83C156 62 175 48 198 43V50C175 57 162 70 160 88V146L151 149Z"
        fill="#66727A"
      />
      <path d="M0 176L196 140M0 190L198 150" fill="none" stroke="#66727A" opacity=".6" />
      <path d="M0 201L142 164L198 173L49 224H0Z" fill="#F6F2E9" />
      <path d="M15 175L73 161L88 167L28 183Z" fill="#F6F2E9" stroke="#66727A" />
      <path d="M16 176L28 183L88 168V173L28 190L16 183Z" fill="#00573F" />
      <path d="M24 187V201L28 202V188M78 175V187L82 186V174" fill="#3F4A50" />
      <g transform="translate(49 166) rotate(-7) scale(.43)">
        <Satchel />
      </g>
    </g>
  );
}

function StudyNight() {
  return (
    <g>
      <path d="M0 0H198V224H0Z" fill="#003E51" />
      <path d="M0 17L62 9V103L0 111Z" fill="#21272A" stroke="#66727A" />
      <path d="M11 16V107M0 80L60 71" fill="none" stroke="#66727A" />
      <path d="M31 27Q39 34 47 26Q45 35 38 36Q32 36 31 27Z" fill="#F6F2E9" />
      <path d="M0 102L18 97V88L29 85V95L43 92V83L57 81V100L0 110Z" fill="#3F4A50" />
      <path d="M0 163L198 138V224H0Z" fill="#3F4A50" />
      <path d="M46 88L83 97L157 160L12 183Z" fill="#F6F2E9" />
      <path d="M23 151L24 108L61 60L74 69" fill="none" stroke="#E5EDF0" strokeWidth="5" />
      <path d="M22 151L20 112L55 63" fill="none" stroke="#66727A" strokeWidth="1.4" />
      <path d="M12 153L23 147L37 150L41 154L20 157Z" fill="#66727A" stroke="#DDE1E6" />
      <path d="M57 64L68 56L82 63L90 90L80 98L43 88Z" fill="#00573F" stroke="#E6F3EC" strokeWidth="1.25" />
      <path d="M43 88L81 98L90 90L54 82Z" fill="#DAC961" />
      <path
        d="M36 168L85 151L103 154L133 143L158 153L105 177L80 174L44 182Z"
        fill="#E5EDF0"
        stroke="#21272A"
        strokeWidth="1.1"
      />
      <path
        d="M40 165L83 147Q97 147 102 153Q117 143 133 140L154 151L102 173Q91 169 81 170L44 178Z"
        fill="#F6F2E9"
        stroke="#66727A"
        strokeWidth=".85"
      />
      <path
        d="M102 153L102 173M54 164L81 155M59 167L83 159M112 156L134 147M111 161L140 151"
        fill="none"
        stroke="#66727A"
      />
      <path
        d="M119 167L126 164L122 181L117 177L113 179Z"
        className="ge-accent"
        stroke="#E6F3EC"
        strokeWidth=".7"
      />
      <path d="M122 184L154 164L157 166L126 186L119 188Z" fill="#E6F3EC" stroke="#21272A" />
      <path d="M154 133L153 114L169 112L171 130Q167 137 154 133Z" fill="#DDE1E6" />
      <path d="M170 115Q182 109 177 121Q174 125 171 123" fill="none" stroke="#DDE1E6" strokeWidth="3" />
      <path d="M154 114Q162 109 169 112Q164 118 154 114Z" fill="#21272A" />
    </g>
  );
}

function ProjectBook({ en }: { en: boolean }) {
  return (
    <g>
      <path d="M0 0H198V224H0Z" fill="#E6F3EC" />
      <path d="M0 11L109 0L198 0V24L0 62Z" fill="#F6F2E9" />
      <g transform="translate(98 117) rotate(-13)">
        <path d="M-74 -65H57L70 -55V87H-73Z" fill="#F6F2E9" stroke="#66727A" />
        <path d="M-66 -68H62L70 -61V81H-66Z" fill="#E5EDF0" stroke="#66727A" />
        <path d="M-65 -79H53L62 -71V77H-65Z" fill="#003E51" stroke="#21272A" strokeWidth="1.2" />
        <path d="M-65 -79H-53V77H-65Z" className="ge-accent" stroke="#E6F3EC" strokeWidth="1" />
        <path d="M-44 -61H43M-44 -56H18" stroke="#DAC961" strokeWidth="1.1" />
        <text direction={en ? "ltr" : "rtl"} textAnchor="middle" x="0" y="-15" fontSize={en ? 19 : 24} fontWeight="600" fill="#F6F2E9">
          {en ? "My project" : "مشروعي"}
        </text>
        <path d="M-37 12H33M-37 20H12" stroke="#E6F3EC" strokeWidth="1" />
        <path d="M-37 50L-26 39L-18 47L-4 32L10 44L27 26" fill="none" stroke="#DAC961" strokeWidth="1.4" />
        <path d="M63 -43H72V-30H63ZM63 11H74V23H63Z" fill="#DAC961" />
        <path d="M22 77H33V90L27 86L22 89Z" className="ge-accent" stroke="#F6F2E9" strokeWidth=".8" />
      </g>
      <path d="M172 80L179 77L195 149L192 158L187 151Z" fill="#00573F" stroke="#F6F2E9" />
      <path d="M192 158L191 152L194 151Z" fill="#21272A" />
    </g>
  );
}

function CeremonyClothes({ female }: { female?: boolean }) {
  return (
    <g>
      <path d="M0 0H198V224H0Z" fill="#DDE1E6" />
      <path d="M0 0H164V224H0Z" fill="#E6F3EC" />
      <path d="M14 7H150V218H14Z" fill="none" stroke="#66727A" strokeWidth=".9" />
      <path d="M21 14H144V211H21Z" fill="none" stroke="#66727A" opacity=".45" />
      <path d="M91 21Q101 13 106 22Q109 29 99 34V41" fill="none" stroke="#3F4A50" strokeWidth="2.8" />
      <path
        d="M99 37L149 65L150 70L145 73L101 55L56 75L50 72L52 66Z"
        fill="#F6F2E9"
        stroke="#66727A"
        strokeWidth="1.2"
      />
      <path
        d="M48 65L84 53Q100 60 118 52L150 64L170 93L184 205L165 213L150 166L155 224H41L46 158L34 214L11 206L27 97Z"
        fill="#21272A"
        stroke="#3F4A50"
        strokeWidth="1.3"
      />
      <path
        d="M37 85L44 113L30 195M147 74L141 108L156 192M63 107L54 214M120 98L131 217"
        fill="none"
        stroke="#66727A"
        opacity=".65"
        strokeWidth="1.15"
      />
      {female === undefined ? (
        <g>
          <path d="M83 56L101 63L117 54L124 77L126 224H74L78 78Z" fill="#3F4A50" />
          <path d="M101 63L98 224" stroke="#E5EDF0" strokeWidth="1.3" />
          <path d="M95 76H102V94H95Z" className="ge-accent" stroke="#E5EDF0" />
        </g>
      ) : female ? (
        <g>
          <path d="M84 54Q99 68 118 53L107 74L98 78L87 70Z" fill="#3F4A50" />
          <path
            d="M76 57L90 54L98 82L83 198L68 211L64 192L80 87Z"
            className="ge-accent"
            stroke="#E6F3EC"
            strokeWidth="1"
          />
          <path
            d="M109 57L121 54L130 78L131 191L122 207L114 193L113 86Z"
            className="ge-accent"
            stroke="#E6F3EC"
            strokeWidth="1"
          />
          <path d="M68 190L83 180M115 184L130 174" stroke="#DAC961" strokeWidth="1.5" />
        </g>
      ) : (
        <g>
          <path d="M86 54L98 60L112 54L117 64L107 104L113 224H78L88 124L81 76Z" fill="#F2F4F8" />
          <path d="M85 54L98 62L111 54L108 69L99 72L89 67Z" fill="#E5EDF0" stroke="#66727A" />
          <path d="M99 73V132M102 76V120" fill="none" stroke="#66727A" strokeWidth=".8" />
          <path
            d="M78 55L87 53L83 77L83 135L77 224H67L74 131L74 77ZM109 54L118 52L122 79L120 142L127 224H116L111 142L114 80Z"
            className="ge-accent"
            stroke="#DAC961"
            strokeWidth="1.4"
          />
        </g>
      )}
      <path d="M20 204L34 208M169 205L182 198" stroke="#DAC961" strokeWidth="1.1" />
    </g>
  );
}

function StageMicrophone() {
  return (
    <g>
      <path d="M0 0H198V224H0Z" fill="#E5EDF0" />
      <path d="M0 111L38 93L67 102L130 76L178 91L198 85V145H0Z" fill="#DDE1E6" />
      <path d="M0 124L71 105L118 114L177 96L198 100V150H0Z" fill="#E6F3EC" />
      {/* Front view from KFUPM IAS's dept_in_brief_pic campus photograph. */}
      <g transform="translate(101 4) scale(.202)" strokeLinejoin="round">
        <path d="M14 49L108 14L228 18L302 50Q271 187 258 304Q249 383 249 420V830H68V422Q64 303 42 183Z" fill="#D5AB81"/>
        <path d="M14 49L108 14L116 166L122 292L128 413V830H68V419Q64 304 42 183Z" fill="#B79982"/>
        <path d="M228 18L302 50Q272 178 258 304L249 420V830H209V406L212 293L216 167Z" fill="#C7A184"/>
        <path d="M14 49L21 47L49 182Q71 319 75 422V830H68V422Q63 285 38 172Z" fill="#927965"/>
        <path d="M107 16L113 16L121 166L127 292L132 414V830H127L123 414L118 292L115 166Z" fill="#E3BF96"/>
        <path d="M17 49L108 15L228 19L301 50" fill="none" stroke="#E8C8A5" strokeWidth="6"/>
        <g fill="#514A46">
          {[0,1,2,3,4,5].map(i => <path key={"left"+i} d={`M${25+14*i} ${54-5.1*i}l6 -2 2 10 -6 2Z`}/>)}
          {[0,1,2,3,4,5].map(i => <path key={"front"+i} d={`M${116+19*i} ${23+.55*i}l8 .3 -.5 12 -8 -.3Z`}/>)}
          {[0,1,2,3,4,5].map(i => <path key={"right"+i} d={`M${233+11*i} ${29+4.4*i}l5 2 -2 10 -5 -2Z`}/>)}
          <path d="M91 348L99 346L100 360L92 362ZM226 349L234 351L233 364L225 362Z"/>
        </g>
        <path d="M42 184L116 165L215 167L272 191M60 305L122 290L213 293L258 306M68 420L128 405L209 406L249 417M68 548L128 538L209 539L249 548M68 674L128 667L209 668L249 674" stroke="#997D65" strokeWidth="2.5" opacity=".68" fill="none"/>
        <g transform="translate(165 349)" stroke="#63594E" fill="none">
          {[0,45,90,135,180,225,270,315].map(angle=><path key={angle} transform={`rotate(${angle})`} d="M0 -22v4" strokeWidth="2.6"/>)}
          <path d="M10 -12L0 0L13 15" strokeWidth="5" strokeLinecap="round"/>
        </g>
      </g>
      <g transform="translate(178 140) scale(.60)">
        <Palm />
      </g>
      <path d="M0 144L100 150L198 154V224H0Z" fill="#00573F" />
      <path d="M0 163L144 147L198 153V162L0 186Z" fill="#E6F3EC" />
      <path d="M0 171L152 153L198 156V159L0 180Z" fill="#DAC961" />
      <path d="M0 181L198 159V224H0Z" fill="#003E51" />
      <path d="M119 169L159 164V205L153 213L125 217L119 212Z" fill="#F6F2E9" />
      <path d="M122 170L156 166V204L151 211L127 214L122 210Z" className="ge-accent" />
      <path d="M127 202L151 199" stroke="#F6F2E9" strokeWidth="1.1" />
      {/* One waiting microphone in the foreground. */}
      <path d="M44 226L47 157Q47 142 62 129L76 116" fill="none" stroke="#21272A" strokeWidth="7" />
      <path d="M43 226L45 156Q45 144 56 133" fill="none" stroke="#66727A" strokeWidth="1.3" />
      <g transform="translate(76 112) rotate(43)">
        <path d="M-5 17L-8 -13L7 -14L5 17L2 23H-2Z" fill="#3F4A50" stroke="#21272A" strokeWidth="1.1" />
        <path
          d="M-8 -13C-14 -16 -14 -25 -10 -32C-5 -39 5 -39 10 -32C15 -25 13 -17 8 -13Z"
          fill="#66727A"
          stroke="#21272A"
          strokeWidth="1.3"
        />
        <path
          d="M-10 -28L8 -32M-11 -23L11 -28M-10 -18L12 -23M-6 -15L10 -18M-7 -33L-1 -16M-1 -35L5 -16M5 -34L10 -22"
          stroke="#E5EDF0"
          strokeWidth=".85"
          fill="none"
        />
        <path d="M-8 -13H8V-8H-8Z" fill="#DAC961" />
      </g>
    </g>
  );
}

const voice = [
  5, 8, 5, 12, 19, 11, 6, 15, 27, 19, 9, 6, 12, 23, 36, 28, 14, 8, 5, 8, 13, 21, 13, 8, 6, 14, 24, 32, 19, 10,
  6, 11, 17, 12, 8, 5, 9, 5,
];
const reply = [5, 7, 12, 20, 27, 17, 9, 5, 7, 13, 21, 13, 7, 4];
const photo = "M0 0H185L198 13V224H12L0 212Z";

function soundBars(heights: number[], right: number, mid: number, gap: number) {
  return heights.map((h, i) => `M${right - i * gap} ${mid - h / 2}v${h}`).join(" ");
}

const familyWave = soundBars(voice, 427, 204, 4.9);
const answerWave = soundBars(reply, 426, 204, 5.2);

// A Word Home / طمّنّا — one ordinary voice note, answered years later.
export default function IntroE({ stage, step, female = false, color, onDone }: GradWalkProps): JSX.Element {
  const ref = useWelcomeCue(stage, onDone);
  const id = "ge" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const index = questionIndex(step);
  const known = stage === "graduate" || index >= 2;
  const style: BannerStyle = {
    ...frame,
    background: "#F6F2E9",
    "--college": color ?? GREEN,
    "--played": 0.12 + index * 0.21,
  };
  // one memory per onboarding step, each with its own line; the last one is home's voice note
  const en = useLang() === "en";
  const lines: { small: string; big: [string, string] }[] = en
    ? [
        { small: "From home, day one", big: ["Arrived?", "Text us."] },
        { small: "Prep year", big: ["Which", "hall?"] },
        { small: "3 a.m.", big: ["Major", "tomorrow!"] },
        { small: "Senior project", big: ["Finally", "submitted."] },
        { small: "The night before", big: ["So proud", "of you."] },
      ]
    : [
    { small: "من البيت، أول يوم", big: ["إذا وصلت،", "طمّنّا."] },
    { small: "السنة التحضيرية", big: ["وين", "القاعة؟"] },
    { small: "الساعة ٣ الفجر", big: ["بكرة", "الميجر!"] },
    { small: "مشروع التخرّج", big: ["سلّمناه", "أخيرًا."] },
    { small: "من البيت، قبل الحفل", big: ["فخورين", female ? "فيكِ." : "فيك."] },
      ];
  // text column: RTL hangs from the right edge, LTR starts at the photo's side
  const tx = en ? 240 : 428;
  const line = lines[Math.min(index, lines.length - 1)];
  const memories = [
    { name: "home", picture: <Doorway /> },
    { name: "gate", picture: <CampusGate /> },
    { name: "night", picture: <StudyNight /> },
    { name: "book", picture: <ProjectBook en={en} /> },
    { name: "ready", picture: <CeremonyClothes female={known ? female : undefined} /> },
    { name: "stage", picture: <StageMicrophone /> },
  ];
  return (
    <svg
      ref={ref}
      viewBox="0 0 450 250"
      className="g57-e aspect-[9/5] w-full overflow-hidden"
      style={style}
      data-stage={stage}
      aria-hidden="true"
      focusable="false"
    >
      <style>{css}</style>
      <defs>
        <clipPath id={id + "picture"}>
          <path d={photo} />
        </clipPath>
        <clipPath id={id + "heard"}>
          <rect className="ge-wave-ink" x="239" y="178" width="191" height="48" />
        </clipPath>
      </defs>
      <rect width="450" height="250" fill="#F6F2E9" />
      <g transform="translate(12 13)">
        <g clipPath={"url(#" + id + "picture)"}>
          <rect width="198" height="224" fill="#E5EDF0" />
          {memories.map(({ name, picture }, i) => (
            <g key={name} className={"ge-scene ge-" + name} data-active={index === i}>
              {picture}
            </g>
          ))}
        </g>
        <path d={photo} fill="none" stroke="#66727A" strokeWidth=".8" />
      </g>
      <g direction={en ? "ltr" : "rtl"} textAnchor="start">
        <g className="ge-family">
          <text x={tx} y="55" fontSize={en ? 17 : 19} fill="#3F4A50">
            {line.small}
          </text>
          <path d={en ? "M240 68H259" : "M409 68H428"} stroke="#DAC961" strokeWidth="2" />
          <g fill="#003E51" fontSize={en ? 32 : 36} fontWeight="650">
            <text x={tx} y="113">
              {line.big[0]}
            </text>
            <text x={tx} y="159">
              {line.big[1]}
            </text>
          </g>
          <g stroke="#DDE1E6" strokeWidth="2.8" strokeLinecap="round">
            <path d={familyWave} />
          </g>
          <g clipPath={"url(#" + id + "heard)"} stroke="#00573F" strokeWidth="2.8" strokeLinecap="round">
            <path d={familyWave} />
          </g>
        </g>
        <g className="ge-reply">
          <text x={tx} y="55" fontSize={en ? 17 : 19} fill="#3F4A50">
            {en ? "To home, graduation day" : "للبيت، يوم التخرّج"}
          </text>
          <path d={en ? "M240 68H259" : "M409 68H428"} stroke="#DAC961" strokeWidth="2" />
          <text x={en ? 238 : 431} y="151" fontSize={en ? 48 : 58} fontWeight="650" fill="#00573F">
            {en ? "Made it." : "وصلت."}
          </text>
          <g stroke="#00573F" strokeWidth="3.2" strokeLinecap="round">
            <path d={answerWave} />
          </g>
        </g>
      </g>
    </svg>
  );
}
