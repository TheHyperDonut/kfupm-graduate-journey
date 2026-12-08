"use client";

import { useSyncExternalStore } from "react";
import { load, save } from "./storage";

/**
 * Hot-swappable variants. Big changes suggested by testers ship behind a flag so the
 * team can flip between the old and new version on the live site and compare.
 *
 * Add a flag: put an entry here, then branch on `useFlag("my-flag")` in the component.
 * Turn it on:  /?ff=my-flag   off: /?ff=-my-flag   or the toggles on /flags/.
 * The choice is remembered on that phone, and every feedback note records the active flags.
 * `defaultOn` flags are on until someone turns them off; flipping the default changes every
 * phone that has not touched that toggle.
 */
export const FLAGS: Record<string, { label: string; description: string; issue?: number; defaultOn?: boolean }> = {
  "calm-intro": {
    label: "بداية هادية",
    description: "بطاقة ثابتة بلون كليتك بدل رسمة البداية",
    issue: 31,
  },
  lean: {
    label: "نسخة أخف",
    description: "بدون سباق الكليات وأسئلته، وبدون ألبوم الروب",
    issue: 10,
  },
  "secure-login": {
    label: "دخول بالرقم الجامعي",
    description: "بدل قائمة الأسماء: الرقم الجامعي ورمز لمرة وحدة",
    issue: 12,
  },
  // tester-only tool: set defaultOn to false for judging; /feedback/ keeps working either way
  "feedback-button": {
    label: "زر الملاحظات",
    description: "زر \"ملاحظة\" العائم بكل صفحة، يرسل رأيك للفريق",
    issue: 35,
  },
  "intro-a": {
    label: "بداية: دعوة الأهل",
    description: "ظرف دعوة بختم بلون كليتك، يطلع منه الكرت مع كل جواب",
  },
  "intro-b": {
    label: "بداية: نسيج الكلية",
    description: "زخرفة ثمانية تكتمل خيط خيط مع كل جواب",
  },
  "intro-c": {
    label: "بداية: رقم الدفعة",
    description: "رقم ٥٧ يتحبّر شوي شوي لين يكتمل",
  },
  "intro-d": {
    label: "بداية: الطريق للمنصة",
    description: "طريق من البوابة للمنصة يتقدم مع كل جواب",
  },
  "campus-3d": {
    label: "خريطة الحرم ثلاثية الأبعاد",
    description: "خريطة وحدة للحرم والاستاد، تتحرك الكاميرا فيها من الموقف للباص للبوابة للمقعد للمسيرة",
    issue: 32,
    defaultOn: true,
  },
  "map-drone": {
    label: "خريطة تصوير درون",
    description: "خريطة وحدة واقعية للحرم والاستاد بشمس العصر، والكاميرا تطير مثل الدرون لموقفك وباصك وبوابتك ومقعدك",
    issue: 32,
    defaultOn: true,
  },
  "map-google3d": {
    label: "خريطة الحرم الحقيقية",
    description: "صور Google ثلاثية الأبعاد للحرم والاستاد، والكاميرا تطير مثل الدرون لموقفك وباصك وبوابتك ومقعدك",
  },
  "map-satellite": {
    label: "خريطة الأقمار الصناعية",
    description: "صورة جوية حقيقية للحرم والاستاد، والكاميرا تطير مثل الدرون من الموقف لين الطلعة",
  },
  "simple-avatar": {
    label: "شخصية أبسط",
    description: "رسم أنظف، ولبس الخريج غير عن لبس الخريجة حسب لبس الحفل",
    issue: 30,
    defaultOn: true,
  },
};

export type FlagName = keyof typeof FLAGS;

const KEY = "flags";
const listeners = new Set<() => void>();
const DEFAULTS: Record<string, boolean> = Object.fromEntries(
  Object.entries(FLAGS).filter(([, f]) => f.defaultOn).map(([k]) => [k, true]),
);
/** Only the choices made on this phone are stored, so changing a default reaches everyone else. */
let overrides: Record<string, boolean> | null = null;
let state: Record<string, boolean> | null = null;

function read(): Record<string, boolean> {
  if (state) return state;
  overrides = { ...load<Record<string, boolean>>(KEY, {}) };
  // ?ff=a,b,-c turns a and b on and c off, and remembers it
  const q = new URLSearchParams(window.location.search).get("ff");
  if (q) {
    for (const raw of q.split(",")) {
      const name = raw.trim().replace(/^-/, "");
      if (name) overrides[name] = !raw.trim().startsWith("-");
    }
    save(KEY, overrides);
  }
  state = { ...DEFAULTS, ...overrides };
  return state;
}

export function setFlag(name: string, on: boolean) {
  read();
  overrides = { ...overrides, [name]: on };
  save(KEY, overrides);
  state = { ...DEFAULTS, ...overrides };
  listeners.forEach((l) => l());
}

export function activeFlags(): string[] {
  if (typeof window === "undefined") return [];
  return Object.entries(read())
    .filter(([k, v]) => v && k in FLAGS && !FLAGS[k].defaultOn) // notes record only the variants being tried
    .map(([k]) => k);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useFlags(): Record<string, boolean> {
  return useSyncExternalStore(subscribe, read, () => DEFAULTS);
}

export function useFlag(name: FlagName): boolean {
  return !!useFlags()[name as string];
}
