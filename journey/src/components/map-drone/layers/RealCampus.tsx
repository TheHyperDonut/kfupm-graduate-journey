"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Pt } from "@/lib/types";
import type { CampusCtx } from "../types";

/**
 * The real campus: OpenStreetMap buildings, roads, car parks, walkways and gardens
 * (© OpenStreetMap contributors, ODbL; extra footprints from Microsoft Global ML Building
 * Footprints, ODbL), from KFUPM-campus-expanded.glb, baked into the plan frame by
 * scripts/bake-campus.mjs. Replaces the generated buildings, roads and city.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const URL_ = `${BASE}/models/campus-real.bin`;
/** The rest of the expanded 5 x 4.5 km model (Dhahran around the campus); streams in after the core. */
const OUTER_URL = `${BASE}/models/campus-outer.bin`;

type Layer = "building" | "gardens" | "parking" | "roads" | "sports" | "walkways";
interface Meta {
  layers: { name: Layer; verts: number; pos: number; idx: number; count: number; wide: boolean }[];
}

/** Flat layers sit just under the plan's own lots, lawns and track, and above the sand. */
const LIFT: Record<Layer, number> = { building: 0, sports: -0.06, gardens: -0.055, parking: -0.05, walkways: -0.045, roads: -0.035 };

interface Baked {
  geo: Partial<Record<Layer, THREE.BufferGeometry>>;
  /** tree instance matrices, scattered through the gardens */
  trees: THREE.Matrix4[];
}
const cache = new Map<string, Promise<Baked>>();

/** Area-weighted scatter of round trees over the garden triangles (deterministic). */
function scatterTrees(g: THREE.BufferGeometry): THREE.Matrix4[] {
  const pos = g.getAttribute("position");
  const idx = g.getIndex();
  if (!idx) return [];
  let seed = 57;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: THREE.Matrix4[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let t = 0; t < idx.count && out.length < 2600; t += 3) {
    a.fromBufferAttribute(pos, idx.getX(t));
    b.fromBufferAttribute(pos, idx.getX(t + 1));
    c.fromBufferAttribute(pos, idx.getX(t + 2));
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
    let n = area / 45;
    while (n > 0 && out.length < 2600) {
      if (n < 1 && rnd() > n) break;
      n -= 1;
      let u = rnd();
      let v = rnd();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const x = a.x + (b.x - a.x) * u + (c.x - a.x) * v;
      const z = a.z + (b.z - a.z) * u + (c.z - a.z) * v;
      if (Math.abs(x) < 150 && Math.abs(z) < 105) continue; // the stadium bowl
      const s = 2.2 + rnd() * 2.2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
      out.push(new THREE.Matrix4().compose(new THREE.Vector3(x, s * 0.9, z), q, new THREE.Vector3(s, s * (0.8 + rnd() * 0.4), s)));
    }
  }
  return out;
}

/* ---- groves on open ground: anywhere that is not road, car park, building or stadium ---- */
const G = { x0: -720, y0: -660, cell: 4, nx: 360, ny: 330 };

/** Marks every grid cell a triangle of `g` covers (plan frame: y = -z), grown by `pad` cells. */
function markTris(grid: Uint8Array, g: THREE.BufferGeometry, pad: number) {
  const pos = g.getAttribute("position");
  const idx = g.getIndex();
  const n = idx ? idx.count : pos.count;
  const at = (k: number) => (idx ? idx.getX(k) : k);
  for (let t = 0; t < n; t += 3) {
    const ax = pos.getX(at(t)), ay = -pos.getZ(at(t));
    const bx = pos.getX(at(t + 1)), by = -pos.getZ(at(t + 1));
    const cx = pos.getX(at(t + 2)), cy = -pos.getZ(at(t + 2));
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - G.x0) / G.cell) - pad);
    const i1 = Math.min(G.nx - 1, Math.floor((Math.max(ax, bx, cx) - G.x0) / G.cell) + pad);
    const j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - G.y0) / G.cell) - pad);
    const j1 = Math.min(G.ny - 1, Math.floor((Math.max(ay, by, cy) - G.y0) / G.cell) + pad);
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 1e-6) continue;
    const m = (pad + 0.75) * G.cell; // tolerance in metres, as barycentric slack
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = G.x0 + (i + 0.5) * G.cell;
        const py = G.y0 + (j + 0.5) * G.cell;
        const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d;
        const l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d;
        const l3 = 1 - l1 - l2;
        const e = m / Math.max(1, Math.sqrt(Math.abs(d)));
        if (l1 >= -e && l2 >= -e && l3 >= -e) grid[j * G.nx + i] = 1;
      }
  }
}

