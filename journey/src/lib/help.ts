import { forMe, type Me } from "./personalize";
import { formatDay, formatDayTime, formatTime, parseRiyadh, riyadhDateTime } from "./time";
import type { AppData } from "./types";

/** A piece of help text: plain, or a personal value we highlight. */
export interface Part {
  text: string;
  strong?: boolean;
}

/**
 * Values the help tree can mention, all taken from the graduate's record and
 * stations.json, so the answers follow the data (gown room, gate, deadlines).
 */
export function helpValues(data: AppData, me: Me) {
  const st = (id: string) => data.stations.stations.find((s) => s.id === id);
  const block = (id: string) => {
    const s = st(id);
    return (s ? forMe<Record<string, unknown>>(s, me) : null) ?? {};
  };
  const meta = data.stations.meta;
  const gather = data.stadium.gathering[me.profile.gender];
  const deadline = (id: string) => {
    const d = st(id)?.next_deadline;
    return d ? formatDayTime(parseRiyadh(d.at)) : "";
  };

  const text: Record<string, string> = {
    gown_location: me.gownLocation ?? String(block("gown-pickup").location ?? ""),
    gown_date: me.gownDate ? formatDay(parseRiyadh(me.gownDate)) : "حسب جدول كليتك",
    gown_window: String(block("gown-schedule").window ?? ""),
    gown_last: deadline("gown-pickup"),
    dress_code: String(block("gown-pickup").dress_code ?? ""),
    confirm_deadline: deadline("graduation-status"),
    guest_tickets: String(me.guestTickets),
    rehearsal: formatDayTime(riyadhDateTime(meta.rehearsal.date, meta.rehearsal.start)),
    gathering: `${me.gathering} (${gather.building})`,
    gathering_deadline: formatTime(riyadhDateTime(meta.ceremony.date, gather.deadline)),
    gate: me.gate,
    parking: String(block("parking").parking ?? ""),
    bus_pickup: String(block("buses").pickup ?? ""),
    exit: me.exit,
  };

  const lists: Record<string, string[]> = {
    gown_not_allowed: ((block("gown-pickup").not_allowed as string[] | undefined) ?? []).map(String),
    invitation_rules: st("invitations")?.rules ?? [],
  };

  return { text, lists };
}

/** "روح {gown_location}." → [{text:"روح "}, {text:"مبنى 54، غرفة 004", strong:true}, {text:"."}] */
export function fillParts(template: string, values: Record<string, string>): Part[] {
  const out: Part[] = [];
  let last = 0;
  for (const m of template.matchAll(/\{([a-z_]+)\}/g)) {
    if (m.index! > last) out.push({ text: template.slice(last, m.index) });
    const v = values[m[1]];
    if (v) out.push({ text: v, strong: true });
    last = m.index! + m[0].length;
  }
  if (last < template.length) out.push({ text: template.slice(last) });
  return out;
}

/** Same as fillParts, flattened to a string. */
export const fillText = (template: string, values: Record<string, string>) =>
  fillParts(template, values)
    .map((p) => p.text)
    .join("");
