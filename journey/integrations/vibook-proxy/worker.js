/**
 * Vibook ticketing proxy (Cloudflare Worker).
 *
 * Vibook (https://vibook.app) is the Saudi event-ticketing platform already
 * used by KFUPM clubs (https://vibook.app/uni/kfupm): organisers create an
 * event, Vibook issues QR tickets, and staff scan them at the door.
 *
 * Plan for the ceremony: the organisers create "حفل تخرج الدفعة 57" as a
 * private Vibook event with one ticket type per guest category. Each graduate
 * assigns their allowance to named guests from the journey site, and guests
 * get a Vibook QR ticket that the gate scans with Vibook's staff app.
 *
 * Vibook publishes no API yet. Ask Vibook for organiser API access
 * (info@vibook.app / sales@vibook.app), then fill VIBOOK below. Until then
 * the worker answers 501 and the site keeps its built-in local tickets.
 *
 * Secrets (wrangler secret put …): VIBOOK_API_KEY
 * Vars: ALLOWED_ORIGIN (the site's origin), VIBOOK_EVENT_ID
 *
 * Contract the site expects (src/lib/ticketing.ts):
 *   GET  /tickets?owner=<graduate id>              -> GuestTicket[]
 *   POST /tickets/:id/send   {owner, name, phone}  -> GuestTicket
 *   POST /tickets/:id/cancel {owner}               -> GuestTicket
 */
const VIBOOK = {
  base: null, // Vibook API base URL, from Vibook
  listTickets: null, // tickets held by an attendee/owner for the event
  issueTicket: null, // issue/assign a ticket to a named guest
  cancelTicket: null, // void a ticket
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

    if (!VIBOOK.base) return json({ error: "Vibook API not configured yet" }, 501);

    const headers = { authorization: `Bearer ${env.VIBOOK_API_KEY}`, "content-type": "application/json" };
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/tickets(?:\/([^/]+)\/(send|cancel))?$/);
    if (!m) return json({ error: "not found" }, 404);
    const fill = (p, id) => p.replace("{event}", env.VIBOOK_EVENT_ID).replace("{id}", encodeURIComponent(id ?? ""));

    if (req.method === "GET" && !m[1]) {
      const owner = url.searchParams.get("owner") ?? "";
      const r = await fetch(`${VIBOOK.base}${fill(VIBOOK.listTickets)}?owner=${encodeURIComponent(owner)}`, { headers });
      if (!r.ok) return json({ error: "vibook", status: r.status }, 502);
      return json(((await r.json()).data ?? []).map(toGuestTicket));
    }
    if (req.method === "POST" && m[1]) {
      const body = await req.json();
      const path = fill(m[2] === "send" ? VIBOOK.issueTicket : VIBOOK.cancelTicket, m[1]);
      const r = await fetch(`${VIBOOK.base}${path}`, {
        method: "POST",
        headers,
        body: JSON.stringify(m[2] === "send" ? { owner: body.owner, name: body.name, phone: body.phone } : { owner: body.owner }),
      });
      if (!r.ok) return json({ error: "vibook", status: r.status }, 502);
      return json(toGuestTicket(await r.json()));
    }
    return json({ error: "method not allowed" }, 405);
  },
};

// Map Vibook's ticket object to the site's GuestTicket shape once its fields are known.
function toGuestTicket(t) {
  const x = t.data ?? t;
  return {
    id: String(x.id),
    kind: x.type === "bonus" ? "bonus" : "guest",
    status: x.holder_name ? "sent" : "free",
    guestName: x.holder_name,
    guestPhone: x.holder_phone,
    qr: x.qr ?? `VIBOOK|${x.id}`,
  };
}
