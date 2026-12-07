import type { Me } from "./personalize";
import { load, save } from "./storage";

/**
 * Guest ticketing, faked end to end for the hackathon demo.
 * It looks and behaves like Vibook (vibook.app, the ticketing platform KFUPM
 * clubs already use): VB- ticket codes, an issuing delay, a branded guest
 * ticket page (/ticket) and a QR that opens it. Nothing leaves the device and
 * no Vibook API is needed. The UI talks only to `TicketProvider`, so a real
 * provider could replace `demo` later without touching any screen.
 */
export type TicketStatus = "free" | "sent";

/**
 * Invitation policy (tester feedback, #18): two invites for everyone, a third
 * once rehearsal attendance is confirmed, and a fourth bought on Vibook.
 * Payment stays on Vibook; this site only hands off to it.
 */
export const INVITES = { base: 2, rehearsal: 1, vibook: 1 } as const;

export interface GuestTicket {
  id: string;
  /** guest: free invite · bonus: unlocked by the rehearsal · vibook: bought on Vibook (handoff only) */
  kind: "guest" | "bonus" | "vibook";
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

/** Stable id of the graduate who owns the tickets (also keys their family messages). */
export const ownerKey = (me: Me) => me.graduate?.graduate_id ?? `${me.profile.college_code}-${me.profile.name}`;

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
    const n = INVITES.base;
    const issued = Array.from({ length: n + INVITES.rehearsal }, (_, i) => {
      const id = `${owner}-${i + 1}`;
      const bonus = i >= n;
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
    // The fourth is never issued here: it is a handoff to Vibook, which sells and issues it.
    const bought: GuestTicket = { id: `${owner}-vibook`, kind: "vibook", status: "free", qr: "" };
    return [...issued, bought];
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

export const ticketing: TicketProvider = demo;

/** What the guest ticket page (/ticket) shows. Packed into the URL so it works with no backend. */
export interface TicketView {
  c: string; // code
  n: string; // guest
  g: string; // graduate
  d: string; // date label
  v: string; // venue
  b?: boolean; // rehearsal bonus
  o?: string; // owner key, so the guest's message reaches the right graduate
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function ticketUrl(t: GuestTicket, me: Me, venue: string, date: string) {
  const view: TicketView = { c: t.qr, n: t.guestName ?? "", g: me.graduate?.name ?? me.profile.name, d: date, v: venue, b: t.kind === "bonus" || undefined, o: ownerKey(me) };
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