function markPoly(grid: Uint8Array, poly: Pt[], pad: number) {
  const xs = poly.map((q) => q.x);
  const ys = poly.map((q) => q.y);
  const i0 = Math.max(0, Math.floor((Math.min(...xs) - pad - G.x0) / G.cell));
  const i1 = Math.min(G.nx - 1, Math.floor((Math.max(...xs) + pad - G.x0) / G.cell));
  const j0 = Math.max(0, Math.floor((Math.min(...ys) - pad - G.y0) / G.cell));
  const j1 = Math.min(G.ny - 1, Math.floor((Math.max(...ys) + pad - G.y0) / G.cell));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * G.nx + i] = 1;
}

function markPath(grid: Uint8Array, path: Pt[], half: number) {
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1];
    const b = path[k];
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
    for (let s = 0; s <= steps; s++) {
      const x = a.x + ((b.x - a.x) * s) / steps;
      const y = a.y + ((b.y - a.y) * s) / steps;
      markPoly(grid, [{ x: x - half, y: y - half }, { x: x + half, y: y + half }], 0);
    }
  }
}

function groves(geo: Baked["geo"], campus: CampusCtx["campus"], max: number) {
  const grid = new Uint8Array(G.nx * G.ny);
  for (const k of ["roads", "parking", "walkways", "sports"] as const) if (geo[k]) markTris(grid, geo[k]!, 1);
  if (geo.building) markTris(grid, geo.building, 1);
  markPoly(grid, [{ x: -178, y: -128 }, { x: 178, y: 128 }], 0); // the stadium and its forecourt
  for (const l of campus.lots) markPoly(grid, l.polygon, 6);
  for (const r of campus.roads) markPath(grid, r.path, r.width / 2 + 4);
  for (const r of campus.busRoutes) markPath(grid, r.path, 8);
  for (const s of campus.stops) markPoly(grid, [{ x: s.x - 14, y: s.y - 14 }, { x: s.x + 14, y: s.y + 14 }], 0);

  let seed = 1357;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const free = (x: number, y: number) => {
    const i = Math.floor((x - G.x0) / G.cell);
    const j = Math.floor((y - G.y0) / G.cell);
    return i >= 0 && j >= 0 && i < G.nx && j < G.ny && !grid[j * G.nx + i];
  };
  const trees: THREE.Matrix4[] = [];
  const lawns: THREE.BufferGeometry[] = [];
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let tries = 0; tries < 2600 && trees.length < max; tries++) {
    const cx = G.x0 + 40 + rnd() * (G.nx * G.cell - 80);
    const cy = G.y0 + 40 + rnd() * (G.ny * G.cell - 80);
    if (!free(cx, cy)) continue;
    // shrink the grove until its whole lawn disc sits on open ground (no lawn under roads, lots or buildings)
    let r = 10 + rnd() * 24;
    const clear = (rr: number) => {
      for (let a = 0; a < 12; a++) {
        const t = (a / 12) * Math.PI * 2;
        if (!free(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr) || !free(cx + Math.cos(t) * rr * 0.5, cy + Math.sin(t) * rr * 0.5)) return false;
      }
      return true;
    };
    while (r >= 7 && !clear(r * 1.15)) r *= 0.75;
    if (r < 7) continue;
    const disc = new THREE.CircleGeometry(r * 1.15, 18);
    disc.rotateX(-Math.PI / 2);
    disc.translate(cx, -0.065, -cy);
    lawns.push(disc);
    const n = Math.round((Math.PI * r * r) / 38);
    for (let k = 0; k < n && trees.length < max; k++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * r;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      if (!free(x, y)) continue;
      const s = 2.4 + rnd() * 2.4;
      q.setFromAxisAngle(up, rnd() * 6.28);
      trees.push(new THREE.Matrix4().compose(new THREE.Vector3(x, s * 0.9, -y), q, new THREE.Vector3(s, s * (0.8 + rnd() * 0.4), s)));
    }
  }
  const lawn = lawns.length ? mergeGeometries(lawns) : null;
  lawns.forEach((g) => g.dispose());
  return { trees, lawn };
}

