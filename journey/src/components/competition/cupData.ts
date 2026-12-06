import { load, save } from "@/lib/storage";
import type { College, Graduate } from "@/lib/types";
import { loadUserPost } from "../album/albumData";
import { COLLEGE_META, COLLEGE_ORDER, hasSavedMii } from "../avatar/miiData";

export const POINT_VALUES = {
  STATION: 20,
  MII_SAVED: 50,
  ALBUM_POSTED: 60,
  TRIVIA_CORRECT: 30,
} as const;

export interface TriviaQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/** 3 quick KFUPM Batch 57 graduation traditions questions grounded in stations.json. */
export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: "q1",
    prompt: "وش الزي المعتمد للخريجين مع البشت يوم الحفل؟",
    options: [
      "ثوب أبيض مع شماغ أحمر وعقال",
      "ثوب أبيض وغترة أو شماغ أبيض مع عقال أسود وبشت الجامعة",
      "بدلة رسمية كاملة تحت البشت",
    ],
    correctIndex: 1,
    explanation:
      "بحسب تعليمات محطة استلام الزي: الثوب الأبيض والغترة أو الشماغ الأبيض مع العقال الأسود وبشت التخرج، والشماغ الأحمر غير مسموح.",
  },
  {
    id: "q2",
    prompt: "وش الميزة الإضافية اللي يحصل عليها الخريج إذا حضر البروفة؟",
    options: [
      "دعوة ضيف إضافية مجانية",
      "تغيير رقم المقعد في الملعب",
      "استلام الشهادة قبل الحفل",
    ],
    correctIndex: 0,
    explanation:
      "الخريج يحصل على دعوتين أساسيتين، ومن يحضر البروفة تنفتح له دعوة ثالثة إضافية مجانية.",
  },
  {
    id: "q3",
    prompt: "من أي بوابة يدخل الخريجون والخريجات للاستاد وقت المسيرة؟",
    options: [
      "البوابة الغربية (1)",
      "البوابة الشمالية (2)",
      "البوابة الشرقية (3)",
    ],
    correctIndex: 2,
    explanation:
      "دخول الخريجين والخريجات مع المسيرة من البوابة الشرقية (3)، بينما البوابات الأخرى مخصصة للضيوف.",
  },
];

/** Exact graduate counts from mock_graduates.json (151 total). */
export const FALLBACK_COLLEGE_COUNTS: Record<string, number> = {
  CCM: 41,
  CEP: 38,
  CCH: 21,
  CDB: 21,
  KBS: 20,
  CPG: 10,
};

/** Realistic base participation ratios and avg points per active graduate so Points vs % offer two exciting races. */
const SEED_METRICS: Record<string, { participationRate: number; avgPoints: number }> = {
  CCM: { participationRate: 0.78, avgPoints: 185 },
  CEP: { participationRate: 0.76, avgPoints: 192 },
  CCH: { participationRate: 0.81, avgPoints: 176 },
  CDB: { participationRate: 0.71, avgPoints: 168 },
  KBS: { participationRate: 0.85, avgPoints: 190 },
  CPG: { participationRate: 0.9, avgPoints: 205 },
};

export interface CupLedger {
  claimed: Record<string, number>;
  triviaAnswers: Record<string, number>;
  triviaSubmitted: boolean;
}

export interface PointsBreakdown {
  stationsCount: number;
  stationsPts: number;
  miiPts: number;
  albumPts: number;
  triviaPts: number;
  triviaCorrectCount: number;
  triviaDone: boolean;
}

export interface CollegeStanding {
  code: string;
  name: string;
  short: string;
  color: string;
  totalGraduates: number;
  activeGraduates: number;
  totalPoints: number;
  participationPct: number;
  userContribution: number;
  isUserCollege: boolean;
}

export function ledgerStorageKey(graduateId: string): string {
  return `cup:ledger:${graduateId}`;
}

export function loadLedger(graduateId: string): CupLedger {
  const raw = load<Partial<CupLedger> | null>(ledgerStorageKey(graduateId), null);
  return {
    claimed: raw?.claimed && typeof raw.claimed === "object" ? raw.claimed : {},
    triviaAnswers:
      raw?.triviaAnswers && typeof raw.triviaAnswers === "object" ? raw.triviaAnswers : {},
    triviaSubmitted: Boolean(raw?.triviaSubmitted),
  };
}

