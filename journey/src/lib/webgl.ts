"use client";

let cached: boolean | null = null;

/**
 * Can this device run a WebGL scene comfortably? Checked once per page and the
 * probe context is released right away, so it never counts against the
 * browser's limit on live WebGL contexts (iOS Safari is strict about it).
 */
export function canUse3D(): boolean {
  if (cached !== null) return cached;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return (cached = false);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return (cached = false);
    if ((nav.deviceMemory ?? 8) < 3) return (cached = false);
    return (cached = true);
  } catch {
    return (cached = false);
  }
}
