import type { AppData, College, Gender, Level, Pt, Rect } from "./types";
import type { Me } from "./personalize";

/**
 * Turns stadium.json + colleges.json into concrete geometry (zones, seats,
 * paths). Both the 3D and the 2D views draw from this, so they always agree.
 * Coordinates are metres; x points east, y points north.
 */

export interface Zone extends Rect {
  code: string; // e.g. "CCM-MB"
  college: College;
  gender: Gender;
  level: Level;
  count: number;
  cols: number;
  rows: number;
}

export interface Layout {
  zones: Zone[];
  seats: { x: number; y: number; zone: number }[];
  bounds: Rect;
}

const MIN_W = 3;

function splitProportional(start: number, end: number, weights: number[], min = MIN_W): number[] {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const span = end - start;
  // give tiny groups a minimum size and scale the rest to fit
  const raw = weights.map((w) => (w / total) * span);
  const small = raw.map((r) => r < min);
  const fixed = small.reduce((a, s) => a + (s ? min : 0), 0);
  const restRaw = raw.reduce((a, r, i) => a + (small[i] ? 0 : r), 0) || 1;
  const sizes = raw.map((r, i) => (small[i] ? min : (r / restRaw) * (span - fixed)));
  const edges = [start];
  for (const s of sizes) edges.push(edges[edges.length - 1] + Math.sign(span) * Math.abs(s));
  return edges;
}

function makeZone(college: College, gender: Gender, level: Level, r: Rect, pitch: Pt): Zone {
  const key = `${gender === "أنثى" ? "F" : "M"}${level}` as keyof College["counts"];
  const count = college.counts[key];
  const w = Math.abs(r.x1 - r.x0);
  const h = Math.abs(r.y1 - r.y0);
  // pick a grid that fits the count inside the rectangle with the given pitch
  let cols = Math.max(1, Math.floor(w / pitch.x));
  let rows = Math.ceil(count / cols);
  const maxRows = Math.max(1, Math.floor(h / pitch.y));
  if (rows > maxRows) {
    rows = maxRows;
    cols = Math.ceil(count / rows);
  }
  return { ...r, code: `${college.code}-${key}`, college, gender, level, count, cols, rows };
}

export function computeLayout(data: AppData): Layout {
  const { stadium: st, colleges } = data;
  const S = st.seating;
  const byCode = (c: string) => colleges.colleges.find((x) => x.code === c)!;
  const zones: Zone[] = [];

  // Female rows across the north strip, one row per level, colleges west→east
  // in their march order (largest first), as in seating plan V5.
  let yTop = S.female.y_top;
  for (const lvlKey of S.female.levels) {
    const level = lvlKey.slice(1) as Level;
    const group = colleges.march_groups.find((g) => g.gender === "أنثى" && g.levels.includes(level));
    const order = group?.order ?? colleges.colleges.map((c) => c.code);
    const edges = splitProportional(
      S.x0,
      S.x1,
      order.map((c) => byCode(c).counts[lvlKey as "FB" | "FG"]),
    );
    order.forEach((c, i) =>
      zones.push(
        makeZone(byCode(c), "أنثى", level, { x0: edges[i], x1: edges[i + 1] - 0.6, y0: yTop - S.female.row_depth + 0.6, y1: yTop }, S.seat_pitch),
      ),
    );
    yTop -= S.female.row_depth;
  }

  // Male bands north→south; inside a band bachelor sits west, graduate east.
  const maleTop = yTop - S.aisle;
  const bandCodes = S.male_rows_north_to_south;
  const yEdges = splitProportional(
    maleTop,
    S.male.y_bottom,
    bandCodes.map((c) => byCode(c).counts.MB + byCode(c).counts.MG),
    4,
  );
  bandCodes.forEach((c, i) => {
    const col = byCode(c);
    const xEdges = splitProportional(S.x0, S.x1, [col.counts.MB, col.counts.MG], 6);
    const y1 = yEdges[i];
    const y0 = yEdges[i + 1] + 0.8;
    zones.push(makeZone(col, "ذكر", "B", { x0: xEdges[0], x1: xEdges[1] - 1.2, y0, y1 }, S.seat_pitch));
    zones.push(makeZone(col, "ذكر", "G", { x0: xEdges[1], x1: xEdges[2], y0, y1 }, S.seat_pitch));
  });

  const seats: Layout["seats"] = [];
  zones.forEach((z, zi) => {
    for (let k = 0; k < z.count; k++) {
      const p = seatInZone(z, Math.floor(k / z.cols) + 1, (k % z.cols) + 1);
      seats.push({ ...p, zone: zi });
    }
  });

  return { zones, seats, bounds: { x0: S.x0, x1: S.x1, y0: S.male.y_bottom, y1: S.female.y_top } };
}

