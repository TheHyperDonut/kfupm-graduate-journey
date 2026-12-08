"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import VibookMark from "@/components/ui/VibookMark";
import { MESSAGE_MAX, sendFamilyMessage } from "@/lib/familyMessage";
import { load, save } from "@/lib/storage";
import { qrValue, readTicketView, type TicketView } from "@/lib/ticketing";

/**
 * Guest ticket as Vibook would show it (simulated for the hackathon).
 * Everything comes from the ?t= parameter, so it works offline and without a backend.
 * Shows only the invite id, date and time; gate, seating zone and parking travel inside the QR.
 * Styled in Vibook's monochrome identity, not KFUPM's, because the guest sees it as a Vibook ticket.
 */
export default function TicketPage() {
  const [view, setView] = useState<TicketView | null | undefined>(undefined);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    const v = readTicketView(new URLSearchParams(window.location.search).get("t"));
    setView(v);
    if (v) {
      const page = window.location.origin + window.location.pathname;
      QRCode.toDataURL(qrValue(v, page), { margin: 1, width: 420, errorCorrectionLevel: "L", color: { dark: "#0a0a0a", light: "#ffffff" } }).then(setQr);
    }
  }, []);

  return (
    <main className="min-h-dvh bg-[#f6f6f6] px-4 py-6 text-[#0a0a0a]">
      <div className="mx-auto max-w-sm">
        <header className="mb-4 flex items-center justify-between">
          <VibookMark size={30} />
          <span className="rounded-md bg-[#0a0a0a] px-2 py-1 text-xs font-semibold text-white">تذكرة تجريبية</span>
        </header>

        {view === null && <p className="rounded-xl border border-[#e6e6e6] bg-white p-6 text-center">الرابط هذا ما فيه تذكرة.</p>}

        {view && (
          <article className="overflow-hidden rounded-2xl border border-[#e6e6e6] bg-white">
            <div className="p-5">
              <p className="text-sm text-[#595959]">حفل تخرج الدفعة 57 · جامعة الملك فهد للبترول والمعادن</p>
              <p className="mt-3 text-sm text-[#595959]">{view.b ? "رقم دعوة البروفة" : "رقم الدعوة"}</p>
              <p className="tnum text-2xl font-bold tracking-wider" dir="ltr" style={{ textAlign: "right" }}>
                {view.c}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 border-t border-[#e6e6e6] p-5">
              {view.n && (
                <div className="col-span-2">
                  <Item label={view.f ? "الضيفة" : "الضيف"} value={view.n} />
                </div>
              )}
              <Item label="التاريخ" value={view.d ?? "-"} />
              <Item label="الوقت" value={view.t ?? "-"} />
            </dl>

            {/* tear line */}
            <div className="relative border-t border-dashed border-[#cfcfcf]">
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#f6f6f6]" />
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#f6f6f6]" />
            </div>

            <div className="flex flex-col items-center gap-3 p-6">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt={`رمز دخول الدعوة ${view.c}`} className="h-56 w-56" />
              ) : (
                <div className="h-56 w-56 bg-[#f2f2f2]" />
              )}
              <p className="text-center text-sm text-[#595959]">اعرض الرمز عند البوابة، وفيه بوابتك ومكان جلوسك وموقف سيارتك.</p>
            </div>
          </article>
        )}

        {view?.o && <MessageBox code={view.c} owner={view.o} guest={view.n} graduate={view.g} />}

        <p className="mt-4 text-center text-xs text-[#595959]">
          نسخة تجريبية من تكامل Vibook لهاكاثون رحلة الخريج.
        </p>
      </div>
    </main>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#595959]">{label}</dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}

/**
 * The guest writes a few words to the graduate. It stays hidden until the
 * graduate finishes the last station, then shows as the final slide of their wrap-up.
 */
function MessageBox({ code, owner, guest, graduate }: { code: string; owner: string; guest: string; graduate: string }) {
  const [from, setFrom] = useState(guest);
  const [text, setText] = useState("");
  // one message per ticket: remembered on this device, so back + reopen shows "sent" instead of an empty form
  const sentKey = `msgSent:${code}`;
  const [state, setState] = useState<"idle" | "sending" | "sent">(() => (load<boolean>(sentKey, false) ? "sent" : "idle"));
  const first = graduate.trim().split(/\s+/)[0] || graduate;

  if (state === "sent") {
    return (
      <section className="mt-4 rounded-2xl border border-[#e6e6e6] bg-white p-5 text-center">
        <p className="text-lg font-bold">وصلت رسالتك</p>
        <p className="mt-1 text-sm text-[#595959]">
          بتنفتح لـ{first} بعد آخر محطة في رحلة التخرج.
        </p>
      </section>
    );
  }

  return (
    <form
      className="mt-4 space-y-3 rounded-2xl border border-[#e6e6e6] bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setState("sending");
        await sendFamilyMessage(owner, from || guest, text);
        save(sentKey, true);
        setState("sent");
      }}
    >
      <div>
        <h2 className="text-lg font-bold">اكتب كلمة لـ{first}</h2>
        <p className="text-sm text-[#595959]">تنفتح بعد آخر محطة في رحلة التخرج. خلها مفاجأة.</p>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MESSAGE_MAX))}
        rows={4}
        placeholder="مبروك، فخورين فيك…"
        className="w-full resize-none rounded-xl border border-[#cfcfcf] p-3 outline-none focus:border-[#0a0a0a]"
        aria-label="رسالتك"
      />
      <div className="flex items-center gap-2">
        <input
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          placeholder="اسمك"
          className="h-11 min-w-0 flex-1 rounded-xl border border-[#cfcfcf] px-3 outline-none focus:border-[#0a0a0a]"
          aria-label="اسمك"
        />
        <span className="tnum text-xs text-[#595959]" dir="ltr">
          {text.length}/{MESSAGE_MAX}
        </span>
      </div>
      <button
        disabled={!text.trim() || state === "sending"}
        className="h-12 w-full rounded-xl bg-[#0a0a0a] font-semibold text-white disabled:opacity-40"
      >
        {state === "sending" ? "لحظة…" : "أرسل الرسالة"}
      </button>
    </form>
  );
}
