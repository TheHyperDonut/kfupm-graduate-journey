import type { AppData } from "./types";
import type { Me } from "./personalize";
import { parseRiyadh, riyadhDateTime } from "./time";

export interface CalEvent {
  uid: string;
  title: string;
  start: Date;
  end: Date;
  location?: string;
  description?: string;
}

/** The graduate's personal key dates, all derived from the data files. */
export function personalEvents(data: AppData, me: Me): CalEvent[] {
  const m = data.stations.meta;
  const h = (d: Date, hours: number) => new Date(+d + hours * 3_600_000);
  const ev: CalEvent[] = [];
  const gownStation = data.stations.stations.find((s) => s.id === "gown-pickup");
  if (me.gownDate) {
    const s = riyadhDateTime(me.gownDate, me.isFemale ? "09:00" : "08:30");
    ev.push({ uid: "gown", title: "استلام زي التخرج", start: s, end: h(s, 1), location: me.gownLocation, description: "جيب بطاقتك الجامعية." });
  } else if (gownStation) {
    const s = parseRiyadh(gownStation.opens_at);
    ev.push({ uid: "gown", title: "بداية استلام زي التخرج", start: s, end: h(s, 1), location: me.gownLocation });
  }
  const r0 = riyadhDateTime(m.rehearsal.date, m.rehearsal.start);
  const r1 = riyadhDateTime(m.rehearsal.date, m.rehearsal.end);
  ev.push({ uid: "rehearsal", title: "بروفة حفل التخرج", start: r0, end: r1, location: m.ceremony.venue, description: "احضرها وخذ دعوة زيادة." });
  const g = riyadhDateTime(m.ceremony.date, data.stadium.gathering[me.profile.gender].deadline);
  ev.push({ uid: "gather", title: `التجمع في ${me.gathering}`, start: h(g, -0.5), end: g, location: me.gathering, description: `وبعدها ادخل من ${me.gate}. لا تنسى الروب.` });
  const c = riyadhDateTime(m.ceremony.date, m.ceremony.start);
  ev.push({ uid: "ceremony", title: `حفل تخرج الدفعة ${m.batch}`, start: c, end: h(c, 2.5), location: m.ceremony.venue, description: `منطقة جلوسك: ${me.zone}` });
  return ev;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s = "") => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export function toIcs(events: CalEvent[]): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Graduate Journey 57//AR", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}@graduate-journey-57`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(e.start)}`,
      `DTEND:${stamp(e.end)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      "BEGIN:VALARM",
      "TRIGGER:-PT12H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(e.title)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(events: CalEvent[], filename = "graduation-57.ics") {
  const blob = new Blob([toIcs(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
