"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { StadiumFile } from "@/lib/types";
import type { CampusPalette } from "../../palette";

/** Metres covered by one tile of the crowd texture. */
const TILE = 17;

function shapeOf(a: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-a, r);
  s.absarc(-a, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return s;
}

function ring(a: number, r0: number, r1: number) {
  const s = shapeOf(a, r1);
  const hole = new THREE.Path();
  hole.setFromPoints(shapeOf(a, r0).getPoints(48));
  s.holes.push(hole);
  return s;
}

/**
 * Families in the stands, seen from the air: a tileable speckle of seated people
 * over the seat colour. Men and women have separate ceremonies, so the crowd is
 * mostly white thobes with red-check shemaghs, or mostly black abayas.
 */
function crowdTexture(gender: "male" | "female", seat: string) {
  const N = 256;
  const cv = document.createElement("canvas");
  cv.width = N;
  cv.height = N;
  const c = cv.getContext("2d")!;
  c.fillStyle = seat;
  c.fillRect(0, 0, N, N);
  // faint seat rows so the tiers read as seating, not paint
  c.fillStyle = "rgba(0,0,0,0.07)";
  for (let y = 0; y < N; y += 8) c.fillRect(0, y + 6, N, 2);
  const palette =
    gender === "male"
      ? [
          ["#f4f2ec", 0.62],
          ["#e9e4d8", 0.12],
          ["#b5463f", 0.1],
          ["#c9b99a", 0.08],
          ["#3a3d40", 0.08],
        ]
      : [
          ["#1c1d20", 0.66],
          ["#2a2c33", 0.14],
          ["#4b4f58", 0.08],
          ["#efece4", 0.06],
          ["#6b4a3c", 0.06],
        ];
  let s = 424242;
  const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const pick = () => {
    let r = rnd();
    for (const [col, w] of palette) {
      r -= w as number;
      if (r <= 0) return col as string;
    }
    return palette[0][0] as string;
  };
  // one person per seat on a 7 x 8 px grid (about 0.47 x 0.53 m), 80 % full, slightly jittered
  for (let y = 0; y < N; y += 8) {
    for (let x = 0; x < N; x += 7) {
      if (rnd() < 0.2) continue;
      const jx = (rnd() - 0.5) * 2;
      c.fillStyle = pick();
      c.beginPath();
      c.ellipse(x + 3.5 + jx, y + 3.5, 2.6, 2.2, 0, 0, Math.PI * 2);
      c.fill();
      // heads: a darker dot in front of the shoulders
      c.fillStyle = gender === "male" && rnd() < 0.7 ? "#efece4" : "#2b2522";
      c.beginPath();
      c.arc(x + 3.5 + jx, y + 2.2, 1.1, 0, Math.PI * 2);
      c.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / TILE, 1 / TILE);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The stands as stepped concrete tiers with people on the treads (replaces Stadium3D's
 * flat two-tone tiers in the drone map). Extrude caps carry plan-metre UVs, so the
 * crowd texture keeps a constant scale round the curved ends.
 */
export default function Crowd({ st, p, gender }: { st: StadiumFile; p: CampusPalette; gender: "male" | "female" }) {
  const geos = useMemo(() => {
    const a = st.track.straight / 2;
    const r0 = st.track.inner_radius + st.track.width + 1.5;
    const tiers = st.stands.tiers;
    const step = st.stands.depth / tiers;
    return Array.from({ length: tiers }, (_, i) =>
      new THREE.ExtrudeGeometry(ring(a, r0 + i * step, r0 + (i + 1) * step), { depth: 1.2 + i * 1.6, bevelEnabled: false, curveSegments: 32 }),
    );
  }, [st]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);

  const mats = useMemo(() => {
    // seats in a contrasting tone: grey under white thobes, pale under black abayas
    const tex = crowdTexture(gender, gender === "male" ? "#727b80" : p.standA);
    return {
      tex,
      tread: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }),
      riser: new THREE.MeshStandardMaterial({ color: p.standB, roughness: 0.9 }),
    };
  }, [gender, p.standA, p.standB]);
  useEffect(
    () => () => {
      mats.tex.dispose();
      mats.tread.dispose();
      mats.riser.dispose();
    },
    [mats],
  );

  return (
    <group rotation-x={-Math.PI / 2}>
      {geos.map((g, i) => (
        // extrude groups: 0 = caps (the treads people sit on), 1 = the risers
        <mesh key={i} geometry={g} material={[mats.tread, mats.riser]} />
      ))}
    </group>
  );
}
