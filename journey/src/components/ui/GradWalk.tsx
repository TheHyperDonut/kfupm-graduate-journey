"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Original flat illustration in the brand palette.
 * "arrive": a student walks up to the campus gate and waits.
 * "graduate": the student walks through the gate, the backpack becomes a gown
 * and a cap drops onto their head.
 */
export default function GradWalk({ stage, step = 0, female = false }: { stage: "arrive" | "graduate"; step?: number; female?: boolean }) {
  const reduce = useReducedMotion();
  const graduate = stage === "graduate";

  // feet x. RTL: walking toward the left is "forward". Each answered question = a step closer to the gate.
  const from = graduate ? 262 : 400;
  const to = graduate ? 96 : 330 - (Math.min(step, 4) / 4) * 68;
  const first = useRef(true);
  const walkTime = reduce ? 0 : graduate ? 2.2 : first.current ? 1.6 : 0.7;

  const [walking, setWalking] = useState(!reduce);
  const [crossed, setCrossed] = useState(!!reduce && graduate);
  const [capped, setCapped] = useState(!!reduce && graduate);
  useEffect(() => {
    if (reduce) return;
    setWalking(true);
    const timers = [setTimeout(() => setWalking(false), walkTime * 1000)];
    first.current = false;
    if (graduate) {
      timers.push(setTimeout(() => setCrossed(true), walkTime * 1000 * 0.5));
      timers.push(setTimeout(() => setCapped(true), walkTime * 1000 + 150));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graduate, reduce, to]);

  return (
    <svg viewBox="0 0 360 200" className="h-auto w-full" role="img" aria-label={graduate ? "خريج يعبر بوابة الجامعة ويرتدي قبعة التخرج" : "طالب يصل إلى بوابة الجامعة"}>
      {/* sky + ground */}
      <rect width="360" height="200" fill="#e5edf0" />
      <rect y="168" width="360" height="32" fill="#d9dae4" />
      <rect y="168" width="360" height="2" fill="#c4cad1" />

      {/* skyline: tower + low buildings (generic, not a logo) */}
      <g fill="#c9d6dc">
        <rect x="292" y="58" width="10" height="110" />
        <path d="M282 40 h30 l6 9 v8 l-6 9 h-30 l-6 -9 v-8 z" />
        <rect x="18" y="118" width="58" height="50" />
        <rect x="80" y="132" width="40" height="36" />
        <rect x="230" y="128" width="46" height="40" />
      </g>
      <g fill="#e5edf0">
        {[28, 44, 60].map((x) => (
          <rect key={x} x={x} y="128" width="8" height="10" />
        ))}
        {[240, 256].map((x) => (
          <rect key={x} x={x} y="138" width="8" height="10" />
        ))}
      </g>

      {/* the gate: two pillars and an octagon-cropped lintel */}
      <g>
        <rect x="146" y="74" width="14" height="94" fill="#003e51" />
        <rect x="204" y="74" width="14" height="94" fill="#003e51" />
        <path d="M140 60 h84 l6 6 v10 l-6 6 h-84 l-6 -6 v-10 z" fill="#003e51" />
        <rect x="140" y="82" width="84" height="3" fill="#dac961" />
        <motion.rect
          x="160"
          y="85"
          width="44"
          height="83"
          fill="#dac961"
          initial={{ opacity: 0 }}
          animate={{ opacity: graduate && crossed ? [0, 0.35, 0] : 0 }}
          transition={{ duration: 0.7 }}
        />
      </g>

      {/* student */}
      <motion.g initial={{ x: from }} animate={{ x: to }} transition={{ duration: walkTime, ease: "easeInOut" }}>
        <g transform="translate(0 169)">
        <motion.g
          animate={capped && !reduce ? { y: [0, -10, 0] } : { y: 0 }}
          transition={{ delay: 0.45, duration: 0.45, ease: "easeOut" }}
        >
          <Student walking={walking} gown={crossed} female={female} />
          {/* cap */}
          <motion.g
            initial={false}
            animate={capped ? { y: 0, opacity: 1, rotate: 0 } : { y: -90, opacity: 0, rotate: -25 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 14 }}
            style={{ transformOrigin: "0px -66px" }}
          >
            <path d="M-15 -68 L0 -74 L15 -68 L0 -62 Z" fill="#21272a" />
            <rect x="-7" y="-66" width="14" height="5" fill="#21272a" />
            <path d="M10 -68 v10" stroke="#dac961" strokeWidth="1.6" />
            <rect x="8.6" y="-59" width="3" height="4" fill="#dac961" />
          </motion.g>
        </motion.g>
        </g>
      </motion.g>
    </svg>
  );
}

export function Student({ walking, gown, female }: { walking: boolean; gown: boolean; female: boolean }) {
  const legSwing = walking ? { rotate: [18, -18] } : { rotate: 0 };
  const legT = walking ? { duration: 0.32, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut" as const } : { duration: 0.2 };
  return (
    <g>
      {/* shadow */}
      <ellipse cx="0" cy="0" rx="14" ry="2.5" fill="#21272a" opacity="0.12" />
      {/* legs */}
      <motion.rect x="-6" y="-26" width="5" height="26" rx="2" fill="#373938" animate={legSwing} transition={legT} style={{ transformOrigin: "-3.5px -26px" }} />
      <motion.rect x="1" y="-26" width="5" height="26" rx="2" fill="#373938" animate={walking ? { rotate: [-18, 18] } : { rotate: 0 }} transition={legT} style={{ transformOrigin: "3.5px -26px" }} />
      {/* backpack (sits on the back = the right side while walking left) */}
      <motion.rect x="8" y="-50" width="9" height="18" rx="2" fill="#aa8a00" animate={{ opacity: gown ? 0 : 1, x: gown ? 6 : 0 }} transition={{ duration: 0.3 }} />
      {/* casual shirt */}
      <rect x="-10" y="-54" width="20" height="30" rx="4" fill="#008540" />
      {/* gown over it */}
      <motion.path
        d="M-12 -55 h24 l3 47 h-30 z"
        fill="#003e51"
        initial={false}
        animate={{ opacity: gown ? 1 : 0, scaleY: gown ? 1 : 0.6 }}
        transition={{ duration: 0.35 }}
        style={{ transformOrigin: "0px -55px" }}
      />
      <motion.path d="M-4 -55 L0 -46 L4 -55" stroke="#dac961" strokeWidth="2" fill="none" initial={false} animate={{ opacity: gown ? 1 : 0 }} />
      {/* arm */}
      <motion.rect
        x="-3"
        y="-52"
        width="5"
        height="22"
        rx="2.5"
        fill={gown ? "#0b5266" : "#00733a"}
        animate={walking ? { rotate: [-22, 22] } : { rotate: 0 }}
        transition={walking ? { duration: 0.32, repeat: Infinity, repeatType: "mirror" } : { duration: 0.2 }}
        style={{ transformOrigin: "-0.5px -50px" }}
      />
      {/* head */}
      <circle cx="0" cy="-62" r="8" fill="#c68e6a" />
      {female ? (
        <path d="M-9 -63 a9 9 0 0 1 18 0 v10 h-4 v-9 a5 5 0 0 0 -10 0 v9 h-4 z" fill="#21272a" />
      ) : (
        <path d="M-8 -63 a8 8 0 0 1 16 0 a8 3 0 0 0 -16 0 z" fill="#21272a" />
      )}
      <circle cx="-3.5" cy="-62" r="1" fill="#21272a" />
    </g>
  );
}
