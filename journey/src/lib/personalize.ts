import { getLang, t, tr } from "./i18n";
import type { AppData, College, Gender, Graduate, Level, MarchGroup, Profile, Station } from "./types";

/**
 * Everything personal the journey needs, resolved once from the profile and
 * the data files. Components read from here instead of digging in raw JSON.
 */
export interface Me {
  profile: Profile;
  graduate?: Graduate;
  firstName: string;
  isFemale: boolean;
  college: College;
  level: Level;
  zone: string;
  row?: number;
  seat?: number;
  marchGroup?: MarchGroup;
  marchPosition: number; // 1-based position of the college inside its group
  marchTotal: number;
  marchBefore?: College;
  marchAfter?: College;
  gate: string;
  exit: string;
  gathering: string;
  gatheringId: string;
  guestTickets: number;
  gownDate?: string;
  gownLocation?: string;
}

export const genderKey = (g: Gender) => (g === "أنثى" ? "female" : "male");

export function levelOf(degree: string, data: AppData): Level {
  return data.colleges.degrees.find((d) => d.id === degree)?.level ?? "B";
}

export function zoneCode(college: string, gender: Gender, level: Level) {
  return `${college}-${gender === "أنثى" ? "F" : "M"}${level}`;
}

/** Gender-specific block of a station (`male` / `female` in stations.json). */
export function forMe<T = Record<string, unknown>>(s: Station, me: Me): T | null {
  return (s[genderKey(me.profile.gender)] as T | null) ?? null;
}

/**
 * Station texts in stations.json mention record fields, e.g. "(seat_zone)".
 * Treat them as slots: swap each for this graduate's value, and drop the ones
 * we can't fill so a raw field name is never shown.
 */
export function fillTokens(text: string, me: Me, fmtDate: (iso: string) => string): string {
  const en = getLang() === "en";
  const values: Record<string, string | undefined> = {
    seat_zone: me.zone,
    seat_row: me.row ? (en ? `row ${me.row}` : `الصف ${me.row}`) : undefined,
    seat_number: me.seat ? (en ? `seat ${me.seat}` : `المقعد ${me.seat}`) : undefined,
    college_order_in_march: `${t("d.turn")}: ${t("of", { a: me.marchPosition, b: me.marchTotal })}`,
    gown_pickup_date: me.gownDate ? fmtDate(me.gownDate) : undefined,
    gown_pickup_location: me.gownLocation,
    stadium_gate: me.gate,
    stadium_exit: me.exit,
    guest_tickets: String(me.guestTickets),
    gathering_point: me.gathering,
  };
  return text
    .replace(/\b[a-z]+(?:_[a-z]+)+\b/g, (k) => values[k] ?? "")
    .replace(/\(\s*(?:و\s*|and\s*)?\)/g, "")
    .replace(/\(\s*and\s*/g, "(")
    .replace(/\s*and\s*\)/g, ")")
    .replace(/\(\s*و\s*/g, "(")
    .replace(/\s*و\s*\)/g, ")")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.،])/g, "$1")
    .trim();
}

export function candidates(data: AppData, p: Pick<Profile, "gender" | "college_code" | "degree">): Graduate[] {
  return data.graduates.filter(
    (g) => g.gender === p.gender && g.college_code === p.college_code && g.degree === p.degree,
  );
}

export function buildMe(data: AppData, profile: Profile): Me {
  const graduate = profile.graduate_id
    ? data.graduates.find((g) => g.graduate_id === profile.graduate_id)
    : undefined;
  const found = data.colleges.colleges.find((c) => c.code === profile.college_code) ?? data.colleges.colleges[0];
  const college = localCollege(found);
  const level = levelOf(profile.degree, data);
  const isFemale = profile.gender === "أنثى";

  const marchGroup = data.colleges.march_groups.find(
    (m) => m.gender === profile.gender && m.levels.includes(level),
  );
  const order = marchGroup?.order ?? [];
  const idx = order.indexOf(college.code);
  const byCode = (c?: string) => {
    const x = data.colleges.colleges.find((y) => y.code === c);
    return x && localCollege(x);
  };

  const stationBlock = (id: string) => {
    const s = data.stations.stations.find((x) => x.id === id);
    return (s?.[genderKey(profile.gender)] ?? {}) as Record<string, string>;
  };
  const gather = data.stadium.gathering[profile.gender];

  return {
    profile,
    graduate,
    firstName: (graduate?.name ?? profile.name).trim().split(/\s+/)[0] || "خريجنا",
    isFemale,
    college,
    level,
    zone: graduate?.seat_zone ?? zoneCode(college.code, profile.gender, level),
    row: graduate?.seat_row,
    seat: graduate?.seat_number,
    marchGroup,
    marchPosition: graduate?.college_order_in_march ?? idx + 1,
    marchTotal: order.length,
    marchBefore: byCode(order[idx - 1]),
    marchAfter: byCode(order[idx + 1]),
    // display strings follow the chosen language (en.json); comparisons use ids, never these
    gate: tr(graduate?.stadium_gate ?? stationBlock("gate").stadium_gate ?? "البوابة الشرقية (3)"),
    exit: tr(graduate?.stadium_exit ?? stationBlock("after").exit ?? ""),
    gathering: tr(graduate?.gathering_point ?? gather.label),
    gatheringId: gather.building,
    guestTickets: 2, // policy (#18): two invites for everyone; the record field is ignored
    gownDate: graduate?.gown_pickup_date,
    gownLocation: tr(graduate?.gown_pickup_location ?? stationBlock("gown-pickup").location ?? "") || undefined,
  };
}

/** College with its English name in English mode (colleges.json carries `en`). */
export function localCollege(c: College): College {
  return getLang() === "en" ? { ...c, name: c.en, short: c.en } : c;
}
