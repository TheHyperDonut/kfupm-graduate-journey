"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { celebrateGrand } from "@/lib/celebrate";
import { familyMessages, type FamilyMessage } from "@/lib/familyMessage";
import type { Me } from "@/lib/personalize";
import { sfx } from "@/lib/sound";
import { ownerKey } from "@/lib/ticketing";
import Icon from "../ui/Icon";
import { btn } from "../ui/styles";
import FamilyMessageSlide from "./FamilyMessageSlide";
import { t } from "@/lib/i18n";

interface Props {
  open: boolean;
  onClose: () => void;
  me: Me;
  done: number;
  total: number;
}

/**
 * Wrap-up after the last station: a short story whose final slide is the
 * family's hidden message. Tap or use the arrows to move; Escape closes.
 */
export default function JourneyWrap({ open, onClose, me, done, total }: Props) {
  const [i, setI] = useState(0);
  const [messages, setMessages] = useState<FamilyMessage[] | null>(null);
  const last = 1;

  useEffect(() => {
    if (!open) return;
    setI(0);
    setMessages(null);
    familyMessages(ownerKey(me)).then(setMessages);
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, me]);

  useEffect(() => {
    if (open && i === last) {
      const t = setTimeout(celebrateGrand, 500);
      return () => clearTimeout(t);
    }
  }, [open, i]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setI((n) => Math.min(last, n + 1));
      if (e.key === "ArrowRight") setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const next = () => {
    if (i < last) {
      setI(i + 1);
      sfx.swipe();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex flex-col bg-petrol text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal
          aria-label={t("w.aria")}
        >
          <div className="brand-stripe" />
          <div className="mx-auto flex w-full max-w-md items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
            {[0, 1].map((n) => (
              <span key={n} className={`h-1 flex-1 rounded-sm ${n <= i ? "bg-white" : "bg-white/25"}`} />
            ))}
            <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-md hover:bg-white/10" aria-label={t("common.close")}>
              <Icon name="close" weight="bold" />
            </button>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-y-auto px-5 py-6" onClick={next}>
            <AnimatePresence mode="wait">
              <motion.div
                key={i}
                className="w-full"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
              >
                {i === 0 ? <Summary me={me} done={done} total={total} /> : <FamilyMessageSlide messages={messages} firstName={me.firstName} />}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mx-auto w-full max-w-md px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {i < last ? (
              <button onClick={next} className={`${btn} h-12 w-full bg-white text-base text-petrol hover:bg-sky`}>
                {t("w.continue")}
                <Icon name="next" weight="bold" size={18} />
              </button>
            ) : (
              <button onClick={onClose} className={`${btn} h-12 w-full bg-green text-base text-white hover:bg-forest`}>
                {t("w.back")}
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Summary({ me, done, total }: { me: Me; done: number; total: number }) {
  const facts = [
    { k: t("w.stations"), v: t("of", { a: done, b: total }) },
    { k: t("w.zone"), v: me.zone, ltr: true },
    { k: t("w.march"), v: t("of", { a: me.marchPosition, b: me.marchTotal }) },
  ];
  return (
    <div className="mx-auto max-w-md">
      <p className="mb-1 text-sm font-semibold text-gold">{t("w.kicker")}</p>
      <h2 className="mb-2 text-[32px] font-bold leading-tight">{t("w.title", { name: me.firstName })}</h2>
      <p className="mb-6 flex items-center gap-2 text-white/80">
        <span className="pennant h-5 w-2 shrink-0" style={{ background: me.college.color }} aria-hidden />
        {me.college.name} · {me.profile.degree}
      </p>
      <dl className="divide-y divide-white/15 border-y border-white/15">
        {facts.map((f) => (
          <div key={f.k} className="flex items-baseline justify-between gap-3 py-3">
            <dt className="text-white/70">{f.k}</dt>
            <dd className="tnum text-xl font-bold" dir={f.ltr ? "ltr" : undefined}>
              {f.v}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-white/70">{t("w.teaser")}</p>
    </div>
  );
}
