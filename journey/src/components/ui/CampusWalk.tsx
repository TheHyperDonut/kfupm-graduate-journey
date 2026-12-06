"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Student } from "./GradWalk";

/**
 * Onboarding scene: the student enters through the campus gate and, with each
 * answer, walks on to the next campus milestone (tower, library, their
 * college, the stadium). The camera follows, so the campus scrolls past.
 * RTL: walking left is forward. Original flat drawing in the brand palette.
 */
const STOPS = [230, 30, -170, -370, -570]; // student's feet x per step, in world units
const SCREEN_X = 230;

export default function CampusWalk({
  step,
  female = false,
  collegeColor,
  collegeLabel,
}: {
  step: number;
  female?: boolean;
  collegeColor?: string;
  collegeLabel?: string;
}) {
  const reduce = useReducedMotion();
  const s = Math.max(0, Math.min(step, STOPS.length - 1));
  const shift = SCREEN_X - STOPS[s];

  const first = useRef(true);
  const prev = useRef(s);
  const [walking, setWalking] = useState(!reduce);
  const [back, setBack] = useState(false);
  const dur = reduce ? 0 : first.current ? 1.6 : 1;

  useEffect(() => {
    if (reduce) return;
    setBack(s < prev.current);
    prev.current = s;
    setWalking(true);
    const t = setTimeout(() => setWalking(false), dur * 1000);
    first.current = false;
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, reduce]);

  const ease = [0.45, 0, 0.35, 1] as const;
  const milestones = [
    { x: 290, label: "البوابة" },
    { x: 70, label: "البرج" },
    { x: -130, label: "المكتبة" },
    { x: -330, label: collegeLabel ?? "كليتك" },
    { x: -530, label: "الاستاد" },
  ];

  return (
    <svg viewBox="0 0 360 200" className="h-auto w-full" role="img" aria-label={`طالب يمشي في الجامعة، وصل ${milestones[s].label}`}>
      <rect width="360" height="200" fill="#e5edf0" />

      {/* far skyline, slower than the ground (parallax) */}
      <motion.g initial={false} animate={{ x: shift * 0.35 }} transition={{ duration: dur, ease }} fill="#d3dee3">
        {[-260, -120, 20, 160, 300].map((x) => (
          <g key={x}>
            <rect x={x} y="120" width="50" height="48" />
            <rect x={x + 56} y="134" width="34" height="34" />
            <rect x={x + 96} y="112" width="22" height="56" />
          </g>
        ))}
      </motion.g>

      <rect y="168" width="360" height="32" fill="#d9dae4" />
      <rect y="168" width="360" height="2" fill="#c4cad1" />

      <motion.g initial={false} animate={{ x: shift }} transition={{ duration: dur, ease }}>
        {/* path markers on the ground */}
        {Array.from({ length: 28 }, (_, i) => 360 - i * 46).map((x) => (
          <rect key={x} x={x} y="182" width="20" height="3" fill="#c4cad1" />
        ))}

        <Palm x={340} />
        <Gate x={290} />
        <Palm x={150} />
        <Tower x={70} />
        <Palm x={-40} />
        <Library x={-130} />
        <College x={-330} color={collegeColor} />
        <Palm x={-440} />
        <Stadium x={-530} />

        {/* milestone labels */}
        {milestones.map((m, i) => (
          <text
            key={m.label + i}
            x={m.x}
            y="197"
            textAnchor="middle"
            fontSize="14"
            fontWeight={i === s ? 700 : 500}
            fill={i === s ? "#00573f" : i < s ? "#66727a" : "#8a959c"}
          >
            {m.label}
          </text>
        ))}

        {/* the student */}
        <motion.g initial={{ x: reduce ? STOPS[s] : 430 }} animate={{ x: STOPS[s] }} transition={{ duration: dur, ease }}>
          <g transform={`translate(0 169) scale(${back ? -1 : 1} 1)`}>
            <Student walking={walking} gown={false} female={female} />
          </g>
        </motion.g>
      </motion.g>
    </svg>
  );
}

function Palm({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 168)`}>
      <rect x="-2" y="-46" width="4" height="46" fill="#aa8a00" />
      <g fill="#00573f">
        <path d="M0 -46 q-14 -6 -22 4 q10 -8 22 -4 z" />
        <path d="M0 -46 q14 -6 22 4 q-10 -8 -22 -4 z" />
        <path d="M0 -46 q-6 -12 -18 -12 q10 2 18 12 z" />
        <path d="M0 -46 q6 -12 18 -12 q-10 2 -18 12 z" />
      </g>
    </g>
  );
}

function Gate({ x }: { x: number }) {
  return (
    <g transform={`translate(${x - 36} 0)`}>
      <rect x="0" y="74" width="14" height="94" fill="#003e51" />
      <rect x="58" y="74" width="14" height="94" fill="#003e51" />
      <path d="M-6 60 h84 l6 6 v10 l-6 6 h-84 l-6 -6 v-10 z" fill="#003e51" />
      <rect x="-6" y="82" width="84" height="3" fill="#dac961" />
    </g>
  );
}

function Tower({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-6" y="58" width="12" height="110" fill="#003e51" />
      <path d="M-20 30 h40 l8 10 v12 l-8 10 h-40 l-8 -10 v-12 z" fill="#003e51" />
      <rect x="-28" y="44" width="56" height="3" fill="#dac961" />
    </g>
  );
}

function Library({ x }: { x: number }) {
  return (
    <g transform={`translate(${x - 50} 0)`}>
      <path d="M-4 104 h108 l-10 -14 h-88 z" fill="#003e51" />
      <rect x="0" y="104" width="100" height="64" fill="#c9d6dc" />
      {[10, 30, 50, 70, 86].map((cx) => (
        <rect key={cx} x={cx} y="110" width="6" height="58" fill="#e5edf0" />
      ))}
      <rect x="0" y="104" width="100" height="4" fill="#dac961" />
    </g>
  );
}

function College({ x, color }: { x: number; color?: string }) {
  const c = color ?? "#c4cad1";
  return (
    <g transform={`translate(${x - 44} 0)`}>
      <rect x="0" y="96" width="88" height="72" fill="#c9d6dc" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((k) => <rect key={`${r}-${k}`} x={10 + k * 20} y={106 + r * 18} width="10" height="10" fill="#e5edf0" />),
      )}
      <rect x="0" y="96" width="88" height="4" fill={c} />
      {/* flag pole with a pennant in the college colour */}
      <rect x="96" y="70" width="2" height="98" fill="#66727a" />
      <motion.path d="M98 72 h18 v20 l-4 4 h-10 l-4 -4 z" initial={false} animate={{ fill: c }} transition={{ duration: 0.4 }} />
    </g>
  );
}

function Stadium({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-80 168 v-34 l14 -14 h132 l14 14 v34 z" fill="#003e51" />
      {[0, 1, 2].map((r) => (
        <rect key={r} x={-66 + r * 6} y={128 + r * 10} width={132 - r * 12} height="3" fill="#0b5266" />
      ))}
      <rect x="-80" y="134" width="160" height="3" fill="#dac961" />
      {/* floodlights */}
      {[-92, 92].map((fx) => (
        <g key={fx}>
          <rect x={fx - 1.5} y="80" width="3" height="88" fill="#66727a" />
          <rect x={fx - 9} y="72" width="18" height="10" fill="#dac961" />
        </g>
      ))}
    </g>
  );
}
