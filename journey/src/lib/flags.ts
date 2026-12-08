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
 */
export const FLAGS: Record<string, { label: string; description: string; issue?: number }> = {
  "merged-stations": {
    label: "محطات مدموجة",
    description: "موعد الروب واستلامه بمحطة وحدة، والبوابة مع المقعد بخريطة وحدة",
    issue: 16,
  },
  "merged-transport": {
    label: "المواقف والباصات بصفحة وحدة",
    description: "موقفك حسب جنسك وسكنك، وأقرب محطة باص منه",
    issue: 17,
  },
  "calm-intro": {
    label: "بداية هادية",
    description: "بطاقة ثابتة بلون كليتك بدل مشية الخريج",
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
  "intro-e": {
    label: "بداية: طمّنّا",
    description: "رسالة صوتية للأهل، وردّهم يوم التخرج",
  },
  "simple-avatar": {
    label: "شخصية أبسط",
    description: "رسم أنظف، ولبس الخريج غير عن لبس الخريجة حسب لبس الحفل",
    issue: 30,
  },
};

export type FlagName = keyof typeof FLAGS;

const KEY = "flags";
const listeners = new Set<() => void>();
let state: Record<string, boolean> | null = null;
const EMPTY: Record<string, boolean> = {};

function read(): Record<string, boolean> {
  if (state) return state;
  state = { ...load<Record<string, boolean>>(KEY, {}) };
  // ?ff=a,b,-c turns a and b on and c off, and remembers it
  const q = new URLSearchParams(window.location.search).get("ff");
  if (q) {
    for (const raw of q.split(",")) {
      const name = raw.trim().replace(/^-/, "");
      if (name) state[name] = !raw.trim().startsWith("-");
    }
    save(KEY, state);
  }
  return state;
}

export function setFlag(name: string, on: boolean) {
  state = { ...read(), [name]: on };
  save(KEY, state);
  listeners.forEach((l) => l());
}

export function activeFlags(): string[] {
  if (typeof window === "undefined") return [];
  return Object.entries(read())
    .filter(([k, v]) => v && k in FLAGS)
    .map(([k]) => k);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useFlags(): Record<string, boolean> {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useFlag(name: FlagName): boolean {
  return !!useFlags()[name as string];
}
