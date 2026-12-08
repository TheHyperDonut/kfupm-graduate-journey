"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useLang } from "@/lib/i18n";

/**
 * Loading moment: the campus shuttle drives right-to-left (forward in RTL)
 * along a minimal route, lighting each stop as it passes. Original flat
 * drawing in the brand palette, not a logo.
 */
export default function BusLoader({ label, loop = true }: { label?: string; loop?: boolean }) {
  const en = useLang() === "en";
  label ??= en ? "The bus is on its way, getting your journey ready" : "الباص في الطريق، نجهّز رحلتك";
  const reduce = useReducedMotion();
  const LAP = 2.6;
  const stops = [250, 160, 70];
  const repeat = loop ? Infinity : 0;

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4" role="status" aria-live="polite">
      <svg viewBox="0 0 320 120" className="h-auto w-full" aria-hidden>
        {/* route */}
        <rect x="0" y="98" width="320" height="4" fill="#dde1e6" />
        {!reduce && (
          <motion.rect
            y="98"
            height="4"
            fill="#008540"
            initial={{ x: 330, width: 0 }}
            animate={{ x: [330, -110], width: [0, 440] }}
            transition={{ duration: LAP, repeat, ease: "linear" }}
          />
        )}

        {/* stops: pennant posts that turn green as the bus passes */}
        {stops.map((x, i) => (
          <g key={x}>
            <rect x={x} y="70" width="2" height="28" fill="#c4cad1" />
            <motion.path
              d={`M${x + 2} 70 h12 v10 l-3 3 h-6 l-3 -3 z`}
              initial={{ fill: "#c4cad1" }}
              animate={reduce ? { fill: "#008540" } : { fill: ["#c4cad1", "#c4cad1", "#008540", "#008540"] }}
              transition={{ duration: LAP, repeat, times: [0, (330 - x) / 440, Math.min(0.99, (330 - x) / 440 + 0.02), 1], ease: "linear" }}
            />
            <text x={x + 1} y="116" textAnchor="middle" fontSize="13" fill="#66727a">
              {i + 1}
            </text>
          </g>
        ))}

        {/* the bus */}
        <motion.g
          initial={{ x: reduce ? 120 : 330 }}
          animate={reduce ? { x: 120 } : { x: [330, -110] }}
          transition={{ duration: LAP, repeat, ease: "linear" }}
        >
          <motion.g animate={reduce ? undefined : { y: [0, -1.2, 0] }} transition={{ duration: 0.3, repeat: Infinity }}>
            {/* body: octagon-cropped corners */}
            <path d="M6 44 h88 l6 6 v38 l-4 4 h-92 l-4 -4 v-38 z" fill="#003e51" />
            <rect x="2" y="74" width="98" height="6" fill="#008540" />
            <rect x="2" y="80" width="98" height="2" fill="#dac961" />
            {/* front (left = forward in RTL): windscreen, route sign, headlight */}
            <path d="M4 52 h14 v18 h-16 v-14 z" fill="#e5edf0" />
            <rect x="8" y="46" width="22" height="5" fill="#dac961" />
            <rect x="2" y="84" width="5" height="4" fill="#dac961" />
            {/* windows */}
            {[24, 42, 60, 78].map((x) => (
              <rect key={x} x={x} y="52" width="14" height="14" fill="#e5edf0" />
            ))}
            {/* a few passengers, one wears a cap */}
            <circle cx="31" cy="62" r="3.4" fill="#c68e6a" />
            <circle cx="67" cy="62" r="3.4" fill="#c68e6a" />
            <path d="M61.5 58.6 L67 56.4 L72.5 58.6 L67 60.8 Z" fill="#21272a" />
          </motion.g>
          {/* wheels */}
          {[22, 80].map((cx) => (
            <g key={cx} transform={`translate(${cx} 94)`}>
              <circle r="8" fill="#21272a" />
              <motion.g animate={reduce ? undefined : { rotate: -360 }} transition={{ duration: 0.5, repeat: Infinity, ease: "linear" }}>
                <circle r="3.2" fill="#d9dae4" />
                <rect x="-0.8" y="-6" width="1.6" height="12" fill="#d9dae4" />
              </motion.g>
            </g>
          ))}
        </motion.g>
      </svg>
      <p className="text-sm text-ink3">{label}</p>
    </div>
  );
}
