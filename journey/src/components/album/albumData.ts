import { load, remove, save } from "@/lib/storage";
import type { Gender } from "@/lib/types";
import { emitSocialUpdate, type MiiConfig } from "../avatar/miiData";

export type CardTheme = "bisht" | "gown" | "campus" | "stadium";

export interface AlbumPost {
  id: string;
  graduateId: string;
  authorName: string;
  gender: Gender;
  collegeCode: string;
  major: string;
  caption: string;
  timeLabel: string;
  photoDataUrl?: string;
  miiOverride?: MiiConfig;
  cardTheme: CardTheme;
  baseHearts: number;
  baseClaps: number;
  isUserPost?: boolean;
}

export interface PostReactionState {
  hearted?: boolean;
  clapped?: boolean;
}

export type ReactionsMap = Record<string, PostReactionState>;

export const SEEDED_ALBUM_POSTS: AlbumPost[] = [
  {
    id: "seed-G57-0046",
    graduateId: "G57-0046",
    authorName: "نايف السبيعي",
    gender: "ذكر",
    collegeCode: "CEP",
    major: "الهندسة الميكانيكية",
    caption: "استلمنا البشت من مبنى 54، والشعور ما ينوصف بعد سنين التعب",
    timeLabel: "منذ 15 دقيقة",
    cardTheme: "bisht",
    baseHearts: 28,
    baseClaps: 19,
  },
  {
    id: "seed-G57-0002",
    graduateId: "G57-0002",
    authorName: "مها الدوسري",
    gender: "أنثى",
    collegeCode: "CCM",
    major: "علوم الحاسب",
    caption: "أخيراً رداء التخرج ووشاح الحوسبة، عقبال صورة المسيرة في الاستاد",
    timeLabel: "منذ 32 دقيقة",
    cardTheme: "gown",
    baseHearts: 34,
    baseClaps: 24,
  },
  {
    id: "seed-G57-0106",
    graduateId: "G57-0106",
    authorName: "أحمد الجهني",
    gender: "ذكر",
    collegeCode: "KBS",
    major: "إدارة الأعمال",
    caption: "تجهيز البشت والغترة البيضاء مع شباب إدارة الأعمال، جاهزين للبروفة",
    timeLabel: "منذ ساعة",
    cardTheme: "campus",
    baseHearts: 21,
    baseClaps: 15,
  },
  {
    id: "seed-G57-0008",
    graduateId: "G57-0008",
    authorName: "العنود الغامدي",
    gender: "أنثى",
    collegeCode: "CEP",
    major: "الهندسة الكهربائية",
    caption: "وشاح الهندسة والفيزياء مضبوط، متحمسة لحظة المنصة قدام الأهل",
    timeLabel: "منذ ساعتين",
    cardTheme: "stadium",
    baseHearts: 31,
    baseClaps: 22,
  },
  {
    id: "seed-G57-0121",
    graduateId: "G57-0121",
    authorName: "عبدالله العتيبي",
    gender: "ذكر",
    collegeCode: "CDB",
    major: "العمارة",
    caption: "من استوديوهات العمارة إلى بشت الدفعة 57، مبروك للجميع مقدماً",
    timeLabel: "منذ 3 ساعات",
    cardTheme: "bisht",
    baseHearts: 25,
    baseClaps: 18,
  },
  {
    id: "seed-G57-0022",
    graduateId: "G57-0022",
    authorName: "لينا الخالدي",
    gender: "أنثى",
    collegeCode: "CCH",
    major: "الهندسة الكيميائية",
    caption: "استلام الرداء تم بسلاسة في مبنى 68، واللون الذهبي للكلية يفتح النفس",
    timeLabel: "منذ 4 ساعات",
    cardTheme: "gown",
    baseHearts: 29,
    baseClaps: 20,
  },
  {
    id: "seed-G57-0076",
    graduateId: "G57-0076",
    authorName: "حمد الحربي",
    gender: "ذكر",
    collegeCode: "CCM",
    major: "هندسة البرمجيات",
    caption: "تأكدت من المقاس عند الاستلام والوضع تمام، نشوفكم في البروفة",
    timeLabel: "منذ 5 ساعات",
    cardTheme: "campus",
    baseHearts: 19,
    baseClaps: 14,
  },
  {
    id: "seed-G57-0148",
    graduateId: "G57-0148",
    authorName: "مشعل العتيبي",
    gender: "ذكر",
    collegeCode: "CPG",
    major: "الجيولوجيا",
    caption: "كفو يا خريجي البترول وعلوم الأرض، الوشاح العنابي غير",
    timeLabel: "منذ 6 ساعات",
    cardTheme: "stadium",
    baseHearts: 27,
    baseClaps: 21,
  },
  {
    id: "seed-G57-0136",
    graduateId: "G57-0136",
    authorName: "ماجد البقمي",
    gender: "ذكر",
    collegeCode: "CCH",
    major: "الهندسة الكيميائية",
    caption: "أول صورة بالبشت قبل يوم الحفل، باقي خطوات ونوصل مبنى 36",
    timeLabel: "أمس",
    cardTheme: "bisht",
    baseHearts: 23,
    baseClaps: 17,
  },
];

/** Compresses an uploaded image client-side into a lightweight JPEG data URL for localStorage. */
export function compressImageToDataUrl(
  file: File,
  maxDim = 600,
  quality = 0.72,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("الملف المختار مو صورة"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة الصورة"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("تعذر معالجة الصورة"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("المتصفح ما يدعم ضغط الصورة"));
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function userPostKey(graduateId: string): string {
  return `album:post:${graduateId}`;
}

export function loadUserPost(graduateId: string): AlbumPost | null {
  return load<AlbumPost | null>(userPostKey(graduateId), null);
}

export function saveUserPost(graduateId: string, post: AlbumPost): boolean {
  try {
    window.localStorage.setItem(`gj57:${userPostKey(graduateId)}`, JSON.stringify(post));
    emitSocialUpdate();
    return true;
  } catch {
    return false;
  }
}

export function deleteUserPost(graduateId: string): void {
  remove(userPostKey(graduateId));
  emitSocialUpdate();
}

const REACTIONS_KEY = "album:reactions";

export function loadReactions(): ReactionsMap {
  return load<ReactionsMap>(REACTIONS_KEY, {});
}

export function saveReactions(map: ReactionsMap): void {
  save(REACTIONS_KEY, map);
}
