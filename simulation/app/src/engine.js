// Agent-based traffic simulation of KFUPM graduation night (pure JS, no rendering).
// Vehicles move on a directed edge graph with a simple car-following rule (no overlap,
// jam spacing / lanes). Campus gates and exits are multi-lane servers; lots have an
// entry/discharge headway. People move as groups on foot or by shuttle bus.
import { NODES, LOTS, GATES, EXITS, ENTRY_ROUTES, EXIT_ROUTES, BUS_LINES, STADIUM, M_PER_PX } from './network.js';

export const T0 = 15 * 3600;            // sim clock origin = 15:00
export const T_END = 24.5 * 3600 - T0;  // run until 00:30
export const T_CEREMONY = 20 * 3600 - T0;
export const T_CEREMONY_END = 22 * 3600 - T0;
export const T_GRAD_DEADLINE = 17 * 3600 - T0;
export const T_GUEST_DEADLINE = 19 * 3600 - T0;
export const T_PROCESSION = 19.5 * 3600 - T0;

export const DEFAULT_CFG = { grads: 3000, extraGate: false, extraLanes: false, stagger: false, moreBuses: false, qr: false, seed: 57 };

// ---------- assumptions (documented in README) ----------
export const A = {
  vFree: 30 / 3.6 / M_PER_PX,     // 30 km/h on campus roads (px/s)
  vSpur: 15 / 3.6 / M_PER_PX,     // inside lots / access spurs
  vBus: 25 / 3.6 / M_PER_PX,
  vWalk: 1.2 / M_PER_PX,
  jam: 7.5 / M_PER_PX,            // jam spacing per lane (px)
  gateService: 9,                 // s per vehicle per lane (invitation check)
  gateServiceQR: 4.5,             // with QR digital pass
  exitHeadway: 2.4,               // s per vehicle per exit lane (~1,500 veh/h/lane)
  lotEntryHeadway: 2.5,           // s per vehicle per lot entrance
  lotExitHeadway: 3.0,            // s per vehicle per lot exit
  dropDwell: 40,                  // kiss & ride stop (s)
  busCap: 45, busDwell: 20,
  pedGateRate: 0.2,               // persons / s / lane at stadium screening
  maleFamilyShare: 0.65,          // male grads whose guests come as a family car (rest = individual guests)
  maleResident: 0.15, maleDriveFam: 0.5, maleDriveSingle: 0.75,
  femaleDrive: 0.7,
  singlesPerCar: 1.4,
  vipUse: 0.75,
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function normal(r, mu, sd, lo, hi) { let x; do { const u = 1 - r(), v = r(); x = mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); } while (x < lo || x > hi); return x; }
const min = (m) => m * 60;

function polyline(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
export function pointAt(pl, s) {
  const { pts, cum } = pl; if (s <= 0) return [pts[0][0], pts[0][1], Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0])];
  let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
  const a = pts[i - 1], b = pts[i], seg = cum[i] - cum[i - 1] || 1, f = Math.min(1, (s - cum[i - 1]) / seg);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
export function centroid(poly) { let x = 0, y = 0; for (const p of poly) { x += p[0]; y += p[1]; } return [x / poly.length, y / poly.length]; }
function pip(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; }

// parking slot grid inside a polygon, aligned to its longest side, nearest-to-entrance first
export function makeSlots(poly, cap, entrance) {
  let best = 0, ang = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); } }
  const c = Math.cos(-ang), s = Math.sin(-ang), [cx, cy] = centroid(poly);
  const rot = poly.map(([x, y]) => [(x - cx) * c - (y - cy) * s, (x - cx) * s + (y - cy) * c]);
  let area = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) area += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]); area = Math.abs(area / 2);
  const xs = rot.map((p) => p[0]), ys = rot.map((p) => p[1]);
  let sp = Math.sqrt(area / cap), out = [];
  for (let k = 0; k < 40; k++) {
    out = [];
    for (let y = Math.min(...ys) + sp / 2; y < Math.max(...ys); y += sp) for (let x = Math.min(...xs) + sp / 2; x < Math.max(...xs); x += sp * 0.6) if (pip([x, y], rot)) out.push([x, y]);
    if (out.length >= cap) break; sp *= 0.93;
  }
  const c2 = Math.cos(ang), s2 = Math.sin(ang);
  let slots = out.map(([x, y]) => [cx + x * c2 - y * s2, cy + x * s2 + y * c2]);
  slots.sort((p, q) => Math.hypot(p[0] - entrance[0], p[1] - entrance[1]) - Math.hypot(q[0] - entrance[0], q[1] - entrance[1]));
  slots = slots.slice(0, cap);
  return { slots, angle: ang, size: sp };
}

