"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { sfx } from "@/lib/sound";
import { load } from "@/lib/storage";
import { ticketing, whatsappLink, type GuestTicket } from "@/lib/ticketing";
import { formatDate, riyadhDateTime } from "@/lib/time";
import Icon from "../ui/Icon";
import { btn, btnPrimary } from "../ui/styles";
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
      <div className="mb-3 flex items-center gap-2">
        <Icon name="ticket" size={22} className="text-green" />
        <p className="flex-1 font-semibold text-petrol">
          وزّعت {sent} من {usable}
        </p>
        <span className="rounded-sm border border-line bg-card px-2 py-0.5 text-xs text-ink2">{ticketing.label}</span>
      </div>

      {error && <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">ما قدرنا نجيب التذاكر. جرّب بعدين.</p>}
      {!tickets && !error && <p className="p-3 text-sm text-ink3">لحظة…</p>}

      <div className="grid gap-2 sm:grid-cols-2">
        {tickets?.map((t, i) => (
          <Ticket key={t.id} t={t} n={i + 1} onChange={replace} link={(x) => whatsappLink(x, me, meta.ceremony.venue, date)} send={(g) => ticketing.send(me, t.id, g)} revoke={() => ticketing.revoke(me, t.id)} />
        ))}
      </div>
      <a
        href={VIBOOK_URL}
        target="_blank"
        rel="noreferrer"
        className="mt-3 flex items-center justify-center gap-2 rounded-md border border-line bg-card p-3 text-sm font-semibold text-petrol hover:bg-sky"
      >
        فعاليات الجامعة على Vibook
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
  send,
  revoke,
}: {
  t: GuestTicket;
  n: number;
  onChange: (t: GuestTicket) => void;
  link: (t: GuestTicket) => string;
  send: (g: { name: string; phone: string }) => Promise<GuestTicket>;
  revoke: () => Promise<GuestTicket>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (t.status !== "sent") return;
    QRCode.toDataURL(t.qr, { margin: 1, width: 192, color: { dark: "#003e51", light: "#ffffff" } }).then(setQr);
  }, [t.status, t.qr]);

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
      <div className="chamfer flex gap-3 bg-card p-3">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`رمز دخول ${t.guestName}`} className="h-24 w-24 shrink-0" />
        ) : (
          <div className="h-24 w-24 shrink-0 bg-sunk" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-xs text-ink3">{title}</p>
          <p className="truncate font-semibold text-petrol">{t.guestName}</p>
          <p className="tnum text-sm text-ink2" dir="ltr" style={{ textAlign: "right" }}>
            {t.qr.split("|")[1]}
          </p>
          <div className="mt-auto flex gap-2 pt-2">
            <a href={link(t)} target="_blank" rel="noreferrer" className={`${btn} h-9 flex-1 bg-green px-3 text-sm text-white hover:bg-forest`}>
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
        <button disabled={busy || !name.trim() || !phoneOk} className={`${btnPrimary} h-10 px-4`}>
          أصدر
        </button>
      </div>
    </form>
  );
}
