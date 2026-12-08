"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { isEn } from "@/lib/i18n";
import type { Pt } from "@/lib/types";
import Label from "../../stadium/Label";
import { centroid, v3 } from "../geo";
import type { CampusCtx, CampusLot } from "../types";
import { Flat, hash01, inPoly, lift, ribbon } from "./roads/geom";

/**
 * Parking lots: surface + kerb, painted bays along rowAngle clipped to the
 * polygon, instanced low-poly parked cars, a "P" post per lot. The graduate's
 * lot gets an accent border, an empty gold bay near its entrance and a gold label;
 * in the parking shot every other lot is toned down so that one pops.
 *
 * Heights (m): surface 0.045, kerb 0.06, bay lines 0.09, my bay 0.095, my border 0.1.
 */

const STALL_W = 2.6;
const STALL_D = 5.2;
const AISLE = 6.5;
const INSET = 0.9;
const LINE_HW = 0.08;

interface Stall {
  lot: number;
  /** Index within the lot, for the deterministic car scatter. */
  i: number;
  c: Pt;
  /** Unit vector along the row and along the stall depth (car's long axis). */
  u: Pt;
  v: Pt;
}

interface Plan {
  surface: THREE.BufferGeometry | null;
  kerb: THREE.BufferGeometry | null;
  lines: THREE.BufferGeometry | null;
  myLines: THREE.BufferGeometry | null;
  myBorder: THREE.BufferGeometry | null;
  myBayGeo: THREE.BufferGeometry | null;
  myBay?: Stall;
  stalls: Stall[];
  signs: { p: Pt; face: number }[];
}

/** Longest edge direction, in degrees from east. */
function defaultAngle(poly: Pt[]) {
  let best = 0;
  let ang = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L > best) {
      best = L;
      ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    }
  }
  return ang;
}

/** Stall rows: single row, aisle, double rows back to back, aisle, ... clipped to the polygon. */
function layoutStalls(lot: CampusLot, li: number, lines: Flat): Stall[] {
  const poly = lot.polygon;
  if (poly.length < 3) return [];
  const a = ((lot.rowAngle ?? defaultAngle(poly)) * Math.PI) / 180;
  const u = { x: Math.cos(a), y: Math.sin(a) };
  const v = { x: -u.y, y: u.x };
  const toW = (s: number, t: number): Pt => ({ x: u.x * s + v.x * t, y: u.y * s + v.y * t });
  let u0 = Infinity;
  let u1 = -Infinity;
  let v0 = Infinity;
  let v1 = -Infinity;
  for (const p of poly) {
    const s = p.x * u.x + p.y * u.y;
    const t = p.x * v.x + p.y * v.y;
    u0 = Math.min(u0, s);
    u1 = Math.max(u1, s);
    v0 = Math.min(v0, t);
    v1 = Math.max(v1, t);
  }
  const rows: number[] = [];
  let t = v0 + INSET;
  if (t + STALL_D <= v1 - INSET) rows.push(t);
  t += STALL_D;
  for (;;) {
    t += AISLE;
    if (t + STALL_D > v1 - INSET) break;
    rows.push(t);
    t += STALL_D;
    if (t + STALL_D > v1 - INSET) break;
    rows.push(t);
    t += STALL_D;
  }
  const out: Stall[] = [];
  const inside = (s: number, tt: number) => inPoly(toW(s, tt), poly);
  for (const r of rows) {
    for (let s = u0 + INSET; s + STALL_W <= u1 - INSET; s += STALL_W) {
      if (!inside(s, r) || !inside(s + STALL_W, r) || !inside(s, r + STALL_D) || !inside(s + STALL_W, r + STALL_D)) continue;
      out.push({ lot: li, i: out.length, c: toW(s + STALL_W / 2, r + STALL_D / 2), u, v });
      lines.bar(toW(s, r), toW(s, r + STALL_D), LINE_HW, 0.09);
      lines.bar(toW(s + STALL_W, r), toW(s + STALL_W, r + STALL_D), LINE_HW, 0.09);
    }
  }
  return out;
}

