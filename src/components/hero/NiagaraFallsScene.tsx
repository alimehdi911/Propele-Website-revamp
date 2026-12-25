"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { dayProgress } from "@/lib/day";

function horseshoeGeometry() {
  const segments = 56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const start = Math.PI * 0.18;
  const end = Math.PI * 1.82;

  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    const a = start + (end - start) * u;
    const x = Math.cos(a) * 0.52;
    const z = Math.sin(a) * 0.34;
    positions.push(x, 0.42, z, x * 0.9, -0.42, z * 0.9);
    uvs.push(u, 1, u, 0);
  }
  for (let i = 0; i < segments; i += 1) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const waterVertex = `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += sin(uv.x * 18.0 + uTime * 2.2) * 0.012;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const waterFragment = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uNight;
  void main() {
    float flow = fract(vUv.y * 7.0 - uTime * 0.85);
    float streak = smoothstep(0.15, 0.85, sin((vUv.x * 46.0) + flow * 8.0) * 0.5 + 0.5);
    vec3 foam = mix(vec3(0.72, 0.88, 0.86), vec3(0.97, 0.99, 1.0), streak);
    vec3 night = mix(foam, vec3(0.45, 0.72, 0.78), 0.35);
    vec3 color = mix(foam, night, uNight);
    float alpha = 0.78 + streak * 0.18;
    gl_FragColor = vec4(color, alpha);
  }
`;

export function NiagaraFallsScene({ mobile }: { mobile: boolean }) {
  const water = useRef<THREE.ShaderMaterial>(null);
  const mist = useRef<THREE.Points>(null);
  const geometry = useMemo(() => horseshoeGeometry(), []);
  const mistCount = mobile ? 36 : 90;

  const mistPositions = useMemo(() => {
    const data = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i += 1) {
      data[i * 3] = (Math.random() - 0.5) * 0.9;
      data[i * 3 + 1] = -0.28 + Math.random() * 0.28;
      data[i * 3 + 2] = (Math.random() - 0.5) * 0.55;
    }
    return data;
  }, [mistCount]);

  useFrame(({ clock }) => {
    const t = dayProgress.reduced ? 0 : clock.elapsedTime;
    if (water.current) {
      water.current.uniforms.uTime.value = t;
      water.current.uniforms.uNight.value = THREE.MathUtils.smoothstep(dayProgress.current, 0.62, 0.9);
    }
    if (mist.current && !dayProgress.reduced) {
      mist.current.rotation.y = Math.sin(t * 0.25) * 0.08;
      mist.current.position.y = Math.sin(t * 0.6) * 0.02;
    }
  });

  return (
    <group position={[0, 0.18, 0.08]}>
      <mesh position={[0, -0.02, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 40]} />
        <meshStandardMaterial color="#6f8f62" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.01, 0.16]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.28, 28]} />
        <meshStandardMaterial color="#7eb8b4" roughness={0.25} metalness={0.05} />
      </mesh>

      <mesh position={[-0.46, 0.16, 0.02]} rotation={[0.2, 0.4, 0.1]}>
        <dodecahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#5d6b52" roughness={0.95} />
      </mesh>
      <mesh position={[0.48, 0.14, -0.02]} rotation={[0.1, -0.3, 0]}>
        <dodecahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#6a5648" roughness={0.92} />
      </mesh>
      <mesh position={[-0.22, 0.12, -0.28]}>
        <coneGeometry args={[0.07, 0.22, 6]} />
        <meshStandardMaterial color="#3f6a45" />
      </mesh>
      <mesh position={[0.26, 0.14, -0.26]}>
        <coneGeometry args={[0.06, 0.2, 6]} />
        <meshStandardMaterial color="#355c3c" />
      </mesh>

      <mesh geometry={geometry}>
        <shaderMaterial
          ref={water}
          vertexShader={waterVertex}
          fragmentShader={waterFragment}
          transparent
          side={THREE.DoubleSide}
          uniforms={{ uTime: { value: 0 }, uNight: { value: 0 } }}
        />
      </mesh>

      <points ref={mist}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[mistPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#f4fbff" size={mobile ? 0.035 : 0.028} transparent opacity={0.55} depthWrite={false} />
      </points>
    </group>
  );
}
