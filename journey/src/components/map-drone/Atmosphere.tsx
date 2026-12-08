"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { CampusPalette } from "./palette";

/**
 * What makes the campus read as drone footage rather than a model:
 * a low warm sun with long soft shadows that follow the camera, a sky that fades
 * into dusty haze at the horizon, distance haze that scales with altitude, and a
 * light colour grade (less saturation, warmer, a touch of contrast) on every lit
 * surface. Highlights (gold lot, college routes, labels) are unlit and stay vivid.
 */

/**
 * Late-afternoon sun low in the west-south-west, about 24 degrees up (three.js: x east, z south).
 * Every shot looks from the east, so the long shadows fall toward the camera and stay visible.
 */
const SUN_DIR = new THREE.Vector3(-0.86, 0.42, 0.3).normalize();

const GRADE = /* glsl */ `
  #include <tonemapping_fragment>
  {
    float lum = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 g = mix(vec3(lum), gl_FragColor.rgb, uDroneSat);
    // gentle contrast as a power curve around linear mid-grey: never clips the darks to black
    g = 0.18 * pow(max(g, vec3(0.0)) / 0.18, vec3(1.06));
    g *= uDroneTint;
    gl_FragColor.rgb = clamp(g, 0.0, 1.0);
  }
`;

interface Grade {
  sat: { value: number };
  tint: { value: THREE.Color };
}

/** Patches a lit material once: adds the colour grade after tone mapping. */
function gradeMaterial(m: THREE.Material, grade: Grade) {
  const ud = m.userData as { droneGraded?: boolean };
  if (ud.droneGraded) return;
  if (!(m instanceof THREE.MeshStandardMaterial) && !(m instanceof THREE.MeshLambertMaterial)) return;
  ud.droneGraded = true;
  // the default key is the source of onBeforeCompile, so read it before wrapping it
  const baseKey = m.customProgramCacheKey();
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prev?.call(m, shader, renderer);
    shader.uniforms.uDroneSat = grade.sat;
    shader.uniforms.uDroneTint = grade.tint;
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float uDroneSat;\nuniform vec3 uDroneTint;\nvoid main() {")
      .replace("#include <tonemapping_fragment>", GRADE);
  };
  m.customProgramCacheKey = () => `${baseKey}|drone-grade`;
  m.needsUpdate = true;
}

const box = new THREE.Box3();
const size = new THREE.Vector3();

/** Tall things cast shadows; flat paint (roads, lots, lawns, markings) only receives them. */
function castsShadow(mesh: THREE.Mesh): boolean {
  const g = mesh.geometry;
  if (!g) return false;
  if (!g.boundingBox) g.computeBoundingBox();
  if (!g.boundingBox) return false;
  box.copy(g.boundingBox);
  box.getSize(size);
  const inst = mesh as THREE.InstancedMesh;
  // thousands of small instances (stadium seats): invisible in the shadow map from drone height,
  // but a full second draw. Layers that want them anyway set userData.droneCast.
  if (inst.isInstancedMesh && inst.count > 2000 && !(mesh.userData as { droneCast?: boolean }).droneCast) return false;
  // instanced meshes are scaled per instance, so judge the base geometry with a lower bar
  const minH = inst.isInstancedMesh ? 0.35 : 0.6;
  // flat shapes drawn in the xy plane and rotated down are thin in z instead of y
  const flatXY = size.z < 0.05 && Math.abs(mesh.rotation.x + Math.PI / 2) < 0.01;
  return !flatXY && size.y >= minH;
}

