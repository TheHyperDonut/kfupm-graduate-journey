import type { Station } from "./types";

/** All times in the data files are Riyadh local time (UTC+3, no DST). */
export const RIYADH_OFFSET = "+03:00";
const LOCALE = "ar-SA-u-ca-gregory-nu-latn";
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

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, ...o });
const dayFmt = fmt({ weekday: "long", day: "numeric", month: "long" });
const dateFmt = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFmt = fmt({ hour: "numeric", minute: "2-digit" });
const shortFmt = fmt({ day: "numeric", month: "short" });

export const formatDay = (d: Date) => dayFmt.format(d);
export const formatDate = (d: Date) => dateFmt.format(d);
export const formatTime = (d: Date) => timeFmt.format(d);
export const formatShort = (d: Date) => shortFmt.format(d);
export const formatDayTime = (d: Date) => `${dayFmt.format(d)}، ${timeFmt.format(d)}`;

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

/** "بعد 3 أيام" / "بعد ساعتين" style relative label. */
export function relativeLabel(target: Date, now: Date): string {
  const r = remaining(target, now);
  const prefix = r.past ? "قبل" : "بعد";
  if (r.days >= 1) return `${prefix} ${plural(r.days, "يوم", "يومين", "أيام")}`;
  if (r.hours >= 1) return `${prefix} ${plural(r.hours, "ساعة", "ساعتين", "ساعات")}`;
  return `${prefix} ${plural(Math.max(1, r.minutes), "دقيقة", "دقيقتين", "دقائق")}`;
}

export function plural(n: number, one: string, two: string, few: string, many = one): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
