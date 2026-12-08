"use client";

import { setLang, t, useLang } from "@/lib/i18n";

/** University bar: solid petrol, plain wordmark text, the brand stripe at its foot. */
export default function AppBar({ batch, children, langToggle = false }: { batch: number | string; children?: React.ReactNode; langToggle?: boolean }) {
  const lang = useLang();
  return (
    <header className="sticky top-0 z-40 bg-petrol pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-[max(1rem,env(safe-area-inset-left))] lg:px-8">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-xs text-white/70">{t("app.university")}</p>
          <p className="truncate text-[15px] font-semibold">{t("app.title", { batch })}</p>
        </div>
        {langToggle && (
          <button
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="h-11 rounded-md border border-white/30 px-3 text-sm font-semibold text-white hover:bg-white/10"
            aria-label={t("lang.aria")}
            lang={lang === "en" ? "ar" : "en"}
          >
            {t("lang.switch")}
          </button>
        )}
        {children}
      </div>
      <div className="brand-stripe" />
    </header>
  );
}
