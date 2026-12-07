import { load, save } from "./storage";
import type { TicketView } from "./ticketing";

/**
 * Gate arrivals, kept in this browser's localStorage so the scanner (/scan) and
 * the admin page (/admin) can be demoed live on one device. A real event would
 * keep this on Vibook's side (its staff app scans and records entry).
 */
export interface Arrival {
  c: string; // invite id
  n: string; // guest
  g: string; // graduate
  gt?: string; // gate
  at: string; // ISO time of entry
}

const KEY = "arrivals";

export const loadArrivals = () => load<Record<string, Arrival>>(KEY, {});

export function markArrived(v: TicketView): Arrival {
  const all = loadArrivals();
  const hit = all[v.c];
  if (hit) return hit;
  const a: Arrival = { c: v.c, n: v.n, g: v.g, gt: v.gt, at: new Date().toISOString() };
  save(KEY, { ...all, [v.c]: a });
  return a;
}

export const clearArrivals = () => save(KEY, {});
