import type { Me } from "./personalize";
import { load, save } from "./storage";

/**
 * Guest ticketing behind one interface, so the provider can change without
 * touching the UI.
 *
 * - "vibook" demo (default): the full Vibook flow simulated in the browser
 *   for the hackathon. Vibook-style ticket codes, issuing delay, a branded
 *   guest ticket page (/ticket) and a QR that opens it. Nothing leaves the device.
 * - "vibook" live: Vibook (vibook.app), the Saudi ticketing platform already used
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
  /** Ticket code printed on the ticket and read by the gate scanner. */
  qr: string;
  issuedAt?: string;
  /** Bonus ticket unlocks after the rehearsal. */
  locked?: boolean;
}

export interface TicketProvider {
  id: "vibook";
  /** true = simulated in the browser (hackathon demo). */
  demo: boolean;
  list(me: Me, rehearsalDone: boolean): Promise<GuestTicket[]>;
  send(me: Me, ticketId: string, guest: { name: string; phone: string }): Promise<GuestTicket>;
  revoke(me: Me, ticketId: string): Promise<GuestTicket>;
}

const ownerKey = (me: Me) => me.graduate?.graduate_id ?? `${me.profile.college_code}-${me.profile.name}`;

/** Short, readable, deterministic code per graduate + ticket. */
function code(owner: string, n: number) {
  let h = 2166136261;
  for (const c of `${owner}#${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const part = (v: number) => (v >>> 0).toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `VB-${part(h)}-${part(Math.imul(h ^ (h >>> 15), 2246822507))}`;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const demo: TicketProvider = {
  id: "vibook",
  demo: true,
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
        qr: c,
        locked: bonus && !rehearsalDone,
        ...saved[id],
      } as GuestTicket;
    });
  },
  async send(me, ticketId, guest) {
    const owner = ownerKey(me);
    const saved = load<Record<string, Partial<GuestTicket>>>(`tickets:${owner}`, {});
    await wait(900); // Vibook issuing round-trip, simulated
    saved[ticketId] = { status: "sent", guestName: guest.name, guestPhone: guest.phone, issuedAt: new Date().toISOString() };
    save(`tickets:${owner}`, saved);
    return (await demo.list(me, true)).find((t) => t.id === ticketId)!;
  },
  async revoke(me, ticketId) {
    const owner = ownerKey(me);
    const saved = load<Record<string, Partial<GuestTicket>>>(`tickets:${owner}`, {});
    await wait(400);
    delete saved[ticketId];
    save(`tickets:${owner}`, saved);
    return (await demo.list(me, true)).find((t) => t.id === ticketId)!;
  },
};

const PROXY = process.env.NEXT_PUBLIC_VIBOOK_PROXY_URL;

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PROXY}${path}`, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  if (!res.ok) throw new Error(`vibook ${res.status}`);
  return res.json() as Promise<T>;
}

/** Contract of OUR proxy (integrations/vibook-proxy), not Vibook's own paths. */
const live: TicketProvider = {
  id: "vibook",
  demo: false,
  list: (me) => call<GuestTicket[]>(`/tickets?owner=${encodeURIComponent(ownerKey(me))}`),
  send: (me, ticketId, guest) =>
    call<GuestTicket>(`/tickets/${encodeURIComponent(ticketId)}/send`, { method: "POST", body: JSON.stringify({ owner: ownerKey(me), ...guest }) }),
  revoke: (me, ticketId) =>
    call<GuestTicket>(`/tickets/${encodeURIComponent(ticketId)}/cancel`, { method: "POST", body: JSON.stringify({ owner: ownerKey(me) }) }),
};

export const ticketing: TicketProvider = PROXY ? live : demo;

/** What the guest ticket page (/ticket) shows. Packed into the URL so it works with no backend. */
export interface TicketView {
  c: string; // code
  n: string; // guest
  g: string; // graduate
  d: string; // date label
  v: string; // venue
  b?: boolean; // rehearsal bonus
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function ticketUrl(t: GuestTicket, me: Me, venue: string, date: string) {
  const view: TicketView = { c: t.qr, n: t.guestName ?? "", g: me.graduate?.name ?? me.profile.name, d: date, v: venue, b: t.kind === "bonus" || undefined };
  const base = typeof window === "undefined" ? "" : window.location.origin;
  return `${base}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/ticket/?t=${b64(JSON.stringify(view))}`;
}

export function readTicketView(param: string | null): TicketView | null {
  if (!param) return null;
  try {
    const v = JSON.parse(unb64(param)) as TicketView;
    return v.c && v.n ? v : null;
  } catch {
    return null;
  }
}

/** WhatsApp message a graduate sends to a guest (opened by the user, never auto-sent). */
export function whatsappLink(t: GuestTicket, me: Me, venue: string, date: string) {
  const text = `حيّاك في حفل تخرجي
${date} · ${venue}
تذكرتك على Vibook: ${ticketUrl(t, me, venue, date)}
${me.graduate?.name ?? me.profile.name}`;
  const phone = (t.guestPhone ?? "").replace(/\D/g, "").replace(/^0/, "966");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
