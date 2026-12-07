"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { loadData } from "@/lib/data";
import { readFlags } from "@/lib/flags";
import { buildMe } from "@/lib/personalize";
import { load, remove, save } from "@/lib/storage";
import { parseRiyadh } from "@/lib/time";
import type { AppData, Profile } from "@/lib/types";
import { setSimulatedTime } from "@/lib/useNow";
import { btnPrimary, card } from "./ui/styles";
import Onboarding from "./Onboarding";
import SecureLogin from "./SecureLogin";
import Welcome from "./Welcome";
import Journey from "./Journey";
import BusLoader from "./ui/BusLoader";

type Stage = "loading" | "error" | "onboarding" | "welcome" | "boarding" | "journey";

/** Long enough to enjoy the bus once, short enough not to feel slow. */
const MIN_LOADER_MS = 1300;
const BOARDING_MS = 1100;

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [secure, setSecure] = useState(false);

  useEffect(() => {
    // Deep link to any moment of the journey, e.g. ?date=2027-04-15T20:30 (Riyadh time)
    const q = new URLSearchParams(window.location.search).get("date");
    if (q) {
      const d = parseRiyadh(q);
      if (!Number.isNaN(+d)) setSimulatedTime(d);
    }
    const isSecure = readFlags().has("secure-login");
    setSecure(isSecure);
    const minWait = new Promise((r) => setTimeout(r, window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : MIN_LOADER_MS));
    Promise.all([loadData(), minWait])
      .then(([d]) => {
        setData(d);
        // In the secure variant a profile only counts if it came through the login.
        const stored = load<Profile | null>("profile", null);
        const saved = stored && (!isSecure || stored.verified) ? stored : null;
        setProfile(saved);
        setStage(saved ? "journey" : "onboarding");
      })
      .catch((e: Error) => {
        setError(e.message);
        setStage("error");
      });
  }, []);

  const me = useMemo(() => (data && profile ? buildMe(data, profile) : null), [data, profile]);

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
    <main className="relative min-h-dvh overflow-x-hidden">
      <AnimatePresence mode="wait">
        {stage === "loading" && (
          <motion.div key="loading" className="grid min-h-dvh place-items-center px-8" exit={{ opacity: 0 }}>
            <BusLoader />
          </motion.div>
        )}
        {stage === "error" && (
          <motion.div key="error" className="grid min-h-dvh place-items-center p-6 text-center">
            <div className={`${card} max-w-sm p-6`}>
              <p className="mb-2 text-lg font-semibold text-petrol">ما قدرنا نحمّل البيانات</p>
              <p className="text-ink3 mb-4 text-sm">{error}</p>
              <button className={btnPrimary} onClick={() => location.reload()}>
                جرّب مرة ثانية
              </button>
            </div>
          </motion.div>
        )}
        {stage === "onboarding" && data && (
          <motion.div key="onboarding" exit={{ opacity: 0 }}>
            {secure ? <SecureLogin data={data} onDone={finishOnboarding} /> : <Onboarding data={data} onDone={finishOnboarding} />}
          </motion.div>
        )}
        {stage === "welcome" && data && me && (
          <motion.div key="welcome" exit={{ opacity: 0 }}>
            <Welcome
              data={data}
              me={me}
              onContinue={() => {
                setStage("boarding");
                setTimeout(() => setStage("journey"), BOARDING_MS);
              }}
            />
          </motion.div>
        )}
        {stage === "boarding" && (
          <motion.div key="boarding" className="grid min-h-dvh place-items-center px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <BusLoader label="اركب، رايحين لمحطتك" />
          </motion.div>
        )}
        {stage === "journey" && data && me && (
          <motion.div key="journey" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Journey data={data} me={me} onReset={resetProfile} secure={secure} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