function surfaceInto(f: Flat, poly: Pt[], h: number) {
  const contour = poly.map((p) => new THREE.Vector2(p.x, p.y));
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, [])) f.tri(poly[i], poly[j], poly[k], h);
}

/** Where the graduate drives in: first point of the drive route inside the lot, else its end, else the side facing the stadium. */
function entranceOf(lot: CampusLot, drive: Pt[]): Pt {
  const hit = drive.find((p) => inPoly(p, lot.polygon));
  if (hit) return hit;
  if (drive.length) return drive[drive.length - 1];
  return { x: 0, y: 0 };
}

function nearestVertex(poly: Pt[], to: Pt): Pt {
  return poly.reduce((b, p) => (Math.hypot(p.x - to.x, p.y - to.y) < Math.hypot(b.x - to.x, b.y - to.y) ? p : b), poly[0]);
}

function buildPlan(lots: CampusLot[], myId: string | undefined, drive: Pt[]): Plan {
  const surface = new Flat();
  const kerb = new Flat();
  const lines = new Flat();
  const myLines = new Flat();
  const myBorder = new Flat();
  const myBayF = new Flat();
  const stalls: Stall[] = [];
  const signs: Plan["signs"] = [];
  let myBay: Stall | undefined;

  lots.forEach((lot, li) => {
    if (!lot.polygon || lot.polygon.length < 3) return;
    const mine = lot.id === myId;
    surfaceInto(surface, lot.polygon, 0.045);
    ribbon(kerb, lot.polygon, 0.35, 0.06, { closed: true });
    const own = layoutStalls(lot, li, mine ? myLines : lines);
    stalls.push(...own);

    const c = centroid(lot.polygon);
    const anchor = mine ? entranceOf(lot, drive) : { x: 0, y: 0 };
    const corner = nearestVertex(lot.polygon, anchor);
    const dx = c.x - corner.x;
    const dy = c.y - corner.y;
    const L = Math.hypot(dx, dy) || 1;
    signs.push({ p: { x: corner.x + (dx / L) * 2.2, y: corner.y + (dy / L) * 2.2 }, face: Math.atan2(-dx / L, dy / L) });

    if (mine) {
      ribbon(myBorder, lot.polygon, 1.0, 0.1, { closed: true });
      myBay = own.reduce<Stall | undefined>((b, s) => (!b || Math.hypot(s.c.x - anchor.x, s.c.y - anchor.y) < Math.hypot(b.c.x - anchor.x, b.c.y - anchor.y) ? s : b), undefined);
      if (myBay) {
        const { c: bc, u, v } = myBay;
        const hu = STALL_W / 2 - 0.2;
        const hv = STALL_D / 2 - 0.2;
        const at = (a: number, b: number): Pt => ({ x: bc.x + u.x * a + v.x * b, y: bc.y + u.y * a + v.y * b });
        myBayF.quad(at(-hu, -hv), at(hu, -hv), at(hu, hv), at(-hu, hv), 0.095);
      }
    }
  });
  const g = (f: Flat) => (f.empty ? null : f.geometry());
  return {
    surface: g(surface),
    kerb: g(kerb),
    lines: g(lines),
    myLines: g(myLines),
    myBorder: g(myBorder),
    myBayGeo: g(myBayF),
    myBay,
    stalls,
    signs,
  };
}

/** Body + cabin, cabin darkened through vertex colours so one instanced draw covers every car. */
function carGeometry() {
  const tint = (g: THREE.BufferGeometry, k: number) => {
    const n = g.getAttribute("position").count;
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(n * 3).fill(k), 3));
    return g;
  };
  const body = tint(new THREE.BoxGeometry(4.3, 0.78, 1.76), 1);
  body.translate(0, 0.55, 0);
  const cabin = tint(new THREE.BoxGeometry(2.3, 0.58, 1.56), 0.42);
  cabin.translate(-0.25, 1.23, 0);
  const g = mergeGeometries([body, cabin])!;
  body.dispose();
  cabin.dispose();
  return g;
}

