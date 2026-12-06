"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * Screen-constant text label rendered to a canvas texture. The browser's 2D
 * canvas shapes Arabic and handles RTL natively, so no font atlas is needed,
 * and sprites are far cheaper than DOM overlays on phones.
 */
const cache = new Map<string, { tex: THREE.CanvasTexture; aspect: number; users: number }>();

function makeTexture(text: string, bg: string, fg: string) {
  const key = `${text}|${bg}|${fg}`;
  const hit = cache.get(key);
  if (hit) {
    hit.users++;
    return { key, ...hit };
  }
  const px = 44;
  const font = `600 ${px}px ${getComputedStyle(document.body).fontFamily || "sans-serif"}`;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + px * 1.1;
  const h = Math.ceil(px * 1.7);
  c.width = w;
  c.height = h;
  ctx.font = font;
  ctx.fillStyle = bg;
  // octagon-cropped tag (brand visual element) instead of a pill
  const k = h * 0.22;
  ctx.beginPath();
  ctx.moveTo(k, 0);
  ctx.lineTo(w - k, 0);
  ctx.lineTo(w, k);
  ctx.lineTo(w, h - k);
  ctx.lineTo(w - k, h);
  ctx.lineTo(k, h);
  ctx.lineTo(0, h - k);
  ctx.lineTo(0, k);
  ctx.closePath();
  ctx.fill();
  if (bg.toLowerCase() === "#ffffff") {
    ctx.strokeStyle = "#c4cad1";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const entry = { tex, aspect: w / h, users: 1 };
  cache.set(key, entry);
  return { key, ...entry };
}

export default function Label({
  text,
  position,
  bg = "#ffffff",
  fg = "#21272a",
  size = 0.045,
}: {
  text: string;
  position: [number, number, number] | THREE.Vector3;
  bg?: string;
  fg?: string;
  size?: number;
}) {
  const t = useMemo(() => makeTexture(text, bg, fg), [text, bg, fg]);
  useEffect(
    () => () => {
      const e = cache.get(t.key);
      if (e && --e.users <= 0) {
        e.tex.dispose();
        cache.delete(t.key);
      }
    },
    [t.key],
  );
  const pos = position instanceof THREE.Vector3 ? position.toArray() : position;
  return (
    <sprite position={pos} scale={[size * t.aspect, size, 1]} renderOrder={10}>
      <spriteMaterial map={t.tex} sizeAttenuation={false} depthTest={false} transparent toneMapped={false} />
    </sprite>
  );
}
