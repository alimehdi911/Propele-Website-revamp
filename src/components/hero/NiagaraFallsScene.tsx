"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { dayProgress, sampleSky } from "@/lib/day";
import { createSeededRandom, fbm2D, smoothstep } from "@/lib/sceneMath";
import type { ProceduralTextureSet } from "./proceduralTextures";

/* ----------------------------- Shaders ----------------------------- */

const waterfallVertex = `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying float vDrop;
  uniform float uTime;

  void main() {
    vUv = uv;
    vDrop = 1.0 - uv.y;
    vec3 p = position;
    // Slight pulsing volume along the falling curtain
    float ripple = sin(uv.x * 26.0 + uTime * 2.4) * 0.008
                 + cos(uv.y * 16.0 - uTime * 4.8) * 0.009;
    float bulge = smoothstep(0.0, 0.85, vDrop) * 0.028;
    p += normal * (ripple * smoothstep(0.0, 0.25, vDrop) + bulge * 0.35);
    vNormalDir = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const waterfallFragment = `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying float vDrop;
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uSunColor;
  uniform float uAurora;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    // Multi-layered falling aerated water streaks
    float flow1 = noise(vec2(vUv.x * 26.0, vUv.y * 4.5 + uTime * 1.45));
    float flow2 = noise(vec2(vUv.x * 52.0 + 3.1, vUv.y * 9.0 + uTime * 2.65));
    float ribbon = smoothstep(0.28, 0.82, flow1 * 0.65 + flow2 * 0.45);

    // Extra crest aeration & plunge foam
    float crestFoam = smoothstep(0.18, 0.0, vDrop) * 0.85;
    float baseFoam = smoothstep(0.68, 1.0, vDrop) * 0.92;
    float foam = clamp(ribbon * 0.82 + crestFoam + baseFoam, 0.0, 1.0);

    vec3 bodyCol = mix(uDeep, uShallow, smoothstep(0.05, 0.72, vDrop) * 0.65 + flow1 * 0.3);
    vec3 foamCol = mix(vec3(0.95, 0.98, 1.0), uSunColor, 0.16);
    vec3 col = mix(bodyCol, foamCol, foam * 0.82);

    // Subtle specular sheen along vertical curve
    float rim = pow(1.0 - max(0.0, abs(vNormalDir.z)), 2.2);
    col += uSunColor * rim * 0.18;

    // Luminous turquoise/violet Niagara Falls night illumination feel
    float nightGlow = sin(vUv.x * 10.0 + uTime * 0.4) * 0.5 + 0.5;
    vec3 illum = mix(vec3(0.22, 0.9, 0.82), vec3(0.55, 0.48, 0.98), nightGlow);
    col += illum * uAurora * (0.28 + foam * 0.28);

    // Taper alpha slightly near outer side edges
    float edgeFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    float alpha = (0.82 + foam * 0.16) * mix(0.65, 1.0, edgeFade);

    gl_FragColor = vec4(col, alpha);
  }
`;

const riverVertex = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform float uSpeed;

  void main() {
    vUv = uv;
    vec3 p = position;
    float wave = sin(p.x * 14.0 + uTime * 1.8 * uSpeed) * 0.0045
               + cos(p.y * 12.0 - uTime * 1.4 * uSpeed) * 0.004;
    p.z += wave;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const riverFragment = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSpeed;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uSkyHorizon;
  uniform float uAurora;
  uniform float uBoil;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float n1 = noise(vec2(uv.x * 9.0, uv.y * 7.0 - uTime * 0.65 * uSpeed));
    float n2 = noise(vec2(uv.x * 18.0 + 2.4, uv.y * 14.0 - uTime * 1.1 * uSpeed));
    float shimmer = smoothstep(0.42, 0.85, n1 * 0.6 + n2 * 0.4);

    // Distance from fall center for plunge boil foam rings
    float dCenter = length((uv - vec2(0.5, 0.38)) * vec2(1.15, 1.0));
    float rings = sin(dCenter * 28.0 - uTime * 2.8) * 0.5 + 0.5;
    float boil = smoothstep(0.58, 0.08, dCenter) * (0.48 + rings * 0.32) * uBoil;

    // Gentle rapids foam near upper lip
    float crest = smoothstep(0.18, 0.0, uv.y) * (1.0 - uBoil) * 0.42;

    vec3 col = mix(uDeep, uShallow, shimmer * 0.55 + boil * 0.35);
    col = mix(col, uSkyHorizon, 0.24 * (1.0 - uAurora * 0.4));
    col = mix(col, vec3(0.95, 0.99, 1.0), clamp(boil * 0.72 + crest + shimmer * 0.14, 0.0, 0.92));

    // Aurora reflection ripples across river water
    float refl = smoothstep(0.45, 0.9, n2) * uAurora * 0.32;
    col += vec3(0.28, 0.9, 0.78) * refl;

    gl_FragColor = vec4(col, 0.94);
  }
`;

