import { getLang, t } from "./i18n";
import type { Station } from "./types";

/** All times in the data files are Riyadh local time (UTC+3, no DST). */
export const RIYADH_OFFSET = "+03:00";
const LOCALES = { ar: "ar-SA-u-ca-gregory-nu-latn", en: "en-GB-u-ca-gregory" } as const;
const TZ = "Asia/Riyadh";

export function parseRiyadh(s: string): Date {
  // Accepts "2027-04-15", "2027-04-15T20:00" or a full ISO string.
  if (/[zZ]|[+-]\d\d:\d\d$/.test(s)) return new Date(s);
  const withTime = s.length === 10 ? `${s}T00:00` : s;
  const withSec = withTime.length === 16 ? `${withTime}:00` : withTime;
  return new Date(`${withSec}${RIYADH_OFFSET}`);
}

export function riyadhDateTime(date: string, time: string): Date {
  return parseRiyadh(`${date}T${time}`);
}

// one formatter per language and pattern, made on first use
const cache = new Map<string, Intl.DateTimeFormat>();
const fmt = (name: string, o: Intl.DateTimeFormatOptions) => {
  const lang = getLang();
  const key = `${lang}:${name}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALES[lang], { timeZone: TZ, ...(lang === "en" && o.hour ? { hour12: true } : {}), ...o });
    cache.set(key, f);
  }
  return f;
};

export const formatDay = (d: Date) => fmt("day", { weekday: "long", day: "numeric", month: "long" }).format(d);
export const formatDate = (d: Date) => fmt("date", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
export const formatTime = (d: Date) => fmt("time", { hour: "numeric", minute: "2-digit" }).format(d);
export const formatShort = (d: Date) => fmt("short", { day: "numeric", month: "short" }).format(d);
export const formatWeekdayShort = (d: Date) => fmt("wd", { weekday: "short" }).format(d);
export const formatDayTime = (d: Date) => `${formatDay(d)}${getLang() === "en" ? ", " : "، "}${formatTime(d)}`;

const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
/** "YYYY-MM-DD" of the given instant in Riyadh. */
export const riyadhDateKey = (d: Date) => keyFmt.format(d);

export type StationStatus = "upcoming" | "open" | "closed";

export function stationStatus(s: Station, now: Date): StationStatus {
  if (now < parseRiyadh(s.opens_at)) return "upcoming";
  if (now > parseRiyadh(s.closes_at)) return "closed";
  return "open";
}

/**
 * The station the journey opens on for a given moment: among open stations,
 * the one that closes soonest (the most urgent; ties go to the later station). Before everything opens it is
 * the first upcoming station; after everything closes it is the last one.
 */
export function currentStationIndex(stations: Station[], now: Date): number {
  const open = stations
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => stationStatus(s, now) === "open")
    // most urgent first; on a tie the later station is the more actionable one
    .sort((a, b) => +parseRiyadh(a.s.closes_at) - +parseRiyadh(b.s.closes_at) || b.s.order - a.s.order);
  if (open.length) return open[0].i;
  const next = stations.findIndex((s) => stationStatus(s, now) === "upcoming");
  return next === -1 ? stations.length - 1 : next;
}

export interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  past: boolean;
  totalMs: number;
}

export function remaining(target: Date, now: Date): Remaining {
  const diff = +target - +now;
  const ms = Math.abs(diff);
  return {
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor(ms / 3_600_000) % 24,
    minutes: Math.floor(ms / 60_000) % 60,
    seconds: Math.floor(ms / 1000) % 60,
    past: diff < 0,
    totalMs: diff,
  };
}

/** "بعد 3 أيام" / "in 3 days" style relative label. */
export function relativeLabel(target: Date, now: Date): string {
  const r = remaining(target, now);
  const en = getLang() === "en";
  const enUnit = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"}`;
  const x =
    r.days >= 1
      ? en ? enUnit(r.days, "day") : plural(r.days, "يوم", "يومين", "أيام")
      : r.hours >= 1
        ? en ? enUnit(r.hours, "hour") : plural(r.hours, "ساعة", "ساعتين", "ساعات")
        : en ? enUnit(Math.max(1, r.minutes), "minute") : plural(Math.max(1, r.minutes), "دقيقة", "دقيقتين", "دقائق");
  return t(r.past ? "rel.ago" : "rel.in", { x });
}

export function plural(n: number, one: string, two: string, few: string, many = one): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
