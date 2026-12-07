"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Original flat illustration (not a logo) of the KFUPM campus: the ribbed water tower
 * that flares into a notched crown, the arcade and palms, in sand tones.
 * "arrive": the student walks toward the tower, one step closer per answer.
 * "graduate": the student passes behind the tower and steps out dressed for the
 * ceremony in their college colour: white thobe, bisht and white shmagh with agal
 * for men (the dress code rules out the red shmagh); gown, sash, hijab and cap for women.
 */
const WALK_MS = 3000;

const TOWER_X = 180;
const GREEN = "#008540";
const SAND = { tower: "#dcc8a2", shade: "#cdb68d", rib: "#bfa77c", wall: "#e0d2b6", arch: "#c9b48c", ground: "#e8dfcc", path: "#f1ebdd" };

export default function GradWalk2D({
  stage,
  step = 0,
  female = false,
  color = GREEN,
  onDone: onFinished,
}: {
  stage: "arrive" | "graduate";
  step?: number;
  female?: boolean;
  /** College colour for the bisht trim or gown sash. */
  color?: string;
  /** Fires once when the graduate steps out dressed. */
  onDone?: () => void;
}) {
  const reduce = useReducedMotion();
  const graduate = stage === "graduate";

  // x of the student's feet; RTL, so walking left is forward
  const from = graduate ? 300 : 400;
  const to = graduate ? 74 : 330 - (Math.min(step, 4) / 4) * 80;
  const first = useRef(true);
  const walkTime = reduce ? 0 : graduate ? WALK_MS / 1000 : first.current ? 1.6 : 0.7;

  const [walking, setWalking] = useState(!reduce);
  const [dressed, setDressed] = useState(!!reduce && graduate);
  const [cheer, setCheer] = useState(false);
  useEffect(() => {
    first.current = false;
    if (!reduce) setWalking(true);
  }, [reduce, to]);

  // swap outfits exactly when the walker is hidden behind the tower shaft
  const onUpdate = (l: { x?: number | string }) => {
    if (graduate && !dressed && Number(l.x) <= TOWER_X) setDressed(true);
  };
  const onDone = () => {
    setWalking(false);
    if (graduate) {
      setDressed(true);
      setCheer(true);
      onFinished?.();
    }
  };

  return (
    <svg
      viewBox="0 0 360 200"
      className="h-auto w-full"
      role="img"
      aria-label={graduate ? "خريج يمر خلف برج الجامعة ويطلع لابس زي التخرج" : "طالب يمشي نحو برج الجامعة"}
    >
      <rect width="360" height="200" fill="#e7eef0" />
      <Arcade />
      <Palm x={38} sway={!reduce} />
      <Palm x={318} sway={!reduce} delay={0.8} />
      <rect y="168" width="360" height="32" fill={SAND.ground} />
      <path d="M0 176 H360 V188 H0 Z" fill={SAND.path} />

      {/* walker (drawn before the tower so they pass behind it) */}
      <motion.g
        initial={{ x: from }}
        animate={{ x: to }}
        transition={{ duration: walkTime, ease: graduate ? "linear" : "easeInOut" }}
        onUpdate={onUpdate}
        onAnimationComplete={onDone}
      >
        <g transform="translate(0 172) scale(1.2)">
          <motion.g animate={cheer && !reduce ? { y: [0, -14, 0, -6, 0] } : { y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
            {!dressed ? <Casual walking={walking} female={female} /> : female ? <Gown walking={walking} color={color} /> : <Bisht walking={walking} color={color} />}
          </motion.g>
          {cheer && !reduce && <Burst color={color} />}
        </g>
      </motion.g>

      <Tower />
    </svg>
  );
}

/* ---------------- scenery ---------------- */

/** The KFUPM water tower: a ribbed shaft that flares into a wide notched crown. */
function Tower() {
  const x0 = TOWER_X - 21;
  const x1 = TOWER_X + 21;
  const body = `M${x0} 172 V82 C${x0} 60 ${TOWER_X - 32} 46 ${TOWER_X - 40} 30 H${TOWER_X + 40} C${TOWER_X + 32} 46 ${x1} 60 ${x1} 82 V172 Z`;
  const ribs = [-14, -7, 0, 7, 14];
  return (
    <g>
      <path d={body} fill={SAND.tower} />
      {/* shaded right half */}
      <path d={`M${TOWER_X} 172 V30 H${TOWER_X + 40} C${TOWER_X + 32} 46 ${x1} 60 ${x1} 82 V172 Z`} fill={SAND.shade} opacity="0.55" />
      {ribs.map((d) => (
        <path
          key={d}
          d={`M${TOWER_X + d} 172 V82 C${TOWER_X + d} 64 ${TOWER_X + d * 1.6} 46 ${TOWER_X + d * 1.85} 30`}
          stroke={SAND.rib}
          strokeWidth="1.2"
          fill="none"
        />
      ))}
      {/* crown */}
      <rect x={TOWER_X - 42} y="25" width="84" height="6" fill={SAND.rib} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={TOWER_X - 42 + i * 11} y="19" width="7" height="7" fill={SAND.tower} />
      ))}
      {/* slit windows */}
      {[52, 96, 132].map((y) => (
        <rect key={y} x={TOWER_X - 1.5} y={y} width="3" height="9" rx="1" fill={SAND.rib} />
      ))}
    </g>
  );
}