const LOT_ORDER = {
  family: ['L59', 'L59s', 'L42', 'L73', 'L81', 'L58', 'L48', 'L72', 'LP1'],
  single: ['L77', 'L23', 'L25', 'L14', 'L18', 'L19a', 'L19b', 'L11', 'L20', 'L63', 'L64', 'LP74'],
  male: ['LP71', 'LP74'], female: ['LSCH', 'LP1'], vip: ['LVIP'], vvip: ['LVVIP'], faculty: ['LFAC'],
};
const EXIT_ACCESS = { L64: 'Y7', L63: 'Y6', L14: 'Y4', L18: 'Y3', L19a: 'Y2', L19b: 'W9', L11: 'W11', L20: 'W20', L23: 'W10', L25: 'W10', L77: 'W12' };
const EXIT_ROUTE_OF = { family: 'blue', single: 'greenW', vip: 'teal', vvip: 'teal', female: 'purple', faculty: 'faculty', male: 'male', overflow: 'male' };
const STADIUM_GATE_OF = { family: 'W', single: 'N', vip: 'S', vvip: 'S', faculty: 'S' };
const PED_HUB = { W: [925, 868], N: [1082, 866], E: [1102, 1040], S: [990, 1066] };
const GRAD_EXIT = { male: [966, 1030], female: [1080, 990] };

