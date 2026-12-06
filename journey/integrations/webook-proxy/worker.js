/**
 * webook ticketing proxy (Cloudflare Worker).
 *
 * Why it exists: webook's API (https://api.webook.com/api/v1) is partner-only.
 * Every request needs a device token in a `token` header, and user-scoped
 * calls also need `Authorization: Bearer <JWT>`. Those are secrets, so the
 * static site calls this worker and the worker calls webook.
 *
 * Access: request device tokens from webook's integration team
 * (api-support@webook.com). webook does not publish endpoint paths; fill
 * WEBOOK_PATHS below from the spec they send you. Until then the worker
 * answers 501 so the site can tell it is not wired yet.
 *
 * Secrets (wrangler secret put …): WEBOOK_DEVICE_TOKEN, WEBOOK_USER_JWT
 * Vars: ALLOWED_ORIGIN (your site's origin)
 *
 * Contract the site expects (src/lib/ticketing.ts):
 *   GET  /tickets?owner=<id>            -> GuestTicket[]
 *   POST /tickets/:id/send   {owner,name,phone} -> GuestTicket
 *   POST /tickets/:id/cancel {owner}            -> GuestTicket
 */
const BASE = "https://api.webook.com/api/v1";

// From webook's spec: "User Bookings → list" and "Ticket Management → send / cancel".
const WEBOOK_PATHS = {
  bookings: null, // e.g. "/user/bookings"
  sendTicket: null, // e.g. "/tickets/{id}/send"
  cancelTransfer: null, // e.g. "/tickets/{id}/cancel"
};

export default {
  async fetch(req, env) {
    const cors = {
      "access-control-allow-origin": env.ALLOWED_ORIGIN ?? "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

    if (!WEBOOK_PATHS.bookings) return json({ error: "webook paths not configured" }, 501);

    const headers = {
      token: env.WEBOOK_DEVICE_TOKEN,
      authorization: `Bearer ${env.WEBOOK_USER_JWT}`,
      "content-type": "application/json",
      "accept-language": "ar",
    };
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/tickets(?:\/([^/]+)\/(send|cancel))?$/);
    if (!m) return json({ error: "not found" }, 404);

    if (req.method === "GET" && !m[1]) {
      const r = await fetch(`${BASE}${WEBOOK_PATHS.bookings}?lang=ar`, { headers });
      if (!r.ok) return json({ error: "webook", status: r.status }, 502);
      return json(toGuestTickets(await r.json()));
    }
    if (req.method === "POST" && m[1]) {
      const body = await req.json();
      const path = (m[2] === "send" ? WEBOOK_PATHS.sendTicket : WEBOOK_PATHS.cancelTransfer).replace("{id}", encodeURIComponent(m[1]));
      const r = await fetch(`${BASE}${path}`, {
        method: "POST",
        headers,
        body: JSON.stringify(m[2] === "send" ? { recipient_name: body.name, recipient_phone: body.phone } : {}),
      });
      if (!r.ok) return json({ error: "webook", status: r.status }, 502);
      return json(toGuestTicket(await r.json()));
    }
    return json({ error: "method not allowed" }, 405);
  },
};

// Map webook's booking/ticket objects to the site's GuestTicket shape once the real fields are known.
function toGuestTickets(res) {
  return (res.data ?? []).map(toGuestTicket);
}
function toGuestTicket(t) {
  const x = t.data ?? t;
  return {
    id: String(x.id),
    kind: "guest",
    status: x.recipient ? "sent" : "free",
    guestName: x.recipient?.name,
    guestPhone: x.recipient?.phone,
    qr: x.qr_code ?? x.barcode ?? `WEBOOK|${x.id}`,
  };
}
