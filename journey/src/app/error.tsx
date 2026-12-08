"use client";

import { useEffect } from "react";
import { setSimulatedTime } from "@/lib/useNow";

/** Last line of defence: if anything still throws, offer a way back instead of a blank page. */
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main dir="rtl" className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-6 text-center">
      <span className="chamfer mb-5 block h-14 w-14 bg-petrol" aria-hidden />
      <h1 className="text-2xl font-bold text-petrol">صار خلل بسيط</h1>
      <p className="mt-2 leading-relaxed text-ink2">رجّعنا لك التاريخ لليوم. اضغط تحت وتكمل رحلتك من نفس المكان.</p>
      <button
        onClick={() => {
          setSimulatedTime(null);
          reset();
        }}
        className="mt-6 inline-flex h-12 items-center justify-center rounded-md bg-green px-6 font-semibold text-white hover:bg-forest"
      >
        كمّل الرحلة
      </button>
    </main>
  );
}
