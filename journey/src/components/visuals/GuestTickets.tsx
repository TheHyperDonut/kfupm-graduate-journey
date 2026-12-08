"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { sfx } from "@/lib/sound";
import { load } from "@/lib/storage";
import { qrValue, ticketPageUrl, ticketUrl, ticketView, ticketing, whatsappLink, type GuestTicket, type InviteCtx } from "@/lib/ticketing";
import { formatDate, formatTime, riyadhDateTime } from "@/lib/time";
import type { Gender } from "@/lib/types";
import Icon from "../ui/Icon";
import Sheet from "../ui/Sheet";
import { btn } from "../ui/styles";
import VibookMark from "../ui/VibookMark";
import type { VisualProps } from "./StationVisual";
import { isEn, t as tx } from "@/lib/i18n";

/** Vibook page for the ceremony; until organisers publish it, KFUPM's Vibook hub. */
const VIBOOK_URL = process.env.NEXT_PUBLIC_VIBOOK_EVENT_URL ?? "https://vibook.app/uni/kfupm";

/**
 * Invitations station: two invites to hand out, a third after the rehearsal,
 * and a fourth bought on Vibook. Each issued ticket gets a QR and goes out on WhatsApp.
 */
export default function GuestTickets({ data, me }: VisualProps) {
  const [tickets, setTickets] = useState<GuestTicket[] | null>(null);
  const [error, setError] = useState(false);
  const [buying, setBuying] = useState(false);
  const meta = data.stations.meta;
  const start = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);
  const date = formatDate(start);
  const ctx: InviteCtx = { venue: meta.ceremony.venue, date, time: tx("tk.time", { reception: formatTime(riyadhDateTime(meta.ceremony.date, data.invites.reception)), start: formatTime(start) }), invites: data.invites };

  useEffect(() => {
    ticketing
      .list(me, load<string[]>("done", []).includes("rehearsal"))
      .then(setTickets)
      .catch(() => setError(true));
  }, [me]);

  const replace = (t: GuestTicket) => setTickets((all) => all?.map((x) => (x.id === t.id ? t : x)) ?? null);
  const sent = tickets?.filter((t) => t.status === "sent").length ?? 0;
  const usable = tickets?.filter((t) => !t.locked && t.kind !== "vibook").length ?? 0;

  return (
    <div className="rounded-md border border-line bg-sunk p-3 sm:p-4" data-no-swipe>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="flex-1 font-semibold text-petrol">
          {tx("tk.handed", { n: sent, total: usable })}
        </p>
        <span className="flex items-center gap-1.5 rounded-md border border-black/10 bg-white px-2 py-1 text-xs text-[#595959]">
          {tx("tk.via")}
          <VibookMark size={18} />
          {ticketing.demo && <span className="rounded-sm bg-[#f2f2f2] px-1.5 text-[#0a0a0a]">{tx("tk.demo")}</span>}
        </span>
      </div>

      {error && <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">{tx("tk.error")}</p>}
      {!tickets && !error && <p className="p-3 text-sm text-ink3">{tx("common.wait")}</p>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {tickets?.map((t, i) =>
          t.kind === "vibook" ? (
            <BuyCard key={t.id} onOpen={() => setBuying(true)} />
          ) : (
            <Ticket key={t.id} t={t} n={i + 1} onChange={replace} ctx={ctx} link={(x) => whatsappLink(x, me, ctx)} view={(x) => ticketUrl(x, me, ctx)} qrOf={(x) => qrValue(ticketView(x, me, ctx), ticketPageUrl())} send={(g) => ticketing.send(me, t.id, g)} revoke={() => ticketing.revoke(me, t.id)} />
          ),
        )}
      </div>
      <a
        href={VIBOOK_URL}
        target="_blank"
        rel="noreferrer"
        className="mt-3 flex items-center justify-center gap-2 rounded-md border border-black/10 bg-white p-3 text-sm font-semibold text-[#0a0a0a] hover:bg-[#f6f6f6]"
      >
        {tx("tk.events")}
        <VibookMark size={18} />
        <Icon name="external" size={16} />
      </a>

      <Sheet open={buying} onClose={() => setBuying(false)} title={tx("tk.fourth")}>
        <VibookHandoff date={date} venue={meta.ceremony.venue} />
      </Sheet>
    </div>
  );
}

/** Fourth invite: not issued here. A card that opens the Vibook handoff. */
function BuyCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="flex items-center gap-3 rounded-lg border border-black/10 bg-white p-4 text-start hover:bg-[#f6f6f6]">
      <Icon name="ticket" size={24} className="shrink-0 text-[#0a0a0a]" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-[#0a0a0a]">{tx("tk.fourth")}</span>
        <span className="block text-sm text-[#595959]">{tx("tk.fourthHint")}</span>
      </span>
      <Icon name="next" size={16} weight="bold" className="text-[#595959]" />
    </button>
  );
}

/**
 * Handoff to Vibook for the paid fourth invite. Nothing is paid or collected
 * on this site: Vibook sells the ticket, takes payment and issues the QR.
 */
