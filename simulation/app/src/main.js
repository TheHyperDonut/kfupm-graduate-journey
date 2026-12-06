import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import './style.css';
import { STR } from './i18n.js';
import { FRAME, NODES, LOTS, GATES, EXITS, ENTRY_ROUTES, EXIT_ROUTES, BUS_LINES, STADIUM, BUILDINGS } from './network.js';
import { createSim, T0, T_END, T_CEREMONY, T_CEREMONY_END, T_GRAD_DEADLINE, T_GUEST_DEADLINE, T_PROCESSION, pointAt, centroid } from './engine.js';
import graduates from './data/mock_graduates.json';
import mapEntryUrl from './assets/map_entry.jpg';
import mapExitUrl from './assets/map_exit.jpg';
import SimWorker from './worker.js?worker&inline';

// ------------------------------------------------------------------ state
const qs = new URLSearchParams(location.search);
let lang = qs.get('lang') === 'en' ? 'en' : 'ar';
const T = (k) => STR[lang][k] ?? k;
const cfg = { grads: 3000, extraGate: false, extraLanes: false, stagger: false, moreBuses: false, qr: false };
const ui = { playing: true, speed: 120, mapMode: 'auto', layers: { routes: true, labels: true, people: true, buses: true, parked: true, buildings: true }, follow: null };
let sim = createSim(cfg, graduates);

// ------------------------------------------------------------------ coordinates
const CX = (FRAME.x0 + FRAME.x1) / 2, CY = (FRAME.y0 + FRAME.y1) / 2;
const W = FRAME.x1 - FRAME.x0, H = FRAME.y1 - FRAME.y0;
const wx = (x) => x - CX, wz = (y) => y - CY;
const v3 = (p, y = 0) => new THREE.Vector3(wx(p[0]), y, wz(p[1]));

// ------------------------------------------------------------------ renderer / scene
const host = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
host.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer({ element: document.getElementById('labels') });
labelRenderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b1220, 1400, 3200);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 2, 8000);
const controls = new MapControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.32; controls.minDistance = 60; controls.maxDistance = 2600; controls.screenSpacePanning = false;

const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.6); sun.position.set(-600, 900, 400); scene.add(sun);
const stadiumLight = new THREE.PointLight(0xfff4d6, 0, 700, 1.2); stadiumLight.position.copy(v3(STADIUM.center, 90)); scene.add(stadiumLight);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.8, 0.5, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ------------------------------------------------------------------ ground (official plans as texture)
const texLoader = new THREE.TextureLoader();
const texEntry = texLoader.load(mapEntryUrl), texExit = texLoader.load(mapExitUrl);
for (const t of [texEntry, texExit]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); }
const groundMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: texEntry }, tB: { value: texExit }, mixAB: { value: 0 }, night: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tA; uniform sampler2D tB; uniform float mixAB; uniform float night; varying vec2 vUv;
    vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
    void main(){
      vec3 c = mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, mixAB);
      float l = dot(c, vec3(0.299,0.587,0.114));
      float sat = max(max(c.r,c.g),c.b) - min(min(c.r,c.g),c.b);
      // night: invert the light paper background, keep the coloured plan features
      vec3 inv = vec3(1.0 - l) * vec3(0.30,0.38,0.52) + vec3(0.025,0.035,0.06);
      vec3 colored = c * (0.16 + 0.34*sat);
      vec3 nightC = mix(inv, colored, smoothstep(0.12, 0.38, sat));
      vec3 dayC = c * 0.92;
      gl_FragColor = vec4(toLin(mix(dayC, nightC, night)), 1.0);
    }`,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), groundMat);
ground.rotation.x = -Math.PI / 2; scene.add(ground);
const under = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ color: 0x0b1220 }));
under.rotation.x = -Math.PI / 2; under.position.y = -0.6; scene.add(under);
const frameLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([v3([FRAME.x0, FRAME.y0], 0.3), v3([FRAME.x1, FRAME.y0], 0.3), v3([FRAME.x1, FRAME.y1], 0.3), v3([FRAME.x0, FRAME.y1], 0.3)]), new THREE.LineBasicMaterial({ color: 0x334155 }));
scene.add(frameLine);

// ------------------------------------------------------------------ helpers
function shapeFrom(poly) { const s = new THREE.Shape(); poly.forEach((p, i) => (i ? s.lineTo(wx(p[0]), -wz(p[1])) : s.moveTo(wx(p[0]), -wz(p[1])))); return s; }
function flatMesh(poly, mat, y) { const g = new THREE.ShapeGeometry(shapeFrom(poly)); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = y; return m; }
function glowSprite(color, size) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
}
function label(html, cls, pos, y = 8) { const d = document.createElement('div'); d.className = 'lbl ' + (cls || ''); d.innerHTML = html; const o = new CSS2DObject(d); o.position.copy(v3(pos, y)); labelGroup.add(o); d._obj = o; return d; }
const labelGroup = new THREE.Group(); scene.add(labelGroup);

// ------------------------------------------------------------------ routes (animated flow lines)
const routeMat = (color) => new THREE.ShaderMaterial({
  uniforms: { time: { value: 0 }, color: { value: new THREE.Color(color) }, op: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float time; uniform vec3 color; uniform float op; varying vec2 vUv; void main(){ float d = fract(vUv.x*0.06 - time*0.6); float a = 0.35 + 0.65*smoothstep(0.55,1.0,d); gl_FragColor = vec4(color*1.6, a*0.8*op); }`,
});
function routeTube(nodes, color, group) {
  const pts = nodes.map((n) => v3(Array.isArray(n) ? n : NODES[n], 1.2));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
  const len = curve.getLength();
  const g = new THREE.TubeGeometry(curve, Math.max(8, Math.round(len / 6)), 1.6, 5, false);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len); // uv.x in px for dash scale
  const m = new THREE.Mesh(g, routeMat(color)); group.add(m); return m;
}
const entryRoutes = new THREE.Group(), exitRoutes = new THREE.Group(), busRoutes = new THREE.Group(), southRoutes = new THREE.Group();
scene.add(entryRoutes, exitRoutes, busRoutes, southRoutes);
const RC = { family: '#38bdf8', single: '#22c55e', vip: '#818cf8', female: '#c084fc', faculty: '#f87171' };
routeTube(ENTRY_ROUTES.family, RC.family, entryRoutes); routeTube(ENTRY_ROUTES.familyNorth, RC.family, entryRoutes); routeTube(ENTRY_ROUTES.familySW, RC.family, entryRoutes); routeTube(ENTRY_ROUTES.familyP1, RC.family, entryRoutes);
routeTube(ENTRY_ROUTES.single, RC.single, entryRoutes); routeTube(ENTRY_ROUTES.male, RC.single, entryRoutes);
routeTube(ENTRY_ROUTES.vip, RC.vip, entryRoutes); routeTube(ENTRY_ROUTES.female, RC.female, entryRoutes); routeTube(ENTRY_ROUTES.faculty, RC.faculty, entryRoutes);
routeTube(ENTRY_ROUTES.south, '#f59e0b', southRoutes); routeTube(ENTRY_ROUTES.southSingle, '#f59e0b', southRoutes);
routeTube(EXIT_ROUTES.blue, RC.family, exitRoutes); routeTube(EXIT_ROUTES.greenN, RC.single, exitRoutes); routeTube(EXIT_ROUTES.greenW, RC.single, exitRoutes);
routeTube(EXIT_ROUTES.teal, '#2dd4bf', exitRoutes); routeTube(EXIT_ROUTES.purple, RC.female, exitRoutes); routeTube(EXIT_ROUTES.p1, RC.family, exitRoutes); routeTube(EXIT_ROUTES.male, RC.single, exitRoutes); routeTube(EXIT_ROUTES.faculty, RC.faculty, exitRoutes);
for (const B of Object.values(BUS_LINES)) { const m = routeTube(B.path, B.color, busRoutes); m.material.uniforms.op.value = 0.45; m.scale.y = 1; m.position.y = 0.4; }