export function saveLedger(graduateId: string, ledger: CupLedger): void {
  save(ledgerStorageKey(graduateId), ledger);
}

/**
 * Syncs verified activities (stations, saved Mii, Robe Album post, trivia) into the
 * localStorage ledger without ever allowing duplicate point claims for the same key.
 */
export function syncVerifiedClaims(
  graduateId: string,
  doneStationIds: string[],
): { ledger: CupLedger; totalPoints: number; breakdown: PointsBreakdown } {
  const ledger = loadLedger(graduateId);
  let changed = false;

  const claimOnce = (key: string, pts: number) => {
    if (ledger.claimed[key] === undefined) {
      ledger.claimed[key] = pts;
      changed = true;
    }
  };

  for (const stationId of doneStationIds) {
    if (stationId) claimOnce(`station:${stationId}`, POINT_VALUES.STATION);
  }

  if (hasSavedMii(graduateId)) {
    claimOnce("mii:saved", POINT_VALUES.MII_SAVED);
  }

  if (loadUserPost(graduateId) !== null) {
    claimOnce("album:posted", POINT_VALUES.ALBUM_POSTED);
  }

  if (changed) {
    saveLedger(graduateId, ledger);
  }

  let stationsCount = 0;
  let stationsPts = 0;
  let miiPts = 0;
  let albumPts = 0;
  let triviaPts = 0;
  let triviaCorrectCount = 0;

  for (const [k, v] of Object.entries(ledger.claimed)) {
    if (k.startsWith("station:")) {
      stationsCount += 1;
      stationsPts += v;
    } else if (k === "mii:saved") {
      miiPts += v;
    } else if (k === "album:posted") {
      albumPts += v;
    } else if (k.startsWith("trivia:")) {
      triviaPts += v;
      if (v > 0) triviaCorrectCount += 1;
    }
  }

  const totalPoints = stationsPts + miiPts + albumPts + triviaPts;

  return {
    ledger,
    totalPoints,
    breakdown: {
      stationsCount,
      stationsPts,
      miiPts,
      albumPts,
      triviaPts,
      triviaCorrectCount,
      triviaDone: ledger.triviaSubmitted,
    },
  };
}

export function computeStandings(
  graduates: Graduate[],
  userCollegeCode: string,
  userPoints: number,
  collegesOverride?: College[],
): CollegeStanding[] {
  const counts: Record<string, number> = {};
  for (const g of graduates) {
    counts[g.college_code] = (counts[g.college_code] ?? 0) + 1;
  }

  const hasDataset = graduates.length > 0;

  return COLLEGE_ORDER.map((code) => {
    const meta = COLLEGE_META[code];
    const override = collegesOverride?.find((c) => c.code === code);
    const totalGraduates = hasDataset
      ? (counts[code] ?? FALLBACK_COLLEGE_COUNTS[code] ?? 10)
      : (FALLBACK_COLLEGE_COUNTS[code] ?? 10);

    const seed = SEED_METRICS[code] ?? { participationRate: 0.75, avgPoints: 180 };
    const isUserCollege = code === userCollegeCode;

    // Reserve 1 slot for the current user in their college so their participation pushes it up cleanly.
    const maxSeedActive = isUserCollege ? Math.max(0, totalGraduates - 1) : totalGraduates;
    const baseActive = Math.min(
      maxSeedActive,
      Math.max(1, Math.round(totalGraduates * seed.participationRate) - (isUserCollege ? 1 : 0)),
    );
    const basePoints = baseActive * seed.avgPoints;

    const activeGraduates = Math.min(
      totalGraduates,
      baseActive + (isUserCollege && userPoints > 0 ? 1 : 0),
    );
    const totalPoints = basePoints + (isUserCollege ? userPoints : 0);
    const participationPct =
      totalGraduates > 0 ? Math.min(100, Math.round((activeGraduates / totalGraduates) * 100)) : 0;

    return {
      code,
      name: override?.name ?? meta.name,
      short: override?.short ?? meta.short,
      color: override?.color ?? meta.color,
      totalGraduates,
      activeGraduates,
      totalPoints,
      participationPct,
      userContribution: isUserCollege ? userPoints : 0,
      isUserCollege,
    };
  });
}