function VibookHandoff({ date, venue }: { date: string; venue: string }) {
  return (
    <div className="pb-2 text-[#0a0a0a]">
      <div className="mb-4 flex flex-col items-center gap-2 rounded-lg border border-black/10 bg-[#f6f6f6] px-4 py-6 text-center">
        <VibookMark size={44} />
        <p className="mt-2 text-lg font-bold">{tx("tk.buy.title")}</p>
        <p className="text-sm text-[#595959]">
          {tx("tk.buy.event", { date })}
          <br />
          {venue}
        </p>
      </div>
      <ol className="mb-4 space-y-2 text-sm text-ink2">
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-[#0a0a0a] text-xs font-bold text-white">1</span>
          {tx("tk.buy.1")}
        </li>
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-[#0a0a0a] text-xs font-bold text-white">2</span>
          {tx("tk.buy.2")}
        </li>
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-[#0a0a0a] text-xs font-bold text-white">3</span>
          {tx("tk.buy.3")}
        </li>
      </ol>
      <a
        href={VIBOOK_URL}
        target="_blank"
        rel="noreferrer"
        className={`${btn} h-12 w-full bg-[#0a0a0a] text-base text-white hover:bg-black`}
      >
        {tx("tk.buy.go")}
        <Icon name="external" size={18} />
      </a>
      <p className="mt-3 text-center text-xs text-[#595959]">
        {tx("tk.buy.noPay")}
      </p>
      <p className="mt-1 text-center text-xs text-ink3">{tx("tk.buy.policy")}</p>
    </div>
  );
}

function Ticket({
  t,
  n,
  onChange,
  ctx,
  link,
  view,
  qrOf,
  send,
  revoke,
}: {
  t: GuestTicket;
  n: number;
  onChange: (t: GuestTicket) => void;
  ctx: InviteCtx;
  link: (t: GuestTicket) => string;
  view: (t: GuestTicket) => string;
  qrOf: (t: GuestTicket) => string;
  send: (g: { name: string; phone: string; gender: Gender }) => Promise<GuestTicket>;
  revoke: () => Promise<GuestTicket>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (t.status !== "sent") return;
    QRCode.toDataURL(qrOf(t), { margin: 1, width: 288, errorCorrectionLevel: "L", color: { dark: "#0a0a0a", light: "#ffffff" } }).then(setQr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.status, t.qr, t.guestName]);

  const title = t.kind === "bonus" ? tx("tk.bonus") : tx("tk.guest", { n });
  const phoneOk = /^0?5\d{8}$/.test(phone.replace(/\s/g, ""));

  if (t.locked) {
    return (
      <div className="chamfer flex items-center gap-3 bg-card p-4 text-ink3">
        <Icon name="gift" size={24} />
        <div>
          <p className="font-semibold text-ink2">{title}</p>
          <p className="text-sm">{tx("tk.bonusLocked")}</p>
        </div>
      </div>
    );
  }

  if (t.status === "sent") {
    return (
      <div className="flex gap-3 rounded-lg border border-black/10 bg-white p-3">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={tx("tk.qrAlt", { name: t.guestName ?? "" })} className="h-24 w-24 shrink-0" />
        ) : (
          <div className="h-24 w-24 shrink-0 bg-sunk" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex items-center justify-between text-xs text-[#595959]">
            <span className="truncate">
              {title} · {t.guestName}
            </span>
            <VibookMark size={16} label={false} />
          </p>
          <a href={view(t)} target="_blank" rel="noreferrer" className="tnum font-semibold text-[#0a0a0a] underline underline-offset-2" dir="ltr" style={{ textAlign: isEn() ? "left" : "right" }}>
            {t.qr}
          </a>
          <p className="text-sm text-[#595959]">{ctx.date}</p>
          <p className="text-sm text-[#595959]">{ctx.time}</p>
          <div className="mt-auto flex gap-2 pt-2">
            <a href={link(t)} target="_blank" rel="noreferrer" className={`${btn} h-11 min-w-0 flex-1 bg-[#0a0a0a] px-3 text-sm text-white hover:bg-black`}>
              <Icon name="share" size={16} />
              {tx("tk.whatsapp")}
            </a>
            <button
              onClick={async () => onChange(await revoke())}
              className={`${btn} h-11 shrink-0 border border-line2 px-3 text-sm text-ink2 hover:bg-sunk`}
              aria-label={tx("tk.cancelAria", { name: t.guestName ?? "" })}
            >
              {tx("tk.cancel")}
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
        <p className="text-sm text-[#595959]">{tx("tk.issuing", { name: name.trim() })}</p>
      </div>
    );
  }

  return (
    <form
      className="chamfer space-y-2 bg-card p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || !phoneOk || !gender) return;
        setBusy(true);
        try {
          onChange(await send({ name: name.trim(), phone: phone.replace(/\s/g, ""), gender }));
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
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tx("tk.guestName")} className="h-11 w-full rounded-md border border-line2 px-3 outline-none focus:border-green" />
      <div className="flex gap-2" role="radiogroup" aria-label={tx("tk.guestGender")}>
        {(
          [
            ["ذكر", tx("tk.guestM")],
            ["أنثى", tx("tk.guestF")],
          ] as const
        ).map(([g, label]) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={gender === g}
            onClick={() => setGender(g)}
            className={`${btn} h-11 flex-1 border text-sm ${gender === g ? "border-green bg-mist text-petrol" : "border-line2 bg-white text-ink2 hover:bg-sunk"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="05xxxxxxxx"
          inputMode="tel"
          dir="ltr"
          className="tnum h-11 min-w-0 flex-1 rounded-md border border-line2 px-3 text-right outline-none focus:border-green"
          aria-label={tx("tk.guestPhone")}
        />
        <button disabled={busy || !name.trim() || !phoneOk || !gender} className={`${btn} h-11 bg-[#0a0a0a] px-4 text-white hover:bg-black`}>
          {tx("tk.issue")}
        </button>
      </div>
    </form>
  );
}
