/**
 * Feature flags for variants judges and the team can switch on from the URL:
 *   /?ff=secure-login            turn a flag on (several: ?ff=a,b)
 *   /?ff=off                     turn them all off
 * Kept in sessionStorage so a reload or an in-app navigation stays in the variant.
 */
export type Flag = "secure-login";

const KEY = "gj57:ff";

export function readFlags(): Set<string> {
  const flags = new Set<string>();
  try {
    const stored = window.sessionStorage.getItem(KEY);
    if (stored) stored.split(",").forEach((f) => f && flags.add(f));
    const q = new URLSearchParams(window.location.search).get("ff");
    if (q) {
      if (q === "off") flags.clear();
      else q.split(",").forEach((f) => f.trim() && flags.add(f.trim()));
      window.sessionStorage.setItem(KEY, [...flags].join(","));
    }
  } catch {
    /* storage blocked: the URL still works for this load */
    new URLSearchParams(window.location.search).get("ff")?.split(",").forEach((f) => flags.add(f.trim()));
  }
  return flags;
}

export const hasFlag = (f: Flag) => readFlags().has(f);
