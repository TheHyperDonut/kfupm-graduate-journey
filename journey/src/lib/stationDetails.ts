import type { AppData, Station } from "./types";
import type { IconName } from "./icons";
import { forMe, type Me } from "./personalize";
import { t, tr, trList, type StringKey } from "./i18n";
import { transportGroup } from "./resident";
import { formatDay, formatDayTime, formatTime, parseRiyadh, riyadhDateTime } from "./time";

export interface Detail {
  icon: IconName;
  label: string;
  value: string | string[];
  tone?: "key" | "danger" | "default";
}

/** Labels for keys that appear in the `male` / `female` blocks of stations.json. */
const KEY_LABELS: Record<string, { label: StringKey; icon: IconName; tone?: Detail["tone"] }> = {
  window: { label: "d.window", icon: "calendar" },
  location: { label: "d.location", icon: "pin", tone: "key" },
  dress_code: { label: "d.dress", icon: "shirt" },
  not_allowed: { label: "d.notAllowed", icon: "ban", tone: "danger" },
  parking: { label: "d.parking", icon: "parking", tone: "key" },
  pickup: { label: "d.pickup", icon: "bus", tone: "key" },
  stadium_gate: { label: "d.gate", icon: "door", tone: "key" },
  exit: { label: "d.exit", icon: "walk", tone: "key" },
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
    if (k === "stadium_gate" && personal.some((p) => p.icon === "door")) continue;
    if (k === "exit" && personal.some((p) => p.icon === "walk")) continue;
    const meta = KEY_LABELS[k];
    out.push({
      icon: meta?.icon ?? "dot",
      label: meta ? t(meta.label) : k,
      value: Array.isArray(v) ? trList(v.map(String)) : tr(String(v)),
      tone: meta?.tone,
    });
  }
  if (s.location && !out.some((d) => d.icon === "pin")) {
    out.push({ icon: "pin", label: t("d.place"), value: tr(s.location) });
  }
  return out;
}

function personalFacts(s: Station, me: Me, data: AppData): Detail[] {
  const meta = data.stations.meta;
  switch (s.id) {
    case "graduation-status":
      return [
        { icon: "cap" as const, label: t("d.you"), value: [me.graduate?.name ?? me.profile.name, me.college.name, `${tr(me.profile.degree)}${me.graduate ? ` — ${tr(me.graduate.major)}` : ""}`] },
        ...(me.graduate ? [{ icon: "id" as const, label: t("d.studentId"), value: me.graduate.student_id }] : []),
      ];
    case "gown-schedule":
      return me.gownDate
        ? [{ icon: "star" as const, label: t("d.gownDay"), value: formatDay(parseRiyadh(me.gownDate)), tone: "key" }]
        : [{ icon: "info" as const, label: t("d.gownDay"), value: t("d.gownDayLater") }];
    case "gown-pickup":
      return [
        ...(me.gownLocation ? [{ icon: "pin" as const, label: t("d.location"), value: me.gownLocation, tone: "key" as const }] : []),
        ...(me.gownDate ? [{ icon: "calendar" as const, label: t("d.yourDay"), value: formatDay(parseRiyadh(me.gownDate)) }] : []),
      ];
    case "invitations":
      return [{ icon: "ticket" as const, label: t("d.invites"), value: [t("d.invites.1"), t("d.invites.2"), t("d.invites.3")], tone: "key" }];
    case "rehearsal":
      return [
        { icon: "clock" as const, label: t("d.time"), value: t("d.until", { a: formatDayTime(riyadhDateTime(meta.rehearsal.date, meta.rehearsal.start)), b: formatTime(riyadhDateTime(meta.rehearsal.date, meta.rehearsal.end)) }), tone: "key" },
        { icon: "stadium" as const, label: t("d.place"), value: tr(meta.ceremony.venue) },
      ];
    case "gate":
      return [
        { icon: "building" as const, label: t("d.gather"), value: t("d.gatherBy", { place: me.gathering, time: formatTime(riyadhDateTime(meta.ceremony.date, data.stadium.gathering[me.profile.gender].deadline)) }), tone: "key" },
        { icon: "door" as const, label: t("d.gate"), value: me.gate, tone: "key" },
      ];
    case "seating":
      return [
        { icon: "seat" as const, label: t("d.zone"), value: `${me.zone} — ${me.college.short}`, tone: "key" },
        ...(me.row && me.seat ? [{ icon: "hash" as const, label: t("d.rowSeat"), value: t("d.rowSeatV", { row: me.row, seat: me.seat }), tone: "key" as const }] : []),
      ];
    case "certificate":
      return [
        { icon: "flag" as const, label: t("d.group"), value: tr(me.marchGroup?.id ?? "") },
        { icon: "hash" as const, label: t("d.turn"), value: t("of", { a: me.marchPosition, b: me.marchTotal }), tone: "key" },
        ...(me.marchBefore ? [{ icon: "up" as const, label: t("d.after"), value: me.marchBefore.short }] : []),
        ...(me.marchAfter ? [{ icon: "down" as const, label: t("d.before"), value: me.marchAfter.short }] : []),
      ];
    case "transport": {
      // merged-transport variant: lots and stop by gender and campus residency
      if (!data.transport || me.profile.resident === undefined) return [];
      const g = data.transport.groups[transportGroup(me.isFemale, me.profile.resident)];
      return [
        { icon: "parking" as const, label: t("d.parking"), value: `${tr(g.lots[0].id)} · ${tr(g.lots[0].label)}`, tone: "key" },
        { icon: "bus" as const, label: t("d.stop"), value: `${tr(g.stop.name)} · ${tr(g.stop.from)}`, tone: "key" },
      ];
    }
    case "after":
      return me.exit ? [{ icon: "walk" as const, label: t("d.exit"), value: me.exit, tone: "key" }] : [];
    default:
      return [];
  }
}
