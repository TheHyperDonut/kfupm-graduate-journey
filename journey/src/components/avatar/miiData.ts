import { load, save } from "@/lib/storage";
import type { Gender, Graduate } from "@/lib/types";

export interface CollegeMeta {
  code: string;
  name: string;
  short: string;
  en: string;
  color: string;
}

export const COLLEGE_ORDER = ["CEP", "CCM", "KBS", "CDB", "CCH", "CPG"] as const;

export const COLLEGE_META: Record<string, CollegeMeta> = {
  CEP: {
    code: "CEP",
    name: "كلية الهندسة والفيزياء",
    short: "الهندسة والفيزياء",
    en: "Engineering & Physics",
    color: "#FC4D0F",
  },
  CCM: {
    code: "CCM",
    name: "كلية الحوسبة والرياضيات",
    short: "الحوسبة والرياضيات",
    en: "Computing & Mathematics",
    color: "#97A5B9",
  },
  KBS: {
    code: "KBS",
    name: "كلية إدارة الأعمال",
    short: "إدارة الأعمال",
    en: "Business School",
    color: "#00497A",
  },
  CDB: {
    code: "CDB",
    name: "كلية التصميم والبيئة المبنية",
    short: "التصميم والبيئة المبنية",
    en: "Design & Built Environment",
    color: "#674838",
  },
  CCH: {
    code: "CCH",
    name: "كلية الكيمياء والمواد",
    short: "الكيمياء والمواد",
    en: "Chemicals & Materials",
    color: "#FFB92A",
  },
  CPG: {
    code: "CPG",
    name: "كلية البترول وعلوم الأرض",
    short: "البترول وعلوم الأرض",
    en: "Petroleum & Geosciences",
    color: "#981B32",
  },
};

export function getCollegeColor(code?: string): string {
  if (!code) return "#008540";
  return COLLEGE_META[code]?.color ?? "#008540";
}

export function getCollegeShort(code?: string, fallbackName?: string): string {
  if (code && COLLEGE_META[code]) return COLLEGE_META[code].short;
  return fallbackName ?? "الجامعة";
}

export type FaceShape = "oval" | "round" | "square" | "heart";
export type Headwear =
  | "short"
  | "curly"
  | "parted"
  | "long"
  | "hijab"
  | "ghutra-white"
  | "shemagh-white";
export type EyeStyle = "classic" | "happy" | "focused" | "wide";
export type GlassesStyle = "none" | "round" | "rect" | "aviator";
export type BeardStyle = "none" | "stubble" | "trimmed" | "full";
export type OutfitStyle = "bisht-black" | "bisht-brown" | "gown-black" | "gown-petrol";

export interface MiiConfig {
  skinTone: string;
  faceShape: FaceShape;
  headwear: Headwear;
  hairColor: string;
  eyes: EyeStyle;
  glasses: GlassesStyle;
  beard: BeardStyle;
  outfit: OutfitStyle;
  cap: boolean;
  sashColor: string;
  bgTint: string;
}

export const SKIN_TONES = [
  { id: "fair", label: "فاتح", hex: "#FCE4D2" },
  { id: "light", label: "حنطي فاتح", hex: "#F2C9A5" },
  { id: "warm", label: "حنطي", hex: "#E0AC7E" },
  { id: "olive", label: "قمحي", hex: "#C68B59" },
  { id: "tan", label: "أسمر", hex: "#9D663C" },
  { id: "deep", label: "داكن", hex: "#6F4428" },
] as const;

export const FACE_SHAPES: { id: FaceShape; label: string }[] = [
  { id: "oval", label: "بيضاوي" },
  { id: "round", label: "دائري" },
  { id: "square", label: "محدد" },
  { id: "heart", label: "ناعم" },
];

export const HEADWEAR_OPTIONS: { id: Headwear; label: string }[] = [
  { id: "ghutra-white", label: "غترة بيضاء" },
  { id: "shemagh-white", label: "شماغ أبيض" },
  { id: "hijab", label: "حجاب أسود" },
  { id: "short", label: "شعر قصير" },
  { id: "curly", label: "شعر مموج" },
  { id: "parted", label: "شعر مفروق" },
  { id: "long", label: "شعر طويل" },
];

