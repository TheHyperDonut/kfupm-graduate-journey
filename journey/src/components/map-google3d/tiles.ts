/**
 * One Google Photorealistic 3D Tiles session per page, shared by every map station.
 *
 * Each station mounts its own canvas, but they all reuse this TilesRenderer, so the
 * browser asks Google for the root tileset (the billed "session" request) once per
 * page load instead of once per station. Loaded tiles stay cached between stations.
 *
 * Only GoogleScene imports this file, so three's tile code never reaches the first page load.
 */
import { GoogleCloudAuthPlugin } from "3d-tiles-renderer/core/plugins";
import { TilesRenderer } from "3d-tiles-renderer/three";
import { GLTFExtensionsPlugin, ReorientationPlugin, TileCompressionPlugin, TilesFadePlugin } from "3d-tiles-renderer/three/plugins";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { PIVOT } from "./warp";

const D2R = Math.PI / 180;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

let shared: { key: string; tiles: TilesRenderer; failed: boolean; listeners: Set<() => void> } | null = null;

export function googleTiles(key: string) {
  if (shared && shared.key === key) return shared;
  shared?.tiles.dispose();

  const tiles = new TilesRenderer();
  // the key goes to Google only; it is restricted to this site's domain in the Cloud console
  tiles.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: key, autoRefreshToken: true, useRecommendedSettings: true }));
  const draco = new DRACOLoader().setDecoderPath(`${BASE}/draco/`);
  tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }));
  tiles.registerPlugin(new TileCompressionPlugin());
  tiles.registerPlugin(new TilesFadePlugin());
  // local frame at the pitch centre: +y up, +z north, +x west
  tiles.registerPlugin(new ReorientationPlugin({ lat: PIVOT.lat * D2R, lon: PIVOT.lon * D2R, height: 0, recenter: true }));

  // fewer, coarser tiles on small screens: lighter on phones and on the free quota
  const small = typeof window !== "undefined" && Math.min(window.innerWidth, window.innerHeight) < 700;
  tiles.errorTarget = small ? 24 : 16;
  tiles.lruCache.minSize = 300;
  tiles.lruCache.maxSize = small ? 900 : 1600;

  const s = { key, tiles, failed: false, listeners: new Set<() => void>() };
  tiles.addEventListener("load-error", (e: { tile: unknown; error: Error }) => {
    // a failed root request means a bad key, a referrer block or the daily quota: give up quietly
    if (!e.tile) {
      s.failed = true;
      s.listeners.forEach((l) => l());
    }
  });
  shared = s;
  return s;
}
