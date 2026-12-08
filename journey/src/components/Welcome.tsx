"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { celebrateGrand } from "@/lib/celebrate";
import type { Me } from "@/lib/personalize";
import { formatDate, riyadhDateTime } from "@/lib/time";
import type { AppData } from "@/lib/types";
import AppBar from "./ui/AppBar";
import MiiAvatar from "./avatar/MiiAvatar";
import { graduateFor, useSavedMii } from "@/lib/social";
import GradWalk from "./ui/GradWalk";
import Countdown from "./ui/Countdown";
import Icon from "./ui/Icon";
import { btnPrimary, card } from "./ui/styles";
import { t, useLang } from "@/lib/i18n";

/** The moment right after onboarding: confirmation + the four facts that matter most. */
export default function Welcome({ data, me, onContinue }: { data: AppData; me: Me; onContinue: () => void }) {
  const meta = data.stations.meta;
  const ceremony = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);

  const reduce = useReducedMotion();
  const en = useLang() === "en";
  const mii = useSavedMii(graduateFor(me).graduate_id);
  const CAP = reduce ? 0 : 3; // seconds until they step out dressed in GradWalk

  // confetti the moment they step out dressed; the timer is a backstop if the scene is slow to load
  const fired = useRef(false);
  const celebrate = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    celebrateGrand();
  }, []);
  useEffect(() => {
    const t = setTimeout(celebrate, 7000);
    return () => clearTimeout(t);
  }, [celebrate]);

  // Said right after they step out: warm, personal, Saudi dialect.
  const lines = en
    ? []
    : [
        "من أول يوم دخلت فيه البوابة، لين هاللحظة.",
        "سهر ومشاريع واختبارات، وكلها وصلتك هنا.",
        `أهلك بيفتخرون ${me.isFemale ? "فيكِ" : "فيك"}، واحنا معك خطوة بخطوة لين تمشي في المسيرة.`,
      ];
  const reveal = (i: number) => ({
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: Math.max(0, CAP + 0.3 + i * 0.45), duration: 0.35 },
  });

  const facts = [
    { k: t("wel.college"), v: me.college.name, color: me.college.color },
    { k: t("wel.zone"), v: me.zone, ltr: true },
    { k: t("wel.march"), v: t("of", { a: me.marchPosition, b: me.marchTotal }) },
    { k: t("wel.gate"), v: me.gate },
  ];

  return (
    <div className="min-h-dvh">
      <AppBar batch={meta.batch} langToggle />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto max-w-xl px-5 pb-48 pt-6"
      >
        <div className={`${card} mb-6 overflow-hidden`}>
          <GradWalk stage="graduate" female={me.isFemale} color={me.college.color} onDone={celebrate} />
        </div>
        <motion.div {...reveal(-0.6)} className="mb-1 flex items-center gap-2 text-sm font-medium text-green">
          <Icon name="sealCheck" size={20} />
          {en ? t("wel.ready") : me.isFemale ? "حيّ الله خريجتنا" : "حيّ الله خريجنا"}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: CAP, type: "spring", stiffness: 240, damping: 18 }}
          className="mb-3 flex items-center gap-3"
        >
          {mii && <MiiAvatar config={mii} size={56} title={t("j.myAvatar")} className="chamfer chamfer-sm" />}
          <h1 className="text-[32px] font-bold leading-tight text-petrol">{en ? t("wel.congrats", { name: me.firstName }) : `ألف مبروك يا ${me.firstName}`}</h1>
        </motion.div>
        <div className="mb-6 space-y-1.5 border-s-2 border-gold ps-3 leading-relaxed text-ink2">
          {lines.map((l, i) => (
            <motion.p key={l} {...reveal(i)}>
              {l}
            </motion.p>
          ))}
          <motion.p {...reveal(lines.length)} className="font-semibold text-petrol">
            {t("wel.ceremony", { date: formatDate(ceremony) })}
          </motion.p>
        </div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: CAP + 1, duration: 0.35 }}>
        <div className={`${card} mb-4 p-5`}>
          <p className="mb-3 text-[13px] font-semibold text-ink3">{t("wel.left")}</p>
          <Countdown target={ceremony} big />
        </div>

        <dl className={`${card} mb-8 divide-y divide-line`}>
          {facts.map((f) => (
            <div key={f.k} className="flex items-center gap-3 px-5 py-3">
              <dt className="w-28 shrink-0 text-sm text-ink3">{f.k}</dt>
              <dd className="flex min-w-0 items-center gap-2 font-semibold">
                {f.color && <span className="pennant h-5 w-2 shrink-0" style={{ background: f.color }} aria-hidden />}
                <span className={f.ltr ? "tnum" : undefined} dir={f.ltr ? "ltr" : undefined}>
                  {f.v}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        <button onClick={onContinue} className={`${btnPrimary} h-12 w-full text-base`}>
          {t("wel.open")}
          <Icon name="next" weight="bold" size={18} />
        </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