export const HAIR_COLORS = [
  { id: "jet", label: "أسود", hex: "#1E1B18" },
  { id: "espresso", label: "بني داكن", hex: "#3B281E" },
  { id: "chestnut", label: "كستنائي", hex: "#5C3B28" },
  { id: "hazel", label: "بني فاتح", hex: "#8C6239" },
  { id: "slate", label: "رمادي", hex: "#4A4E54" },
  { id: "charcoal", label: "فحمي", hex: "#1A1D21" },
] as const;

export const EYE_STYLES: { id: EyeStyle; label: string }[] = [
  { id: "classic", label: "كلاسيك" },
  { id: "happy", label: "مبتسمة" },
  { id: "focused", label: "جادة" },
  { id: "wide", label: "واسعة" },
];

export const GLASSES_OPTIONS: { id: GlassesStyle; label: string }[] = [
  { id: "none", label: "بدون" },
  { id: "round", label: "دائرية" },
  { id: "rect", label: "مربعة" },
  { id: "aviator", label: "كلاسيك" },
];

export const BEARD_OPTIONS: { id: BeardStyle; label: string }[] = [
  { id: "none", label: "بدون" },
  { id: "stubble", label: "خفيفة" },
  { id: "trimmed", label: "محددة" },
  { id: "full", label: "كاملة" },
];

export const OUTFIT_OPTIONS: { id: OutfitStyle; label: string }[] = [
  { id: "bisht-black", label: "بشت أسود" },
  { id: "bisht-brown", label: "بشت بني" },
  { id: "gown-black", label: "رداء أسود" },
  { id: "gown-petrol", label: "رداء بترولي" },
];

export const SASH_COLORS = [
  ...COLLEGE_ORDER.map((code) => ({
    id: code,
    label: COLLEGE_META[code].short,
    hex: COLLEGE_META[code].color,
  })),
  { id: "KFUPM", label: "أخضر الجامعة", hex: "#008540" },
];

export const BG_TINTS = [
  { id: "mist", label: "أخضر هادئ", hex: "#E6F3EC" },
  { id: "sky", label: "بترولي فاتح", hex: "#E5EDF0" },
  { id: "sand", label: "رملي دافئ", hex: "#F6F2E9" },
  { id: "page", label: "رمادي فاتح", hex: "#F2F4F8" },
  { id: "cream", label: "بيج ناعم", hex: "#EFE9E1" },
] as const;

export const DEFAULT_MII_CONFIG: MiiConfig = {
  skinTone: SKIN_TONES[1].hex,
  faceShape: "oval",
  headwear: "ghutra-white",
  hairColor: HAIR_COLORS[0].hex,
  eyes: "classic",
  glasses: "none",
  beard: "trimmed",
  outfit: "bisht-black",
  cap: false,
  sashColor: "#008540",
  bgTint: BG_TINTS[0].hex,
};