/** Row 1 is the zone's north edge, seat 1 its west (stage-facing) edge. */
export function seatInZone(z: Zone, row: number, seat: number): Pt {
  const w = z.x1 - z.x0;
  const h = z.y1 - z.y0;
  const r = Math.min(Math.max(row, 1), z.rows);
  const s = Math.min(Math.max(seat, 1), z.cols);
  return {
    x: z.x0 + (w * (s - 0.5)) / z.cols,
    y: z.y1 - (h * (r - 0.5)) / z.rows,
  };
}

export function findZone(layout: Layout, code: string): Zone | undefined {
  return layout.zones.find((z) => z.code === code);
}

export function mySeat(layout: Layout, me: Me): Pt | undefined {
  const z = findZone(layout, me.zone);
  if (!z) return undefined;
  if (me.row && me.seat) return seatInZone(z, me.row, me.seat);
  return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 };
}

/* ---------- polylines ---------- */

export function polyLength(pts: Pt[]): number {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return L;
}

export function pointAt(pts: Pt[], d: number): Pt & { angle: number } {
  let left = Math.max(0, d);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= seg;
  }
  const last = pts[pts.length - 1];
  return { ...last, angle: 0 };
}

/* ---------- personal routes ---------- */

export function seatPath(data: AppData, seat: Pt): Pt[] {
  const start = data.stadium.points.march_start;
  const aisleX = data.stadium.seating.x1 + 2;
  return [start, { x: aisleX, y: start.y }, { x: aisleX, y: seat.y }, seat];
}

/** Gathering building → gate → procession start → seat. */
export function arrivalPath(data: AppData, me: Me, seat?: Pt): Pt[] {
  const b = data.stadium.buildings.find((x) => x.id === me.gatheringId);
  const pts: Pt[] = [];
  if (b) pts.push({ x: b.x, y: b.y + b.h / 2 });
  pts.push(...data.stadium.entry_path);
  if (seat) pts.push(...seatPath(data, seat).slice(1));
  return pts;
}

/** Gate 3 → procession start → seat: what the "وصّلني لمقعدي" follow-cam walks. */
export function guidePath(data: AppData, seat: Pt): Pt[] {
  return [...data.stadium.entry_path, ...seatPath(data, seat).slice(1)];
}

/** Seat → march start → full procession loop past the stage → back to seat. */
export function marchPath(data: AppData, seat?: Pt): Pt[] {
  const route = data.stadium.march_route;
  const pts: Pt[] = [];
  if (seat) pts.push(seat, { x: data.stadium.seating.x1 + 2, y: seat.y });
  pts.push(...route);
  if (seat) pts.push({ x: data.stadium.seating.x1 + 2, y: route[route.length - 1].y }, { x: data.stadium.seating.x1 + 2, y: seat.y }, seat);
  return pts;
}

export function exitPath(data: AppData, me: Me, seat?: Pt): Pt[] {
  const ex = data.stadium.exits.find((e) => e.gender === me.profile.gender) ?? data.stadium.exits[0];
  const pts: Pt[] = [];
  if (seat) {
    pts.push(seat);
    const toEast = ex.x > 0;
    pts.push({ x: toEast ? data.stadium.seating.x1 + 2 : data.stadium.seating.x0 - 3, y: seat.y });
  }
  pts.push(...ex.path);
  return pts;
}

/* ---------- procession stream ---------- */

export interface Marcher {
  college: College;
  isMe: boolean;
  offset: number; // metres behind the head of the procession
}

/**
 * One dot per `per` graduates, colleges in their march order, spaced along
 * the route. The graduate's own dot is placed inside their college block.
 */
export function marchStream(data: AppData, me: Me, per = 8, spacing = 1.6): Marcher[] {
  const g = me.marchGroup;
  if (!g) return [];
  const out: Marcher[] = [];
  let off = 0;
  for (const code of g.order) {
    const col = data.colleges.colleges.find((c) => c.code === code)!;
    const key = (lvl: Level) => `${g.gender === "أنثى" ? "F" : "M"}${lvl}` as keyof College["counts"];
    const n = Math.max(1, Math.round(g.levels.reduce((a, l) => a + col.counts[key(l)], 0) / per));
    const meIdx = code === me.college.code ? Math.floor(n * 0.35) : -1;
    for (let i = 0; i < n; i++) {
      out.push({ college: col, isMe: i === meIdx, offset: off });
      off += spacing;
    }
    off += spacing * 3; // gap between colleges (flag bearer)
  }
  return out;
}
