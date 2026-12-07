import type { Station } from "./types";

/**
 * Variant layer over stations.json: merges stations without touching the
 * organisers' file. A merged station keeps `merged_from`, so progress,
 * locking and "done" still line up with the original stations when a
 * variant is turned off again.
 */
export type MergeSpec = Pick<Station, "id" | "title" | "question" | "summary"> & Partial<Station>;

const unique = <T,>(xs: T[]) => [...new Set(xs)];
const earliest = (xs: string[]) => xs.reduce((a, b) => (a < b ? a : b));
const latest = (xs: string[]) => xs.reduce((a, b) => (a > b ? a : b));

function mergeBlocks(blocks: (Record<string, unknown> | null | undefined)[]): Record<string, unknown> | null {
  const present = blocks.filter((b): b is Record<string, unknown> => !!b);
  return present.length ? Object.assign({}, ...present) : null;
}

/** Replace the stations listed in `ids` with one station, placed where the first of them was. */
export function mergeInto(stations: Station[], ids: string[], spec: MergeSpec): Station[] {
  const parts = ids.map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s);
  if (parts.length < 2) return stations;
  const first = parts[0];
  const lastPart = parts[parts.length - 1];

  const merged: Station = {
    ...first,
    opens_at: earliest(parts.map((p) => p.opens_at)),
    closes_at: latest(parts.map((p) => p.closes_at)),
    steps: parts.flatMap((p) => p.steps),
    bring: unique(parts.flatMap((p) => p.bring)),
    rules: parts.some((p) => p.rules?.length) ? unique(parts.flatMap((p) => p.rules ?? [])) : undefined,
    links: parts.flatMap((p) => p.links),
    male: mergeBlocks(parts.map((p) => p.male)),
    female: mergeBlocks(parts.map((p) => p.female)),
    guests: parts.find((p) => p.guests)?.guests,
    location: parts.map((p) => p.location).find(Boolean) ?? "",
    note: parts.map((p) => p.note).filter(Boolean).join(" ") || undefined,
    next_deadline: lastPart.next_deadline,
    source: unique(parts.map((p) => p.source)).join(" · "),
    ...spec,
    merged_from: parts.map((p) => p.id),
  };

  const drop = new Set(parts.map((p) => p.id));
  const out: Station[] = [];
  for (const s of stations) {
    if (s.id === first.id) out.push(merged);
    else if (!drop.has(s.id)) out.push(s);
  }
  return out.map((s, i) => ({ ...s, order: i + 1 }));
}

/** A station counts as done when it was ticked, or when every station it merges was. */
export const isDone = (s: Station, done: string[]) =>
  done.includes(s.id) || (!!s.merged_from && s.merged_from.every((id) => done.includes(id)));

/** Ticking a merged station also ticks (or unticks) the stations it stands for. */
export function toggleDoneIds(s: Station, done: string[]): string[] {
  const ids = [s.id, ...(s.merged_from ?? [])];
  return isDone(s, done) ? done.filter((d) => !ids.includes(d)) : unique([...done, ...ids]);
}
