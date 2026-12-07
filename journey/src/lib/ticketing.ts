import type { Me } from "./personalize";
import type { Gender, InvitesFile } from "./types";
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
  /** Decides the gate, seating zone and parking printed into the QR. */
  guestGender?: Gender;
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
  send(me: Me, ticketId: string, guest: { name: string; phone: string; gender: Gender }): Promise<GuestTicket>;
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
    saved[ticketId] = {
      status: "sent",
      guestName: guest.name,
      guestPhone: guest.phone,
      guestGender: guest.gender,
      issuedAt: new Date().toISOString(),
      // kept so the admin page can list issued invitations without re-deriving anything
      qr: code(owner, Number(ticketId.slice(ticketId.lastIndexOf("-") + 1))),
      graduateName: me.graduate?.name ?? me.profile.name,
    } as Partial<GuestTicket>;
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

/**
 * What the guest ticket page (/ticket) and the gate scanner (/scan) read.
 * Packed into the URL (and so into the QR) so it works with no backend.
 * The ticket page shows only the id, date and time; the rest rides in the QR for the gate.
 */
export interface TicketView {
  c: string; // invite id
  n: string; // guest
  g: string; // graduate
  d?: string; // date label (not in the QR)
  t?: string; // time label
  v?: string; // venue
  gt?: string; // gate
  z?: string; // seating zone
  p?: string; // parking
  f?: 1; // female guest: dedicated route
  b?: 1; // rehearsal bonus
}

/** Everything the QR needs besides the ticket itself. */
export interface InviteCtx {
  venue: string;
  date: string;
  time: string;
  invites: InvitesFile;
}

export function guestRoute(invites: InvitesFile, gender: Gender | undefined) {
  const female = gender === "أنثى";
  return { ...invites.guest[female ? "female" : "male"], female };
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function ticketView(t: GuestTicket, me: Me, ctx: InviteCtx): TicketView {
  const r = guestRoute(ctx.invites, t.guestGender);
  return {
    c: t.qr,
    n: t.guestName ?? "",
    g: me.graduate?.name ?? me.profile.name,
    d: ctx.date,
    t: ctx.time,
    v: ctx.venue,
    gt: r.gate,
    z: r.zone,
    p: r.parking,
    f: r.female ? 1 : undefined,
    b: t.kind === "bonus" ? 1 : undefined,
  };
}

/** Address of the guest ticket page, without the query. */
export function ticketPageUrl() {
  const base = typeof window === "undefined" ? "" : window.location.origin;
  return `${base}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/ticket/`;
}

export function ticketUrl(t: GuestTicket, me: Me, ctx: InviteCtx) {
  return `${ticketPageUrl()}?t=${b64(JSON.stringify(ticketView(t, me, ctx)))}`;
}

/**
 * What the QR itself carries: the ticket link without the long date, time and
 * venue text, which the gate does not need. Keeps the code coarse enough to scan.
 */
export function qrValue(view: TicketView, pageUrl: string) {
  const lean = { c: view.c, n: view.n, g: view.g, gt: view.gt, z: view.z, p: view.p, f: view.f, b: view.b };
  return `${pageUrl}?t=${b64(JSON.stringify(lean))}`;
}

export function readTicketView(param: string | null): TicketView | null {
  if (!param) return null;
  try {
    const v = JSON.parse(unb64(param)) as TicketView;
    return v.c && v.n ? { ...v, d: v.d ?? "" } : null;
  } catch {
    return null;
  }
}

/** A scanned QR is the ticket URL; also accept a bare `t=` value. */
export function readTicketFromScan(text: string): TicketView | null {
  const raw = text.trim();
  try {
    return readTicketView(new URL(raw).searchParams.get("t"));
  } catch {
    return readTicketView(raw.replace(/^.*[?&]t=/, ""));
  }
}

/** WhatsApp message a graduate sends to a guest (opened by the user, never auto-sent). */
export function whatsappLink(t: GuestTicket, me: Me, ctx: InviteCtx) {
  const text = `حيّاك في حفل تخرجي
${ctx.date} · ${ctx.time}
تذكرتك على Vibook: ${ticketUrl(t, me, ctx)}
${me.graduate?.name ?? me.profile.name}`;
  const phone = (t.guestPhone ?? "").replace(/\D/g, "").replace(/^0/, "966");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export interface IssuedInvite {
  id: string;
  code: string;
  guestName: string;
  guestGender?: Gender;
  graduateName: string;
  issuedAt: string;
}

/** Every invitation issued from this browser (demo provider), newest first. For the admin page. */
export function issuedInvitations(): IssuedInvite[] {
  const out: IssuedInvite[] = [];
  try {
    const prefix = "gj57:tickets:";
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const saved = JSON.parse(window.localStorage.getItem(key) ?? "{}") as Record<string, Partial<GuestTicket> & { graduateName?: string }>;
      for (const [id, t] of Object.entries(saved)) {
        if (t.status !== "sent" || !t.qr) continue;
        out.push({
          id,
          code: t.qr,
          guestName: t.guestName ?? "",
          guestGender: t.guestGender,
          graduateName: t.graduateName ?? key.slice(prefix.length),
          issuedAt: t.issuedAt ?? "",
        });
      }
    }
  } catch {
    /* storage blocked: nothing to list */
  }
  return out.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}
