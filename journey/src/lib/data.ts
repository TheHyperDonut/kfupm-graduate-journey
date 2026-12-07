import { setEnglishData, type EnglishData } from "./i18n";
import type { AppData, CollegesFile, Graduate, StadiumFile, Station, StationsFile, TransportFile } from "./types";

/**
 * Single entry point for all content. Everything the site shows comes from
 * these four JSON files, so the organisers can change a date, a college or a
 * seat without touching code. To plug in the real backend later, point
 * NEXT_PUBLIC_DATA_URL at an API that serves the same shapes.
 */
const BASE =
  process.env.NEXT_PUBLIC_DATA_URL ?? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/data`;

let cache: Promise<AppData> | null = null;

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(`${BASE}/${file}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`تعذر تحميل ${file} (${res.status})`);
  return res.json() as Promise<T>;
}

/** Optional Saudi-dialect wording layered over stations.json (voice.json). */
type Voice = { stations?: Record<string, Partial<Station>>; variants?: Record<string, Partial<Station>> };

export function loadData(): Promise<AppData> {
  cache ??= Promise.all([
    getJson<StationsFile>("stations.json"),
    getJson<Graduate[]>("mock_graduates.json"),
    getJson<CollegesFile>("colleges.json"),
    getJson<StadiumFile>("stadium.json"),
    getJson<Voice>("voice.json").catch(() => ({}) as Voice),
    getJson<TransportFile>("transport.json").catch(() => undefined),
    getJson<EnglishData>("en.json").catch(() => undefined),
  ])
    .then(([stations, graduates, colleges, stadium, voice, transport, en]) => {
      setEnglishData(en); // English wording for the language switch
      stations.stations = stations.stations.map((s) => ({ ...s, ...(voice.stations?.[s.id] ?? {}) }));
      stations.stations.sort((a, b) => a.order - b.order);
      return { stations, graduates, colleges, stadium, transport, variantCopy: voice.variants };
    })
    .catch((e) => {
      cache = null; // allow a retry
      throw e;
    });
  return cache;
}