function signGeometries() {
  const pole = new THREE.CylinderGeometry(0.06, 0.06, 3, 5);
  pole.translate(0, 1.5, 0);
  const front = new THREE.PlaneGeometry(1.3, 1.3);
  front.translate(0, 3.5, 0.04);
  const back = new THREE.PlaneGeometry(1.3, 1.3);
  back.rotateY(Math.PI);
  back.translate(0, 3.5, -0.04);
  const plate = mergeGeometries([front, back])!;
  front.dispose();
  back.dispose();
  return { pole, plate };
}

function pTexture(bg: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#ffffff";
  g.font = `700 46px ${getComputedStyle(document.body).fontFamily || "sans-serif"}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("P", 32, 35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const MAT4 = new THREE.Matrix4();
const QUAT = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);
const POS = new THREE.Vector3();

function Cars({ ctx, plan, myId }: { ctx: CampusCtx; plan: Plan; myId?: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(carGeometry, []);
  useEffect(() => () => geo.dispose(), [geo]);
  const lots = ctx.campus.lots;
  const night = ctx.night;

  const cars = useMemo(() => {
    const out: { s: Stall; colour: number; mine: boolean; jit: number; flip: boolean }[] = [];
    for (const s of plan.stalls) {
      if (s === plan.myBay) continue;
      const lot = lots[s.lot];
      const mine = lot.id === myId;
      const base = lot.fill ?? 0.6;
      const fill = Math.min(0.95, base + (night ? 0.15 : 0) + (mine ? 0.1 : 0));
      if (hash01(lot.id, s.i) >= fill) continue;
      const r = hash01(lot.id, s.i + 7919);
      out.push({ s, colour: Math.floor(r * 997), mine, jit: r - 0.5, flip: r > 0.5 });
    }
    return out;
  }, [plan, lots, myId, night]);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    cars.forEach((car, i) => {
      const { c, u, v } = car.s;
      const ang = Math.atan2(v.y, v.x) + (car.flip ? Math.PI : 0) + car.jit * 0.08;
      QUAT.setFromAxisAngle(UP, ang);
      const off = car.jit * 0.3;
      MAT4.compose(POS.set(c.x + u.x * off, 0, -(c.y + u.y * off)), QUAT, ONE);
      m.setMatrixAt(i, MAT4);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [cars]);

  const p = ctx.palette;
  const tone = ctx.shot === "parking";
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const col = new THREE.Color();
    const lot = new THREE.Color(p.lot);
    cars.forEach((car, i) => {
      col.set(p.car[car.colour % p.car.length]);
      if (tone && !car.mine) col.lerp(lot, 0.6);
      m.setColorAt(i, col);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cars, p, tone]);

  if (!cars.length) return null;
  return (
    // thousands of parked cars: their shadows are a pixel wide from drone height, so they skip the shadow pass
    <instancedMesh key={cars.length} ref={ref} args={[geo, undefined, cars.length]} userData={{ droneNoCast: true }}>
      <meshStandardMaterial vertexColors roughness={0.55} />
    </instancedMesh>
  );
}

function Signs({ ctx, signs }: { ctx: CampusCtx; signs: Plan["signs"] }) {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const plateRef = useRef<THREE.InstancedMesh>(null);
  const petrol = ctx.palette.petrol;
  const tex = useMemo(() => pTexture(petrol), [petrol]);
  const geos = useMemo(signGeometries, []);
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(
    () => () => {
      geos.pole.dispose();
      geos.plate.dispose();
    },
    [geos],
  );
  useLayoutEffect(() => {
    signs.forEach((s, i) => {
      QUAT.setFromAxisAngle(UP, s.face);
      MAT4.compose(POS.set(s.p.x, 0, -s.p.y), QUAT, ONE);
      poleRef.current?.setMatrixAt(i, MAT4);
      plateRef.current?.setMatrixAt(i, MAT4);
    });
    for (const m of [poleRef.current, plateRef.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [signs, geos]);
  if (!signs.length) return null;
  return (
    <group>
      <instancedMesh key={`sp${signs.length}`} ref={poleRef} args={[geos.pole, undefined, signs.length]}>
        <meshStandardMaterial color={ctx.palette.dimSeat} roughness={0.7} />
      </instancedMesh>
      <instancedMesh key={`sq${signs.length}`} ref={plateRef} args={[geos.plate, undefined, signs.length]}>
        <meshBasicMaterial map={tex} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

const shortName = (lot: CampusLot) => (/^P\d/.test(lot.id) ? lot.id : isEn() ? lot.en : lot.label);

export default function Lots({ ctx }: { ctx: CampusCtx }) {
  const lots = ctx.campus.lots;
  const myId = ctx.myLot?.id;
  // ctx is rebuilt per shot; key the plan on the route's content, not its identity
  const driveKey = JSON.stringify(ctx.routes.drive ?? []);
  const plan = useMemo(() => buildPlan(lots ?? [], myId, JSON.parse(driveKey) as Pt[]), [lots, myId, driveKey]);
  useEffect(
    () => () => {
      for (const g of [plan.surface, plan.kerb, plan.lines, plan.myLines, plan.myBorder, plan.myBayGeo]) g?.dispose();
    },
    [plan],
  );

  const p = ctx.palette;
  const shot = ctx.shot;
  const tone = shot === "parking";
  const otherMark = useMemo(() => (tone ? `#${new THREE.Color(p.lotMark).lerp(new THREE.Color(p.lot), 0.55).getHexString()}` : p.lotMark), [tone, p]);
  const showMine = shot === "parking" || shot === "buses";
  const showIds = shot === "parking" || shot === "overview";

  if (!lots?.length) return null;
  return (
    <group name="lots">
      {plan.surface && (
        <mesh geometry={plan.surface} renderOrder={2}>
          <meshStandardMaterial color={p.lot} roughness={1} {...lift(2.5)} />
        </mesh>
      )}
      {plan.kerb && (
        <mesh geometry={plan.kerb} renderOrder={3}>
          <meshStandardMaterial color={p.asphaltEdge} roughness={1} {...lift(3.5)} />
        </mesh>
      )}
      {plan.lines && (
        <mesh geometry={plan.lines} renderOrder={5}>
          <meshStandardMaterial color={otherMark} roughness={1} {...lift(5)} />
        </mesh>
      )}
      {plan.myLines && (
        <mesh geometry={plan.myLines} renderOrder={5}>
          <meshStandardMaterial color={p.lotMark} roughness={1} {...lift(5)} />
        </mesh>
      )}
      {plan.myBayGeo && (
        <mesh geometry={plan.myBayGeo} renderOrder={6}>
          <meshBasicMaterial color={p.you} toneMapped={false} {...lift(5.5)} />
        </mesh>
      )}
      {plan.myBorder && (
        <mesh geometry={plan.myBorder} renderOrder={6}>
          <meshBasicMaterial color={ctx.accent} toneMapped={false} {...lift(6)} />
        </mesh>
      )}

      <Cars ctx={ctx} plan={plan} myId={myId} />
      <Signs ctx={ctx} signs={plan.signs} />

      {lots.map((lot) => {
        if (lot.id === myId && showMine) {
          const at = plan.myBay?.c ?? centroid(lot.polygon);
          return <Label key={lot.id} text={isEn() ? `Your spot ${lot.id}` : `موقفك ${lot.id}`} position={v3(at, 7)} bg={p.you} fg={p.petrol} size={0.036} />;
        }
        if (!showIds || lot.polygon.length < 3) return null;
        return <Label key={lot.id} text={shortName(lot)} position={v3(centroid(lot.polygon), 4)} bg="#ffffff" fg={p.petrol} size={0.03} />;
      })}
    </group>
  );
}
