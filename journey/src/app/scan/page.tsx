"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState } from "react";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";
import { btnPrimary, btnSecondary, card } from "@/components/ui/styles";
import { clearArrivals, loadArrivals, markArrived, type Arrival } from "@/lib/arrivals";
import { sfx } from "@/lib/sound";
import { readTicketFromScan, type TicketView } from "@/lib/ticketing";
import { formatTime } from "@/lib/time";

/**
 * Gate scanner for the live demo: point the camera at a guest's QR (the one on
 * /ticket), see where they go, and mark them as arrived. Arrivals live in
 * localStorage on this device, so /admin on the same browser shows them.
 * Cameras need HTTPS or localhost; the paste box below works anywhere.
 */
export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camera, setCamera] = useState<"off" | "starting" | "on" | "denied">("off");
  const [found, setFound] = useState<TicketView | null>(null);
  const [bad, setBad] = useState(false);
  const [paste, setPaste] = useState("");
  const [justRecorded, setJustRecorded] = useState(false);
  const [arrivals, setArrivals] = useState<Record<string, Arrival>>({});
  const foundRef = useRef(false);

  useEffect(() => setArrivals(loadArrivals()), []);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera("off");
  }, []);
  useEffect(() => stop, [stop]);

  const accept = useCallback((text: string) => {
    const v = readTicketFromScan(text);
    if (!v) {
      setBad(true);
      return false;
    }
    setBad(false);
    foundRef.current = true;
    setFound(v);
    sfx.tap();
    navigator.vibrate?.(40);
    return true;
  }, []);

  const start = async () => {
    setCamera("starting");
    setBad(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      setCamera("on");
    } catch {
      setCamera("denied");
    }
  };

  // decode ~8 frames a second while the camera is on and nothing is on screen
  useEffect(() => {
    if (camera !== "on") return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const id = setInterval(() => {
      const v = videoRef.current;
      if (!v || foundRef.current || v.videoWidth === 0) return;
      const scale = Math.min(1, 640 / v.videoWidth);
      canvas.width = Math.round(v.videoWidth * scale);
      canvas.height = Math.round(v.videoHeight * scale);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
      if (hit?.data) accept(hit.data);
    }, 125);
    return () => clearInterval(id);
  }, [camera, accept]);

  const next = () => {
    foundRef.current = false;
    setFound(null);
    setBad(false);
    setPaste("");
    setJustRecorded(false);
  };

  const record = (v: TicketView) => {
    const a = markArrived(v);
    setArrivals(loadArrivals());
    setJustRecorded(true);
    sfx.check();
    return a;
  };

  const already = found ? arrivals[found.c] : undefined;
  const list = Object.values(arrivals).sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="min-h-dvh">
      <AppBar batch={57} />
      <main className="mx-auto max-w-xl px-5 pb-48 pt-6">
        <h1 className="mb-1 text-2xl font-bold text-petrol">ماسح البوابة</h1>
        <p className="mb-5 text-sm text-ink3">امسح رمز تذكرة الضيف، وسجّل وصوله.</p>

        {/* kept mounted while a ticket is open so the camera stream survives */}
        <div className={found ? "hidden" : undefined}>
            <div className={`${card} mb-3 overflow-hidden`}>
              <div className="relative aspect-square w-full bg-petrol">
                <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${camera === "on" ? "" : "hidden"}`} />
                {camera === "on" && <div className="pointer-events-none absolute inset-[18%] border-2 border-gold" aria-hidden />}
                {camera !== "on" && (
                  <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
                    <div>
                      <Icon name="qr" size={56} className="mx-auto mb-3 text-gold" />
                      <p className="font-semibold">{camera === "starting" ? "نفتح الكاميرا…" : "وجّه الكاميرا لرمز التذكرة"}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="p-3">
                {camera === "on" ? (
                  <button onClick={stop} className={`${btnSecondary} w-full`}>
                    وقّف الكاميرا
                  </button>
                ) : (
                  <button onClick={start} disabled={camera === "starting"} className={`${btnPrimary} w-full`}>
                    <Icon name="camera" size={18} />
                    افتح الكاميرا
                  </button>
                )}
              </div>
            </div>

            {camera === "denied" && (
              <p className="mb-3 rounded-md bg-danger-tint p-3 text-sm text-danger">
                ما قدرنا نفتح الكاميرا. تأكد من الإذن وأن الصفحة على رابط آمن (https)، أو الصق رابط التذكرة تحت.
              </p>
            )}
            {bad && <p className="mb-3 rounded-md bg-danger-tint p-3 text-sm text-danger">هذا الرمز مو تذكرة حفل التخرج.</p>}

            <form
              className="mb-8 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (paste.trim()) accept(paste);
              }}
            >
              <input
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder="الصق رابط التذكرة"
                dir="ltr"
                aria-label="رابط التذكرة"
                className="h-11 min-w-0 flex-1 rounded-md border border-line2 bg-card px-3 text-left outline-none placeholder:text-ink3 focus:border-green"
              />
              <button disabled={!paste.trim()} className={btnSecondary}>
                افتح
              </button>
            </form>
        </div>

        {found && (
          <section className={`${card} mb-8 overflow-hidden`} aria-live="polite">
            <div className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white ${already && !justRecorded ? "bg-stone" : "bg-green"}`}>
              <Icon name={already && !justRecorded ? "warning" : "sealCheck"} size={20} />
              {!already ? "تذكرة سليمة" : justRecorded ? `سجّلنا ${found.f ? "وصولها" : "وصوله"} الساعة ${formatTime(new Date(already.at))}` : `سبق ${found.f ? "دخولها" : "دخوله"} الساعة ${formatTime(new Date(already.at))}`}
            </div>
            <dl className="divide-y divide-line">
              <Row k="رقم الدعوة" v={found.c} ltr />
              <Row k={found.f ? "الضيفة" : "الضيف"} v={found.n} />
              <Row k="بدعوة من" v={found.g} />
              {found.d && <Row k="الموعد" v={[found.d, found.t].filter(Boolean).join(" · ")} />}
              <Row k="البوابة" v={found.gt ?? "-"} />
              <Row k="مكان الجلوس" v={found.z ?? "-"} />
              <Row k="الموقف" v={found.p ?? "-"} />
            </dl>
            {found.f && <p className="border-t border-line bg-sand px-4 py-2.5 text-sm font-medium text-ink2">ضيفة: توجّهي للمسار المخصص للضيفات.</p>}
            {found.b && <p className="border-t border-line bg-sky px-4 py-2.5 text-sm font-medium text-petrol">دعوة البروفة.</p>}
            <div className="flex gap-2 border-t border-line p-3">
              {!already && (
                <button onClick={() => record(found)} className={`${btnPrimary} flex-1`}>
                  <Icon name="check" size={18} weight="bold" />
                  {found.f ? "سجّل وصولها" : "سجّل وصوله"}
                </button>
              )}
              <button onClick={next} className={`${already ? btnPrimary : btnSecondary} flex-1`}>
                التالي
              </button>
            </div>
          </section>
        )}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-petrol">
              وصلوا <span className="tnum">{list.length}</span>
            </h2>
            {list.length > 0 && (
              <button
                onClick={() => {
                  if (window.confirm("تمسح كل سجل الوصول من هذا الجهاز؟")) {
                    clearArrivals();
                    setArrivals({});
                  }
                }}
                className="text-sm font-semibold text-petrol underline underline-offset-4"
              >
                صفّر السجل
              </button>
            )}
          </div>
          {list.length === 0 ? (
            <p className="rounded-md bg-sunk px-4 py-3 text-sm text-ink3">ما وصل أحد للحين.</p>
          ) : (
            <ul className={`${card} divide-y divide-line`}>
              {list.slice(0, 20).map((a) => (
                <li key={a.c} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold">{a.n}</span>
                  <span className="tnum text-ink3" dir="ltr">
                    {a.c}
                  </span>
                  <span className="tnum shrink-0 text-ink3">{formatTime(new Date(a.at))}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function Row({ k, v, ltr }: { k: string; v: string; ltr?: boolean }) {
  return (
    <div className="flex items-baseline gap-3 px-4 py-2.5">
      <dt className="w-24 shrink-0 text-sm text-ink3">{k}</dt>
      <dd className={`min-w-0 font-semibold ${ltr ? "tnum" : ""}`} dir={ltr ? "ltr" : undefined}>
        {v}
      </dd>
    </div>
  );
}
