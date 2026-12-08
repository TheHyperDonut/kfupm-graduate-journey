import { load, save } from "./storage";

/**
 * Messages to the graduate: from a guest's ticket page (/ticket), or from anyone
 * the graduate sent their memory-board link to (/board), with an optional photo.
 * They stay sealed until after the ceremony, then show on the memory board and
 * as the final slide of the journey's wrap-up.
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
  /** A photo URL (served by the worker) or, for this device's own copy, a data URL. */
  photo?: string;
}

export const MESSAGE_MAX = 280;
export const BOARD_MAX = 500;

const API = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/messages`;
const localKey = (owner: string) => `messages:${owner}`;

export async function sendFamilyMessage(owner: string, from: string, text: string, photo?: string, max = MESSAGE_MAX): Promise<FamilyMessage> {
  const msg: FamilyMessage = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    owner,
    from: from.trim().slice(0, 60),
    text: text.trim().slice(0, max),
    at: new Date().toISOString(),
    ...(photo ? { photo } : {}),
  };
  try {
    save(localKey(owner), [...load<FamilyMessage[]>(localKey(owner), []), msg]);
  } catch {
    /* storage full (photos are big): the server copy is the one that counts */
  }
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ owner: msg.owner, from: msg.from, text: msg.text, id: msg.id, photo }),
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
      for (const m of (items ?? []) as (Omit<FamilyMessage, "photo"> & { photo?: boolean | string })[]) {
        const local = byId.get(m.id)?.photo;
        const photo = m.photo ? local ?? `${API}/photo?owner=${encodeURIComponent(owner)}&id=${encodeURIComponent(m.id)}` : undefined;
        byId.set(m.id, { ...m, photo });
      }
    }
  } catch {
    /* local only */
  }
  return [...byId.values()].sort((a, b) => a.at.localeCompare(b.at));
}

/** Shrink a picked photo to a JPEG data URL small enough to store (longest side 1000px). */
export function compressPhoto(file: File, maxSide = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let out = c.toDataURL("image/jpeg", quality);
      if (out.length > 650_000) out = c.toDataURL("image/jpeg", 0.6);
      resolve(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("not an image"));
    };
    img.src = url;
  });
}

/** The link a graduate sends so anyone can write on their memory board. */
export function boardLink(owner: string, firstName: string, female: boolean): string {
  const base = `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/board/`;
  const q = new URLSearchParams({ o: owner, n: firstName, ...(female ? { f: "1" } : {}) });
  return `${base}?${q.toString()}`;
}
