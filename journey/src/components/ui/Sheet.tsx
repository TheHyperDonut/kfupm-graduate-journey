"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import Icon from "./Icon";
import { iconBtn } from "./styles";
import { t } from "@/lib/i18n";

/** Bottom sheet on phones, centred dialog on wide screens. */
export default function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal aria-label={title}>
          <motion.div className="absolute inset-0 bg-petrol/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-xl bg-card pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-lg"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-card px-5 py-3">
              <h2 className="text-lg font-bold text-petrol">{title}</h2>
              <button onClick={onClose} className={`${iconBtn} text-ink3 hover:bg-sunk`} aria-label={t("common.close")}>
                <Icon name="close" weight="bold" />
              </button>
            </div>
            <div className="px-5 pt-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
