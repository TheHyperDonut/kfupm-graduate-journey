"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { celebrateGrand } from "@/lib/celebrate";
import type { Me } from "@/lib/personalize";
import { formatDate, riyadhDateTime } from "@/lib/time";
import type { AppData } from "@/lib/types";
import AppBar from "./ui/AppBar";
import GradWalk from "./ui/GradWalk";
import Countdown from "./ui/Countdown";
import Icon from "./ui/Icon";
import { btnPrimary, card } from "./ui/styles";
import { t } from "@/lib/i18n";

/** The moment right after onboarding: confirmation + the four facts that matter most. */
export default function Welcome({ data, me, onContinue }: { data: AppData; me: Me; onContinue: () => void }) {
  const meta = data.stations.meta;
  const ceremony = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);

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
        className="mx-auto max-w-xl px-5 pb-10 pt-6"
      >
        <div className={`${card} mb-6 overflow-hidden`}>
          <GradWalk stage="graduate" female={me.isFemale} color={me.college.color} onDone={celebrate} />
        </div>
        <div className="mb-1 flex items-center gap-2 text-sm font-medium text-green">
          <Icon name="sealCheck" size={20} />
          {t("wel.ready")}
        </div>
        <h1 className="mb-2 text-[32px] font-bold leading-tight text-petrol">{t("wel.congrats", { name: me.firstName })}</h1>
        <p className="mb-6 text-ink2">{t("wel.ceremony", { date: formatDate(ceremony) })}</p>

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
    </div>
  );
}
