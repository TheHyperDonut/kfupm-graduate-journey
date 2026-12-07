"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { checkCode, findByStudentId, issueCode, MAX_TRIES, profileFor, type OneTimeCode } from "@/lib/auth";
import { sfx } from "@/lib/sound";
import type { AppData, Profile } from "@/lib/types";
import AppBar from "./ui/AppBar";
import CampusWalk from "./ui/CampusWalk";
import Icon from "./ui/Icon";
import { btnPrimary, card } from "./ui/styles";

/**
 * Variant behind /?ff=secure-login: no public list of names. The graduate types
 * their student ID and a one-time code (shown on screen in the demo, since no
 * SMS provider is connected).
 */
export default function SecureLogin({ data, onDone }: { data: AppData; onDone: (p: Profile) => void }) {
  const [id, setId] = useState("");
  const [otc, setOtc] = useState<OneTimeCode | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const meta = data.stations.meta;
  const grad = otc ? findByStudentId(data.graduates, id) : undefined;

  const sendCode = () => {
    if (!findByStudentId(data.graduates, id)) {
      setError("ما لقينا هذا الرقم الجامعي. تأكد منه وجرّب مرة ثانية.");
      return;
    }
    setError(null);
    setCode("");
    setOtc(issueCode());
    sfx.tap();
  };

  const verify = () => {
    if (!otc || !grad) return;
    const r = checkCode(otc, code);
    if (r === "ok") {
      sfx.complete();
      onDone(profileFor(grad));
      return;
    }
    const next = { ...otc, tries: otc.tries + 1 };
    setOtc(next);
    setCode("");
    if (r === "expired") setError("انتهت صلاحية الرمز. اطلب رمز جديد.");
    else if (next.tries >= MAX_TRIES) setError("كثرت المحاولات. اطلب رمز جديد.");
    else setError(`الرمز غلط. باقي لك ${MAX_TRIES - next.tries} محاولات.`);
  };

  const locked = !!otc && otc.tries >= MAX_TRIES;

  return (
    <div className="min-h-dvh">
      <AppBar batch={meta.batch} />
      <div className="mx-auto max-w-xl px-5 pb-10 pt-6">
        <div className={`${card} mb-6 overflow-hidden`}>
          <CampusWalk step={0} female={false} />
        </div>

        <h1 className="mb-2 text-[28px] font-bold leading-tight text-petrol">سجّل دخولك</h1>
        <p className="mb-6 leading-relaxed text-ink2">برقمك الجامعي ورمز يوصلك. ما نعرض أسماء أحد.</p>

        <motion.form
          key={otc ? "code" : "id"}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (otc) verify();
            else sendCode();
          }}
        >
          {!otc ? (
            <>
              <label htmlFor="sid" className="mb-2 block text-sm font-medium text-ink2">
                الرقم الجامعي
              </label>
              <input
                id="sid"
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  setError(null);
                }}
                inputMode="numeric"
                autoComplete="username"
                dir="ltr"
                placeholder="s2020xxxxx"
                className="tnum mb-2 h-12 w-full rounded-md border border-line2 bg-card px-3 text-left text-lg outline-none placeholder:text-ink3 focus:border-green"
              />
              <button type="button" onClick={() => setId(data.graduates[0]?.student_id ?? "")} className="mb-4 text-sm font-semibold text-petrol underline underline-offset-4">
                جرّب برقم تجريبي
              </button>
              {error && <p className="mb-3 rounded-md bg-danger-tint p-3 text-sm text-danger">{error}</p>}
              <button disabled={!id.trim()} className={`${btnPrimary} h-12 w-full text-base`}>
                أرسل الرمز
                <Icon name="next" weight="bold" size={18} />
              </button>
            </>
          ) : (
            <>
              <div className="mb-4 flex items-start gap-3 rounded-md border border-line bg-sand p-3 text-sm text-ink2" role="status">
                <Icon name="phone" size={20} className="mt-0.5 shrink-0 text-stone" />
                <p>
                  رسالة تجريبية: رمزك <b className="tnum text-base text-petrol" dir="ltr">{otc.code}</b>. في النسخة الفعلية توصلك على جوالك المسجل في الجامعة.
                </p>
              </div>
              <label htmlFor="otc" className="mb-2 block text-sm font-medium text-ink2">
                الرمز المكوّن من 6 أرقام
              </label>
              <input
                id="otc"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setError(null);
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                className="tnum mb-3 h-12 w-full rounded-md border border-line2 bg-card px-3 text-left text-lg tracking-[0.4em] outline-none focus:border-green"
              />
              {error && <p className="mb-3 rounded-md bg-danger-tint p-3 text-sm text-danger">{error}</p>}
              <button disabled={code.length !== 6 || locked} className={`${btnPrimary} h-12 w-full text-base`}>
                ادخل
              </button>
              <div className="mt-3 flex justify-between text-sm font-semibold text-petrol">
                <button type="button" onClick={sendCode} className="underline underline-offset-4">
                  أرسل رمز جديد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtc(null);
                    setError(null);
                  }}
                  className="underline underline-offset-4"
                >
                  غيّر الرقم
                </button>
              </div>
            </>
          )}
        </motion.form>
        <p className="mt-6 text-center text-xs text-ink3">نسخة تجريبية من تسجيل الدخول. بياناتك تنحفظ في جهازك بس.</p>
      </div>
    </div>
  );
}
