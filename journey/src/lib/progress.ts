import type { Station } from "./types";

/**
 * Smart unlocking. A station opens when:
 * - every station before it is done (you are working on it), or
 * - it is already done, or
 * - its day has arrived (todayIdx), so real life never gets locked out, or
 * - preview mode is on (date tool in use, or the judges' "open all" toggle).
 * Locked stations stay visible and readable; only ticking them off waits.
 */
export function frontierIndex(stations: Station[], done: string[]): number {
  const i = stations.findIndex((s) => !done.includes(s.id));
  return i === -1 ? stations.length : i;
}

export function unlockedFlags(stations: Station[], done: string[], todayIdx: number, preview: boolean): boolean[] {
  const front = frontierIndex(stations, done);
  return stations.map((s, i) => preview || i <= front || i <= todayIdx || done.includes(s.id));
}
