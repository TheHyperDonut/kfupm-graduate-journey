"use client";

import { motion } from "framer-motion";
import type { FamilyMessage } from "@/lib/familyMessage";
import Icon from "../ui/Icon";
import { t } from "@/lib/i18n";

/**
 * Final slide of the wrap-up: what the family wrote on their ticket page,
 * hidden until now. Self-contained so it can be appended to any story player
 * (the KFUPM Wrapped story on feat/emotion-and-ux uses the same petrol slide).
 */
export default function FamilyMessageSlide({ messages, firstName }: { messages: FamilyMessage[] | null; firstName: string }) {
  if (messages === null) {
    return <p className="text-center text-white/70">{t("common.wait")}</p>;
  }

  if (messages.length === 0) {
    return (
      <div className="mx-auto max-w-sm text-center">
        <span className="chamfer mx-auto mb-4 grid h-16 w-16 place-items-center bg-white/10 text-gold">
          <Icon name="chat" size={30} />
        </span>
        <p className="text-2xl font-bold text-white">{t("w.none.title", { name: firstName })}</p>
        <p className="mt-2 leading-relaxed text-white/80">
          {t("w.none.text")}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <p className="mb-1 text-center text-sm font-semibold text-gold">{t("w.hidden")}</p>
      <h2 className="mb-5 text-center text-[26px] font-bold leading-snug text-white">
        {t(messages.length === 1 ? "w.msg1" : "w.msgN")}
      </h2>
      <ul className="space-y-3">
        {messages.map((m, i) => (
          <motion.li
            key={m.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.5, duration: 0.4 }}
            className="chamfer overflow-hidden bg-white text-petrol"
          >
            {m.photo && (
              // eslint-disable-next-line @next/next/no-img-element -- photos come from our worker or this device
              <img src={m.photo} alt={m.from} className="max-h-56 w-full object-cover" />
            )}
            <div className="p-5">
            <p className="whitespace-pre-line text-lg leading-relaxed">{m.text}</p>
            <p className="mt-3 text-sm font-semibold text-forest">{m.from}</p>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
