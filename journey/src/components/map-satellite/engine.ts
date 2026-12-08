import maplibregl, { type GeoJSONSource, type Map as MLMap, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./map-satellite.css";
import { along, type LngLat, lineLength, STADIUM_CENTER } from "./geo";
import type { Label, Shot } from "./shots";

/**
 * Imagery. Only sources that need no key, no account and no payment.
 *
 * - eox (default): Sentinel-2 cloudless by EOX, CC BY-NC-SA 4.0 for the 2018+ mosaics: free for
 *   non-commercial use with attribution. 10 m pixels, so it is soft up close.
 * - esri (opt-in with ?sat=esri, for comparing): much sharper, but Esri's terms summary says
 *   non-Esri apps need an ArcGIS subscription, so it is not the default. See the PR.
 */
const IMAGERY = {
  eox: {
    tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg"],
    maxzoom: 16,
    attribution:
      '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless 2024</a> by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2024), CC BY-NC-SA 4.0',
  },
  esri: {
    tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
    maxzoom: 19,
    attribution: "Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community",
  },
} as const;

function imagery() {
  try {
    const q = new URLSearchParams(window.location.search).get("sat");
    if (q === "esri" || q === "eox") sessionStorage.setItem("sat", q);
    const s = sessionStorage.getItem("sat");
    return s === "esri" ? IMAGERY.esri : IMAGERY.eox;
  } catch {
    return IMAGERY.eox;
  }
}

const EMPTY = { type: "FeatureCollection", features: [] } as GeoJSON.FeatureCollection;

function style(): StyleSpecification {
  const img = imagery();
  return {
    version: 8,
    sources: {
      sat: { type: "raster", tiles: [...img.tiles], tileSize: 256, maxzoom: img.maxzoom, attribution: img.attribution },
      // OpenFreeMap: OSM vector tiles, free, no key, no limits
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      areas: { type: "geojson", data: EMPTY },
      route: { type: "geojson", data: EMPTY, lineMetrics: true },
      walk: { type: "geojson", data: EMPTY },
      mover: { type: "geojson", data: EMPTY },
    },
    sky: {
      "sky-color": "#bcd3dc",
      "horizon-color": "#efe9dc",
      "fog-color": "#efe9dc",
      "sky-horizon-blend": 0.6,
      "horizon-fog-blend": 0.6,
      "fog-ground-blend": 0.85,
      "atmosphere-blend": 0.6,
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#d9cfbd" } },
      {
        id: "sat",
        type: "raster",
        source: "sat",
        paint: { "raster-saturation": -0.05, "raster-contrast": 0.08, "raster-fade-duration": 200, "raster-resampling": "linear" },
      },
      // soft road hint so the routes read against the 10 m imagery
      {
        id: "roads",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary", "secondary", "tertiary", "minor", "service"]]],
        paint: {
          "line-color": "#f4f1ea",
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0.15, 16, 0.35],
          "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 13, 0.5, 17, ["match", ["get", "class"], ["service", "minor"], 3, 7]],
        },
      },
      { id: "areas-fill", type: "fill", source: "areas", paint: { "fill-color": ["get", "color"], "fill-opacity": ["case", ["get", "mine"], 0.55, 0.38] } },
      { id: "areas-line", type: "line", source: "areas", paint: { "line-color": ["case", ["get", "mine"], "#ffffff", ["get", "color"]], "line-width": ["case", ["get", "mine"], 2.5, 1] } },
      {
        id: "buildings",
        type: "fill-extrusion",
        source: "omt",
        "source-layer": "building",
        minzoom: 13,
        paint: {
          "fill-extrusion-color": "#ece6d9",
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": 0.92,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      {
        id: "areas-building",
        type: "fill-extrusion",
        source: "areas",
        filter: ["get", "building"],
        paint: { "fill-extrusion-color": ["get", "color"], "fill-extrusion-height": 12, "fill-extrusion-opacity": 0.95, "fill-extrusion-vertical-gradient": true },
      },
      {
        id: "areas-mine",
        type: "fill-extrusion",
        source: "areas",
        filter: ["get", "raise"],
        paint: { "fill-extrusion-color": ["get", "color"], "fill-extrusion-height": 3, "fill-extrusion-opacity": 0.85 },
      },
      { id: "walk", type: "line", source: "walk", layout: { "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": 3, "line-dasharray": [1, 1.6] } },
      { id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#003E51", "line-width": 8.5 } },
      { id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 4.5 } },
      {
        id: "mover",
        type: "circle",
        source: "mover",
        paint: { "circle-radius": ["get", "r"], "circle-color": ["get", "color"], "circle-stroke-color": "#ffffff", "circle-stroke-width": 2, "circle-pitch-alignment": "map" },
      },
    ],
  };
}

/* ------------------------------------------------------------------------------------------ */

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

interface Shared {
  map: MLMap;
  el: HTMLDivElement;
  markers: maplibregl.Marker[];
  shot?: Shot;
  accent: string;
  reduced: boolean;
  /** true while our own camera move or orbit runs, so we can tell it from the user's. */
  auto: boolean;
  onUserMove?: () => void;
  raf: number;
  orbitFrom: number;
  orbitStart: number;
  orbiting: boolean;
  killTimer?: ReturnType<typeof setTimeout>;
  ready: boolean;
  pending?: () => void;
}

let shared: Shared | null = null;

/**
 * One map for every station. It is built once, moved into whichever station is showing, and flies
 * from the last shot to the next, so walking through the stations feels like one drone flight.
 */
export function attach(container: HTMLDivElement, onUserMove: () => void): MLMap {
  if (shared) {
    clearTimeout(shared.killTimer);
    container.appendChild(shared.el);
    shared.onUserMove = onUserMove;
    shared.map.resize();
    return shared.map;
  }
  const el = document.createElement("div");
  el.className = "sat-map";
  // inline: maplibre's own .maplibregl-map rule would override position classes
  el.style.cssText = "position:absolute;inset:0";
  container.appendChild(el);
  const map = new maplibregl.Map({
    container: el,
    style: style(),
    center: STADIUM_CENTER,
    zoom: 14.2,
    pitch: 0,
    bearing: 0,
    maxPitch: 75,
    minZoom: 13,
    maxZoom: 19,
    maxBounds: [
      [50.115, 26.28],
      [50.19, 26.335],
    ],
    attributionControl: { compact: true },
    scrollZoom: false,
    fadeDuration: 0,
    canvasContextAttributes: { antialias: true },
  });
  map.touchZoomRotate.enable();
  map.keyboard.disable();
  const s: Shared = { map, el, markers: [], accent: "#008540", reduced: false, auto: false, onUserMove, raf: 0, orbitFrom: 0, orbitStart: 0, orbiting: false, ready: false };
  shared = s;
  // the station card animates in and the phone rotates: keep the canvas matched to its box
  new ResizeObserver(() => map.resize()).observe(el);
  if (process.env.NODE_ENV !== "production") Object.assign(window, { __sat: s, __satFly: fly });

  // any gesture from a real person stops the drone and shows "back to view"
  const user = (e: { originalEvent?: unknown }) => {
    if (!e.originalEvent) return;
    s.orbiting = false;
    s.onUserMove?.();
  };
  map.on("dragstart", user);
  map.on("rotatestart", user);
  map.on("pitchstart", user);
  map.on("zoomstart", user);

  // keep the full credits behind the (i) button; a short credit line stays visible (SatelliteMap)
  map.once("load", () => {
    el.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
    s.ready = true;
    const fn = s.pending;
    s.pending = undefined;
    fn?.();
  });
  loop(s);
  return map;
}

/** Keeps the map alive for a minute after the station closes, then frees the GPU. */
export const imageryCredit = () => (imagery() === IMAGERY.esri ? "Esri World Imagery" : "Sentinel-2 cloudless, EOX");

export function detach() {
  const s = shared;
  if (!s) return;
  s.el.remove();
  s.onUserMove = undefined;
  s.killTimer = setTimeout(() => {
    cancelAnimationFrame(s.raf);
    s.markers.forEach((m) => m.remove());
    s.map.remove();
    if (shared === s) shared = null;
  }, 60_000);
}

function fc(features: GeoJSON.Feature[]): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features };
}

