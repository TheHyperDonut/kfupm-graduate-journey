import type { Me } from "./personalize";
import { load, save } from "./storage";

/**
 * Guest ticketing behind one interface, so the provider can change without
 * touching the UI.
 *
 * - "local": works today with no backend. Tickets live on the device, each
 *   with a QR payload the gate can scan.
 * - "vibook": Vibook (vibook.app), the Saudi ticketing platform already used
 *   by KFUPM clubs. Organisers create the ceremony as a private event there,
 *   and Vibook issues the QR tickets and scans them at the gate with its staff
 *   app. Vibook has no public API yet, so the browser calls a small proxy
 *   (NEXT_PUBLIC_VIBOOK_PROXY_URL, see integrations/vibook-proxy) that holds
 *   the organiser credentials Vibook issues (info@vibook.app).
 */
export type TicketStatus = "free" | "sent";

export interface GuestTicket {
  id: string;
  kind: "guest" | "bonus";
  status: TicketStatus;
  guestName?: string;
  guestPhone?: string;
  /** What the gate scanner reads. */
  qr: string;
  /** Bonus ticket unlocks after the rehearsal. */
  locked?: boolean;
}

export interface TicketProvider {
  id: "local" | "vibook";
  label: string;
  list(me: Me, rehearsalDone: boolean): Promise<GuestTicket[]>;
  send(me: Me, ticketId: string, guest: { name: string; phone: string }): Promise<GuestTicket>;
  revoke(me: Me, ticketId: string): Promise<GuestTicket>;
}

const ownerKey = (me: Me) => me.graduate?.graduate_id ?? `${me.profile.college_code}-${me.profile.name}`;

/** Short, readable, deterministic code per graduate + ticket. */
function code(owner: string, n: number) {
  let h = 2166136261;
  for (const c of `${owner}#${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(0, 7);
}

const local: TicketProvider = {
  id: "local",
  label: "تجريبي · Vibook لاحقًا",
  async list(me, rehearsalDone) {
    const owner = ownerKey(me);
    const saved = load<Record<string, Partial<GuestTicket>>>(`tickets:${owner}`, {});
    const n = me.guestTickets;
    return Array.from({ length: n + 1 }, (_, i) => {
      const id = `${owner}-${i + 1}`;
      const bonus = i === n;
      const c = code(owner, i + 1);
      return {
        id,
        kind: bonus ? "bonus" : "guest",
        status: "free",
        qr: `KFUPM57|${c}`,
        locked: bonus && !rehearsalDone,
        ...saved[id],
      } as GuestTicket;
    });
  },
  async send(me, ticketId, guest) {
    const owner = ownerKey(me);
    const saved = load<Record<string, Partial<GuestTicket>>>(`tickets:${owner}`, {});
    saved[ticketId] = { status: "sent", guestName: guest.name, guestPhone: guest.phone };
    save(`tickets:${owner}`, saved);
    return (await local.list(me, true)).find((t) => t.id === ticketId)!;
  },
  async revoke(me, ticketId) {
    const owner = ownerKey(me);
    const saved = load<Record<string, Partial<GuestTicket>>>(`tickets:${owner}`, {});
    delete saved[ticketId];
    save(`tickets:${owner}`, saved);
    return (await local.list(me, true)).find((t) => t.id === ticketId)!;
  },
};

const PROXY = process.env.NEXT_PUBLIC_VIBOOK_PROXY_URL;

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PROXY}${path}`, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  if (!res.ok) throw new Error(`vibook ${res.status}`);
  return res.json() as Promise<T>;
}

/** Contract of OUR proxy (integrations/vibook-proxy), not Vibook's own paths. */
const vibook: TicketProvider = {
  id: "vibook",
  label: "عبر Vibook",
  list: (me) => call<GuestTicket[]>(`/tickets?owner=${encodeURIComponent(ownerKey(me))}`),
  send: (me, ticketId, guest) =>
    call<GuestTicket>(`/tickets/${encodeURIComponent(ticketId)}/send`, { method: "POST", body: JSON.stringify({ owner: ownerKey(me), ...guest }) }),
  revoke: (me, ticketId) =>
    call<GuestTicket>(`/tickets/${encodeURIComponent(ticketId)}/cancel`, { method: "POST", body: JSON.stringify({ owner: ownerKey(me) }) }),
};

export const ticketing: TicketProvider = PROXY ? vibook : local;

/** WhatsApp message a graduate sends to a guest (opened by the user, never auto-sent). */
export function whatsappLink(t: GuestTicket, me: Me, venue: string, date: string) {
  const text = `حيّاك في حفل تخرجي
${date} · ${venue}
تذكرتك: ${t.qr.split("|")[1]}
${me.graduate?.name ?? me.profile.name}`;
  const phone = (t.guestPhone ?? "").replace(/\D/g, "").replace(/^0/, "966");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
