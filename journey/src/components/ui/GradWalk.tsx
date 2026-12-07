"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Original flat illustration in the brand palette (not a logo).
 * "arrive": a student walks toward the KFUPM tower, one step closer per answer.
 * "graduate": the student passes behind the tower's base and comes out dressed
 * for the ceremony: white thobe, bisht and white shmagh with agal for men
 * (the dress code rules out the red shmagh); gown, sash, hijab and cap for women.
 */
export const WALK_MS = 3000;

const TOWER_X = 180; // centre of the tower
const BASE_HALF = 34; // half-width of the base block the student passes behind

export default function GradWalk({
  stage,
  step = 0,
  female = false,
  guest = false,
}: {
  stage: "arrive" | "graduate";
  step?: number;
  female?: boolean;
  guest?: boolean;
}) {
  const reduce = useReducedMotion();
  const graduate = stage === "graduate";

  // x of the student's feet. RTL: walking left is "forward".
  const from = graduate ? 268 : 400;
  const to = graduate ? 82 : 330 - (Math.min(step, 5) / 5) * 72;
  const first = useRef(true);
  const walkTime = reduce ? 0 : graduate ? WALK_MS / 1000 : first.current ? 1.6 : 0.7;

  const [walking, setWalking] = useState(!reduce);
  const [dressed, setDressed] = useState(!!reduce && graduate);
  const [cheer, setCheer] = useState(false);
  useEffect(() => {
    first.current = false;
    if (!reduce) setWalking(true);
  }, [reduce, to]);

  // switch outfits exactly when the walker is hidden behind the tower base
  const onUpdate = (l: { x?: number | string }) => {
    if (graduate && !dressed && Number(l.x) <= TOWER_X) setDressed(true);
  };
  const onDone = () => {
    setWalking(false);
    if (graduate) {
      setDressed(true);
      setCheer(true);
    }
  };

  return (
    <svg
      viewBox="0 0 360 200"
      className="h-auto w-full"
      role="img"
      aria-label={graduate ? "خريج يمر خلف برج الجامعة ويطلع لابس زي التخرج" : "طالب يمشي نحو برج الجامعة"}
    >
      {/* sky + ground */}
      <rect width="360" height="200" fill="#e5edf0" />
      <rect y="168" width="360" height="32" fill="#d9dae4" />
      <rect y="168" width="360" height="2" fill="#c4cad1" />

      {/* low skyline */}
      <g fill="#c9d6dc">
        <rect x="14" y="122" width="54" height="46" />
        <rect x="72" y="136" width="38" height="32" />
        <rect x="250" y="130" width="44" height="38" />
        <rect x="300" y="142" width="46" height="26" />
      </g>
      <g fill="#e5edf0">
        {[24, 40, 56].map((x) => (
          <rect key={x} x={x} y="132" width="8" height="10" />
        ))}
        {[260, 276].map((x) => (
          <rect key={x} x={x} y="140" width="8" height="10" />
        ))}
      </g>

      {/* tower shaft and top (behind the student) */}
      <Tower />

      {/* walkers */}
      <motion.g initial={{ x: from }} animate={{ x: to }} transition={{ duration: walkTime, ease: graduate ? "linear" : "easeInOut" }}
        onUpdate={onUpdate}
        onAnimationComplete={onDone}
      >
        <g transform="translate(0 169)">
          {guest && (
            <g transform="translate(20 0) scale(0.72)">
              <Casual walking={walking} female={false} shirt="#00573f" />
            </g>
          )}
          <motion.g animate={cheer && !reduce ? { y: [0, -12, 0, -6, 0] } : { y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
            {!dressed ? <Casual walking={walking} female={female} /> : female ? <Gown walking={walking} /> : <Bisht walking={walking} />}
          </motion.g>
        </g>
      </motion.g>

      {/* tower base in front: the student passes behind it */}
      <TowerBase />
    </svg>
  );
}

function Tower() {
  return (
    <g>
      <rect x={TOWER_X - 7} y="40" width="14" height="60" fill="#003e51" />
      {/* the flared top */}
      <path d={`M${TOWER_X - 7} 44 L${TOWER_X - 26} 28 L${TOWER_X + 26} 28 L${TOWER_X + 7} 44 Z`} fill="#0b5266" />
      <path d={`M${TOWER_X - 30} 22 h60 l4 6 h-68 z`} fill="#003e51" />
      <rect x={TOWER_X - 30} y="18" width="60" height="4" fill="#dac961" />
      <rect x={TOWER_X - 1.5} y="6" width="3" height="12" fill="#003e51" />
    </g>
  );
}

function TowerBase() {
  return (
    <g>
      <path d={`M${TOWER_X - BASE_HALF} 168 V96 l6 -6 h${BASE_HALF * 2 - 12} l6 6 V168 Z`} fill="#003e51" />
      <rect x={TOWER_X - BASE_HALF} y="104" width={BASE_HALF * 2} height="3" fill="#dac961" />
      {[118, 134].map((y) => (
        <rect key={y} x={TOWER_X - 22} y={y} width="44" height="6" fill="#0b5266" />
      ))}
      <rect x={TOWER_X - 8} y="146" width="16" height="22" fill="#0b5266" />
    </g>
  );
}

/* ---------------- figures (feet at 0,0; facing left) ---------------- */

const legT = (walking: boolean) =>
  walking ? { duration: 0.32, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut" as const } : { duration: 0.2 };

function Legs({ walking, color = "#373938" }: { walking: boolean; color?: string }) {
  return (
    <>
      <motion.rect x="-6" y="-26" width="5" height="26" rx="2" fill={color} animate={walking ? { rotate: [18, -18] } : { rotate: 0 }} transition={legT(walking)} style={{ transformOrigin: "-3.5px -26px" }} />
      <motion.rect x="1" y="-26" width="5" height="26" rx="2" fill={color} animate={walking ? { rotate: [-18, 18] } : { rotate: 0 }} transition={legT(walking)} style={{ transformOrigin: "3.5px -26px" }} />
    </>
  );
}

function Arm({ walking, color }: { walking: boolean; color: string }) {
  return (
    <motion.rect
      x="-3"
      y="-52"
      width="5"
      height="22"
      rx="2.5"
      fill={color}
      animate={walking ? { rotate: [-22, 22] } : { rotate: 0 }}
      transition={walking ? { duration: 0.32, repeat: Infinity, repeatType: "mirror" } : { duration: 0.2 }}
      style={{ transformOrigin: "-0.5px -50px" }}
    />
  );
}

const Shadow = () => <ellipse cx="0" cy="0" rx="14" ry="2.5" fill="#21272a" opacity="0.12" />;
const Face = () => (
  <>
    <circle cx="0" cy="-62" r="8" fill="#c68e6a" />
    <circle cx="-3.5" cy="-62" r="1" fill="#21272a" />
  </>
);

function Casual({ walking, female, shirt = "#008540" }: { walking: boolean; female: boolean; shirt?: string }) {
  return (
    <g>
      <Shadow />
      <Legs walking={walking} />
      <rect x="8" y="-50" width="9" height="18" rx="2" fill="#aa8a00" />
      <rect x="-10" y="-54" width="20" height="30" rx="4" fill={shirt} />
      <Arm walking={walking} color="#00733a" />
      <Face />
      {female ? (
        <path d="M-9 -63 a9 9 0 0 1 18 0 v10 h-4 v-9 a5 5 0 0 0 -10 0 v9 h-4 z" fill="#21272a" />
      ) : (
        <path d="M-8 -63 a8 8 0 0 1 16 0 a8 3 0 0 0 -16 0 z" fill="#21272a" />
      )}
    </g>
  );
}

/** White thobe, black bisht with gold trim, white shmagh with black agal. */
function Bisht({ walking }: { walking: boolean }) {
  return (
    <g>
      <Shadow />
      <Legs walking={walking} color="#f4f4f2" />
      {/* thobe */}
      <path d="M-10 -55 h20 l2 52 h-24 z" fill="#f7f7f5" stroke="#d9dae4" strokeWidth="0.8" />
      {/* bisht: open cloak, longer at the back */}
      <path d="M-13 -56 h26 l5 52 h-11 l-3 -46 h-8 l-3 46 h-11 z" fill="#2b2320" />
      <path d="M-5 -56 l-3 52 M5 -56 l3 52" stroke="#dac961" strokeWidth="1.6" fill="none" />
      <path d="M-13 -56 h26" stroke="#dac961" strokeWidth="1.4" />
      <Arm walking={walking} color="#2b2320" />
      {/* shmagh draping to the shoulders, then the agal */}
      <path d="M-11 -66 q11 -12 22 0 l3 14 h-6 l-2 -8 h-12 l-2 8 h-6 z" fill="#ffffff" stroke="#d9dae4" strokeWidth="0.8" />
      <circle cx="0" cy="-61" r="6.5" fill="#c68e6a" />
      <circle cx="-3" cy="-61" r="1" fill="#21272a" />
      <ellipse cx="0" cy="-69" rx="10" ry="2.4" fill="none" stroke="#21272a" strokeWidth="1.8" />
      <ellipse cx="0" cy="-71.5" rx="9" ry="2" fill="none" stroke="#21272a" strokeWidth="1.6" />
    </g>
  );
}

/** Black gown with a green sash, black hijab and the cap. */
function Gown({ walking }: { walking: boolean }) {
  return (
    <g>
      <Shadow />
      <Legs walking={walking} color="#21272a" />
      <path d="M-12 -55 h24 l4 52 h-32 z" fill="#1d2326" />
      <path d="M-6 -55 l-2 30 h4 l2 -30 M6 -55 l2 30 h-4 l-2 -30" fill="#008540" />
      <Arm walking={walking} color="#1d2326" />
      {/* hijab framing the face */}
      <path d="M-10 -62 a10 10 0 0 1 20 0 v9 q-10 5 -20 0 z" fill="#21272a" />
      <circle cx="0" cy="-61" r="6.2" fill="#c68e6a" />
      <circle cx="-3" cy="-61" r="1" fill="#21272a" />
      {/* cap */}
      <path d="M-15 -71 L0 -77 L15 -71 L0 -65 Z" fill="#21272a" />
      <rect x="-7" y="-70" width="14" height="5" fill="#21272a" />
      <path d="M10 -71 v10" stroke="#dac961" strokeWidth="1.6" />
      <rect x="8.6" y="-62" width="3" height="4" fill="#dac961" />
    </g>
  );
}