function labelEl(l: Label): HTMLElement {
  const el = document.createElement("div");
  el.className = `sat-label ${l.kind === "me" ? "sat-label-me" : ""}`;
  el.textContent = l.text;
  return el;
}

function whenReady(s: Shared, fn: () => void) {
  if (s.ready) fn();
  else s.pending = fn; // only the latest shot matters
}

export function show(shot: Shot, accent: string, reduced: boolean) {
  const s = shared;
  if (!s) return;
  s.shot = shot;
  s.accent = accent;
  s.reduced = reduced;
  const { map } = s;
  whenReady(s, () => {
    if (s.shot !== shot) return;
    (map.getSource("areas") as GeoJSONSource).setData(
      fc(
        shot.areas.map((a) => ({
          type: "Feature",
          properties: { color: a.color, mine: !!a.mine, raise: !!a.raise, building: !!a.building },
          geometry: { type: "Polygon", coordinates: [[...a.ring, a.ring[0]]] },
        })),
      ),
    );
    (map.getSource("route") as GeoJSONSource).setData(
      fc(shot.route.length > 1 ? [{ type: "Feature", properties: { color: accent }, geometry: { type: "LineString", coordinates: shot.route } }] : []),
    );
    (map.getSource("walk") as GeoJSONSource).setData(
      fc(shot.walk.length > 1 ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: shot.walk } }] : []),
    );
    if (!shot.mover) (map.getSource("mover") as GeoJSONSource).setData(EMPTY);
    hideUnder(map, shot);

    s.markers.forEach((m) => m.remove());
    s.markers = shot.labels.map((l) => new maplibregl.Marker({ element: labelEl(l), anchor: l.kind === "me" ? "bottom" : "top" }).setLngLat(l.at).addTo(map));
    fly(false);
  });
}

