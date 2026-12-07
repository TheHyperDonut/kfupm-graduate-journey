"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { loadData } from "@/lib/data";
import { buildMe } from "@/lib/personalize";
import { load, remove, save } from "@/lib/storage";
import { activeFlags } from "@/lib/flags";
import { applyDocumentLang, t, useLang } from "@/lib/i18n";
import { useResident } from "@/lib/resident";
import { parseRiyadh } from "@/lib/time";
import type { AppData, Profile } from "@/lib/types";
import { setSimulatedTime } from "@/lib/useNow";
import { btnPrimary, card } from "./ui/styles";
import Onboarding from "./Onboarding";
import Welcome from "./Welcome";
import Journey from "./Journey";

type Stage = "loading" | "error" | "onboarding" | "welcome" | "journey";

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stage, setStage] = useState<Stage>("loading");

  useEffect(() => {
    // Deep link to any moment of the journey, e.g. ?date=2027-04-15T20:30 (Riyadh time)
    activeFlags(); // applies and remembers ?ff=... variant switches
    const q = new URLSearchParams(window.location.search).get("date");
    if (q) {
      const d = parseRiyadh(q);
      if (!Number.isNaN(+d)) setSimulatedTime(d);
    }
    loadData()
      .then((d) => {
        setData(d);
        const saved = load<Profile | null>("profile", null);
        remove("guest"); // the guest flow was removed; clear old saved state
        setProfile(saved);
        setStage(saved ? "journey" : "onboarding");
      })
      .catch((e: Error) => {
        setError(e.message);
        setStage("error");
      });
  }, []);

  const resident = useResident(); // can change on the transport page without a new onboarding
  const lang = useLang();
  // getLang(), not lang: on the first pass lang is still the Arabic hydration value
  useEffect(() => applyDocumentLang(), [lang]);
  const me = useMemo(
    () => (data && profile ? buildMe(data, { ...profile, resident: resident ?? profile.resident }) : null),
    // lang: names, gates and rooms in `me` follow the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, profile, resident, lang],
  );

  const finishOnboarding = (p: Profile) => {
    save("profile", p);
    setProfile(p);
    setStage("welcome");
  };

  const resetProfile = () => {
    remove("profile");
    remove("done");
    setProfile(null);
    setStage("onboarding");
  };

  return (
    // key: switching language re-renders every screen in the new language and direction
    <main key={lang} className="relative min-h-dvh overflow-x-clip">
      <AnimatePresence mode="wait">
        {stage === "loading" && (
          <motion.div key="loading" className="grid min-h-dvh place-items-center" exit={{ opacity: 0 }}>
            <div className="flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-green" />
              <p className="text-ink3 text-sm">{t("app.loading")}</p>
            </div>
          </motion.div>
        )}
        {stage === "error" && (
          <motion.div key="error" className="grid min-h-dvh place-items-center p-6 text-center">
            <div className={`${card} max-w-sm p-6`}>
              <p className="mb-2 text-lg font-semibold text-petrol">{t("app.loadError")}</p>
              <p className="text-ink3 mb-4 text-sm">{error}</p>
              <button className={btnPrimary} onClick={() => location.reload()}>
                {t("app.retry")}
              </button>
            </div>
          </motion.div>
        )}
        {stage === "onboarding" && data && (
          <motion.div key="onboarding" exit={{ opacity: 0 }}>
            <Onboarding data={data} onDone={finishOnboarding} />
          </motion.div>
        )}
        {stage === "welcome" && data && me && (
          <motion.div key="welcome" exit={{ opacity: 0 }}>
            <Welcome data={data} me={me} onContinue={() => setStage("journey")} />
          </motion.div>
        )}
        {stage === "journey" && data && me && (
          <motion.div key="journey" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Journey data={data} me={me} onReset={resetProfile} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
