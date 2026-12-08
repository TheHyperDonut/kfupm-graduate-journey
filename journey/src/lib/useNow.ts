"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The journey clock: real time, optionally shifted by the date tool so you
 * can preview any day of the journey. One shared offset for the whole app.
 */
let offsetMs = 0;
const listeners = new Set<() => void>();

export function getOffset() {
  return offsetMs;
}

export function setSimulatedTime(target: Date | null) {
  offsetMs = target ? +target - Date.now() : 0;
  listeners.forEach((l) => l());
}

export function isSimulated() {
  return offsetMs !== 0;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useOffset() {
  return useSyncExternalStore(subscribe, getOffset, () => 0);
}

/** Current journey time, re-rendering every `tickMs`. */
export function useNow(tickMs = 30_000): Date {
  const offset = useOffset();
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    setT(Date.now()); // also re-reads the clock when the date tool moves, so a jump lands exactly on its target
    const id = setInterval(() => setT(Date.now()), tickMs);
    return () => clearInterval(id);
  }, [tickMs, offset]);
  return new Date(t + offset);
}