// ------------------------------------------------------------------ stadium (building 36)
const stadium = new THREE.Group(); scene.add(stadium);
(function buildStadium() {
  const [cx, cy] = STADIUM.center; const { rx, ry } = STADIUM;
  const ell = (a, b, hole) => { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI * 2, false); if (hole) { const h = new THREE.Path(); h.absellipse(0, 0, hole[0], hole[1], 0, Math.PI * 2, true); s.holes.push(h); } return s; };
  const mk = (shape, depth, color, emissive = 0x000000) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 }); g.rotateX(-Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.1, emissive })); };
  const base = mk(ell(rx + 6, ry + 6, [rx - 2, ry - 2]), 4, 0x8a8f98);
  const lower = mk(ell(rx, ry, [rx - 14, ry - 14]), 10, 0x9aa4b2);
  const upper = mk(ell(rx - 2, ry - 2, [rx - 8, ry - 8]), 18, 0xb7c0cc);
  const field = new THREE.Mesh(new THREE.ShapeGeometry(ell(rx - 14, ry - 14), 48), new THREE.MeshStandardMaterial({ color: 0x2f8f4e, roughness: 1, emissive: 0x0a3d1c }));
  field.geometry.rotateX(-Math.PI / 2); field.position.y = 1.2;
  // pitch & stage (stage at the west end – certificate station)
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(70, 42), new THREE.MeshStandardMaterial({ color: 0x3fae62, emissive: 0x12502a })); pitch.rotation.x = -Math.PI / 2; pitch.position.y = 1.3;
  const stage = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 34), new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0x7a5a00 })); stage.position.set(-rx + 22, 2.5, 0);
  // graduates' seating block (chairs) in front of the stage
  const chairs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x334155 }), 40 * 22); let k = 0; const m4 = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) for (let j = 0; j < 22; j++) { m4.makeTranslation(-24 + i * 1.6, 2, -17 + j * 1.6); chairs.setMatrixAt(k++, m4); }
  stadium.add(base, lower, upper, field, pitch, stage, chairs);
  stadium.userData.chairs = chairs;
  // floodlight masts
  const masts = []; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 46, 8), new THREE.MeshStandardMaterial({ color: 0x64748b })); p.position.set(a * (rx - 6), 23, b * (ry - 6));
    const g = glowSprite('rgba(255,240,200,0.55)', 26); g.position.set(a * (rx - 6), 47, b * (ry - 6)); g.visible = false; masts.push(g); stadium.add(p, g);
  }
  stadium.userData.masts = masts;
  stadium.position.set(wx(cx), 0, wz(cy));
  stadium.scale.z = 1;
})();

// stadium gates + graduate gathering points
const stadiumGateLabels = {};
for (const [k, G] of Object.entries(STADIUM.gates)) {
  const s = glowSprite('rgba(245,197,66,0.9)', 14); s.position.copy(v3(G.pos, 4)); scene.add(s);
  stadiumGateLabels[k] = label('', 'sg', G.pos, 6);
}
const gatherLabels = { m: label('', 'sg', STADIUM.gather.male, 18), f: label('', 'sg', STADIUM.gather.female, 18) };
const stationLabel = label('', 'sg', [390, 432], 32);

