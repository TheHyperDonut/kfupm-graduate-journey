/**
 * Bakes the real KFUPM campus model (OpenStreetMap footprints, exported from Blender as
 * data-src/KFUPM-campus.glb) into public/models/campus-real.bin, already in the plan
 * frame the drone map uses (metres, x east, y north, pitch centre at 0,0).
 *
 * The plan is "not to scale", so every vertex goes through the inverse of
 * map-google3d/warp.ts: real east/north around the stadium → plan x/y.
 * Buildings keep their real height (divided by the local plan scale); flat layers
 * get their height at runtime. The stadium and anything under it are dropped:
 * StadiumLayer draws the stadium from stadium.json.
 *
 * Output: [u32 json length][json][pad to 4][Int16 xyz positions (0.1 m)][indices]
 * Run: node scripts/bake-campus.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = process.argv[2] ?? path.join(root, "data-src/KFUPM-campus.glb");
const out = path.join(root, "public/models/campus-real.bin");

const b = fs.readFileSync(src);
const jlen = b.readUInt32LE(12);
const j = JSON.parse(b.subarray(20, 20 + jlen).toString());
const bin = 20 + jlen + 8;

/* ---- warp (keep in step with map-google3d/warp.ts) ---- */
const NEAR = { r: 110, scale: 1.15, rot: 33.4 };
const FAR = { r: 260, scale: 1.35, rot: 27.5 };
const smooth = (x) => {
  const t = Math.min(1, Math.max(0, (x - NEAR.r) / (FAR.r - NEAR.r)));
  return t * t * (3 - 2 * t);
};
const sr = (r) => {
  const t = smooth(r);
  return [NEAR.scale + (FAR.scale - NEAR.scale) * t, ((NEAR.rot + (FAR.rot - NEAR.rot) * t) * Math.PI) / 180];
};
/** real (e, n) → plan (x, y), plus the local scale */
function unwarp(e, n) {
  let r = Math.hypot(e, n) / 1.25;
  let x = 0;
  let y = 0;
  let s = 1;
  for (let k = 0; k < 30; k++) {
    const [sc, a] = sr(r);
    s = sc;
    const c = Math.cos(-a);
    const si = Math.sin(-a);
    x = (e * c - n * si) / sc;
    y = (e * si + n * c) / sc;
    const nr = Math.hypot(x, y);
    if (Math.abs(nr - r) < 0.001) break;
    r = nr;
  }
  return [x, y, s];
}

/* ---- read ---- */
function accessor(i) {
  const a = j.accessors[i];
  const bv = j.bufferViews[a.bufferView];
  const off = bin + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const n = a.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type] ?? 1);
  if (a.componentType === 5126) return new Float32Array(b.buffer.slice(b.byteOffset + off, b.byteOffset + off + n * 4));
  if (a.componentType === 5125) return new Uint32Array(b.buffer.slice(b.byteOffset + off, b.byteOffset + off + n * 4));
  if (a.componentType === 5123) return new Uint16Array(b.buffer.slice(b.byteOffset + off, b.byteOffset + off + n * 2));
  throw new Error("component type " + a.componentType);
}

const stadiumNode = j.nodes.find((n) => n.name?.startsWith("36 |"));
const sp = accessor(j.meshes[stadiumNode.mesh].primitives[0].attributes.POSITION);
let cx = 0;
let cz = 0;
for (let i = 0; i < sp.length; i += 3) {
  cx += sp[i];
  cz += sp[i + 2];
}
// the vertex mean of the bowl sits ~4.5 m west of the pitch centre (the main stand is
// bigger); this nudge was measured from the pitch polygon in "Sports grounds"
const PIV = [stadiumNode.translation[0] + cx / (sp.length / 3) + 4.5, stadiumNode.translation[2] + cz / (sp.length / 3) - 0.2];

/** The stadium bowl in the plan: buildings centred inside it are dropped. */
const underStadium = (x, y) => Math.abs(x) < 150 && Math.abs(y) < 105;

const LAYERS = { Building: "building", "Petroly building": "building", Gardens: "gardens", Parking: "parking", Roads: "roads", "Sports grounds": "sports", Walkways: "walkways" };
const acc = {};
let dropped = 0;
for (const node of j.nodes) {
  if (node.mesh == null || node === stadiumNode) continue;
  const t = node.translation ?? [0, 0, 0];
  for (const prim of j.meshes[node.mesh].primitives) {
    const layer = LAYERS[j.materials[prim.material]?.name];
    if (!layer) continue; // Terrain: the app's own sand ground replaces it
    const pos = accessor(prim.attributes.POSITION);
    const idx = prim.indices != null ? accessor(prim.indices) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
    const isB = layer === "building";
    const P = new Float32Array(pos.length);
    let mx = 0;
    let my = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const e = t[0] + pos[i] - PIV[0];
      const n = -(t[2] + pos[i + 2] - PIV[1]);
      const [x, y, s] = unwarp(e, n);
      P[i] = x;
      P[i + 1] = isB ? pos[i + 1] / s : 0;
      P[i + 2] = -y;
      mx += x;
      my += y;
    }
    mx /= pos.length / 3;
    my /= pos.length / 3;
    if (isB && underStadium(mx, my)) {
      dropped++;
      continue;
    }
    const L = (acc[layer] ??= { P: [], I: [], n: 0 });
    L.P.push(P);
    L.I.push(Array.from(idx, (v) => v + L.n));
    L.n += pos.length / 3;
  }
}

/* ---- write ---- */
const meta = { layers: [] };
const chunks = [];
let off = 0;
const push = (typed) => {
  const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  chunks.push(buf);
  const o = off;
  off += buf.length;
  if (off % 4) {
    const pad = 4 - (off % 4);
    chunks.push(Buffer.alloc(pad));
    off += pad;
  }
  return o;
};
for (const [name, L] of Object.entries(acc)) {
  const P = new Int16Array(L.n * 3);
  let k = 0;
  for (const part of L.P) for (const v of part) P[k++] = Math.max(-32767, Math.min(32767, Math.round(v * 10)));
  const flat = L.I.flat();
  const wide = L.n > 65535;
  const I = wide ? Uint32Array.from(flat) : Uint16Array.from(flat);
  meta.layers.push({ name, verts: L.n, pos: push(P), idx: push(I), count: I.length, wide });
}
const json = Buffer.from(JSON.stringify(meta));
const jpad = Buffer.alloc((4 - ((4 + json.length) % 4)) % 4, 0x20);
const head = Buffer.alloc(4);
head.writeUInt32LE(json.length + jpad.length);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([head, json, jpad, ...chunks]));
console.log(`pivot ${PIV.map((v) => v.toFixed(1))}, dropped ${dropped} under the stadium`);
for (const l of meta.layers) console.log(l.name, l.verts, "verts", l.count / 3, "tris");
console.log(out, fs.statSync(out).size, "bytes");