/**
 * Occupancy of the real campus (OSM buildings, roads, car parks, sports
 * pitches and the stadium; walkways stay open so palms can line them) for the plan-frame greenery: `blocked(x, y)` is true
 * where a palm or lawn would clip into something. Built once, shared.
 */
let maskP: Promise<(x: number, y: number) => boolean> | null = null;
export function loadCampusMask() {
  maskP ??= load().then(({ geo }) => {
    const grid = new Uint8Array(G.nx * G.ny);
    for (const k of ["roads", "parking", "sports"] as const) if (geo[k]) markTris(grid, geo[k]!, 0);
    if (geo.building) markTris(grid, geo.building, 1);
    return (x: number, y: number) => {
      // the stadium bowl and stands (track straight 84 m, outer radius ~70 m)
      if (Math.hypot(Math.max(0, Math.abs(x) - 44), y) < 74) return true;
      const i = Math.floor((x - G.x0) / G.cell);
      const j = Math.floor((y - G.y0) / G.cell);
      return i >= 0 && j >= 0 && i < G.nx && j < G.ny && grid[j * G.nx + i] === 1;
    };
  });
  maskP.catch(() => (maskP = null));
  return maskP;
}

function load(url = URL_) {
  let cached = cache.get(url);
  if (cached) return cached;
  cached = fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`campus-real ${r.status}`);
      return r.arrayBuffer();
    })
    .then((buf) => {
      const dv = new DataView(buf);
      const jlen = dv.getUint32(0, true);
      const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jlen))) as Meta;
      const base = 4 + jlen;
      const out: Partial<Record<Layer, THREE.BufferGeometry>> = {};
      let trees: THREE.Matrix4[] = [];
      for (const l of meta.layers) {
        const q = new Int16Array(buf, base + l.pos, l.verts * 3);
        const p = new Float32Array(q.length);
        const lift = LIFT[l.name];
        for (let i = 0; i < q.length; i += 3) {
          p[i] = q[i] / 10;
          p[i + 1] = l.name === "building" ? q[i + 1] / 10 : lift;
          p[i + 2] = q[i + 2] / 10;
        }
        const idx = l.wide ? new Uint32Array(buf, base + l.idx, l.count) : new Uint16Array(buf, base + l.idx, l.count);
        let g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(p, 3));
        g.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
        if (l.name === "building") {
          // crisp faces: walls and roofs must not share smoothed normals
          const flat = g.toNonIndexed();
          g.dispose();
          g = flat;
          g.computeVertexNormals();
        } else {
          const n = new Float32Array(p.length);
          for (let i = 1; i < n.length; i += 3) n[i] = 1;
          g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
        }
        g.computeBoundingSphere();
        if (l.name === "gardens") trees = scatterTrees(g);
        out[l.name] = g;
      }
      return { geo: out, trees };
    });
  cache.set(url, cached);
  cached.catch(() => cache.delete(url));
  return cached;
}

