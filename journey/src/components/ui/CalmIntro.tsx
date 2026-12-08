"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { IconName } from "@/lib/icons";
import Icon from "./Icon";
import { useLang } from "@/lib/i18n";
import type { GradWalkProps } from "./GradWalk";

const STEPS: IconName[] = ["person", "cap", "certificate", "sealCheck"];

/**
 * The calm-intro variant: a still card instead of the 3D walk. Onboarding fills
 * one octagon per answer on the way from the gate to the procession; the welcome
 * screen settles on the college colour. Flat fills, one short motion per change.
 */
export default function CalmIntro({ stage, step = 0, female = false, color = "#008540", onDone }: GradWalkProps) {
  const reduce = useReducedMotion();
  const graduate = stage === "graduate";
  // onboarding step 1 is the first question, so answered = step - 1
  const en = useLang() === "en";
  const filled = graduate ? STEPS.length : Math.max(0, Math.min(step - 1, STEPS.length));

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!graduate) return;
    const t = setTimeout(() => onDoneRef.current?.(), reduce ? 0 : 900);
    return () => clearTimeout(t);
  }, [graduate, reduce]);

  return (
    <div className="relative flex aspect-[9/5] w-full flex-col justify-center overflow-hidden bg-petrol px-6 text-white" aria-hidden="true">
      <span className="pennant absolute end-6 top-0 h-14 w-4" style={{ background: color }} />

      {graduate ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="flex items-center gap-4"
        >
          <span className="chamfer grid h-20 w-20 shrink-0 place-items-center text-white" style={{ background: color }}>
            <Icon name="cap" size={40} />
          </span>
          <div>
            <p className="text-sm text-white/70">{en ? "From the gate to the procession" : "من البوابة لين المسيرة"}</p>
            <p className="text-2xl font-bold">{en ? "Ready for the procession" : female ? "جاهزة للمسيرة" : "جاهز للمسيرة"}</p>
          </div>
        </motion.div>
      ) : (
        <div>
          <p className="mb-4 text-sm text-white/70">{en ? "From the gate to the procession" : "من البوابة لين المسيرة"}</p>
          <div className="flex items-center">
            {STEPS.map((name, i) => {
              const on = i < filled;
              const current = i === filled && step > 0;
              return (
                <div key={name} className="flex flex-1 items-center last:flex-none">
                  <motion.span
                    key={on ? "on" : "off"}
                    initial={reduce || !on ? false : { scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 18 }}
                    className={`chamfer chamfer-sm grid h-11 w-11 shrink-0 place-items-center transition-colors ${on ? "bg-green text-white" : current ? "bg-white text-petrol" : "bg-white/10 text-white/50"}`}
                  >
                    <Icon name={name} size={20} />
                  </motion.span>
                  {i < STEPS.length - 1 && <span className={`mx-2 h-px flex-1 transition-colors ${i < filled - 1 ? "bg-green" : "bg-white/20"}`} />}
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-sm text-white/70">{en ? (filled === 0 ? "Just four questions" : filled >= STEPS.length ? "Done" : `${STEPS.length - filled} to go`) : filled === 0 ? "أربعة أسئلة بس" : filled >= STEPS.length ? "خلصت" : `باقي ${STEPS.length - filled}`}</p>
        </div>
      )}

      <div className="brand-stripe absolute inset-x-0 bottom-0" />
    </div>
  );
}
