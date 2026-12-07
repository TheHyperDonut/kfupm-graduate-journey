import { load, save } from "./storage";

/**
 * Messages a guest writes to the graduate from their ticket page (/ticket).
 * They stay hidden until the graduate finishes the last station, then show as
 * the final slide of the journey's wrap-up.
 *
 * Stored in Workers KV through /api/messages on the live site, and always in
 * localStorage too, so the demo works in `npm run dev` (no worker) when the
 * ticket and the journey are opened on the same device.
 */
export interface FamilyMessage {
  id: string;
  owner: string;
  from: string;
  text: string;
  at: string;
}

export const MESSAGE_MAX = 280;

const API = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/messages`;
const localKey = (owner: string) => `messages:${owner}`;

export async function sendFamilyMessage(owner: string, from: string, text: string): Promise<FamilyMessage> {
  const msg: FamilyMessage = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    owner,
    from: from.trim().slice(0, 60),
    text: text.trim().slice(0, MESSAGE_MAX),
    at: new Date().toISOString(),
  };
  save(localKey(owner), [...load<FamilyMessage[]>(localKey(owner), []), msg]);
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ owner: msg.owner, from: msg.from, text: msg.text, id: msg.id }),
    });
    if (!r.ok) throw new Error(String(r.status));
  } catch {
    /* offline or no worker (local dev): the local copy is enough for the demo */
  }
  return msg;
}

/** All messages for a graduate, newest last, from KV and this device merged. */
export async function familyMessages(owner: string): Promise<FamilyMessage[]> {
  const byId = new Map<string, FamilyMessage>();
  for (const m of load<FamilyMessage[]>(localKey(owner), [])) byId.set(m.id, m);
  try {
    const r = await fetch(`${API}?owner=${encodeURIComponent(owner)}`, { cache: "no-store" });
    if (r.ok) {
      const { items } = (await r.json()) as { items?: FamilyMessage[] };
      for (const m of items ?? []) byId.set(m.id, m);
    }
  } catch {
    /* local only */
  }
  return [...byId.values()].sort((a, b) => a.at.localeCompare(b.at));
}
