import type { Graduate, Profile } from "./types";

/**
 * Mock sign-in for the secure-login variant: student ID, then a one-time code.
 * There is no SMS provider in the demo, so the "message" is shown on screen.
 * In production the university's identity service sends and checks the code;
 * only `findByStudentId` and `checkCode` would be replaced.
 */
export const CODE_TTL_MS = 5 * 60_000;
export const MAX_TRIES = 5;

/** "s202077581", "S202077581" and "202077581" all mean the same student. */
export function normalizeStudentId(raw: string): string {
  const s = raw.replace(/[^a-z0-9]/gi, "").toLowerCase();
  return /^\d{9}$/.test(s) ? `s${s}` : s;
}

export const findByStudentId = (graduates: Graduate[], raw: string) => {
  const id = normalizeStudentId(raw);
  return id ? graduates.find((g) => g.student_id.toLowerCase() === id) : undefined;
};

export interface OneTimeCode {
  code: string;
  expires: number;
  tries: number;
}

export function issueCode(now = Date.now()): OneTimeCode {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return { code: String(100000 + (n[0] % 900000)), expires: now + CODE_TTL_MS, tries: 0 };
}

export type CodeCheck = "ok" | "wrong" | "expired" | "locked";

export function checkCode(otc: OneTimeCode, typed: string, now = Date.now()): CodeCheck {
  if (otc.tries >= MAX_TRIES) return "locked";
  if (now > otc.expires) return "expired";
  return typed.trim() === otc.code ? "ok" : "wrong";
}

export const profileFor = (g: Graduate): Profile => ({
  gender: g.gender,
  college_code: g.college_code,
  degree: g.degree,
  name: g.name,
  graduate_id: g.graduate_id,
  verified: true,
});