const rainbowFragment = `
  varying vec2 vUv;
  uniform float uOpacity;

  void main() {
    vec2 p = vUv - vec2(0.5, 0.0);
    float d = length(p);
    float arch = smoothstep(0.32, 0.38, d) * smoothstep(0.49, 0.43, d);
    float t = clamp((d - 0.32) / 0.17, 0.0, 1.0);
    vec3 spec = 0.5 + 0.5 * cos(6.28318 * (t * 0.78 + vec3(0.0, 0.33, 0.67)));
    float fadeEnds = smoothstep(0.02, 0.25, vUv.y);
    gl_FragColor = vec4(spec, arch * fadeEnds * uOpacity);
  }
`;

/* ----------------------------- Procedural Geometry Builders ----------------------------- */

/** Builds the curved sculpted Niagara Horseshoe cliff amphitheater + cutaway base pedestal. */
function buildGorgeTerrain() {
  const w = 1.62;
  const d = 1.56;
  const segX = 56;
  const segZ = 56;
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Horseshoe gorge mask: river enters from back (-z), drops into curved basin toward front (+z)
    const nx = x / 0.58;
    const nz = (z - 0.18) / 0.64;
    const basinDist = Math.hypot(nx * 0.92, nz);
    const isForwardGorge = z > -0.18 && Math.abs(x) < 0.36 + (z + 0.18) * 0.34;
    const dropFactor = smoothstep(0.86, 0.6, basinDist);

    const fbm = fbm2D((x + 3.2) * 3.1, (z + 1.8) * 3.1, 4);
    const cliffLedge = Math.round(fbm * 5) / 5;

    // Upper river channel approaching the crest from the back
    const upperChannel = z < -0.1 ? smoothstep(0.46, 0.18, Math.abs(x + Math.sin(z * 2.4) * 0.08)) : 0;

    // Base plateau elevation
    let y = 0.42 + (fbm - 0.5) * 0.14;

    // Carve upper riverbed slightly below banks
    y -= upperChannel * 0.08;

    // Carve dramatic horseshoe amphitheater plunge basin
    const gorgeCut = Math.max(dropFactor, isForwardGorge ? smoothstep(0.48, 0.16, Math.abs(x) - (z + 0.1) * 0.28) * smoothstep(-0.24, 0.02, z) : 0);
    y = THREE.MathUtils.lerp(y, -0.12 + fbm * 0.04, gorgeCut);

    // Step limestone walls slightly for authentic Niagara strata feel
    if (gorgeCut > 0.12 && gorgeCut < 0.88) {
      y += (cliffLedge - fbm) * 0.12;
    }

    // Round corners gently into a sculpted oval miniature island silhouette
    const radial = Math.hypot(x / (w * 0.49), z / (d * 0.49));
    if (radial > 0.88) {
      const edgeT = smoothstep(0.88, 1.04, radial);
      y = THREE.MathUtils.lerp(y, -0.18, edgeT);
    }

    pos.setY(i, y);

    // Vertex color blending: boreal moss plateau -> stratified limestone -> wet dark splash rock
    if (y > 0.34) {
      const lush = smoothstep(0.34, 0.5, y);
      tmpColor.setHex(0x526b46).lerp(new THREE.Color(0x6e8c58), lush * 0.7 + fbm * 0.3);
      if (upperChannel > 0.4) tmpColor.lerp(new THREE.Color(0x4b5c58), upperChannel * 0.65);
    } else if (y > 0.04) {
      const strata = Math.sin(y * 36) * 0.5 + 0.5;
      tmpColor.setHex(0x6a6762).lerp(new THREE.Color(0x8e8374), strata * 0.65);
    } else {
      tmpColor.setHex(0x3a4245).lerp(new THREE.Color(0x4f5a5c), fbm);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Builds a curved parabolic waterfall ribbon matching the Horseshoe Falls crest. */
function buildHorseshoeWaterfall(
  startAngle: number,
  endAngle: number,
  rx: number,
  rz: number,
  topY: number,
  bottomY: number,
  segments = 64,
  rows = 16,
) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= rows; iy += 1) {
    const v = iy / rows; // 0 = bottom, 1 = top crest
    const drop = 1 - v;
    const y = THREE.MathUtils.lerp(topY, bottomY, Math.pow(drop, 1.35));
    const spread = 1 - Math.pow(drop, 1.15) * 0.14;

    for (let ix = 0; ix <= segments; ix += 1) {
      const u = ix / segments;
      const a = startAngle + (endAngle - startAngle) * u;
      const organic = Math.sin(a * 7.0) * 0.02 + Math.cos(a * 11.0) * 0.012;
      const x = Math.cos(a) * (rx + organic) * spread;
      const z = Math.sin(a) * (rz + organic * 0.7) * spread + 0.08;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segments + 1;
  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < segments; ix += 1) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a curved rock skirt base beneath the miniature island so it looks museum-crafted. */
function buildPedestalBase() {
  const geo = new THREE.CylinderGeometry(0.79, 0.72, 0.24, 48, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const n = fbm2D(x * 3.5 + 1.2, z * 3.5 + 4.1, 3);
    pos.setX(i, x * (0.94 + n * 0.08));
    pos.setZ(i, z * (0.92 + n * 0.07));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Builds a composite multi-tier Canadian conifer geometry (trunk + 3 layered boughs). */
function buildPineTreeParts() {
  const trunk = new THREE.CylinderGeometry(0.012, 0.018, 0.08, 6);
  trunk.translate(0, 0.04, 0);

  const tier1 = new THREE.ConeGeometry(0.072, 0.12, 7);
  tier1.translate(0, 0.11, 0);
  const tier2 = new THREE.ConeGeometry(0.056, 0.11, 7);
  tier2.translate(0, 0.175, 0);
  const tier3 = new THREE.ConeGeometry(0.036, 0.095, 7);
  tier3.translate(0, 0.235, 0);

  const posArr: number[] = [];
  const normArr: number[] = [];
  for (const part of [tier1, tier2, tier3]) {
    const nonIdx = part.toNonIndexed();
    nonIdx.computeVertexNormals();
    posArr.push(...(nonIdx.attributes.position.array as Float32Array));
    normArr.push(...(nonIdx.attributes.normal.array as Float32Array));
    nonIdx.dispose();
    part.dispose();
  }
  const foliage = new THREE.BufferGeometry();
  foliage.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
  foliage.setAttribute("normal", new THREE.Float32BufferAttribute(normArr, 3));
  return { trunk, foliage };
}

/* ----------------------------- Preallocated Color Helpers ----------------------------- */
const _shallow = new THREE.Color();
const _deep = new THREE.Color();
const _sun = new THREE.Color();
const _skyH = new THREE.Color();
const _mistCol = new THREE.Color();

/* ----------------------------- Component ----------------------------- */

export function NiagaraFallsScene({
  mobile,
  textures,
}: {
  mobile: boolean;
  textures: ProceduralTextureSet;
}) {
  const mainWaterMat = useRef<THREE.ShaderMaterial>(null);
  const sideWaterMat = useRef<THREE.ShaderMaterial>(null);
  const upperRiverMat = useRef<THREE.ShaderMaterial>(null);
  const lowerPoolMat = useRef<THREE.ShaderMaterial>(null);
  const rainbowMat = useRef<THREE.ShaderMaterial>(null);
  const mistPoints = useRef<THREE.Points>(null);
  const mistMat = useRef<THREE.PointsMaterial>(null);
  const lanternLightA = useRef<THREE.PointLight>(null);
  const lanternLightB = useRef<THREE.PointLight>(null);
  const treeFoliageRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const boulderRef = useRef<THREE.InstancedMesh>(null);

  const mistCount = mobile ? 48 : 110;

  const {
    terrainGeo,
    pedestalGeo,
    mainFallGeo,
    sideFallGeo,
    pineParts,
    boulderGeo,
    mistGeo,
    mistBaseOffsets,
    treeTransforms,
    boulderTransforms,
  } = useMemo(() => {
    const rand = createSeededRandom(2026);
    const terrain = buildGorgeTerrain();
    const pedestal = buildPedestalBase();

    // Main sweeping Horseshoe Falls curtain (back amphitheater facing forward)
    const mainFall = buildHorseshoeWaterfall(
      Math.PI * 1.12,
      Math.PI * 1.88,
      0.5,
      0.34,
      0.36,
      -0.06,
      mobile ? 40 : 64,
      mobile ? 10 : 16,
    );

    // Secondary Bridal Veil cascade curving on the right cliff flank
    const sideFall = buildHorseshoeWaterfall(
      Math.PI * 1.94,
      Math.PI * 2.16,
      0.5,
      0.34,
      0.36,
      -0.06,
      16,
      10,
    );

    const pines = buildPineTreeParts();
    const rockGeo = new THREE.IcosahedronGeometry(0.085, 1);
    const rPos = rockGeo.attributes.position;
    for (let i = 0; i < rPos.count; i += 1) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      const n = 0.78 + fbm2D(vx * 18 + 2, vz * 18 + vy * 12, 2) * 0.42;
      rPos.setXYZ(i, vx * n, vy * n * 0.74, vz * n);
    }
    rockGeo.computeVertexNormals();

    // Deterministic Canadian conifer placements on both gorge rims
    const trees: { x: number; y: number; z: number; s: number; rot: number; tint: number }[] = [];
    const candidateClusters: [number, number, number, number][] = [
      // Left Canadian rim & upper plateau
      [-0.58, -0.34, 0.22, 8],
      [-0.64, 0.08, 0.18, 6],
      [-0.48, 0.42, 0.16, 4],
      // Right rim & Goat Island outcrop
      [0.56, -0.28, 0.22, 8],
      [0.62, 0.14, 0.16, 5],
      [0.44, 0.36, 0.14, 4],
      // Rear ridge flanking upper Niagara river
      [-0.26, -0.58, 0.16, 5],
      [0.28, -0.58, 0.16, 5],
    ];
    for (const [cx, cz, spread, count] of candidateClusters) {
      for (let i = 0; i < count; i += 1) {
        const angle = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * spread;
        const tx = cx + Math.cos(angle) * r;
        const tz = cz + Math.sin(angle) * r;
        if (Math.hypot(tx, tz) > 0.74) continue;
        // Keep river channel & plunge center clear
        if (tz < -0.1 && Math.abs(tx) < 0.26) continue;
        if (tz > -0.15 && tz < 0.42 && Math.abs(tx) < 0.4) continue;
        const fbm = fbm2D((tx + 3.2) * 3.1, (tz + 1.8) * 3.1, 4);
        const ty = 0.37 + (fbm - 0.5) * 0.12;
        trees.push({
          x: tx,
          y: ty,
          z: tz,
          s: 0.68 + rand() * 0.52,
          rot: rand() * Math.PI * 2,
          tint: rand(),
        });
      }
    }

    // Deterministic shoreline & talus boulders near the base of the falls
    const boulders: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; wet: number }[] = [];
    for (let i = 0; i < 24; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = rand();
      const bx = side * (0.28 + t * 0.34);
      const bz = -0.1 + t * 0.54 + (rand() - 0.5) * 0.18;
      const dist = Math.hypot(bx, bz);
      if (dist > 0.7) continue;
      boulders.push({
        x: bx,
        y: -0.05 + rand() * 0.08,
        z: bz,
        sx: 0.6 + rand() * 0.9,
        sy: 0.45 + rand() * 0.65,
        sz: 0.6 + rand() * 0.85,
        rot: rand() * Math.PI * 2,
        wet: rand(),
      });
    }

    // Soft rising mist cloud positions & speeds
    const mPositions = new Float32Array(mistCount * 3);
    const mOffsets = new Float32Array(mistCount * 4);
    for (let i = 0; i < mistCount; i += 1) {
      const ang = Math.PI * (1.05 + rand() * 1.1);
      const rad = 0.18 + rand() * 0.32;
      const mx = Math.cos(ang) * rad;
      const mz = Math.sin(ang) * rad * 0.65 + 0.14;
      const my = -0.02 + rand() * 0.36;
      mPositions[i * 3] = mx;
      mPositions[i * 3 + 1] = my;
      mPositions[i * 3 + 2] = mz;
      mOffsets[i * 4] = mx;
      mOffsets[i * 4 + 1] = my;
      mOffsets[i * 4 + 2] = mz;
      mOffsets[i * 4 + 3] = 0.35 + rand() * 0.85; // drift phase/speed
    }
    const mistGeometry = new THREE.BufferGeometry();
    mistGeometry.setAttribute("position", new THREE.BufferAttribute(mPositions, 3));

    return {
      terrainGeo: terrain,
      pedestalGeo: pedestal,
      mainFallGeo: mainFall,
      sideFallGeo: sideFall,
      pineParts: pines,
      boulderGeo: rockGeo,
      mistGeo: mistGeometry,
      mistBaseOffsets: mOffsets,
      treeTransforms: trees,
      boulderTransforms: boulders,
    };
  }, [mobile, mistCount]);

  // Populate instanced Canadian conifers & riverbank boulders once
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (treeFoliageRef.current && treeTrunkRef.current) {
      treeTransforms.forEach((tr, i) => {
        dummy.position.set(tr.x, tr.y, tr.z);
        dummy.rotation.set(0, tr.rot, 0);
        dummy.scale.setScalar(tr.s);
        dummy.updateMatrix();
        treeFoliageRef.current?.setMatrixAt(i, dummy.matrix);
        treeTrunkRef.current?.setMatrixAt(i, dummy.matrix);

        // Varied Canadian pine / blue spruce foliage palette
        color.setHex(0x285138).lerp(new THREE.Color(0x426e4d), tr.tint * 0.72);
        if (tr.tint > 0.78) color.lerp(new THREE.Color(0x3a6462), 0.4);
        treeFoliageRef.current?.setColorAt(i, color);
      });
      treeFoliageRef.current.instanceMatrix.needsUpdate = true;
      treeTrunkRef.current.instanceMatrix.needsUpdate = true;
      if (treeFoliageRef.current.instanceColor) treeFoliageRef.current.instanceColor.needsUpdate = true;
      treeFoliageRef.current.computeBoundingSphere();
      treeTrunkRef.current.computeBoundingSphere();
    }

    if (boulderRef.current) {
      boulderTransforms.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(b.wet * 0.5, b.rot, b.wet * 0.3);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        boulderRef.current?.setMatrixAt(i, dummy.matrix);
        color.setHex(0x3f474a).lerp(new THREE.Color(0x7c7468), b.wet);
        boulderRef.current?.setColorAt(i, color);
      });
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
      boulderRef.current.computeBoundingSphere();
    }
  }, [treeTransforms, boulderTransforms]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      pedestalGeo.dispose();
      mainFallGeo.dispose();
      sideFallGeo.dispose();
      pineParts.trunk.dispose();
      pineParts.foliage.dispose();
      boulderGeo.dispose();
      mistGeo.dispose();
    };
  }, [terrainGeo, pedestalGeo, mainFallGeo, sideFallGeo, pineParts, boulderGeo, mistGeo]);

  const fallUniformsA = useMemo(
    () => ({
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color("#82ced0") },
      uDeep: { value: new THREE.Color("#367e92") },
      uSunColor: { value: new THREE.Color("#ffd6ac") },
      uAurora: { value: 0 },
    }),
    [],
  );
  const fallUniformsB = useMemo(
    () => ({
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color("#82ced0") },
      uDeep: { value: new THREE.Color("#367e92") },
      uSunColor: { value: new THREE.Color("#ffd6ac") },
      uAurora: { value: 0 },
    }),
    [],
  );
  const upperUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: 1.0 },
      uShallow: { value: new THREE.Color("#82ced0") },
      uDeep: { value: new THREE.Color("#367e92") },
      uSkyHorizon: { value: new THREE.Color("#fce8d2") },
      uAurora: { value: 0 },
      uBoil: { value: 0.0 },
    }),
    [],
  );
  const lowerUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: 0.72 },
      uShallow: { value: new THREE.Color("#82ced0") },
      uDeep: { value: new THREE.Color("#367e92") },
      uSkyHorizon: { value: new THREE.Color("#fce8d2") },
      uAurora: { value: 0 },
      uBoil: { value: 1.0 },
    }),
    [],
  );
  const rainbowUniforms = useMemo(() => ({ uOpacity: { value: 0.34 } }), []);

  useFrame(({ clock }) => {
    const t = dayProgress.reduced ? 0 : clock.elapsedTime;
    const sky = sampleSky(dayProgress.current);

    _shallow.setRGB(sky.waterShallow[0] / 255, sky.waterShallow[1] / 255, sky.waterShallow[2] / 255);
    _deep.setRGB(sky.waterDeep[0] / 255, sky.waterDeep[1] / 255, sky.waterDeep[2] / 255);
    _sun.setRGB(sky.sunColor[0] / 255, sky.sunColor[1] / 255, sky.sunColor[2] / 255);
    _skyH.setRGB(sky.skyHorizon[0] / 255, sky.skyHorizon[1] / 255, sky.skyHorizon[2] / 255);
    _mistCol.setRGB(sky.mistTint[0] / 255, sky.mistTint[1] / 255, sky.mistTint[2] / 255);

    for (const ref of [mainWaterMat, sideWaterMat]) {
      if (!ref.current) continue;
      ref.current.uniforms.uTime.value = t;
      ref.current.uniforms.uShallow.value.copy(_shallow);
      ref.current.uniforms.uDeep.value.copy(_deep);
      ref.current.uniforms.uSunColor.value.copy(_sun);
      ref.current.uniforms.uAurora.value = sky.auroraIntensity;
    }

    for (const ref of [upperRiverMat, lowerPoolMat]) {
      if (!ref.current) continue;
      ref.current.uniforms.uTime.value = t;
      ref.current.uniforms.uShallow.value.copy(_shallow);
      ref.current.uniforms.uDeep.value.copy(_deep);
      ref.current.uniforms.uSkyHorizon.value.copy(_skyH);
      ref.current.uniforms.uAurora.value = sky.auroraIntensity;
    }

    if (rainbowMat.current) {
      rainbowMat.current.uniforms.uOpacity.value = sky.rainbowOpacity;
    }

    if (mistMat.current) {
      mistMat.current.color.copy(_mistCol);
      mistMat.current.opacity = 0.4 + sky.auroraIntensity * 0.14;
    }

    if (mistPoints.current && !dayProgress.reduced) {
      const attr = mistPoints.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < mistCount; i += 1) {
        const bx = mistBaseOffsets[i * 4];
        const by = mistBaseOffsets[i * 4 + 1];
        const bz = mistBaseOffsets[i * 4 + 2];
        const spd = mistBaseOffsets[i * 4 + 3];
        const cycle = (t * 0.18 * spd + i * 0.17) % 1;
        attr.setXYZ(
          i,
          bx + Math.sin(t * 0.35 + i) * 0.045,
          by * 0.25 + cycle * 0.42,
          bz + cycle * 0.08 + Math.cos(t * 0.28 + i) * 0.03,
        );
      }
      attr.needsUpdate = true;
    }

    // Warm overlook deck lanterns illuminate gently from Evening into Night
    if (lanternLightA.current) lanternLightA.current.intensity = sky.lanternIntensity * 0.26;
    if (lanternLightB.current) lanternLightB.current.intensity = sky.lanternIntensity * 0.26;
  });

  return (
    <group name="niagara-diorama" position={[0, -0.05, 0.24]} rotation={[Math.PI * 0.28, 0, 0]} scale={0.92}>
      {/* Sculpted Niagara rock pedestal base anchored onto smartphone glass */}
      <mesh position={[0, -0.18, 0]} geometry={pedestalGeo} receiveShadow castShadow>
        <meshStandardMaterial
          color="#5c5650"
          map={textures.rockMap}
          bumpMap={textures.rockBump}
          bumpScale={0.04}
          roughness={0.92}
          metalness={0.05}
        />
      </mesh>

      {/* Sculpted Horseshoe limestone gorge terrain */}
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial
          vertexColors
          map={textures.rockMap}
          bumpMap={textures.rockBump}
          bumpScale={0.028}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      {/* Upper Niagara River approaching the crest */}
      <mesh position={[0, 0.365, -0.32]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.56, 20, 12]} />
        <shaderMaterial
          ref={upperRiverMat}
          vertexShader={riverVertex}
          fragmentShader={riverFragment}
          transparent
          uniforms={upperUniforms}
        />
      </mesh>

      {/* Lower plunge pool & gorge river basin */}
      <mesh position={[0, -0.048, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.48, 36]} />
        <shaderMaterial
          ref={lowerPoolMat}
          vertexShader={riverVertex}
          fragmentShader={riverFragment}
          transparent
          uniforms={lowerUniforms}
        />
      </mesh>

      {/* Goat-Island rocky outcrop separating Horseshoe & Bridal Veil falls */}
      <mesh position={[0.44, 0.29, -0.02]} rotation={[0.15, 0.5, 0.1]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.145, 1]} />
        <meshStandardMaterial
          color="#6b645c"
          map={textures.rockMap}
          bumpMap={textures.rockBump}
          bumpScale={0.03}
          roughness={0.9}
        />
      </mesh>

      {/* Main Horseshoe Waterfall curtain */}
      <mesh geometry={mainFallGeo}>
        <shaderMaterial
          ref={mainWaterMat}
          vertexShader={waterfallVertex}
          fragmentShader={waterfallFragment}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
          uniforms={fallUniformsA}
        />
      </mesh>

      {/* Secondary Bridal Veil cascade */}
      <mesh geometry={sideFallGeo}>
        <shaderMaterial
          ref={sideWaterMat}
          vertexShader={waterfallVertex}
          fragmentShader={waterfallFragment}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
          uniforms={fallUniformsB}
        />
      </mesh>

      {/* Instanced Canadian conifers (foliage + trunks) */}
      <instancedMesh
        ref={treeFoliageRef}
        args={[pineParts.foliage, undefined, treeTransforms.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial roughness={0.82} metalness={0.02} />
      </instancedMesh>
      <instancedMesh
        ref={treeTrunkRef}
        args={[pineParts.trunk, undefined, treeTransforms.length]}
        castShadow
      >
        <meshStandardMaterial color="#4e3828" roughness={0.95} />
      </instancedMesh>

      {/* Instanced wet shoreline & talus boulders */}
      <instancedMesh
        ref={boulderRef}
        args={[boulderGeo, undefined, boulderTransforms.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial roughness={0.78} metalness={0.08} />
      </instancedMesh>

      {/* Miniature Table Rock observation pavilion + warm twilight lanterns */}
      <group position={[-0.46, 0.39, 0.14]} rotation={[0, 0.65, 0]}>
        <mesh position={[0, 0.015, 0]} castShadow>
          <boxGeometry args={[0.16, 0.025, 0.09]} />
          <meshStandardMaterial color="#d8cfc2" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.055, -0.018]} castShadow>
          <boxGeometry args={[0.13, 0.06, 0.05]} />
          <meshStandardMaterial color="#343942" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[-0.04, 0.056, 0.008]}>
          <planeGeometry args={[0.026, 0.028]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb85c" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0.04, 0.056, 0.008]}>
          <planeGeometry args={[0.026, 0.028]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb85c" emissiveIntensity={1.6} />
        </mesh>
        <pointLight ref={lanternLightA} position={[-0.04, 0.06, 0.05]} color="#ffbe6b" distance={0.75} decay={2} intensity={0} />
        <pointLight ref={lanternLightB} position={[0.04, 0.06, 0.05]} color="#ffbe6b" distance={0.75} decay={2} intensity={0} />
      </group>

      {/* Soft rising volumetric-feel mist plume */}
      <points ref={mistPoints} geometry={mistGeo}>
        <pointsMaterial
          ref={mistMat}
          map={textures.mistSprite}
          color="#fff4ea"
          size={mobile ? 0.24 : 0.2}
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </points>

      {/* Delicate daytime mist rainbow arc */}
      <mesh position={[0.02, 0.04, 0.16]} rotation={[-0.22, 0.18, 0]}>
        <planeGeometry args={[0.92, 0.46]} />
        <shaderMaterial
          ref={rainbowMat}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={rainbowFragment}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={rainbowUniforms}
        />
      </mesh>
    </group>
  );
}
