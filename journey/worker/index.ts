/**
 * Cloudflare Worker in front of the static site.
 * - Everything except /api/* is served straight from the static export (journey/out).
 * - /api/feedback stores tester feedback in Workers KV so the team can read it at /feedback.
 */

interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(opts: { prefix?: string; limit?: number; cursor?: string }): Promise<{ keys: { name: string }[]; list_complete: boolean; cursor?: string }>;
}
interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  FEEDBACK?: KV;
  TEAM_KEY?: string;
}

const KINDS = ["like", "bug", "idea"] as const;
type Kind = (typeof KINDS)[number];
interface Feedback {
  id: string;
  at: string;
  kind: Kind;
  text: string;
  name?: string;
  done?: boolean;
  context?: Record<string, string>;
  country?: string;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);

const worker = {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);

    if (url.pathname === "/api/health") return json({ ok: true, feedback: !!env.FEEDBACK });

    if (url.pathname.startsWith("/api/feedback")) {
      const kv = env.FEEDBACK;
      if (!kv) return json({ error: "feedback storage is not configured" }, 503);
      const teamOk = !!env.TEAM_KEY && req.headers.get("x-team-key") === env.TEAM_KEY;

      // submit: open to every tester
      if (req.method === "POST" && url.pathname === "/api/feedback") {
        let body: Record<string, unknown>;
        try {
          body = (await req.json()) as Record<string, unknown>;
        } catch {
          return json({ error: "bad json" }, 400);
        }
        const text = clip(body.text, 2000);
        const kind = KINDS.includes(body.kind as Kind) ? (body.kind as Kind) : "idea";
        if (!text) return json({ error: "empty" }, 400);
        const ctx: Record<string, string> = {};
        if (body.context && typeof body.context === "object") {
          for (const [k, v] of Object.entries(body.context as Record<string, unknown>).slice(0, 12)) {
            const s = clip(v, 300);
            if (s) ctx[k.slice(0, 30)] = s;
          }
        }
        const at = new Date().toISOString();
        // reverse-time key so a plain list() returns the newest first
        const id = `${(9e15 - Date.now()).toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
        const item: Feedback = {
          id,
          at,
          kind,
          text,
          name: clip(body.name, 60) || undefined,
          context: ctx,
          country: (req as Request & { cf?: { country?: string } }).cf?.country,
        };
        await kv.put(`fb:${id}`, JSON.stringify(item));
        return json({ ok: true, id });
      }

      // read and triage: team only
      if (!teamOk) return json({ error: "team key required" }, 401);

      if (req.method === "GET" && url.pathname === "/api/feedback") {
        const keys: string[] = [];
        let cursor: string | undefined;
        do {
          const page = await kv.list({ prefix: "fb:", limit: 1000, cursor });
          keys.push(...page.keys.map((k) => k.name));
          cursor = page.list_complete ? undefined : page.cursor;
        } while (cursor && keys.length < 500);
        const items = (await Promise.all(keys.slice(0, 500).map((k) => kv.get(k)))).filter(Boolean).map((v) => JSON.parse(v as string) as Feedback);
        return json({ items });
      }

      const m = url.pathname.match(/^\/api\/feedback\/([\w-]+)$/);
      if (m && req.method === "PATCH") {
        const raw = await kv.get(`fb:${m[1]}`);
        if (!raw) return json({ error: "not found" }, 404);
        const item = JSON.parse(raw) as Feedback;
        const body = (await req.json().catch(() => ({}))) as { done?: boolean };
        item.done = !!body.done;
        await kv.put(`fb:${m[1]}`, JSON.stringify(item));
        return json({ ok: true });
      }
      if (m && req.method === "DELETE") {
        await kv.delete(`fb:${m[1]}`);
        return json({ ok: true });
      }
    }
    return json({ error: "not found" }, 404);
  },
};

export default worker;