export default function RealCampus({ ctx }: { ctx: CampusCtx }) {
  const p = ctx.palette;
  const [baked, setBaked] = useState<Baked | null>(null);
  const crown = useMemo(() => new THREE.IcosahedronGeometry(1, 0), []);
  useEffect(() => () => crown.dispose(), [crown]);
  const trees = useRef<THREE.InstancedMesh>(null);
  const campus = ctx.campus;
  const green = useMemo(() => {
    if (!baked) return null;
    const g = groves(baked.geo, campus, 5200 - baked.trees.length);
    return { trees: [...baked.trees, ...g.trees], lawn: g.lawn };
  }, [baked, campus]);
  useEffect(() => () => green?.lawn?.dispose(), [green]);
  useLayoutEffect(() => {
    const m = trees.current;
    if (!m || !green) return;
    green.trees.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [green]);
  useEffect(() => {
    let live = true;
    load().then((b) => live && setBaked(b), () => undefined);
    return () => {
      live = false;
    };
  }, []);
  if (!baked || !green) return null;
  const geo = baked.geo;

  const flat = (k: Layer, color: string) =>
    geo[k] && (
      <mesh geometry={geo[k]} userData={{ droneNoCast: true }}>
        <meshStandardMaterial color={color} roughness={1} metalness={0} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    );

  return (
    <group>
      {flat("sports", p.lawn)}
      {flat("gardens", p.lawn)}
      {flat("parking", p.lot)}
      {flat("walkways", p.paving)}
      {flat("roads", p.asphalt)}
      {geo.building && (
        <mesh geometry={geo.building}>
          <meshStandardMaterial color={p.building} roughness={0.9} metalness={0} />
        </mesh>
      )}
      {green.lawn && (
        <mesh geometry={green.lawn} userData={{ droneNoCast: true }}>
          <meshStandardMaterial color={p.lawn} roughness={1} metalness={0} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      )}
      {green.trees.length > 0 && (
        <instancedMesh key={green.trees.length} ref={trees} args={[crown, undefined, green.trees.length]}>
          <meshStandardMaterial color={p.palmLeaf} roughness={1} metalness={0} flatShading />
        </instancedMesh>
      )}
      <OuterCampus ctx={ctx} crown={crown} />
    </group>
  );
}

/**
 * Dhahran around the campus, from the expanded model: real roads, car parks, gardens and
 * buildings out to ~2.5 km each way, so no drone shot reaches the edge of the map.
 * Fetched only after the core has drawn; nothing here casts shadows (it is beyond the
 * shadow camera anyway) and it is static, so it costs a few draw calls and no per-frame work.
 */
function OuterCampus({ ctx, crown }: { ctx: CampusCtx; crown: THREE.BufferGeometry }) {
  const p = ctx.palette;
  const [baked, setBaked] = useState<Baked | null>(null);
  const trees = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    let live = true;
    load(OUTER_URL).then((b) => live && setBaked(b), () => undefined);
    return () => {
      live = false;
    };
  }, []);
  useLayoutEffect(() => {
    const m = trees.current;
    if (!m || !baked) return;
    baked.trees.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [baked]);
  if (!baked) return null;
  const geo = baked.geo;
  const flat = (k: Layer, color: string) =>
    geo[k] && (
      <mesh geometry={geo[k]} userData={{ droneNoCast: true }}>
        <meshStandardMaterial color={color} roughness={1} metalness={0} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    );
  return (
    <group>
      {flat("sports", p.lawn)}
      {flat("gardens", p.lawn)}
      {flat("parking", p.lot)}
      {flat("walkways", p.paving)}
      {flat("roads", p.asphalt)}
      {geo.building && (
        <mesh geometry={geo.building} userData={{ droneNoCast: true }}>
          <meshStandardMaterial color={p.building} roughness={0.9} metalness={0} />
        </mesh>
      )}
      {baked.trees.length > 0 && (
        <instancedMesh key={baked.trees.length} ref={trees} args={[crown, undefined, baked.trees.length]} userData={{ droneNoCast: true }}>
          <meshStandardMaterial color={p.palmLeaf} roughness={1} metalness={0} flatShading />
        </instancedMesh>
      )}
    </group>
  );
}
