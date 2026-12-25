"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { dayProgress, sampleSky } from "@/lib/day";
import { createSeededRandom } from "@/lib/sceneMath";

const auroraVertex = `
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 p = position;
    // Gently billow the northern lights ribbon across the night sky
    p.z += sin(uv.x * 6.5 + uTime * 0.24) * 0.42 + cos(uv.x * 11.0 - uTime * 0.16) * 0.18;
    p.y += sin(uv.x * 4.5 + uTime * 0.18) * 0.16;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const auroraFragment = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;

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
    float wave = sin(vUv.x * 8.0 + uTime * 0.22) * 0.08 + cos(vUv.x * 14.0 - uTime * 0.14) * 0.04;
    float y = vUv.y + wave;

    // Vertical magnetic curtain rays
    float rays = noise(vec2(vUv.x * 24.0 + uTime * 0.08, vUv.y * 1.4 - uTime * 0.05));
    float raysFine = noise(vec2(vUv.x * 48.0 - uTime * 0.12, vUv.y * 2.5));
    float curtain = smoothstep(0.08, 0.34, y) * smoothstep(0.95, 0.42, y);
    float streak = smoothstep(0.28, 0.85, rays * 0.65 + raysFine * 0.42);

    // Classic Canadian Aurora Borealis gradient: emerald bottom -> turquoise mid -> violet crown
    vec3 emerald = vec3(0.24, 0.94, 0.72);
    vec3 turquoise = vec3(0.22, 0.76, 0.92);
    vec3 violet = vec3(0.56, 0.42, 0.98);
    vec3 col = mix(emerald, turquoise, smoothstep(0.18, 0.56, y));
    col = mix(col, violet, smoothstep(0.52, 0.88, y));

    float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float alpha = curtain * streak * edgeFade * uIntensity * 0.62;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function AuroraLayer({ mobile }: { mobile: boolean }) {
  const auroraRefA = useRef<THREE.ShaderMaterial>(null);
  const auroraRefB = useRef<THREE.ShaderMaterial>(null);
  const starsMatRef = useRef<THREE.PointsMaterial>(null);
  const sunGlowRef = useRef<THREE.Mesh>(null);
  const sunGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const starGeo = useMemo(() => {
    const rand = createSeededRandom(9001);
    const count = mobile ? 90 : 210;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rand() - 0.5) * 14;
      positions[i * 3 + 1] = (rand() - 0.15) * 7.5;
      positions[i * 3 + 2] = -4.5 - rand() * 3.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [mobile]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
    };
  }, [starGeo]);

  const uniformsA = useMemo(() => ({ uTime: { value: 0 }, uIntensity: { value: 0 } }), []);
  const uniformsB = useMemo(() => ({ uTime: { value: 0 }, uIntensity: { value: 0 } }), []);

  useFrame(({ clock }) => {
    const t = dayProgress.reduced ? 0 : clock.elapsedTime;
    const sky = sampleSky(dayProgress.current);

    if (auroraRefA.current) {
      auroraRefA.current.uniforms.uTime.value = t;
      auroraRefA.current.uniforms.uIntensity.value = sky.auroraIntensity;
    }
    if (auroraRefB.current) {
      auroraRefB.current.uniforms.uTime.value = t * 0.72 + 4.2;
      auroraRefB.current.uniforms.uIntensity.value = sky.auroraIntensity * 0.68;
    }
    if (starsMatRef.current) {
      starsMatRef.current.opacity = sky.starOpacity * 0.85;
    }
    if (sunGlowRef.current && sunGlowMatRef.current) {
      const p = dayProgress.current;
      // Arc gently across sky from East (morning right) -> High (noon) -> West (sunset left)
      const angle = THREE.MathUtils.lerp(Math.PI * 0.16, Math.PI * 0.88, Math.min(1, p / 0.78));
      sunGlowRef.current.position.set(
        Math.cos(angle) * 3.8,
        Math.sin(angle) * 2.5 - 0.1,
        -4.2,
      );
      sunGlowMatRef.current.color.setRGB(
        sky.sunColor[0] / 255,
        sky.sunColor[1] / 255,
        sky.sunColor[2] / 255,
      );
      const dayVis = 1 - THREE.MathUtils.smoothstep(p, 0.66, 0.84);
      sunGlowMatRef.current.opacity = dayVis * 0.16;
    }
  });

  return (
    <group name="sky-atmosphere">
      {/* Subtle atmospheric sun glow arcing across the horizon */}
      <mesh ref={sunGlowRef} position={[3.2, 1.5, -4.2]}>
        <circleGeometry args={[1.65, 32]} />
        <meshBasicMaterial
          ref={sunGlowMatRef}
          color="#ffd6ac"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Procedural starfield emerging from dusk into midnight */}
      <points geometry={starGeo}>
        <pointsMaterial
          ref={starsMatRef}
          color="#eef5ff"
          size={mobile ? 0.045 : 0.036}
          transparent
          opacity={0}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Primary Aurora Borealis curtain ribbon */}
      <mesh position={[0, 1.65, -3.6]} rotation={[0.18, 0, -0.06]}>
        <planeGeometry args={[12.5, 3.8, 48, 8]} />
        <shaderMaterial
          ref={auroraRefA}
          vertexShader={auroraVertex}
          fragmentShader={auroraFragment}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={uniformsA}
        />
      </mesh>

      {/* Secondary high-altitude violet/turquoise Aurora veil */}
      <mesh position={[0.8, 2.2, -4.2]} rotation={[0.24, -0.1, 0.08]}>
        <planeGeometry args={[11.2, 3.2, 36, 6]} />
        <shaderMaterial
          ref={auroraRefB}
          vertexShader={auroraVertex}
          fragmentShader={auroraFragment}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={uniformsB}
        />
      </mesh>
    </group>
  );
}
