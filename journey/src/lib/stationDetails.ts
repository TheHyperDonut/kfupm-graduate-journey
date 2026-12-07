import type { AppData, Station } from "./types";
import type { IconName } from "./icons";
import { forMe, type Me } from "./personalize";
import { transportGroup } from "./resident";
import { formatDay, formatDayTime, formatTime, parseRiyadh, riyadhDateTime } from "./time";

export interface Detail {
  icon: IconName;
  label: string;
  value: string | string[];
  tone?: "key" | "danger" | "default";
}

/** Labels for keys that appear in the `male` / `female` blocks of stations.json. */
const KEY_LABELS: Record<string, { label: string; icon: IconName; tone?: Detail["tone"] }> = {
  window: { label: "فترة الاستلام", icon: "calendar" },
  location: { label: "موقع الاستلام", icon: "pin", tone: "key" },
  dress_code: { label: "الزي المعتمد", icon: "shirt" },
  not_allowed: { label: "غير مسموح", icon: "ban", tone: "danger" },
  parking: { label: "موقفك", icon: "parking", tone: "key" },
  pickup: { label: "محطة ركوب الحافلة", icon: "bus", tone: "key" },
  stadium_gate: { label: "بوابة الدخول", icon: "door", tone: "key" },
  exit: { label: "مخرجك", icon: "walk", tone: "key" },
};

/**
 * What this graduate specifically needs at this station: the gender block of
 * the station (rendered generically, so new keys in the JSON still show up)
 * plus facts from the graduate's own record.
 */
export function stationDetails(s: Station, me: Me, data: AppData): Detail[] {
  const out: Detail[] = [];
  // a merged station (variant) gets the personal facts of every station it stands for
  const personal =
    s.merged_from && s.id !== "transport"
      ? s.merged_from
          .flatMap((id) => personalFacts({ ...s, id }, me, data))
          // the merged stations can repeat a fact (e.g. the pickup day); keep it once
          .filter((d, i, all) => all.findIndex((x) => JSON.stringify(x.value) === JSON.stringify(d.value)) === i)
      : personalFacts(s, me, data);
  out.push(...personal);

  const block = forMe<Record<string, unknown>>(s, me) ?? {};
  for (const [k, v] of Object.entries(block)) {
    if (v == null || v === "") continue;
    // skip what the personal record already states more precisely
    if (k === "location" && me.gownLocation && (s.id === "gown-pickup" || s.id === "gown")) continue;
    if (k === "stadium_gate" && personal.some((p) => p.label === "بوابة الدخول")) continue;
    if (k === "exit" && personal.some((p) => p.label === "مخرجك")) continue;
    const meta = KEY_LABELS[k] ?? { label: k, icon: "dot" };
    out.push({ icon: meta.icon, label: meta.label, value: Array.isArray(v) ? v.map(String) : String(v), tone: meta.tone });
  }
  if (s.location && !out.some((d) => d.label.includes("موقع"))) {
    out.push({ icon: "pin", label: "المكان", value: s.location });
  }
  return out;
}

function personalFacts(s: Station, me: Me, data: AppData): Detail[] {
  const meta = data.stations.meta;
  switch (s.id) {
    case "graduation-status":
      return [
        { icon: "cap" as const, label: "بياناتك", value: [me.graduate?.name ?? me.profile.name, me.college.name, `${me.profile.degree}${me.graduate ? ` — ${me.graduate.major}` : ""}`] },
        ...(me.graduate ? [{ icon: "id" as const, label: "الرقم الجامعي", value: me.graduate.student_id }] : []),
      ];
    case "gown-schedule":
      return me.gownDate
        ? [{ icon: "star" as const, label: "يوم استلامك", value: formatDay(parseRiyadh(me.gownDate)), tone: "key" }]
        : [{ icon: "info" as const, label: "يوم استلامك", value: "بيطلع لك بعد اعتماد القائمة" }];
    case "gown-pickup":
      return [
        ...(me.gownLocation ? [{ icon: "pin" as const, label: "موقع الاستلام", value: me.gownLocation, tone: "key" as const }] : []),
        ...(me.gownDate ? [{ icon: "calendar" as const, label: "يومك", value: formatDay(parseRiyadh(me.gownDate)) }] : []),
      ];
    case "invitations":
      return [{ icon: "ticket" as const, label: "دعواتك", value: ["دعوتين لك من الحين", "الثالثة تنفتح بعد البروفة", "الرابعة تشتريها من Vibook"], tone: "key" }];
    case "rehearsal":
      return [
        { icon: "clock" as const, label: "الموعد", value: `${formatDayTime(riyadhDateTime(meta.rehearsal.date, meta.rehearsal.start))} حتى ${formatTime(riyadhDateTime(meta.rehearsal.date, meta.rehearsal.end))}`, tone: "key" },
        { icon: "stadium" as const, label: "المكان", value: meta.ceremony.venue },
      ];
    case "gate":
      return [
        { icon: "building" as const, label: "نقطة تجمعك", value: `${me.gathering} قبل ${formatTime(riyadhDateTime(meta.ceremony.date, data.stadium.gathering[me.profile.gender].deadline))}`, tone: "key" },
        { icon: "door" as const, label: "بوابة الدخول", value: me.gate, tone: "key" },
      ];
    case "seating":
      return [
        { icon: "seat" as const, label: "منطقتك", value: `${me.zone} — ${me.college.short}`, tone: "key" },
        ...(me.row && me.seat ? [{ icon: "hash" as const, label: "الصف والمقعد", value: `الصف ${me.row}، المقعد ${me.seat}`, tone: "key" as const }] : []),
      ];
    case "certificate":
      return [
        { icon: "flag" as const, label: "مجموعتك", value: me.marchGroup?.id ?? "" },
        { icon: "hash" as const, label: "دور كليتك", value: `${me.marchPosition} من ${me.marchTotal}`, tone: "key" },
        ...(me.marchBefore ? [{ icon: "up" as const, label: "تمشي بعد", value: me.marchBefore.short }] : []),
        ...(me.marchAfter ? [{ icon: "down" as const, label: "يمشون بعدك", value: me.marchAfter.short }] : []),
      ];
    case "transport": {
      // merged-transport variant: lots and stop by gender and campus residency
      if (!data.transport || me.profile.resident === undefined) return [];
      const g = data.transport.groups[transportGroup(me.isFemale, me.profile.resident)];
      return [
        { icon: "parking" as const, label: "موقفك", value: `${g.lots[0].id} · ${g.lots[0].label}`, tone: "key" },
        { icon: "bus" as const, label: "أقرب محطة باص", value: `${g.stop.name} · ${g.stop.from}`, tone: "key" },
      ];
    }
    case "after":
      return me.exit ? [{ icon: "walk" as const, label: "مخرجك", value: me.exit, tone: "key" }] : [];
    default:
      return [];
  }
}