// buildings
const buildings = new THREE.Group(); scene.add(buildings);
const bMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, emissive: 0x000000 });
for (const b of BUILDINGS) { const g = new THREE.ExtrudeGeometry(shapeFrom(b.poly), { depth: b.h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); buildings.add(new THREE.Mesh(g, bMat)); }

// ------------------------------------------------------------------ campus gates
const gateObjs = {};
for (const [id, G] of Object.entries(GATES)) {
  const p = NODES[G.node]; const grp = new THREE.Group(); grp.position.copy(v3(p));
  const mat = new THREE.MeshStandardMaterial({ color: G.color, emissive: G.color, emissiveIntensity: 0.6 });
  const post1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), mat), post2 = post1.clone(); post1.position.set(-9, 6, 0); post2.position.set(9, 6, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(20, 2, 2), mat); beam.position.y = 12;
  const glow = glowSprite(G.color, 30); glow.position.y = 12;
  grp.add(post1, post2, beam, glow);
  // orient the arch across the incoming road
  const prevNode = Object.values(ENTRY_ROUTES).map((r) => r[r.indexOf(G.node) - 1]).find((x) => x);
  if (prevNode) { const q = NODES[prevNode]; grp.rotation.y = -Math.atan2(p[1] - q[1], p[0] - q[0]) + Math.PI / 2; }
  scene.add(grp);
  gateObjs[id] = { grp, el: label('', 'gate', p, 22), G };
  gateObjs[id].el.style.setProperty('--c', G.color);
}

// ------------------------------------------------------------------ parking lots
const lotObjs = {};
const lotFillMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, depthWrite: false });
let totalSlots = 0; for (const L of Object.values(sim.lots)) totalSlots += L.slots.length;
const parkedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.05 }), totalSlots);
parkedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(parkedMesh);
const CAT_COLORS = { family: 0x38bdf8, single: 0x22c55e, male: 0xfacc15, female: 0xe879f9, vip: 0xa5b4fc, vvip: 0xc7d2fe, faculty: 0xfb923c, overflow: 0x94a3b8 };
{
  let base = 0; const col = new THREE.Color();
  for (const [id, L] of Object.entries(sim.lots)) {
    const fill = flatMesh(L.poly, lotFillMat(0x22c55e), 0.5); scene.add(fill);
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(L.poly.map((p) => v3(p, 0.7))), new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.6 }));
    scene.add(outline);
    const c = centroid(L.poly);
    lotObjs[id] = { fill, outline, base, el: label('', 'lotl', c, 4) };
    col.setHex(CAT_COLORS[LOTS[id].cat] || 0xffffff);
    for (let i = 0; i < L.slots.length; i++) parkedMesh.setColorAt(base + i, col);
    base += L.slots.length;
  }
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0); const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const SC = new THREE.Vector3(); const POS = new THREE.Vector3(); const YAX = new THREE.Vector3(0, 1, 0);
function refreshParked(force) {
  for (const [id, L] of Object.entries(sim.lots)) {
    if (!L.dirty && !force) continue; L.dirty = false; const o = lotObjs[id];
    const sz = Math.max(1.4, Math.min(5.2, L.size * 0.78)); Q.setFromAxisAngle(YAX, -L.angle); SC.set(sz, 1.5, sz * 0.5);
    for (let i = 0; i < L.slots.length; i++) {
      if (L.used[i]) { POS.set(wx(L.slots[i][0]), 1.2, wz(L.slots[i][1])); M.compose(POS, Q, SC); parkedMesh.setMatrixAt(o.base + i, M); } else parkedMesh.setMatrixAt(o.base + i, ZERO);
    }
    const f = L.occ / L.slots.length; o.fill.material.color.setHSL(0.33 * (1 - f), 0.85, 0.5); o.fill.material.opacity = 0.06 + 0.16 * f;
  }
  parkedMesh.instanceMatrix.needsUpdate = true; if (parkedMesh.instanceColor) parkedMesh.instanceColor.needsUpdate = true;
}

// ------------------------------------------------------------------ moving vehicles, buses, people
const MAXV = 9000;
const carGeo = new THREE.BoxGeometry(6, 2.4, 2.8); carGeo.translate(0, 1.6, 0);
const carMesh = new THREE.InstancedMesh(carGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXV);
carMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); carMesh.frustumCulled = false; scene.add(carMesh);
carMesh.setColorAt(0, new THREE.Color());
const busGeo = new THREE.BoxGeometry(13, 4.2, 4); busGeo.translate(0, 2.6, 0);
const busMesh = new THREE.InstancedMesh(busGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 80);
busMesh.frustumCulled = false; busMesh.setColorAt(0, new THREE.Color()); scene.add(busMesh);
const MAXP = 16000;
const pGeo = new THREE.BufferGeometry(); const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const people = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 3.2, vertexColors: true, map: dotTex, transparent: true, depthWrite: false, sizeAttenuation: true }));
people.frustumCulled = false; scene.add(people);
const PCOL = { family: new THREE.Color('#7dd3fc'), single: new THREE.Color('#86efac'), grad: new THREE.Color('#fde047'), vip: new THREE.Color('#c7d2fe'), vvip: new THREE.Color('#e0e7ff'), faculty: new THREE.Color('#fdba74') };
const VCOL = Object.fromEntries(Object.entries(CAT_COLORS).map(([k, v]) => [k, new THREE.Color(v)]));
const followMarker = glowSprite('rgba(255,90,90,1)', 26); followMarker.visible = false; scene.add(followMarker);

