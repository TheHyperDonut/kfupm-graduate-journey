"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { sfx } from "@/lib/sound";
import { load } from "@/lib/storage";
import { ticketUrl, ticketing, whatsappLink, type GuestTicket } from "@/lib/ticketing";
import { formatDate, riyadhDateTime } from "@/lib/time";
import Icon from "../ui/Icon";
import { btn } from "../ui/styles";
import VibookMark from "../ui/VibookMark";
import type { VisualProps } from "./StationVisual";

/** Vibook page for the ceremony; until organisers publish it, KFUPM's Vibook hub. */
const VIBOOK_URL = process.env.NEXT_PUBLIC_VIBOOK_EVENT_URL ?? "https://vibook.app/uni/kfupm";

/** Invitations station: assign each guest ticket to a person, get a QR, send it on WhatsApp. */
export default function GuestTickets({ data, me }: VisualProps) {
  const [tickets, setTickets] = useState<GuestTicket[] | null>(null);
  const [error, setError] = useState(false);
  const meta = data.stations.meta;
  const date = formatDate(riyadhDateTime(meta.ceremony.date, meta.ceremony.start));

  useEffect(() => {
    ticketing
      .list(me, load<string[]>("done", []).includes("rehearsal"))
      .then(setTickets)
      .catch(() => setError(true));
  }, [me]);

  const replace = (t: GuestTicket) => setTickets((all) => all?.map((x) => (x.id === t.id ? t : x)) ?? null);
  const sent = tickets?.filter((t) => t.status === "sent").length ?? 0;
  const usable = tickets?.filter((t) => !t.locked).length ?? 0;

  return (
    <div className="rounded-md border border-line bg-sunk p-3 sm:p-4" data-no-swipe>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="flex-1 font-semibold text-petrol">
          وزّعت {sent} من {usable}
        </p>
        <span className="flex items-center gap-1.5 rounded-md border border-black/10 bg-white px-2 py-1 text-xs text-[#595959]">
          التذاكر عبر
          <VibookMark size={18} />
          {ticketing.demo && <span className="rounded-sm bg-[#f2f2f2] px-1.5 text-[#0a0a0a]">تجريبي</span>}
        </span>
      </div>

      {error && <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">ما قدرنا نجيب التذاكر. جرّب بعدين.</p>}
      {!tickets && !error && <p className="p-3 text-sm text-ink3">لحظة…</p>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {tickets?.map((t, i) => (
          <Ticket key={t.id} t={t} n={i + 1} onChange={replace} link={(x) => whatsappLink(x, me, meta.ceremony.venue, date)} view={(x) => ticketUrl(x, me, meta.ceremony.venue, date)} send={(g) => ticketing.send(me, t.id, g)} revoke={() => ticketing.revoke(me, t.id)} />
        ))}
      </div>
      <a
        href={VIBOOK_URL}
        target="_blank"
        rel="noreferrer"
        className="mt-3 flex items-center justify-center gap-2 rounded-md border border-black/10 bg-white p-3 text-sm font-semibold text-[#0a0a0a] hover:bg-[#f6f6f6]"
      >
        فعاليات الجامعة على
        <VibookMark size={18} />
        <Icon name="external" size={16} />
      </a>
    </div>
  );
}

function Ticket({
  t,
  n,
  onChange,
  link,
  view,
  send,
  revoke,
}: {
  t: GuestTicket;
  n: number;
  onChange: (t: GuestTicket) => void;
  link: (t: GuestTicket) => string;
  view: (t: GuestTicket) => string;
  send: (g: { name: string; phone: string }) => Promise<GuestTicket>;
  revoke: () => Promise<GuestTicket>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (t.status !== "sent") return;
    QRCode.toDataURL(view(t), { margin: 1, width: 192, color: { dark: "#0a0a0a", light: "#ffffff" } }).then(setQr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.status, t.qr, t.guestName]);

  const title = t.kind === "bonus" ? "دعوة البروفة" : `ضيف ${n}`;
  const phoneOk = /^0?5\d{8}$/.test(phone.replace(/\s/g, ""));

  if (t.locked) {
    return (
      <div className="chamfer flex items-center gap-3 bg-card p-4 text-ink3">
        <Icon name="gift" size={24} />
        <div>
          <p className="font-semibold text-ink2">{title}</p>
          <p className="text-sm">تنفتح بعد ما تحضر البروفة</p>
        </div>
      </div>
    );
  }

  if (t.status === "sent") {
    return (
      <div className="flex gap-3 rounded-lg border border-black/10 bg-white p-3">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`رمز دخول ${t.guestName}`} className="h-24 w-24 shrink-0" />
        ) : (
          <div className="h-24 w-24 shrink-0 bg-sunk" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex items-center justify-between text-xs text-[#595959]">
            {title}
            <VibookMark size={16} label={false} />
          </p>
          <p className="truncate font-semibold text-[#0a0a0a]">{t.guestName}</p>
          <a href={view(t)} target="_blank" rel="noreferrer" className="tnum text-sm text-[#595959] underline underline-offset-2" dir="ltr" style={{ textAlign: "right" }}>
            {t.qr}
          </a>
          <div className="mt-auto flex gap-2 pt-2">
            <a href={link(t)} target="_blank" rel="noreferrer" className={`${btn} h-9 flex-1 bg-[#0a0a0a] px-3 text-sm text-white hover:bg-black`}>
              <Icon name="share" size={16} />
              واتساب
            </a>
            <button
              onClick={async () => onChange(await revoke())}
              className={`${btn} h-9 border border-line2 px-3 text-sm text-ink2 hover:bg-sunk`}
              aria-label={`إلغاء تذكرة ${t.guestName}`}
            >
              إلغاء
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (busy) {
    return (
      <div className="flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-lg border border-black/10 bg-white p-3" role="status">
        <VibookMark size={28} className="animate-pulse" />
        <p className="text-sm text-[#595959]">نصدر تذكرة {name.trim()}…</p>
      </div>
    );
  }

  return (
    <form
      className="chamfer space-y-2 bg-card p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || !phoneOk) return;
        setBusy(true);
        try {
          onChange(await send({ name: name.trim(), phone: phone.replace(/\s/g, "") }));
          sfx.check();
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="flex items-center gap-2 font-semibold text-petrol">
        <Icon name={t.kind === "bonus" ? "gift" : "ticket"} size={18} className="text-green" />
        {title}
      </p>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم الضيف" className="h-10 w-full rounded-md border border-line2 px-3 outline-none focus:border-green" />
      <div className="flex gap-2">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="05xxxxxxxx"
          inputMode="tel"
          dir="ltr"
          className="tnum h-10 min-w-0 flex-1 rounded-md border border-line2 px-3 text-right outline-none focus:border-green"
          aria-label="جوال الضيف"
        />
        <button disabled={busy || !name.trim() || !phoneOk} className={`${btn} h-10 bg-[#0a0a0a] px-4 text-white hover:bg-black`}>
          أصدر
        </button>
      </div>
    </form>
  );
}