/**
 * Centre and zoom that fit the shot's focus points in the drone's own frame (turned to the
 * heading, depth squashed by the pitch). cameraForBounds fits an axis-aligned box, which on a
 * turned camera zooms out a whole level too far.
 */
function frame(shot: Shot, w: number, h: number): { center: LngLat; zoom: number } {
  const pts = shot.focus.length ? shot.focus : [STADIUM_CENTER];
  const lat0 = pts[0][1];
  const mx = 111_320 * Math.cos((lat0 * Math.PI) / 180);
  const my = 110_900;
  const b = (shot.heading * Math.PI) / 180;
  // right = across the view, fwd = along the heading
  const fx = Math.sin(b), fy = Math.cos(b);
  let r0 = Infinity, r1 = -Infinity, f0 = Infinity, f1 = -Infinity;
  for (const p of pts) {
    const e = (p[0] - pts[0][0]) * mx;
    const n = (p[1] - pts[0][1]) * my;
    const r = e * fy - n * fx;
    const f = e * fx + n * fy;
    r0 = Math.min(r0, r); r1 = Math.max(r1, r);
    f0 = Math.min(f0, f); f1 = Math.max(f1, f);
  }
  const rc = (r0 + r1) / 2, fc0 = (f0 + f1) / 2;
  const e = rc * fy + fc0 * fx;
  const n = -rc * fx + fc0 * fy;
  const center: LngLat = [pts[0][0] + e / mx, pts[0][1] + n / my];
  const squash = Math.cos((shot.pitch * Math.PI) / 180) + 0.15;
  const padX = Math.max(28, w * 0.1);
  const padY = Math.max(60, h * 0.18);
  const mpp = Math.max((r1 - r0 + 40) / Math.max(120, w - 2 * padX), ((f1 - f0 + 40) * squash) / Math.max(120, h - 2 * padY));
  // maplibre zoom counts 512 px tiles
  const zoom = Math.log2((78_271.52 * Math.cos((lat0 * Math.PI) / 180)) / mpp);
  return { center, zoom: Math.max(14, Math.min(17.3, zoom)) };
}