/** Campus arcade with pointed arches. */
function Arcade() {
  return (
    <g>
      <rect x="208" y="118" width="152" height="50" fill={SAND.wall} />
      <rect x="204" y="112" width="156" height="7" fill={SAND.arch} />
      {Array.from({ length: 7 }, (_, i) => {
        const x = 216 + i * 21;
        return <path key={i} d={`M${x} 168 V138 Q${x} 126 ${x + 7} 122 Q${x + 14} 126 ${x + 14} 138 V168 Z`} fill={SAND.arch} />;
      })}
      <rect x="0" y="134" width="96" height="34" fill={SAND.wall} />
      <rect x="0" y="129" width="100" height="6" fill={SAND.arch} />
      {Array.from({ length: 4 }, (_, i) => {
        const x = 8 + i * 22;
        return <path key={i} d={`M${x} 168 V150 Q${x} 141 ${x + 6} 138 Q${x + 12} 141 ${x + 12} 150 V168 Z`} fill={SAND.arch} />;
      })}
    </g>
  );
}

function Palm({ x, sway, delay = 0 }: { x: number; sway: boolean; delay?: number }) {
  return (
    <g>
      <path d={`M${x} 170 Q${x - 4} 130 ${x + 2} 96`} stroke="#a88b62" strokeWidth="5" fill="none" strokeLinecap="round" />
      <motion.g
        style={{ transformOrigin: `${x + 2}px 96px` }}
        animate={sway ? { rotate: [-3, 3, -3] } : undefined}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay }}
      >
        {[-150, -110, -70, -30, 10, 200].map((a) => (
          <path
            key={a}
            d={`M${x + 2} 96 q 12 -10 26 -2`}
            stroke="#5f8f5c"
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
            transform={`rotate(${a} ${x + 2} 96)`}
          />
        ))}
      </motion.g>
    </g>
  );
}