/** `shadowSize` 0 turns the sun's shadows off (the last step of the quality ladder). */
export default function Atmosphere({ p, night, shadowSize }: { p: CampusPalette; night: boolean; shadowSize: number }) {
  const { scene, camera, gl } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3 } | null;

  const grade = useMemo<Grade>(() => ({ sat: { value: 0.82 }, tint: { value: new THREE.Color(1.035, 1.0, 0.95) } }), []);
  useEffect(() => {
    grade.sat.value = night ? 0.9 : 0.82;
    grade.tint.value.setRGB(night ? 1 : 1.035, 1, night ? 1.02 : 0.95);
  }, [night, grade]);

  useEffect(() => {
    gl.toneMappingExposure = night ? 1 : 1.06;
  }, [gl, night]);

  /* ---- sun with a shadow box that rides along with the camera target ---- */
  const sun = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    const size = Math.max(512, shadowSize);
    l.shadow.mapSize.set(size, size);
    l.shadow.map?.dispose();
    l.shadow.map = null as unknown as THREE.WebGLRenderTarget;
    l.shadow.bias = -0.0012;
    l.shadow.normalBias = 1.2;
    l.shadow.radius = 3;
    scene.add(l.target);
    return () => {
      scene.remove(l.target);
    };
  }, [scene, shadowSize]);

  /* ---- sky dome: zenith blue fading into horizon haze ---- */
  const sky = useMemo(() => {
    const g = new THREE.SphereGeometry(3000, 32, 16);
    const zenith = new THREE.Color(night ? "#07141a" : "#9fb8c6");
    const horizon = new THREE.Color(p.sky);
    const below = new THREE.Color(p.sky);
    const pos = g.getAttribute("position");
    const cols = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i) / 3000; // -1..1
      if (h <= 0) c.copy(below);
      else c.copy(horizon).lerp(zenith, Math.pow(Math.min(1, h / 0.55), 0.7));
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
    return { g, m };
  }, [p.sky, night]);
  useEffect(
    () => () => {
      sky.g.dispose();
      sky.m.dispose();
    },
    [sky],
  );
  const dome = useRef<THREE.Mesh>(null);

  const fog = useMemo(() => new THREE.Fog(p.sky, 600, 3000), [p.sky]);
  useEffect(() => {
    const prev = scene.fog;
    scene.fog = fog;
    return () => {
      scene.fog = prev;
    };
  }, [scene, fog]);

  /* ---- grade + shadow flags for everything in the scene; new actors appear per shot, so re-scan now and then ---- */
  const scan = useRef(0);
  useFrame((_, dt) => {
    scan.current -= dt;
    if (scan.current <= 0) {
      scan.current = 0.5;
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || mesh === dome.current) return;
        const ud = mesh.userData as { droneShadow?: boolean };
        if (!ud.droneShadow) {
          ud.droneShadow = true;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const lit = mats.some((m) => m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial);
          if (lit) {
            mesh.receiveShadow = true;
            mesh.castShadow = !(mesh.userData as { droneNoCast?: boolean }).droneNoCast && castsShadow(mesh);
          }
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) if (m) gradeMaterial(m, grade);
      });
    }

    const target = controls?.target;
    const l = sun.current;
    if (!target || !l) return;
    const dist = camera.position.distanceTo(target);
    // shadow box sized to what is on screen, snapped to texels so edges do not shimmer while gliding
    const half = THREE.MathUtils.clamp(dist * 0.75, 60, 650);
    const cam = l.shadow.camera as THREE.OrthographicCamera;
    if (Math.abs(cam.right - half) > half * 0.08) {
      cam.left = -half;
      cam.right = half;
      cam.top = half;
      cam.bottom = -half;
      cam.near = 1;
      cam.far = half * 4 + 600;
      cam.updateProjectionMatrix();
    }
    const texel = (cam.right * 2) / l.shadow.mapSize.x;
    const tx = Math.round(target.x / texel) * texel;
    const tz = Math.round(target.z / texel) * texel;
    l.target.position.set(tx, 0, tz);
    const reach = half * 2 + 300;
    l.position.set(tx + SUN_DIR.x * reach, SUN_DIR.y * reach, tz + SUN_DIR.z * reach);
    l.target.updateMatrixWorld();

    // haze: clear near the subject, thickening toward the horizon; scales with altitude
    fog.near = dist * 1.05;
    fog.far = dist * 4.5 + 750;
    dome.current?.position.copy(camera.position);
  });

  return (
    <>
      <mesh ref={dome} geometry={sky.g} material={sky.m} renderOrder={-1} frustumCulled={false} />
      <hemisphereLight args={p.hemi} />
      <directionalLight ref={sun} castShadow={shadowSize > 0} intensity={p.sun} color={night ? "#c9d6dc" : "#ffd9ab"} />
      {/* soft cool fill from the opposite side so shaded faces keep a little detail */}
      <directionalLight position={[300, 160, -200]} intensity={night ? 0.1 : 0.35} color="#c7d6e0" />
    </>
  );
}