/**
 * Where the shot draws a building in the college colour, leave the OSM block out there, so two
 * sets of walls never share a plane (that flickers while the camera moves).
 */
function hideUnder(map: MLMap, shot: Shot) {
  const rings = shot.areas.filter((a) => a.building).map((a) => {
    const c = a.ring.reduce((s, p) => [s[0] + p[0] / a.ring.length, s[1] + p[1] / a.ring.length], [0, 0]);
    const big = a.ring.map((p) => [c[0] + (p[0] - c[0]) * 1.35, c[1] + (p[1] - c[1]) * 1.35]);
    return [[...big, big[0]]];
  });
  map.setFilter(
    "buildings",
    rings.length ? ["!", ["within", { type: "MultiPolygon", coordinates: rings }]] : null,
  );
}

/** Fly to the current shot. `back` = the user asked for it ("رجّعني"). */
export function fly(back: boolean) {
  const s = shared;
  if (!s?.shot) return;
  const { map, shot } = s;
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const target = { ...frame(shot, w, h), bearing: shot.heading, pitch: shot.pitch };
  s.orbiting = false;
  s.auto = true;
  if (s.reduced) {
    map.jumpTo(target);
    s.auto = false;
    return;
  }
  map.flyTo({ ...target, duration: back ? 2200 : 5200, curve: 1.25, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), essential: true });
  map.once("moveend", (e: { originalEvent?: unknown }) => {
    s.auto = false;
    if (e.originalEvent || s.shot !== shot) return;
    s.orbitFrom = map.getBearing();
    s.orbitStart = performance.now();
    s.orbiting = true;
  });
}

/** Drone sway after arrival, and the car / bus / walker moving along the route. */
function loop(s: Shared) {
  let last = 0;
  const tick = (t: number) => {
    s.raf = requestAnimationFrame(tick);
    if (!s.el.isConnected || t - last < 33) return;
    last = t;
    const { map, shot } = s;
    if (!shot || !s.ready) return;
    if (s.orbiting && !s.reduced) {
      const k = (t - s.orbitStart) / 1000;
      // ease in over 3 s, then a slow 14 degree sway every 50 s
      const amp = 14 * ease(Math.min(1, k / 3));
      map.setBearing(s.orbitFrom + amp * Math.sin((k / 50) * Math.PI * 2));
    }
    const mv = shot.mover;
    if (mv) {
      const len = lineLength(mv.path);
      const speed = mv.kind === "car" || mv.kind === "bus" ? 28 : mv.kind === "march" ? 9 : 6; // m/s, sped up
      const d = s.reduced ? len : ((t / 1000) * speed) % (len + speed * 2);
      const feats: GeoJSON.Feature[] = [];
      const add = (p: LngLat, r: number) => feats.push({ type: "Feature", properties: { r, color: s.accent }, geometry: { type: "Point", coordinates: p } });
      if (mv.kind === "march") {
        // a short column of graduates in college colour
        for (let i = 0; i < 6; i++) add(along(mv.path, Math.max(0, Math.min(len, d - i * 4))), 5);
      } else add(along(mv.path, Math.min(len, d)), mv.kind === "walk" ? 6 : 8);
      (map.getSource("mover") as GeoJSONSource | undefined)?.setData(fc(feats));
    }
  };
  s.raf = requestAnimationFrame(tick);
}
