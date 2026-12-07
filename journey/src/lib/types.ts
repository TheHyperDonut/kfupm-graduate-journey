// Shapes of the JSON files in /public/data. Field names mirror the files
// supplied by the organisers so real data can be dropped in unchanged.

export type Gender = "ذكر" | "أنثى";
export type Level = "B" | "G"; // bachelor | graduate studies
export type ZoneCode = `${string}-${"M" | "F"}${Level}`;

export interface Graduate {
  graduate_id: string;
  student_id: string;
  name: string;
  gender: Gender;
  college: string;
  college_code: string;
  degree: string;
  major: string;
  march_group: string;
  college_order_in_march: number;
  seat_zone: string;
  seat_row: number;
  seat_number: number;
  guest_tickets: number;
  gown_pickup_date: string;
  gown_pickup_location: string;
  rehearsal_date: string;
  ceremony_date: string;
  stadium_gate: string;
  stadium_exit: string;
  gathering_point?: string;
}

export interface Deadline {
  label: string;
  at: string;
}

export interface Station {
  id: string;
  order: number;
  phase: string;
  title: string;
  question: string;
  opens_at: string;
  closes_at: string;
  summary: string;
  steps: string[];
  male: Record<string, unknown> | null;
  female: Record<string, unknown> | null;
  guests?: Record<string, unknown>;
  rules?: string[];
  location: string;
  bring: string[];
  next_deadline: Deadline | null;
  links: { label: string; url: string }[];
  note?: string;
  source: string;
  /** Set by the variant layer (lib/mergeStations.ts) on a station that stands for several. */
  merged_from?: string[];
}

export interface StationsFile {
  meta: {
    batch: number;
    note: string;
    ceremony: { date: string; start: string; venue: string };
    rehearsal: { date: string; start: string; end: string };
    timezone: string;
    stadium_gates: { id: number; name: string }[];
    stadium_exits: string[];
  };
  stations: Station[];
}

export interface College {
  code: string;
  name: string;
  short: string;
  en: string;
  color: string;
  counts: Record<"MB" | "MG" | "FB" | "FG", number>;
}

export interface MarchGroup {
  id: string;
  gender: Gender;
  levels: Level[];
  order: string[];
  flag: string;
}

export interface CollegesFile {
  colleges: College[];
  degrees: { id: string; level: Level }[];
  march_groups: MarchGroup[];
}

export interface Pt {
  x: number;
  y: number;
}
export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Labeled extends Pt {
  label: string;
}

export interface StadiumFile {
  track: { straight: number; inner_radius: number; width: number };
  field: { w: number; h: number };
  stands: { depth: number; tiers: number; open_side: string };
  stage: Rect & { label: string };
  vip: Rect & { label: string };
  seating: {
    x0: number;
    x1: number;
    female: { y_top: number; row_depth: number; levels: string[] };
    aisle: number;
    male: { y_bottom: number; split: string };
    male_rows_north_to_south: string[];
    seat_pitch: Pt;
  };
  screens: { xs: number[]; y_north: number; y_south: number };
  points: Record<"student_entrance" | "march_start" | "march_gate" | "certificate" | "march_exit", Labeled>;
  march_route: Pt[];
  gates: (Pt & { id: number; name: string; for: string })[];
  exits: (Pt & { name: string; gender: Gender; path: Pt[] })[];
  buildings: (Pt & { id: string; label: string; w: number; h: number; gathering: Gender })[];
  parking: (Pt & { id: string; label: string; w: number; h: number })[];
  gathering: Record<Gender, { building: string; label: string; deadline: string }>;
  entry_path: Pt[];
}

/** help.json: the "need help?" decision tree. Text may hold {tokens} filled from the graduate's data. */
export interface HelpContact {
  name: string;
  how: string;
  url?: string;
  email?: string;
}
export interface HelpOption {
  id: string;
  title: string;
  steps: string[];
  /** Name of a list to show under the steps (e.g. gown_not_allowed). */
  list?: string;
}
export interface HelpTopic {
  id: string;
  icon: string;
  title: string;
  hint: string;
  station: string;
  contact: string;
  options: HelpOption[];
}
export interface HelpFile {
  contacts: Record<string, HelpContact>;
  topics: HelpTopic[];
}

/** finale.json: copy for the "KFUPM Wrapped" story after the ceremony. */
export interface FinaleFile {
  title: string;
  rector: { title: string; text: string };
  closing: string[];
  farewell: string;
  motto: string;
}

/** invites.json: where each kind of guest enters, sits and parks. Female guests have their own route. */
export interface GuestRouteData {
  gate: string;
  zone: string;
  parking: string;
}
export interface InvitesFile {
  note: string;
  /** Guests are received from this Riyadh time on the ceremony day. */
  reception: string;
  guest: Record<"male" | "female", GuestRouteData>;
}

export interface TransportGroup {
  label: string;
  lots: { id: string; label: string }[];
  stop: { name: string; from: string; line: string };
}

/** transport.json: lots and nearest bus stop by gender and campus residency (merged-transport variant). */
export interface TransportFile {
  note: string;
  station: Pick<Station, "title" | "question" | "summary" | "steps">;
  groups: Record<"male-commuter" | "male-resident" | "female-commuter" | "female-resident", TransportGroup>;
}

export interface AppData {
  stations: StationsFile;
  graduates: Graduate[];
  colleges: CollegesFile;
  stadium: StadiumFile;
  help: HelpFile;
  finale: FinaleFile;
  invites: InvitesFile;
  transport?: TransportFile;
  /** voice.json "variants": wording for stations that variants create (merged stations). */
  variantCopy?: Record<string, Partial<Station>>;
}

/** What the graduate tells us once, plus the matched record if any. */
export interface Profile {
  gender: Gender;
  college_code: string;
  degree: string;
  name: string;
  graduate_id?: string;
  /** Signed in with student ID + one-time code (the secure-login variant). */
  verified?: boolean;
  /** Lives in campus housing (asked only with the merged-transport variant). */
  resident?: boolean;
}
