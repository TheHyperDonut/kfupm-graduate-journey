"use client";

import Link from "next/link";
import AppBar from "@/components/ui/AppBar";
import { btnPrimary, card } from "@/components/ui/styles";
import { FLAGS, setFlag, useFlags } from "@/lib/flags";

/** Toggle the experimental variants on this phone, then go back and try the site. */
export default function FlagsPage() {
  const flags = useFlags();
  const names = Object.keys(FLAGS);
  const on = names.filter((n) => flags[n]);
  const share = typeof window === "undefined" ? "" : `${location.origin}/?ff=${names.map((n) => (flags[n] ? n : `-${n}`)).join(",")}`;

  return (
    <main className="min-h-dvh pb-48">
      <AppBar batch={57} />
      <div className="mx-auto max-w-xl px-4 pt-5">
        <h1 className="text-[26px] font-bold text-petrol">تجارب</h1>
        <p className="mb-4 text-ink2">نسخ ثانية من أجزاء الموقع. شغّل وحدة، جرّبها، وقل لنا رأيك من زر &quot;ملاحظة&quot;.</p>

        {names.length === 0 ? (
          <p className={`${card} p-5 text-ink3`}>ما فيه تجارب الحين.</p>
        ) : (
          <ul className="space-y-3">
            {names.map((n) => (
              <li key={n} className={`${card} flex items-start gap-3 p-4`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-petrol">{FLAGS[n].label}</p>
                  <p className="text-sm text-ink2">{FLAGS[n].description}</p>
                  <p className="mt-1 text-xs text-ink3" dir="ltr">
                    {n}
                    {FLAGS[n].issue ? ` · #${FLAGS[n].issue}` : ""}
                  </p>
                </div>
                <button
                  role="switch"
                  aria-checked={!!flags[n]}
                  aria-label={FLAGS[n].label}
                  onClick={() => setFlag(n, !flags[n])}
                  className={`relative h-8 w-14 shrink-0 rounded-full transition-colors after:absolute after:-inset-1.5 after:content-[''] ${flags[n] ? "bg-green" : "bg-line2"}`}
                >
                  <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${flags[n] ? "right-7" : "right-1"}`} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <Link href="/" className={`${btnPrimary} mt-5 w-full`}>
          جرّب الموقع {on.length ? `(${on.length} شغّالة)` : ""}
        </Link>
        {names.length > 0 && <p className="mt-3 break-all text-xs text-ink3" dir="ltr">{share}</p>}
      </div>
    </main>
  );
}