/** Celebration as they step out: confetti in the college colour, gold and petrol. */
function Burst({ color }: { color: string }) {
  const bits = Array.from({ length: 12 }, (_, i) => {
    const a = (-150 + (i * 120) / 11) * (Math.PI / 180);
    return { x: Math.cos(a) * (34 + (i % 3) * 10), y: Math.sin(a) * (40 + (i % 4) * 9) - 70, c: i % 3 === 0 ? "#dac961" : i % 3 === 1 ? color : "#003e51", r: (i * 37) % 90 };
  });
  return (
    <g>
      {bits.map((b, i) => (
        <motion.rect
          key={i}
          x="-2.5"
          y="-2.5"
          width="5"
          height="5"
          fill={b.c}
          initial={{ x: 0, y: -70, opacity: 1, rotate: 0 }}
          animate={{ x: b.x, y: [b.y, b.y + 50], opacity: [1, 1, 0], rotate: b.r + 180 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
        />
      ))}
    </g>
  );
}

/* ---------------- figures (feet at 0,0) ---------------- */

const legT = (walking: boolean) =>
  walking ? { duration: 0.32, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut" as const } : { duration: 0.2 };

function Legs({ walking, color = "#373938" }: { walking: boolean; color?: string }) {
  return (
    <>
      <motion.rect x="-6" y="-26" width="5" height="26" rx="2" fill={color} animate={walking ? { rotate: [16, -16] } : { rotate: 0 }} transition={legT(walking)} style={{ transformOrigin: "-3.5px -26px" }} />
      <motion.rect x="1" y="-26" width="5" height="26" rx="2" fill={color} animate={walking ? { rotate: [-16, 16] } : { rotate: 0 }} transition={legT(walking)} style={{ transformOrigin: "3.5px -26px" }} />
    </>
  );
}

function Arms({ walking, color }: { walking: boolean; color: string }) {
  const t = walking ? { duration: 0.32, repeat: Infinity, repeatType: "mirror" as const } : { duration: 0.2 };
  return (
    <>
      <motion.rect x="-15" y="-52" width="5" height="21" rx="2.5" fill={color} animate={walking ? { rotate: [14, -14] } : { rotate: 6 }} transition={t} style={{ transformOrigin: "-12.5px -50px" }} />
      <motion.rect x="10" y="-52" width="5" height="21" rx="2.5" fill={color} animate={walking ? { rotate: [-14, 14] } : { rotate: -6 }} transition={t} style={{ transformOrigin: "12.5px -50px" }} />
    </>
  );
}

const Shadow = () => <ellipse cx="0" cy="0" rx="14" ry="2.5" fill="#21272a" opacity="0.12" />;

/** Front-facing face: two eyes and a small smile. */
function Face({ cy = -62, r = 7.5 }: { cy?: number; r?: number }) {
  return (
    <>
      <circle cx="0" cy={cy} r={r} fill="#c68e6a" />
      <circle cx="-2.7" cy={cy - 0.5} r="1" fill="#21272a" />
      <circle cx="2.7" cy={cy - 0.5} r="1" fill="#21272a" />
      <path d={`M-2.2 ${cy + 3} q2.2 1.8 4.4 0`} stroke="#8a5a40" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    </>
  );
}

function Casual({ walking, female }: { walking: boolean; female: boolean }) {
  return (
    <g>
      <Shadow />
      <Legs walking={walking} />
      <Arms walking={walking} color="#00733a" />
      <rect x="-10" y="-55" width="20" height="31" rx="4" fill={GREEN} />
      <path d="M-7 -55 v14 M7 -55 v14" stroke="#aa8a00" strokeWidth="2.4" />
      {female ? (
        <>
          <path d="M-10 -63 a10 10 0 0 1 20 0 v11 q-10 5 -20 0 z" fill="#21272a" />
          <Face cy={-62} r={6.4} />
        </>
      ) : (
        <>
          <Face />
          <path d="M-7.5 -64 a7.5 7.5 0 0 1 15 0 q-7.5 -3 -15 0 z" fill="#21272a" />
        </>
      )}
    </g>
  );
}

/** White thobe, black bisht with college-colour and gold trim, white shmagh with agal. */
function Bisht({ walking, color }: { walking: boolean; color: string }) {
  return (
    <g>
      <Shadow />
      <Legs walking={walking} color="#f4f4f2" />
      <path d="M-9 -55 h18 l2 52 h-22 z" fill="#f8f8f6" stroke="#dcdde3" strokeWidth="0.8" />
      <Arms walking={walking} color="#2b2320" />
      {/* open bisht over the thobe */}
      <path d="M-14 -56 h9 l-3 53 h-11 z M14 -56 h-9 l3 53 h11 z" fill="#2b2320" />
      <path d="M-5 -56 l-3 53 M5 -56 l3 53" stroke={color} strokeWidth="2.2" />
      <path d="M-6.4 -56 l-3 53 M6.4 -56 l3 53" stroke="#dac961" strokeWidth="0.9" />
      {/* shmagh falling to the shoulders, face, then the agal */}
      <path d="M-11 -66 q11 -13 22 0 l3 14 h-6 l-2 -8 h-12 l-2 8 h-6 z" fill="#ffffff" stroke="#dcdde3" strokeWidth="0.8" />
      <Face cy={-61} r={6.2} />
      <ellipse cx="0" cy="-69" rx="10" ry="2.3" fill="none" stroke="#21272a" strokeWidth="1.8" />
      <ellipse cx="0" cy="-71.4" rx="9" ry="1.9" fill="none" stroke="#21272a" strokeWidth="1.5" />
    </g>
  );
}

/** Black gown with a college-colour sash, black hijab and the cap. */
function Gown({ walking, color }: { walking: boolean; color: string }) {
  return (
    <g>
      <Shadow />
      <Legs walking={walking} color="#21272a" />
      <Arms walking={walking} color="#1d2326" />
      <path d="M-12 -55 h24 l4 52 h-32 z" fill="#1d2326" />
      <path d="M-6 -55 l-2 32 h4 l2 -32 M6 -55 l2 32 h-4 l-2 -32" fill={color} />
      <path d="M-10 -62 a10 10 0 0 1 20 0 v10 q-10 5 -20 0 z" fill="#21272a" />
      <Face cy={-61} r={6.2} />
      <path d="M-15 -71 L0 -77 L15 -71 L0 -65 Z" fill="#21272a" />
      <rect x="-7" y="-70" width="14" height="5" fill="#21272a" />
      <path d="M10 -71 v10" stroke="#dac961" strokeWidth="1.6" />
      <rect x="8.6" y="-62" width="3" height="4" fill="#dac961" />
    </g>
  );
}