/** Deterministic FNV-1a 32-bit unsigned hash. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function pick<T>(arr: readonly T[], seed: number, shift: number): T {
  const idx = ((seed >>> shift) + (seed % 7)) % arr.length;
  return arr[Math.abs(idx)];
}

/** Deterministic Mii config for any Batch 57 graduate record. */
export function deterministicMiiForGraduate(
  grad: Pick<Graduate, "graduate_id" | "name" | "gender" | "college_code">,
): MiiConfig {
  const seed = hashString(`${grad.graduate_id}|${grad.name}`);
  const seed2 = hashString(`${grad.college_code}|${grad.graduate_id}`);
  const isFemale = grad.gender === "أنثى";

  const skinTone = SKIN_TONES[seed % SKIN_TONES.length].hex;
  const faceShape = FACE_SHAPES[(seed >>> 3) % FACE_SHAPES.length].id;
  const hairColor = HAIR_COLORS[(seed >>> 6) % HAIR_COLORS.length].hex;
  const eyes = EYE_STYLES[(seed >>> 9) % EYE_STYLES.length].id;
  const glasses =
    (seed >>> 12) % 3 === 0
      ? GLASSES_OPTIONS[1 + ((seed2 >>> 2) % (GLASSES_OPTIONS.length - 1))].id
      : "none";
  const bgTint = BG_TINTS[(seed2 >>> 5) % BG_TINTS.length].hex;
  const sashColor = getCollegeColor(grad.college_code);

  if (isFemale) {
    const femaleHeadwear: readonly Headwear[] = ["hijab", "hijab", "hijab", "long", "parted"];
    const femaleOutfits: readonly OutfitStyle[] = ["gown-black", "gown-petrol"];
    return {
      skinTone,
      faceShape,
      headwear: pick(femaleHeadwear, seed, 14),
      hairColor,
      eyes,
      glasses,
      beard: "none",
      outfit: pick(femaleOutfits, seed2, 8),
      cap: (seed2 & 3) !== 0,
      sashColor,
      bgTint,
    };
  }

  const maleHeadwear: readonly Headwear[] = [
    "ghutra-white",
    "shemagh-white",
    "ghutra-white",
    "short",
    "curly",
    "parted",
  ];
  const headwear = pick(maleHeadwear, seed, 14);
  const maleOutfits: readonly OutfitStyle[] = ["bisht-black", "bisht-brown", "gown-black"];
  const outfit = pick(maleOutfits, seed2, 8);
  const beard = BEARD_OPTIONS[(seed2 >>> 11) % BEARD_OPTIONS.length].id;
  const cap = headwear !== "ghutra-white" && headwear !== "shemagh-white" && (seed2 & 1) === 1;

  return {
    skinTone,
    faceShape,
    headwear,
    hairColor,
    eyes,
    glasses,
    beard,
    outfit,
    cap,
    sashColor,
    bgTint,
  };
}

export function randomMiiConfig(gender?: Gender, collegeCode?: string): MiiConfig {
  const rand = (n: number) => Math.floor(Math.random() * n);
  const isFemale = gender === "أنثى";
  const femaleHeads: Headwear[] = ["hijab", "hijab", "long", "parted", "curly"];
  const maleHeads: Headwear[] = ["ghutra-white", "shemagh-white", "short", "curly", "parted"];
  const headwear = isFemale
    ? femaleHeads[rand(femaleHeads.length)]
    : maleHeads[rand(maleHeads.length)];

  const outfits: OutfitStyle[] = isFemale
    ? ["gown-black", "gown-petrol"]
    : ["bisht-black", "bisht-brown", "gown-black", "gown-petrol"];

  const cap =
    headwear === "ghutra-white" || headwear === "shemagh-white"
      ? false
      : isFemale
        ? rand(4) !== 0
        : rand(2) === 1;

  return {
    skinTone: SKIN_TONES[rand(SKIN_TONES.length)].hex,
    faceShape: FACE_SHAPES[rand(FACE_SHAPES.length)].id,
    headwear,
    hairColor: HAIR_COLORS[rand(HAIR_COLORS.length)].hex,
    eyes: EYE_STYLES[rand(EYE_STYLES.length)].id,
    glasses: rand(3) === 0 ? GLASSES_OPTIONS[1 + rand(GLASSES_OPTIONS.length - 1)].id : "none",
    beard: isFemale ? "none" : BEARD_OPTIONS[rand(BEARD_OPTIONS.length)].id,
    outfit: outfits[rand(outfits.length)],
    cap,
    sashColor: getCollegeColor(collegeCode),
    bgTint: BG_TINTS[rand(BG_TINTS.length)].hex,
  };
}

/** Normalizes Arabic text for forgiving classmate search across hamza, taa marbuta, and diacritics. */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim()
    .toLowerCase();
}

export function emitSocialUpdate(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("gj57:social-update"));
  }
}

export function miiStorageKey(graduateId: string): string {
  return `mii:${graduateId}`;
}

export function loadSavedMii(graduateId: string): MiiConfig | null {
  return load<MiiConfig | null>(miiStorageKey(graduateId), null);
}

export function saveMii(graduateId: string, config: MiiConfig): void {
  save(miiStorageKey(graduateId), config);
  emitSocialUpdate();
}

export function hasSavedMii(graduateId: string): boolean {
  return loadSavedMii(graduateId) !== null;
}