export function createSim(cfgIn, graduates) {
  const cfg = { ...DEFAULT_CFG, ...cfgIn };
  const r = rng(cfg.seed), rT = rng(cfg.seed * 7 + 1), rS = rng(cfg.seed * 13 + 2), rD = rng(cfg.seed * 31 + 3);
  const S = { cfg, t: 0, step: 0 };

  // ---------------- graph
  const edges = [], edgeIdx = new Map();
  const serverAt = {}; // node -> server
  const gateOfNode = {}; for (const [g, d] of Object.entries(GATES)) gateOfNode[d.node] = g;
  for (const [g, d] of Object.entries(GATES)) serverAt[d.node] = { kind: 'gate', id: g, lanes: d.lanes + (cfg.extraLanes ? 1 : 0), service: cfg.qr ? A.gateServiceQR : A.gateService, box: [], served: 0, maxQ: 0, q: 0 };
  const curbs = { R1: { kind: 'curb', id: 'R1', lanes: 16, service: A.dropDwell, box: [], served: 0, maxQ: 0 }, S22: { kind: 'curb', id: 'S22', lanes: 10, service: A.dropDwell, box: [], served: 0, maxQ: 0 } };
  for (const [e, d] of Object.entries(EXITS)) serverAt[e] = { kind: 'exit', id: e, lanes: d.lanes + (cfg.extraLanes ? 1 : 0), service: A.exitHeadway, box: [], served: 0, maxQ: 0, q: 0 };
  function getEdge(a, b, ptsOverride, opts = {}) {
    const key = a + '>' + b; if (edgeIdx.has(key)) return edgeIdx.get(key);
    const pts = ptsOverride || [NODES[a], NODES[b]];
    const e = { id: edges.length, key, from: a, to: b, ...polyline(pts), list: [], lanes: opts.lanes || 2, vmax: opts.vmax || A.vFree, server: serverAt[b] || null, lot: opts.lot || null };
    if (e.server && e.server.kind === 'gate') e.lanes = Math.max(e.lanes, e.server.lanes);
    edges.push(e); edgeIdx.set(key, e.id); return e.id;
  }
  const pathEdges = (nodes) => { const out = []; for (let i = 1; i < nodes.length; i++) out.push(getEdge(nodes[i - 1], nodes[i])); return out; };
  const slice = (route, from, to) => { const a = from ? route.indexOf(from) : 0, b = to ? route.indexOf(to) : route.length - 1; if (a < 0 || b < 0) throw new Error('bad slice ' + from + ' ' + to); return route.slice(a, b + 1); };

  // ---------------- lots
  const lots = {};
  for (const [id, L] of Object.entries(LOTS)) {
    const ent = NODES[L.access]; const c = centroid(L.poly);
    const sl = makeSlots(L.poly, L.cap, ent);
    lots[id] = { id, ...L, centroid: c, ...sl, used: new Uint8Array(sl.slots.length), occ: 0, reserved: 0, entryFree: 0, exitFree: 0, exitQ: [], exits: L.cap > 400 ? 2 : 1, dirty: true };
  }
  S.lots = lots;

  function entryNodes(lotId, viaSouth) {
    const L = lots[lotId], R = ENTRY_ROUTES;
    if (viaSouth && L.cat === 'family') return slice(R.south, null, 'S59');
    if (viaSouth) return R.southSingle.concat(slice(EXIT_ROUTES.greenW, 'W12', L.access).slice(1));
    switch (L.cat) {
      case 'family': if (lotId === 'LP1') return R.familyP1; return R.family.concat(R.familyNorth.includes(L.access) ? slice(R.familyNorth, null, L.access).slice(1) : slice(R.familySW, null, L.access).slice(1));
      case 'vip': return R.vip; case 'vvip': return slice(R.vip, null, 'G3');
      case 'single': return slice(R.single, null, L.access);
      case 'male': case 'overflow': return slice(R.male, null, L.access);
      case 'female': return R.female; case 'faculty': return R.faculty;
    }
  }
  function entryNodesFor(cat, lotId) {
    const L = lots[lotId];
    if (L.cat === cat || (cat === 'female' && lotId === 'LSCH')) return entryNodes(lotId);
    // overflow routed by origin category
    if (lotId === 'LP1') return ENTRY_ROUTES.familyP1;
    if (lotId === 'LP74') return slice(ENTRY_ROUTES.male, null, 'M3');
    return entryNodes(lotId);
  }
  function exitNodes(lotId) {
    const L = lots[lotId];
    if (L.cat === 'family') { if (lotId === 'LP1') return EXIT_ROUTES.p1; if (ENTRY_ROUTES.familyNorth.includes(L.access)) return slice(EXIT_ROUTES.greenN, L.access); return slice(EXIT_ROUTES.blue, L.access); }
    if (L.cat === 'single') return slice(EXIT_ROUTES.greenW, EXIT_ACCESS[lotId]);
    if (L.cat === 'vvip') return slice(EXIT_ROUTES.teal, 'V1');
    return slice(EXIT_ROUTES[EXIT_ROUTE_OF[L.cat]], L.access);
  }
  function buildEntryPath(cat, lotId, viaSouth) {
    const nodes = viaSouth ? entryNodes(lotId, true) : entryNodesFor(cat, lotId);
    const p = pathEdges(nodes); const L = lots[lotId];
    p.push(getEdge(nodes[nodes.length - 1], lotId, [NODES[nodes[nodes.length - 1]], L.slots[0] || L.centroid], { vmax: A.vSpur, lanes: 2, lot: lotId }));
    return p;
  }
  function buildExitPath(lotId) {
    const nodes = exitNodes(lotId); const L = lots[lotId];
    const p = [getEdge(lotId, nodes[0], [L.slots[0] || L.centroid, NODES[nodes[0]]], { vmax: A.vSpur, lanes: 1 })];
    return p.concat(pathEdges(nodes));
  }

  // ---------------- bus lines
  const busLines = {}, buses = [];
  for (const [id, B] of Object.entries(BUS_LINES)) {
    const pl = polyline(B.path); const stops = [];
    for (const [lid, L] of Object.entries(lots)) if (L.bus === id) {
      const a = NODES[L.access]; let bi = 0, bd = 1e9; B.path.forEach((p, i) => { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d < bd) { bd = d; bi = i; } });
      let st = stops.find((s) => s.i === bi); if (!st) { st = { i: bi, s: pl.cum[bi], lots: [], waiting: [] }; stops.push(st); } st.lots.push(lid); L.stop = st;
    }
    stops.sort((a, b) => a.s - b.s);
    const line = { id, ...B, ...pl, stops, endWaiting: [], nBuses: B.buses * (cfg.moreBuses ? 2 : 1) };
    busLines[id] = line;
    for (let k = 0; k < line.nBuses; k++) buses.push({ line, s: (pl.len * k) / line.nBuses, dir: k % 2 ? -1 : 1, dwell: 0, load: [], n: 0 });
  }
  S.busLines = busLines; S.buses = buses;

  // ---------------- demand
  const vehicles = []; const groups = []; const pending = []; // pending vehicle spawns
  const gtot = graduates.length; const ncol = 6;
  const colleges = [...new Set(graduates.map((g) => g.college_code))];
  const stats = { gradPersons: 0, guestPersons: 0, cars: 0, cats: {} };
  function newGroup(o) { const g = { id: groups.length, state: 'pending', pos: [0, 0], pts: null, seg: 0, segS: 0, onArrive: null, ...o }; g.offs = []; for (let i = 0; i < g.n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * Math.min(3.5, 1 + g.n * 0.5); g.offs.push([Math.cos(a) * d, Math.sin(a) * d]); } groups.push(g); return g; }
  function newVehicle(o) { const v = { id: vehicles.length, ei: 0, s: 0, v: 0, lane: 0, phase: 'pending', stopDone: false, gatePassed: false, moved: -1, ...o }; v.lane = v.id % 2; vehicles.push(v); pending.push(v); stats.cars++; stats.cats[v.cat] = (stats.cats[v.cat] || 0) + 1; return v; }

  for (let i = 0; i < cfg.grads; i++) {
    const src = graduates[Math.floor(rD() * gtot)];
    const male = src.gender === 'ذكر', code = src.college_code, order = src.college_order_in_march || 1;
    const tickets = src.guest_tickets || 2;
    const familyGuests = !male || rD() < A.maleFamilyShare;
    const u1 = rD(), u2 = rD(), u3 = rS(), u4 = rS();
    // graduate arrival time (minutes after 15:00); deadline 17:00
    const kc = colleges.indexOf(code), nc = colleges.length;
    const tg = cfg.stagger ? 2 + (kc + rT()) * (108 / nc) : normal(rT, 85, 25, 15, 140);
    // guests' arrival (16:00 – 19:00 window)
    const tf = cfg.stagger ? 90 + (kc + rT()) * (150 / nc) : normal(rT, 165, 40, 60, 270);
    const grad = newGroup({ n: 1, kind: 'grad', male, code, order, name: src.name, college: src.college });
    stats.gradPersons++;
    let mode;
    if (male) { const u = u1; if (familyGuests) mode = u < A.maleResident ? 'resident' : u < A.maleResident + A.maleDriveFam * (1 - A.maleResident) ? 'drive' : 'family'; else mode = u < 0.25 ? 'resident' : 'drive'; }
    else mode = u2 < A.femaleDrive ? 'drive' : 'family';
    grad.mode = mode;
    if (familyGuests) {
      const fam = newGroup({ n: tickets, kind: 'family', code, order, grad }); grad.family = fam; stats.guestPersons += tickets;
      const withGrad = mode === 'family';
      const v = newVehicle({ cat: 'family', t: min(withGrad ? tg : tf), group: fam, carry: withGrad ? grad : null });
      fam.car = v; if (withGrad) grad.car = v;
      if (cfg.extraGate && u3 < 0.4) v.viaSouth = true;
    } else {
      let left = tickets;
      while (left > 0) { const n = left >= 2 && rD() < (A.singlesPerCar - 1) ? 2 : 1; left -= n; const sg = newGroup({ n, kind: 'single', code, order }); stats.guestPersons += n; sg.car = newVehicle({ cat: 'single', t: min(cfg.stagger ? tf + (rT() - 0.5) * 20 : normal(rT, tf, 15, 60, 275)), group: sg }); if (cfg.extraGate && rS() < 0.4) sg.car.viaSouth = true; }
    }
    if (mode === 'drive') { const v = newVehicle({ cat: male ? 'male' : 'female', t: min(tg), group: grad }); grad.car = v; }
    if (mode === 'resident') { grad.residentAt = min(tg); }
  }
  // VIP / VVIP / faculty (fixed by lot capacity, not by graduate count)
  const fixed = [['vip', Math.round(LOTS.LVIP.cap * A.vipUse), 230, 25, 2.2], ['vvip', Math.round(LOTS.LVVIP.cap * A.vipUse), 255, 12, 1.6], ['faculty', 90, 210, 30, 1.3]];
  for (const [cat, n, mu, sd, occ] of fixed) for (let i = 0; i < n; i++) { const g = newGroup({ n: Math.max(1, Math.round(occ + (r() - 0.5))), kind: cat, order: 0 }); g.car = newVehicle({ cat, t: min(normal(rT, mu, sd, mu - 3 * sd, 290)), group: g }); }
  pending.sort((a, b) => a.t - b.t);
  S.stats = stats; S.vehicles = vehicles; S.groups = groups; S.edges = edges;
  for (const g of groups) if (g.kind === 'grad' && g.residentAt != null) g.wakeAt = g.residentAt;

  // ---------------- lot choice (security directs to nearest lot with space)
  function chooseLot(v) {
    const order = v.pref ? [v.pref] : LOT_ORDER[v.cat];
    if (v.viaSouth) {
      const opts = v.cat === 'family' ? ['L59'] : ['L77', 'L23', 'L25', 'L11', 'L19b', 'L20'];
      for (const id of opts) if (lots[id].reserved < lots[id].slots.length) return id; v.viaSouth = false;
    }
    for (const id of order) { const L = lots[id]; if (L.reserved < L.slots.length) return id; }
    return order[order.length - 1];
  }

  // ---------------- people movement helpers
  const movers = new Set(); const gathered = []; const seated = []; let seatIdx = 0;
  function walk(g, pts, onArrive) { movers.add(g); g.state = 'walk'; g.pl = polyline(pts.map((p) => [p[0], p[1]])); g.s = 0; g.onArrive = onArrive; g.pos = [pts[0][0], pts[0][1]]; }
  const pedQ = {}; for (const k of Object.keys(STADIUM.gates)) pedQ[k] = { q: [], credit: 0, lanes: STADIUM.gates[k].lanes, maxQ: 0 };
  S.pedQ = pedQ;
  const inside = { guests: 0, grads: 0, invited: 0, guestsBy19: null };
  S.inside = inside;
  const meetWait = [];

  function toStadium(g, fromPt, lot) {
    // walk (or ride) from a lot / drop point to the group's stadium gate
    const k = STADIUM_GATE_OF[g.kind] || 'W';
    if (lot && lot.bus && !lot.walk) { walk(g, [fromPt, NODES[lot.access]], { type: 'busStop', stop: lot.stop, line: lot.bus, k }); return; }
    walk(g, [fromPt, PED_HUB[k], STADIUM.gates[k].pos], { type: 'pedGate', k });
  }
  function gradToGather(g, fromPt) { const p = STADIUM.gather[g.male ? 'male' : 'female']; walk(g, [fromPt, [p[0] + (r() - 0.5) * 30, p[1] + (r() - 0.5) * 22]], { type: 'gather' }); }

  function onParked(v) {
    const L = lots[v.lot]; const g = v.group; const p = L.slots[v.slot] || L.centroid;
    if (v.carry && !v.stopDone) { v.stopDone = true; gradToGather(v.carry, p); }
    if (g.kind === 'grad') { // driver graduate → shuttle or walk to gathering point
      if (L.bus && !L.walk) walk(g, [p, NODES[L.access]], { type: 'busStop', stop: L.stop, line: L.bus, k: 'G' });
      else gradToGather(g, p);
    } else toStadium(g, p, L);
  }

  function arrive(g) {
    const a = g.onArrive; g.onArrive = null; movers.delete(g);
    switch (a.type) {
      case 'pedGate': g.state = 'queue'; pedQ[a.k].q.push(g); g.k = a.k; break;
      case 'gather': g.state = 'gather'; gathered.push(g); break;
      case 'busStop': g.waitT = S.t; g.state = 'waitBus'; g.dest = 'stadium'; g.k = a.k; a.stop.waiting.push(g); break;
      case 'busStopStadium': g.waitT = S.t; g.state = 'waitBus'; g.dest = 'lot'; busLines[a.line].endWaiting.push(g); break;
      case 'meet': g.state = 'meet'; meetWait.push(g); break;
      case 'car': g.state = 'done'; departCar(g.car); break;
      case 'leave': g.state = 'done'; break;
      case 'enterE': g.state = 'inside'; inside.grads += 1; break;
    }
  }

  // ---------------- vehicles: spawning & edge transfer
  const spawnQ = new Map(); // first edge -> backlog array
  S.spawnQ = spawnQ;
  let pendingIdx = 0;
  function spawnDue() {
    while (pendingIdx < pending.length && pending[pendingIdx].t <= S.t) {
      const v = pending[pendingIdx++];
      v.lot = chooseLot(v); lots[v.lot].reserved++;
      v.path = buildEntryPath(v.cat, v.lot, v.viaSouth);
      v.gateEdge = v.path.findIndex((e) => edges[e].server && edges[e].server.kind === 'gate');
      if (v.carry) { const ki = v.path.findIndex((e) => edges[e].to === 'R1'); v.stopEdge = ki >= 0 ? ki : v.path.findIndex((e) => edges[e].to === 'S22'); }
      v.ff = 0; for (const e of v.path) v.ff += edges[e].len / edges[e].vmax; v.ff += A.gateService;
      v.phase = 'origin'; v.t0 = S.t;
      const first = v.path[0]; if (!spawnQ.has(first)) spawnQ.set(first, []); spawnQ.get(first).push(v);
    }
    for (const [eid, q] of spawnQ) { const e = edges[eid]; while (q.length && canEnter(e)) { const v = q.shift(); v.ei = 0; v.s = 0; v.phase = v.phase === 'leaving' ? 'out' : 'in'; e.list.push(v); } }
  }
  const spacing = (e) => A.jam / e.lanes;
  const canEnter = (e) => { const l = e.list[e.list.length - 1]; return !l || l.s > spacing(e); };

  function tryLeave(v, e) {
    // vehicle at the end of edge e — returns true if it left the edge
    if (v.stopEdge === v.ei && !v.stopDone) { const c = curbs[e.to]; if (c && c.box.length < c.lanes) { c.box.push(v); v.doneAt = S.t + c.service * (0.7 + r() * 0.6); v.phase = 'srv'; v.curb = c; return true; } if (c) return false; v.stopDone = true; }
    if (e.server) { const sv = e.server; if (sv.box.length < sv.lanes) { sv.box.push(v); v.doneAt = S.t + sv.service * (0.75 + r() * 0.5); v.phase = v.phase === 'out' ? 'outSrv' : 'srv'; return true; } return false; }
    if (e.lot) { const L = lots[e.lot]; if (L.entryFree <= S.t) { L.entryFree = S.t + A.lotEntryHeadway / L.exits; park(v, L); return true; } return false; }
    const ne = edges[v.path[v.ei + 1]]; if (!ne) { v.phase = 'done'; return true; }
    if (canEnter(ne)) { v.ei++; v.s = 0; ne.list.push(v); v.moved = S.step; return true; }
    return false;
  }
  function dropGrad(v) { const g = v.carry; if (!g) return; const [x, y] = pointAt(edges[v.path[v.ei]], edges[v.path[v.ei]].len); g.pos = [x, y]; gradToGather(g, [x, y]); }
  function park(v, L) {
    let si = -1; for (let i = 0; i < L.used.length; i++) if (!L.used[i]) { si = i; break; }
    if (si < 0) si = 0; L.used[si] = 1; L.occ++; L.dirty = true; v.slot = si; v.phase = 'parked'; v.tPark = S.t;
    S.entryDone++; S.entryDelaySum += Math.max(0, S.t - v.t0 - v.ff);
    onParked(v);
  }
  function departCar(v) {
    if (!v || v.phase !== 'parked') return;
    const L = lots[v.lot]; v.phase = 'lotQ'; L.exitQ.push(v);
  }
  function processLots() {
    for (const L of Object.values(lots)) {
      if (L.exitQ.length && L.exitFree <= S.t) {
        const v = L.exitQ[0]; v.path = v.path2 || (v.path2 = buildExitPath(L.id)); const e = edges[v.path[0]];
        if (canEnter(e)) { L.exitQ.shift(); L.used[v.slot] = 0; L.occ--; L.dirty = true; v.ei = 0; v.s = 0; v.phase = 'out'; v.t1 = S.t; v.stopEdge = -1; e.list.push(v); L.exitFree = S.t + A.lotExitHeadway / L.exits;
          v.ff2 = 0; for (const x of v.path) v.ff2 += edges[x].len / edges[x].vmax; v.ff2 += A.exitHeadway; v.gateEdge = v.path.length - 1; v.gatePassed = false; }
      }
    }
  }
  const allServers = () => Object.values(serverAt).concat(Object.values(curbs));
  function processServers() {
    for (const sv of allServers()) {
      for (let i = 0; i < sv.box.length; i++) {
        const v = sv.box[i]; if (v.doneAt > S.t) continue;
        if (sv.kind === 'exit') { sv.box.splice(i--, 1); v.phase = 'done'; v.tDone = S.t; sv.served++; S.exitDone++; S.exitDelaySum += Math.max(0, S.t - v.t1 - v.ff2); S.lastExit = S.t; continue; }
        const ne = edges[v.path[v.ei + 1]];
        if (sv.kind === 'curb' && !v.stopDone) { v.stopDone = true; dropGrad(v); }
        if (ne && canEnter(ne)) { sv.box.splice(i--, 1); v.ei++; v.s = 0; v.phase = 'in'; if (sv.kind === 'gate') v.gatePassed = true; ne.list.push(v); v.moved = S.step; sv.served++; }
      }
    }
  }
  function moveVehicles(dt) {
    for (const e of edges) {
      const L = e.list; let i = 0; const sp = spacing(e);
      while (i < L.length) {
        const v = L[i];
        if (v.moved === S.step) { i++; continue; }
        const lim = i === 0 ? e.len : L[i - 1].s - sp;
        const ns = Math.min(v.s + e.vmax * dt, lim);
        v.v = Math.max(0, ns - v.s) / dt; if (ns > v.s) v.s = ns;
        if (i === 0 && v.s >= e.len - 1e-6) { v.s = e.len; if (tryLeave(v, e)) { L.shift(); continue; } v.v = 0; }
        i++;
      }
    }
  }

  // ---------------- buses
  function stepBuses(dt) {
    for (const b of buses) {
      const line = b.line;
      if (b.dwell > 0) { b.dwell -= dt; continue; }
      const prev = b.s; b.s += b.dir * A.vBus * dt;
      if (b.dir > 0) {
        // outbound (lots → stadium): pick up at lot stops
        for (const st of line.stops) if ((st.s > prev || (prev === 0 && st.s === 0)) && st.s <= b.s && st.waiting.length && b.n < A.busCap) { b.s = st.s; let k = 0; while (st.waiting.length && b.n + st.waiting[0].n <= A.busCap) { const g = st.waiting.shift(); if (g.waitT != null) { S.busWaitSum += S.t - g.waitT; S.busWaitN++; } g.state = 'bus'; g.bus = b; b.load.push(g); b.n += g.n; k += g.n; } b.dwell = A.busDwell + k; break; }
        if (b.s >= line.len) {
          b.s = line.len; b.dir = -1; let k = 0;
          const drop = line.path[line.path.length - 1];
          for (const g of b.load) { g.bus = null; k += g.n; if (g.kind === 'grad') { if (S.t > T_CEREMONY_END) arriveHome(g, line, null); else gradToGather(g, drop); } else { const kk = STADIUM_GATE_OF[g.kind] || 'W'; walk(g, [drop, PED_HUB[kk], STADIUM.gates[kk].pos], { type: 'pedGate', k: kk }); } }
          b.load = []; b.n = 0;
          while (line.endWaiting.length && b.n + line.endWaiting[0].n <= A.busCap) { const g = line.endWaiting.shift(); S.busWaitSum += S.t - g.waitT; S.busWaitN++; g.state = 'bus'; g.bus = b; b.load.push(g); b.n += g.n; k += g.n; }
          b.dwell = A.busDwell + k * 0.6;
        }
      } else {
        // inbound (stadium → lots): drop at the group's lot stop
        for (const st of line.stops) if (st.s < prev && st.s >= b.s) {
          const off = b.load.filter((g) => g.stopRef === st); if (!off.length) continue;
          b.s = st.s; b.load = b.load.filter((g) => g.stopRef !== st); for (const g of off) { b.n -= g.n; g.bus = null; arriveHome(g, line, st); } b.dwell = A.busDwell * 0.5 + off.length; break;
        }
        if (b.s <= 0) { b.s = 0; b.dir = 1; for (const g of b.load) { b.n -= g.n; g.bus = null; arriveHome(g, line, null); } b.load = []; b.n = 0; }
      }
    }
  }
  function arriveHome(g, line, st) {
    // group got back to its lot stop (by bus) → walk to the car, then the car departs
    const p = line.path[st ? st.i : 0]; g.pos = [p[0], p[1]];
    const car = g.car;
    if (car && car.phase === 'parked') { const L = lots[car.lot]; walk(g, [g.pos, NODES[L.access], L.slots[car.slot]], { type: 'car' }); }
    else walk(g, [g.pos, [g.pos[0] + 20, g.pos[1] + 10]], { type: 'leave' });
  }

  // ---------------- people step
  const wakeList = groups.filter((g) => g.wakeAt != null).sort((a, b) => a.wakeAt - b.wakeAt); let wakeIdx = 0;
  function stepPeople(dt) {
    while (wakeIdx < wakeList.length && wakeList[wakeIdx].wakeAt <= S.t) { // campus resident graduate → bus at station 303
      const g = wakeList[wakeIdx++]; const line = busLines.BB; g.pos = [line.path[0][0], line.path[0][1]]; g.state = 'waitBus'; g.dest = 'stadium'; line.stops[0].waiting.push(g);
    }
    for (const g of movers) { g.s += A.vWalk * dt; const p = pointAt(g.pl, g.s); g.pos[0] = p[0]; g.pos[1] = p[1]; if (g.s >= g.pl.len) arrive(g); }
    for (const [k, Q] of Object.entries(pedQ)) {
      Q.credit = Math.min(Q.credit + Q.lanes * A.pedGateRate * dt, Q.lanes * 2 + 4);
      while (Q.q.length && Q.credit >= Q.q[0].n) { const g = Q.q.shift(); Q.credit -= g.n; g.state = 'inside'; inside.guests += g.n; if (g.kind === 'family' || g.kind === 'single') inside.invited += g.n; }
      Q.maxQ = Math.max(Q.maxQ, Q.q.reduce((a, g) => a + g.n, 0));
    }
    // procession: gathered graduates walk into the East gate
    if (S.t >= T_PROCESSION && !S.processionStarted) S.processionStarted = true;
    if (S.processionStarted && S.t < T_CEREMONY + 1800) for (let i = gathered.length - 1; i >= 0; i--) { const g = gathered[i]; if (g.state !== 'gather') { gathered.splice(i, 1); continue; } if (r() < dt / 600) { gathered.splice(i, 1); walk(g, [g.pos.slice(), STADIUM.gates.E.pos], { type: 'enterE' }); } }
    if (S.t >= T_GUEST_DEADLINE && inside.guestsBy19 == null) inside.guestsBy19 = inside.invited;
  }

  // ---------------- egress
  function startEgress() {
    S.egressStarted = true;
    for (const g of groups) {
      if (g.state === 'gather') { g.state = 'inside'; inside.grads++; }
      if (g.state !== 'inside') continue;
      let rel;
      if (g.kind === 'grad') rel = min(5 + r() * 10);
      else if (g.kind === 'vip' || g.kind === 'vvip') rel = min(2 + r() * 8);
      else rel = cfg.stagger ? min(((g.order || 1) - 1) * 7 + r() * 8) : min(Math.max(0, normal(r, 10, 6, 0, 35)));
      g.releaseAt = T_CEREMONY_END + rel; g.state = 'seated'; seated.push(g);
    }
    seated.sort((a, b) => a.releaseAt - b.releaseAt);
  }
  function stepEgress() {
    while (seatIdx < seated.length && seated[seatIdx].releaseAt <= S.t) {
      const g = seated[seatIdx++]; if (g.state !== 'seated') continue;
      if (g.kind === 'grad') { inside.grads--; const ex = GRAD_EXIT[g.male ? 'male' : 'female']; g.pos = ex.slice();
        if (g.family && g.family.grad && g.mode !== 'drive') walk(g, [ex, g.family.exitPt || STADIUM.gates.W.pos], { type: 'meet' });
        else if (g.car) toCarOrBus(g, ex);
        else { const line = busLines.BB; walk(g, [ex, line.path[line.path.length - 1]], { type: 'busStopStadium', line: 'BB' }); g.stopRef = line.stops[0]; }
        continue; }
      inside.guests -= g.n; const k = g.k || STADIUM_GATE_OF[g.kind] || 'W'; const gp = STADIUM.gates[k].pos; g.exitPt = gp; g.pos = gp.slice();
      if (g.kind === 'family' && g.grad && g.grad.mode !== 'drive') { g.state = 'meet'; g.meetSince = S.t; meetWait.push(g); } else toCarOrBus(g, gp);
    }
    // merge graduates with their families (families wait up to 15 min at their stadium gate)
    for (let i = meetWait.length - 1; i >= 0; i--) {
      const f = meetWait[i]; if (f.kind !== 'family') continue;
      const gr = f.grad;
      if (gr.state === 'meet') { meetWait.splice(meetWait.indexOf(f), 1); const j = meetWait.indexOf(gr); if (j >= 0) meetWait.splice(j, 1); i = meetWait.length;
        f.n += 1; f.offs.push([0, 0]); gr.state = 'merged'; toCarOrBus(f, f.pos.slice()); }
      else if (S.t - f.meetSince > 900) { meetWait.splice(i, 1); f.grad = null; toCarOrBus(f, f.pos.slice()); }
    }
    for (let i = meetWait.length - 1; i >= 0; i--) { const g = meetWait[i]; if (g.kind === 'grad' && (!g.family || !g.family.grad)) { meetWait.splice(i, 1); walk(g, [g.pos.slice(), [g.pos[0] - 40, g.pos[1] + 60]], { type: 'leave' }); } }
  }
  function toCarOrBus(g, from) {
    const car = g.car; if (!car || car.phase !== 'parked') { walk(g, [from, [from[0] - 30, from[1] + 40]], { type: 'leave' }); return; }
    const L = lots[car.lot];
    if (L.bus && !L.walk) { const line = busLines[L.bus]; g.stopRef = L.stop; g.lineId = L.bus; walk(g, [from, line.path[line.path.length - 1]], { type: 'busStopStadium', line: L.bus }); }
    else walk(g, [from, NODES[L.access], L.slots[car.slot]], { type: 'car' });
  }

  // ---------------- metrics
  S.busWaitSum = 0; S.busWaitN = 0; S.entryDone = 0; S.entryDelaySum = 0; S.exitDone = 0; S.exitDelaySum = 0; S.lastExit = 0; S.clearT = null;
  S.history = []; S.gateServers = serverAt;
  function metrics() {
    const gq = {}; for (const g of Object.keys(GATES)) gq[g] = 0; const eq = {}; for (const e of Object.keys(EXITS)) eq[e] = 0;
    let onNet = 0, parked = 0;
    for (const v of vehicles) {
      if (v.phase === 'in' || v.phase === 'out' || v.phase === 'origin' || v.phase === 'srv' || v.phase === 'outSrv' || v.phase === 'lotQ') onNet++;
      if (v.phase === 'parked' || v.phase === 'lotQ') parked++;
      if ((v.phase === 'in' || v.phase === 'origin' || v.phase === 'srv') && v.gateEdge >= 0 && !v.gatePassed && v.ei <= v.gateEdge && (v.v < 0.5 || v.phase !== 'in')) gq[gateOfNode[edges[v.path[v.gateEdge]].to]]++;
      if ((v.phase === 'out' || v.phase === 'outSrv') && v.ei >= v.path.length - 3 && v.v < 0.5) eq[edges[v.path[v.path.length - 1]].to]++;
    }
    for (const g of Object.keys(GATES)) serverAt[GATES[g].node].maxQ = Math.max(serverAt[GATES[g].node].maxQ, gq[g]);
    for (const e of Object.keys(EXITS)) serverAt[e].maxQ = Math.max(serverAt[e].maxQ, eq[e]);
    let cap = 0, occ = 0; for (const L of Object.values(lots)) { cap += L.slots.length; occ += L.occ; }
    const pq = {}; for (const [k, Q] of Object.entries(pedQ)) pq[k] = Q.q.reduce((a, g) => a + g.n, 0);
    const m = { t: S.t, gq, eq, onNet, parked, occ, cap, pq, inside: inside.guests + inside.grads,
      entryDelay: S.entryDone ? S.entryDelaySum / S.entryDone / 60 : 0, exitDelay: S.exitDone ? S.exitDelaySum / S.exitDone / 60 : 0,
      guestsBy19: inside.guestsBy19 != null ? inside.guestsBy19 / stats.guestPersons : null, guestsInside: inside.invited / stats.guestPersons, busWait: S.busWaitN ? S.busWaitSum / S.busWaitN / 60 : 0,
      remaining: vehicles.filter((v) => v.phase !== 'done').length, clearT: S.clearT };
    if (S.t > T_CEREMONY_END && S.clearT == null && m.remaining === 0) S.clearT = S.lastExit;
    m.clearT = S.clearT; return m;
  }
  S.metrics = metrics;

  S.tick = function (dt = 1) {
    S.t += dt; S.step++;
    spawnDue(); moveVehicles(dt); processServers(); processLots(); stepBuses(dt);
    if (S.t >= T_CEREMONY_END && !S.egressStarted) startEgress();
    if (S.egressStarted) stepEgress();
    stepPeople(dt);
    if (S.step % 60 === 0) { const m = metrics(); S.last = m; S.history.push({ t: S.t, onNet: m.onNet, gq: Object.values(m.gq).reduce((a, b) => a + b, 0), eq: Object.values(m.eq).reduce((a, b) => a + b, 0), occ: m.occ / m.cap, inside: m.inside }); }
  };
  S.groupPos = function (g) { if (g.state === 'bus' && g.bus) { const p = pointAt(g.bus.line, g.bus.s); return p; } return g.pos; };
  S.vehiclePose = function (v, out) {
    // position + heading for rendering (null if not visible)
    if (v.phase === 'in' || v.phase === 'out') {
      const e = edges[v.path[v.ei]]; const [x, y, a] = pointAt(e, v.s); const off = 2.2 + (v.lane % e.lanes) * 2.4;
      out[0] = x - Math.sin(a) * off; out[1] = y + Math.cos(a) * off; out[2] = a; return true;
    }
    if (v.phase === 'srv' || v.phase === 'outSrv') { const e = edges[v.path[v.ei]]; const [x, y, a] = pointAt(e, e.len); const sv = v.curb && v.curb.box.indexOf(v) >= 0 ? v.curb : e.server; if (!sv) return false; const k = sv.box.indexOf(v); const off = sv.kind === 'curb' ? 7 + (k % 4) * 2.6 : 2.2 + k * 3; const back = sv.kind === 'curb' ? Math.floor(k / 4) * 5 : 0; out[0] = x - Math.cos(a) * back - Math.sin(a) * off; out[1] = y - Math.sin(a) * back + Math.cos(a) * off; out[2] = a; return true; }
    return false;
  };
  S.summary = function () {
    const m = metrics(); const maxGate = {}; for (const g of Object.keys(GATES)) maxGate[g] = serverAt[GATES[g].node].maxQ;
    return { cfg, cars: stats.cars, guests: stats.guestPersons, grads: stats.gradPersons, entryDelay: m.entryDelay, exitDelay: m.exitDelay, guestsBy19: m.guestsBy19, busWait: m.busWait, clearMin: S.clearT != null ? (S.clearT - T_CEREMONY_END) / 60 : null, maxGate, maxPed: Object.fromEntries(Object.entries(pedQ).map(([k, q]) => [k, q.maxQ])), peakOcc: Math.max(...S.history.map((h) => h.occ)) };
  };
  return S;
}

export function runHeadless(cfg, graduates, onProgress) {
  const S = createSim(cfg, graduates);
  while (S.t < T_END) { S.tick(1); if (onProgress && S.step % 3600 === 0) onProgress(S.t / T_END); if (S.clearT != null && S.t > S.clearT + 600) break; }
  return S.summary();
}