const out = [0, 0, 0];
let agentScale = 1;
function updateDynamic() {
  agentScale = THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) / 650, 1, 2.6);
  people.material.size = 3.2 * Math.sqrt(agentScale) * 1.2;
  // cars
  let n = 0;
  for (const v of sim.vehicles) {
    if (n >= MAXV) break;
    if (!sim.vehiclePose(v, out)) continue;
    POS.set(wx(out[0]), 0, wz(out[1])); Q.setFromAxisAngle(YAX, -out[2]); SC.set(agentScale * 0.8, agentScale, agentScale); M.compose(POS, Q, SC);
    carMesh.setMatrixAt(n, M); carMesh.setColorAt(n, VCOL[v.cat] || VCOL.family); n++;
  }
  // vehicles still waiting outside the campus (origin backlog): drawn as a queue tail behind the first road segment
  for (const [eid, q] of sim.spawnQ) {
    if (!q.length) continue; const e = sim.edges[eid]; const a = e.pts[0], b2 = e.pts[1]; const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1; const ux = (b2[0] - a[0]) / L, uy = (b2[1] - a[1]) / L; const ang = Math.atan2(uy, ux);
    for (let i = 0; i < q.length && n < MAXV; i++) { const lane = i % e.lanes, d = (Math.floor(i / e.lanes) + 1) * 5.2; const off = 2.2 + lane * 2.4; POS.set(wx(a[0] - ux * d - uy * off), 0, wz(a[1] - uy * d + ux * off)); Q.setFromAxisAngle(YAX, -ang); SC.set(agentScale * 0.8, agentScale, agentScale); M.compose(POS, Q, SC); carMesh.setMatrixAt(n, M); carMesh.setColorAt(n, VCOL[q[i].cat] || VCOL.family); n++; }
  }
  carMesh.count = n; carMesh.instanceMatrix.needsUpdate = true; carMesh.instanceColor.needsUpdate = true;
  // buses
  let b = 0;
  if (ui.layers.buses) for (const bus of sim.buses) {
    const p = pointAt(bus.line, bus.s); const a = p[2] + (bus.dir < 0 ? Math.PI : 0); const off = 3.5 * (bus.dir > 0 ? 1 : -1);
    POS.set(wx(p[0] - Math.sin(p[2]) * off), 0, wz(p[1] + Math.cos(p[2]) * off)); Q.setFromAxisAngle(YAX, -a); M.compose(POS, Q, SC.set(agentScale * 0.8, agentScale, agentScale));
    busMesh.setMatrixAt(b, M); busMesh.setColorAt(b, new THREE.Color(bus.line.color)); b++;
  }
  busMesh.count = b; busMesh.instanceMatrix.needsUpdate = true; if (busMesh.instanceColor) busMesh.instanceColor.needsUpdate = true;
  // pedestrians
  let k = 0;
  if (ui.layers.people) {
    const qIndex = new Map(); const center = STADIUM.center;
    for (const [gk, Qd] of Object.entries(sim.pedQ)) Qd.q.forEach((g, i) => qIndex.set(g, [gk, i]));
    for (const g of sim.groups) {
      const st = g.state; if (st === 'pending' || st === 'inside' || st === 'seated' || st === 'done' || st === 'merged') continue;
      let px, py;
      if (st === 'queue' && qIndex.has(g)) { const [gk, i] = qIndex.get(g); const gp = STADIUM.gates[gk].pos; const dx = gp[0] - center[0], dy = gp[1] - center[1], dl = Math.hypot(dx, dy); const rr = 5 + Math.sqrt(i) * 3.2, ang = (i * 2.399) % 6.283; px = gp[0] + (dx / dl) * rr + Math.cos(ang) * rr * 0.45; py = gp[1] + (dy / dl) * rr + Math.sin(ang) * rr * 0.45; }
      else if (st === 'bus') continue; // riders are inside the bus
      else { px = g.pos[0]; py = g.pos[1]; }
      const c = PCOL[g.kind] || PCOL.family;
      for (let i = 0; i < g.n && k < MAXP; i++) { const o = g.offs[i] || [0, 0]; pPos[k * 3] = wx(px + o[0]); pPos[k * 3 + 1] = 1.6; pPos[k * 3 + 2] = wz(py + o[1]); pCol[k * 3] = c.r; pCol[k * 3 + 1] = c.g; pCol[k * 3 + 2] = c.b; k++; }
    }
  }
  pGeo.setDrawRange(0, k); pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  refreshParked(false);
}

// ------------------------------------------------------------------ camera presets
const CAMS = {
  overview: { pos: [wx(1003) + 0, 1150, wz(958) + 980], target: [wx(1003) - 120, 0, wz(958) + 40] },
  stadium: { pos: [wx(1003) + 230, 330, wz(958) + 380], target: [wx(1003), 0, wz(958)] },
  g1: { pos: [wx(1100) + 230, 330, wz(840) + 330], target: [wx(1060), 0, wz(870)] },
  g2: { pos: [wx(155) + 420, 420, wz(345) + 520], target: [wx(175), 0, wz(345) + 120] },
  top: { pos: [0.1, 2300, 1], target: [0, 0, 0] },
};
let camAnim = null;
function setCam(name, instant) { const c = CAMS[name]; const to = { pos: new THREE.Vector3(...c.pos), target: new THREE.Vector3(...c.target) }; if (instant) { camera.position.copy(to.pos); controls.target.copy(to.target); return; } camAnim = { from: { pos: camera.position.clone(), target: controls.target.clone() }, to, t: 0 }; }
setCam('overview', true);

