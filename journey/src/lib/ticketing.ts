import type { Me } from "./personalize";
import type { Gender, InvitesFile } from "./types";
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

export const ticketing: TicketProvider = demo;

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
  o?: string; // owner key, so the guest's message reaches the right graduate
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
    o: ownerKey(me),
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
  const lean = { c: view.c, n: view.n, g: view.g, gt: view.gt, z: view.z, p: view.p, f: view.f, b: view.b, o: view.o };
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
