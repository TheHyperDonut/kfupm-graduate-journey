"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { isEn, tr } from "@/lib/i18n";
import type { StadiumFile } from "@/lib/types";
import Label from "../../../stadium/Label";
import { onRing, type Bowl } from "./shape";
import type { ShellColors } from "./Shell";

const GREEN = "#008540";
const GOLD = "#dac961";

/** Square sign plate with the gate number, drawn once per gate. */
function useNumberTexture(n: number, bg: string) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 6;
    // octagon-cropped frame, the brand's only decorative element
    const k = 30;
    g.beginPath();
    g.moveTo(10 + k, 10);
    g.lineTo(118 - k, 10);
    g.lineTo(118, 10 + k);
    g.lineTo(118, 118 - k);
    g.lineTo(118 - k, 118);
    g.lineTo(10 + k, 118);
    g.lineTo(10, 118 - k);
    g.lineTo(10, 10 + k);
    g.closePath();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = `700 76px ${getComputedStyle(document.body).fontFamily || "sans-serif"}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 64, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [n, bg]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Gate({
  b,
  gate,
  mine,
  highlight,
  accent,
  c,
  petrol,
}: {
  b: Bowl;
  gate: StadiumFile["gates"][number];
  mine: boolean;
  highlight: boolean;
  accent: string;
  c: ShellColors;
  petrol: string;
}) {
  const depth = 3.6; // gatehouse from the facade out to the gate frame
  const o = onRing(b.a, gate, b.wall + depth);
  const col = mine ? GREEN : petrol;
  const tex = useNumberTexture(gate.id, col);
  return (
    <group position={[o.x, 0, -o.y]} rotation-y={o.ry}>
      {/* frame: two pylons and a lintel; local x runs along the wall, +z faces out */}
      {[-3.6, 3.6].map((x) => (
        <mesh key={x} position={[x, 3.9, 0]}>
          <boxGeometry args={[1.2, 7.8, 1.4]} />
          <meshStandardMaterial color={col} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 8.1, 0]}>
        <boxGeometry args={[8.6, 1.4, 1.6]} />
        <meshStandardMaterial color={col} roughness={0.8} />
      </mesh>
      {/* gatehouse back to the facade */}
      {[-3.6, 3.6].map((x) => (
        <mesh key={`w${x}`} position={[x, 3.4, -depth / 2]}>
          <boxGeometry args={[0.5, 6.8, depth]} />
          <meshStandardMaterial color={c.wall} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 7.2, -depth / 2]}>
        <boxGeometry args={[7.7, 0.4, depth]} />
        <meshStandardMaterial color={c.wall} roughness={0.9} />
      </mesh>
      {/* numbered sign on both faces */}
      <mesh position={[0, 10.6, 0]}>
        <boxGeometry args={[3, 3, 0.5]} />
        <meshStandardMaterial color={col} roughness={0.8} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`n${s}`} position={[0, 10.6, s * 0.26]} rotation-y={s > 0 ? 0 : Math.PI}>
          <planeGeometry args={[2.7, 2.7]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      ))}
      {/* threshold pad */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.08, 2.5]}>
        <planeGeometry args={[9, 5]} />
        <meshStandardMaterial color={mine ? GREEN : c.rail} roughness={1} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </mesh>
      {highlight && (
        <>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.14, 2]}>
            <ringGeometry args={[7.4, 8.4, 8, 1, Math.PI / 8]} />
            <meshBasicMaterial color={accent} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <Label text={isEn() ? `Your gate ${gate.id}` : `بوابتك ${gate.id}`} position={[0, 15, 0]} bg={GOLD} fg="#003e51" size={0.042} />
        </>
      )}
    </group>
  );
}

/** The four stadium.json gates as gatehouses with numbered signs; the graduate's gate in green. */
export function Gates({ st, b, myGateId, highlight, accent, c, petrol }: { st: StadiumFile; b: Bowl; myGateId: number; highlight: boolean; accent: string; c: ShellColors; petrol: string }) {
  return (
    <group>
      {st.gates.map((g) => (
        <Gate key={g.id} b={b} gate={g} mine={g.id === myGateId} highlight={highlight && g.id === myGateId} accent={accent} c={c} petrol={petrol} />
      ))}
    </group>
  );
}

/** Where the procession lines up: an octagon pad and a short post with a green plate. */
export function MarchStart({ st, petrol, showLabel }: { st: StadiumFile; petrol: string; showLabel: boolean }) {
  const p = st.points.march_start;
  return (
    <group position={[p.x, 0, -p.y]}>
      <mesh position-y={0.08} rotation-y={Math.PI / 8}>
        <cylinderGeometry args={[1.7, 1.7, 0.1, 8]} />
        <meshStandardMaterial color={petrol} roughness={0.9} />
      </mesh>
      <mesh position-y={0.14} rotation-y={Math.PI / 8}>
        <cylinderGeometry args={[1, 1, 0.04, 8]} />
        <meshStandardMaterial color={GREEN} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[0.18, 3.4, 0.18]} />
        <meshStandardMaterial color="#373938" />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[1.6, 1, 0.12]} />
        <meshStandardMaterial color={GREEN} />
      </mesh>
      {showLabel && <Label text={tr(p.label)} position={[0, 6, 0]} bg={GREEN} fg="#ffffff" size={0.032} />}
    </group>
  );
}