// ------------------------------------------------------------------ UI
const $ = (id) => document.getElementById(id);
const fmtClock = (t) => { const s = t + T0; const h = Math.floor(s / 3600) % 24, m = Math.floor((s % 3600) / 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
const fmt12 = (t) => { const s = t + T0; let h = Math.floor(s / 3600) % 24; const m = Math.floor((s % 3600) / 60); const pm = h >= 12; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${lang === 'ar' ? (pm ? 'م' : 'ص') : pm ? 'PM' : 'AM'}`; };
const SPEEDS = [10, 60, 120, 300, 900];
const TOGGLES = ['extraGate', 'extraLanes', 'stagger', 'moreBuses', 'qr'];
const LAYERS = [['routes', 'lRoutes'], ['labels', 'lLabels'], ['people', 'lPeople'], ['buses', 'lBuses'], ['parked', 'lParked'], ['buildings', 'lBuildings']];

function buildUI() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = lang === 'ar' ? 'محاكاة ليلة التخرج · KFUPM' : 'Graduation Night Simulation · KFUPM';
  document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = T(el.dataset.i18n)));
  $('btnLang').textContent = lang === 'ar' ? 'English' : 'العربية';
  $('speeds').innerHTML = SPEEDS.map((s) => `<button data-s="${s}" class="${s === ui.speed ? 'on' : ''}">×${s}</button>`).join('');
  $('speeds').querySelectorAll('button').forEach((b) => (b.onclick = () => { ui.speed = +b.dataset.s; buildUI(); }));
  $('toggles').innerHTML = TOGGLES.map((k) => `<div class="toggle ${cfg[k] ? 'on' : ''}" data-k="${k}"><div class="sw"></div><div><div class="t">${T('sc_' + k)}</div><div class="d">${T('sc_' + k + '_d')}</div></div></div>`).join('');
  $('toggles').querySelectorAll('.toggle').forEach((el) => (el.onclick = () => { cfg[el.dataset.k] = !cfg[el.dataset.k]; buildUI(); restart(true); }));
  $('mapMode').innerHTML = ['auto', 'entry', 'exit'].map((m) => `<button data-m="${m}" class="${ui.mapMode === m ? 'on' : ''}">${T('map' + m[0].toUpperCase() + m.slice(1))}</button>`).join('');
  $('mapMode').querySelectorAll('button').forEach((b) => (b.onclick = () => { ui.mapMode = b.dataset.m; buildUI(); }));
  $('layerToggles').innerHTML = LAYERS.map(([k, s]) => `<button class="chip ${ui.layers[k] ? 'on' : ''}" data-l="${k}">${T(s)}</button>`).join('');
  $('layerToggles').querySelectorAll('button').forEach((b) => (b.onclick = () => { ui.layers[b.dataset.l] = !ui.layers[b.dataset.l]; buildUI(); }));
  $('cams').innerHTML = [['overview', 'camOverview'], ['stadium', 'camStadium'], ['g1', 'camG1'], ['g2', 'camG2'], ['top', 'camTop']].map(([k, s]) => `<button data-c="${k}">${T(s)}</button>`).join('');
  $('cams').querySelectorAll('button').forEach((b) => (b.onclick = () => { ui.follow = null; setCam(b.dataset.c); }));
  const ticks = [[0, '15:00'], [3600, '16:00'], [T_GRAD_DEADLINE, '17:00'], [T_GUEST_DEADLINE, '19:00'], [T_CEREMONY, '20:00 🎓', 'alt'], [T_CEREMONY_END, '22:00'], [T_END, '00:30']];
  $('ticks').innerHTML = ticks.map(([t, s, c]) => `<span class="${c || ''}" style="left:${(t / T_END) * 100}%">${s}</span>`).join('');
  $('legend').innerHTML = [['family', '#38bdf8'], ['single', '#22c55e'], ['male', '#facc15'], ['female', '#e879f9'], ['vip', '#a5b4fc'], ['bus', '#d6a36b'], ['people', '#fde047']].map(([k, c]) => `<span><i style="background:${c}"></i>${T('leg_' + k)}</span>`).join('');
  $('chartLegend').innerHTML = [['ch_onNet', '#38bdf8'], ['ch_q', '#f59e0b'], ['ch_inside', '#fde047'], ['ch_occ', '#22c55e']].map(([k, c]) => `<span><i style="background:${c}"></i>${T(k)}</span>`).join('');
  $('btnPlay').textContent = ui.playing ? '❚❚' : '▶';
  $('btnFollow').classList.toggle('on', !!ui.follow);
  for (const [id, o] of Object.entries(gateObjs)) o.name = o.G.name[lang];
  for (const [k, el] of Object.entries(stadiumGateLabels)) el.textContent = STADIUM.gates[k].name[lang];
  gatherLabels.m.textContent = T('gatherM'); gatherLabels.f.textContent = T('gatherF'); stationLabel.textContent = T('st303');
  for (const [id, o] of Object.entries(lotObjs)) o.name = LOTS[id].label + (LOTS[id].assumed ? ' *' : '');
  updatePanels(true);
}
$('btnLang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; buildUI(); };
$('btnPlay').onclick = () => { ui.playing = !ui.playing; buildUI(); };
$('grads').oninput = (e) => { $('gradsVal').textContent = e.target.value; };
$('grads').onchange = (e) => { cfg.grads = +e.target.value; restart(true); };
$('btnFollow').onclick = () => {
  if (ui.follow) { ui.follow = null; buildUI(); return; }
  const cands = sim.groups.filter((g) => g.kind === 'family' && g.car && g.car.phase !== 'done' && g.state !== 'done' && g.grad);
  const pref = cands.filter((g) => g.state === 'pending' && g.car.t > sim.t + 300 && g.car.t < sim.t + 2400);
  const pool = pref.length ? pref : cands; if (!pool.length) return;
  ui.follow = pool[Math.floor(Math.random() * pool.length)]; buildUI();
};

// time slider: seek (re-simulates deterministically from 15:00 when going back)
let seekTarget = null;
const timeEl = $('time');
timeEl.oninput = () => { seekTarget = +timeEl.value; };
function restart(keepTime) { const t = sim.t; sim = createSim(cfg, graduates); refreshParked(true); if (keepTime && t > 0) seekTarget = t; history.length = 0; }
function doSeek() {
  if (seekTarget == null) return false;
  if (seekTarget < sim.t - 1) { sim = createSim(cfg, graduates); }
  const target = seekTarget; const t0 = performance.now();
  while (sim.t < target && performance.now() - t0 < 350) for (let i = 0; i < 200 && sim.t < target; i++) sim.tick(1);
  if (sim.t >= target) { seekTarget = null; $('busy').classList.add('hidden'); refreshParked(true); return false; }
  $('busy').classList.remove('hidden'); $('busyText').textContent = `${T('busy')} ${fmtClock(sim.t)}`; return true;
}

// ------------------------------------------------------------------ panels
const history = [];
let lastPanel = 0;
const kpi = (key, v, hl) => `<div class="kpi ${hl ? 'hl' : ''}"><div class="v">${v}</div><div class="l">${T(key)}</div></div>`;
function phaseOf(t, m) {
  if (m && m.clearT != null) return T('ph_done');
  if (t < 1800) return T('ph_pre'); if (t < 3600) return T('ph_grads'); if (t < T_PROCESSION) return T('ph_guests'); if (t < T_CEREMONY) return T('ph_doors'); if (t < T_CEREMONY_END) return T('ph_cer'); return T('ph_egress');
}
function updatePanels(force) {
  const now = performance.now(); if (!force && now - lastPanel < 250) return; lastPanel = now;
  const m = sim.metrics(); const mn = T('min');
  $('clock').textContent = fmt12(sim.t); $('phase').textContent = phaseOf(sim.t, m);
  if (seekTarget == null) timeEl.value = sim.t;
  const gqTot = Object.values(m.gq).reduce((a, b) => a + b, 0);
  $('kpis').innerHTML =
    kpi('k_onNet', m.onNet.toLocaleString('en')) + kpi('k_gq', gqTot.toLocaleString('en'), gqTot > 50) +
    kpi('k_occ', `${Math.round((m.occ / m.cap) * 100)}%`) + kpi('k_inside', m.inside.toLocaleString('en')) +
    kpi('k_entry', `${m.entryDelay.toFixed(1)} ${mn}`) + kpi('k_exit', sim.t > T_CEREMONY_END ? `${m.exitDelay.toFixed(1)} ${mn}` : '—') +
    kpi('k_by19', m.guestsBy19 != null ? `${Math.round(m.guestsBy19 * 100)}%` : `${Math.round(m.guestsInside * 100)}%`, true) +
    kpi('k_clear', m.clearT != null ? `${Math.round((m.clearT - T_CEREMONY_END) / 60)} ${mn}` : sim.t > T_CEREMONY_END ? `${m.remaining.toLocaleString('en')} 🚗` : '—', true) +
    kpi('k_bus', `${m.busWait.toFixed(1)} ${mn}`) + kpi('k_rem', m.remaining.toLocaleString('en'));
  // gate bars
  const bar = (name, n, max, color) => `<div class="bar"><span>${name}</span><div class="track"><div class="fill" style="width:${Math.min(100, (n / max) * 100)}%;background:${color}"></div></div><span class="n">${n}</span></div>`;
  let html = '';
  for (const [id, G] of Object.entries(GATES)) { if (G.scenario && !cfg[G.scenario]) continue; html += bar(G.name[lang], m.gq[id], 200, G.color); }
  html += `<div class="sub">${T('exits')}</div>`;
  for (const [id, E] of Object.entries(EXITS)) html += bar(E.name[lang], m.eq[id], 120, '#f87171');
  html += `<div class="sub">${T('pedGates')}</div>`;
  for (const [k, G] of Object.entries(STADIUM.gates)) html += bar(G.name[lang], m.pq[k], 300, '#fde047');
  $('gateBars').innerHTML = html;
  // lots
  $('lotBars').innerHTML = Object.entries(sim.lots).map(([id, L]) => { const f = L.occ / L.slots.length; const c = `hsl(${120 * (1 - f)},80%,45%)`; return `<div class="lot" title="${id}"><div class="f" style="height:${f * 100}%;background:${c}"></div><span>${LOTS[id].label.replace(' · مدارس', '')}<br>${Math.round(f * 100)}%</span></div>`; }).join('');
  // 3D labels
  for (const [id, o] of Object.entries(gateObjs)) { const on = !o.G.scenario || cfg[o.G.scenario]; o.grp.visible = on; o.el._obj.visible = on; o.el.innerHTML = `<b>${o.name}</b>${m.gq[id] ? `<div class="q">🚗 ${m.gq[id]}</div>` : ''}`; }
  for (const [id, o] of Object.entries(lotObjs)) { const L = sim.lots[id]; o.el.textContent = `${o.name} · ${Math.round((L.occ / L.slots.length) * 100)}%`; }
  drawChart();
  // follow card
  const fc = $('followCard');
  if (ui.follow) { const g = ui.follow; fc.classList.remove('hidden'); fc.innerHTML = `${T('familyOf')} <b>${g.grad ? g.grad.name : ''}</b> · ${g.grad ? g.grad.college : ''}<br>${g.n} ${T('persons')} · ${statusOf(g)}`; }
  else fc.classList.add('hidden');
}
function statusOf(g) {
  const v = g.car; const st = g.state;
  if (st === 'pending') { if (!v || v.phase === 'pending') return T('st_pending'); if (v.phase === 'origin' || (v.gateEdge >= 0 && !v.gatePassed && v.phase !== 'parked')) return T('st_gate'); return T('st_road'); }
  if (st === 'done' || st === 'merged') { if (v && (v.phase === 'out' || v.phase === 'outSrv' || v.phase === 'lotQ')) return T('st_leaving'); if (v && v.phase === 'parked') return T('st_lot'); return T('st_done'); }
  return T('st_' + st) || st;
}
function drawChart() {
  const c = $('chart'); const x = c.getContext('2d'); const w = c.width, h = c.height; x.clearRect(0, 0, w, h);
  const X = (t) => 30 + (t / T_END) * (w - 40);
  x.fillStyle = 'rgba(245,197,66,0.08)'; x.fillRect(X(T_CEREMONY), 0, X(T_CEREMONY_END) - X(T_CEREMONY), h);
  x.strokeStyle = 'rgba(148,163,184,0.15)'; x.lineWidth = 1; x.font = '10px sans-serif'; x.fillStyle = '#64748b';
  for (let hh = 0; hh <= 9; hh++) { const t = hh * 3600; x.beginPath(); x.moveTo(X(t), 0); x.lineTo(X(t), h - 14); x.stroke(); x.fillText(String((15 + hh) % 24), X(t) - 5, h - 3); }
  const hs = sim.history; if (hs.length < 2) return;
  const maxV = Math.max(500, ...hs.map((p) => Math.max(p.onNet, p.gq + p.eq, p.inside / 10)));
  x.fillStyle = '#64748b'; x.fillText(String(Math.round(maxV)), 2, 10);
  const line = (f, color, scale = 1) => { x.strokeStyle = color; x.lineWidth = 2; x.beginPath(); hs.forEach((p, i) => { const y = h - 16 - (f(p) / scale) * (h - 26); i ? x.lineTo(X(p.t), y) : x.moveTo(X(p.t), y); }); x.stroke(); };
  line((p) => p.onNet, '#38bdf8', maxV); line((p) => p.gq + p.eq, '#f59e0b', maxV); line((p) => p.inside / 10, '#fde047', maxV); line((p) => p.occ, '#22c55e', 1);
  x.strokeStyle = '#f87171'; x.beginPath(); x.moveTo(X(sim.t), 0); x.lineTo(X(sim.t), h - 14); x.stroke();
}

// ------------------------------------------------------------------ compare scenarios (worker)
$('btnCompare').onclick = () => {
  const base = { grads: cfg.grads };
  const configs = [{ key: 'base', cfg: { ...base } }, ...TOGGLES.map((k) => ({ key: 'sc_' + k, cfg: { ...base, [k]: true } })), { key: 'allOn', cfg: { ...base, extraGate: true, extraLanes: true, stagger: true, moreBuses: true, qr: true } }];
  $('compareModal').classList.remove('hidden'); $('compareBody').innerHTML = `<div class="busy" style="position:static;background:none;padding:30px"><div class="spinner"></div><span id="cmpProg">${T('running')}…</span></div>`;
  const w = new SimWorker(); const rows = [];
  w.onmessage = (e) => {
    const d = e.data;
    if (d.type === 'progress') { const el = $('cmpProg'); if (el) el.textContent = `${T('running')} ${d.i + 1}/${d.n} · ${Math.round(d.p * 100)}%`; }
    if (d.type === 'result') rows.push(d);
    if (d.type === 'done') { w.terminate(); renderCompare(rows); }
  };
  w.postMessage({ configs });
};
$('closeCompare').onclick = () => $('compareModal').classList.add('hidden');
function renderCompare(rows) {
  const mn = T('min');
  const cols = [['t_entry', (r) => r.entryDelay, (v) => `${v.toFixed(1)} ${mn}`, 'low'], ['t_g1', (r) => r.maxGate.G1, (v) => v, 'low'], ['t_g2', (r) => r.maxGate.G2, (v) => v, 'low'], ['t_by19', (r) => r.guestsBy19 ?? 0, (v) => `${Math.round(v * 100)}%`, 'high'], ['t_bus', (r) => r.busWait, (v) => `${v.toFixed(1)} ${mn}`, 'low'], ['t_exit', (r) => r.exitDelay, (v) => `${v.toFixed(1)} ${mn}`, 'low'], ['t_clear', (r) => r.clearMin ?? 999, (v) => `${Math.round(v)} ${mn}`, 'low']];
  const best = cols.map(([, f, , dir]) => { const vals = rows.map((r) => f(r.res)); return [dir === 'low' ? Math.min(...vals) : Math.max(...vals), dir === 'low' ? Math.max(...vals) : Math.min(...vals)]; });
  let h = `<table class="cmp"><tr><th>${T('t_scenario')}</th>${cols.map((c) => `<th>${T(c[0])}</th>`).join('')}</tr>`;
  for (const r of rows) h += `<tr><td>${T(r.key)}</td>${cols.map(([, f, fm], i) => { const v = f(r.res); const cls = v === best[i][0] ? 'best' : v === best[i][1] ? 'worst' : ''; return `<td class="${cls}">${fm(v)}</td>`; }).join('')}</tr>`;
  h += `</table><div class="note">${T('cmpNote')} · ${rows[0].res.cars.toLocaleString('en')} ${lang === 'ar' ? 'مركبة' : 'vehicles'} · ${rows[0].res.guests.toLocaleString('en')} ${lang === 'ar' ? 'ضيفًا' : 'guests'} · ${rows[0].res.grads.toLocaleString('en')} ${lang === 'ar' ? 'خريجًا' : 'graduates'}</div>`;
  $('compareBody').innerHTML = h;
}

// ------------------------------------------------------------------ environment (day → dusk → night)
const SKY_DAY = new THREE.Color(0x9ec5e8), SKY_NIGHT = new THREE.Color(0x060a14), skyC = new THREE.Color();
function environment(t) {
  const n = THREE.MathUtils.smoothstep(t, 2.75 * 3600, 3.6 * 3600); // 17:45 → 18:36 (sunset ≈ 18:05 in Dhahran mid-April)
  groundMat.uniforms.night.value = n;
  skyC.copy(SKY_DAY).lerp(SKY_NIGHT, n); renderer.setClearColor(skyC); scene.fog.color.copy(skyC); under.material.color.copy(skyC).multiplyScalar(0.9);
  hemi.intensity = 1.2 - 0.85 * n; sun.intensity = 1.6 * (1 - n);
  stadiumLight.intensity = n * 2.2; stadium.userData.masts.forEach((m) => (m.visible = n > 0.3));
  bloom.strength = 0.25 + 0.75 * n;
  const mixTarget = ui.mapMode === 'entry' ? 0 : ui.mapMode === 'exit' ? 1 : THREE.MathUtils.smoothstep(t, T_CEREMONY_END - 1800, T_CEREMONY_END);
  groundMat.uniforms.mixAB.value += (mixTarget - groundMat.uniforms.mixAB.value) * 0.1;
  const exitPhase = ui.mapMode === 'exit' || (ui.mapMode === 'auto' && t > T_CEREMONY_END - 900);
  entryRoutes.visible = ui.layers.routes && !exitPhase; exitRoutes.visible = ui.layers.routes && exitPhase; busRoutes.visible = ui.layers.routes && ui.layers.buses; southRoutes.visible = ui.layers.routes && !exitPhase && cfg.extraGate;
  labelGroup.visible = ui.layers.labels; parkedMesh.visible = ui.layers.parked; buildings.visible = ui.layers.buildings; people.visible = ui.layers.people; busMesh.visible = ui.layers.buses;
  stadium.userData.chairs.material.emissive.setHex(t > T_PROCESSION ? 0xfde047 : 0x334155);
}

// ------------------------------------------------------------------ loop
let lastT = performance.now();
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(); const realDt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  const seeking = doSeek();
  if (!seeking && ui.playing && sim.t < T_END) {
    let steps = Math.min(1500, Math.round(ui.speed * realDt)); if (steps < 1 && Math.random() < ui.speed * realDt) steps = 1;
    for (let i = 0; i < steps && sim.t < T_END; i++) sim.tick(1);
  }
  const et = clock.getElapsedTime();
  for (const grp of [entryRoutes, exitRoutes, busRoutes, southRoutes]) for (const m of grp.children) m.material.uniforms.time.value = et;
  environment(sim.t);
  updateDynamic();
  updatePanels(false);
  if (camAnim) { camAnim.t = Math.min(1, camAnim.t + realDt / 1.4); const e = 1 - Math.pow(1 - camAnim.t, 3); camera.position.lerpVectors(camAnim.from.pos, camAnim.to.pos, e); controls.target.lerpVectors(camAnim.from.target, camAnim.to.target, e); if (camAnim.t >= 1) camAnim = null; }
  if (ui.follow) {
    const g = ui.follow; let p = null;
    if (g.car && sim.vehiclePose(g.car, out)) p = [out[0], out[1]]; else if (g.state !== 'pending' && g.state !== 'inside' && g.state !== 'seated') p = sim.groupPos(g); else if (g.car && g.car.phase === 'parked') { const L = sim.lots[g.car.lot]; p = L.slots[g.car.slot]; } else if (g.state === 'inside' || g.state === 'seated') p = STADIUM.center;
    if (p) { const tgt = v3(p); const d = tgt.clone().sub(controls.target); controls.target.add(d.multiplyScalar(0.08)); camera.position.add(d); followMarker.visible = true; followMarker.position.copy(v3(p, 9)); }
  } else followMarker.visible = false;
  controls.update();
  composer.render();
  labelRenderer.render(scene, camera);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight); });
addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { ui.playing = !ui.playing; buildUI(); e.preventDefault(); } });

// start time from URL (e.g. ?t=18:00) – handy for demos and screenshots
if (qs.get('t')) { const [hh, mm] = qs.get('t').split(':').map(Number); seekTarget = Math.max(0, (hh * 3600 + (mm || 0) * 60) - T0); }
if (qs.get('speed')) ui.speed = +qs.get('speed');
if (qs.get('paused')) ui.playing = false;
if (qs.get('cam')) setCam(qs.get('cam'), true);
for (const k of TOGGLES) if (qs.get(k)) cfg[k] = true;
if (TOGGLES.some((k) => cfg[k])) sim = createSim(cfg, graduates);
buildUI();
refreshParked(true);
frame();
if (qs.get('compare')) setTimeout(() => $('btnCompare').click(), 500);
window.__sim = () => sim;
