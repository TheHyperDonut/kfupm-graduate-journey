"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { loadData } from "@/lib/data";
import { buildMe } from "@/lib/personalize";
import { load, remove, save } from "@/lib/storage";
import { activeFlags } from "@/lib/flags";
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
  const me = useMemo(
    () => (data && profile ? buildMe(data, { ...profile, resident: resident ?? profile.resident }) : null),
    [data, profile, resident],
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
    <main className="relative min-h-dvh overflow-x-clip">
      <AnimatePresence mode="wait">
        {stage === "loading" && (
          <motion.div key="loading" className="grid min-h-dvh place-items-center" exit={{ opacity: 0 }}>
            <div className="flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-green" />
              <p className="text-ink3 text-sm">لحظات ونجهّز رحلتك</p>
            </div>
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
