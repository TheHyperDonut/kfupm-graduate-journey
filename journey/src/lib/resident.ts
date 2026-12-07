"use client";

import { useSyncExternalStore } from "react";
import { load, save } from "./storage";
import type { Profile } from "./types";

/**
 * "Lives in campus housing?" lives in the saved profile. This tiny store lets
 * the transport page ask or change it in place (when the variant is switched
 * on after onboarding) and every reader updates at once.
 */
const listeners = new Set<() => void>();

const read = (): boolean | undefined => load<Profile | null>("profile", null)?.resident;

export function setResident(v: boolean) {
  const p = load<Profile | null>("profile", null);
  if (!p) return;
  save("profile", { ...p, resident: v });
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useResident(): boolean | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

export type TransportGroupKey = "male-commuter" | "male-resident" | "female-commuter" | "female-resident";

export const transportGroup = (female: boolean, resident: boolean): TransportGroupKey =>
  `${female ? "female" : "male"}-${resident ? "resident" : "commuter"}`;
