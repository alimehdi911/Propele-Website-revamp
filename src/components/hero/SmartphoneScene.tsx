"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { dayProgress } from "@/lib/day";
import { NiagaraFallsScene } from "./NiagaraFallsScene";

function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.HemisphereLight>(null);
  const aurora = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const p = dayProgress.current;
    if (!sun.current || !fill.current || !aurora.current) return;
    const warm = new THREE.Color("#ffd7b0");
    const noon = new THREE.Color("#fff7ea");
    const dusk = new THREE.Color("#ff8a62");
    const night = new THREE.Color("#8ea0ff");
    const color = p < 0.35 ? warm.clone().lerp(noon, p / 0.35) : p < 0.7 ? noon.clone().lerp(dusk, (p - 0.35) / 0.35) : dusk.clone().lerp(night, (p - 0.7) / 0.3);
    sun.current.color.copy(color);
    sun.current.intensity = THREE.MathUtils.lerp(1.5, 0.35, THREE.MathUtils.smoothstep(p, 0.55, 1));
    sun.current.position.set(THREE.MathUtils.lerp(2.4, -1.6, p), THREE.MathUtils.lerp(3.2, 1.1, p), 2.2);
    fill.current.intensity = THREE.MathUtils.lerp(0.7, 0.25, p);
    aurora.current.intensity = THREE.MathUtils.smoothstep(p, 0.7, 1) * 1.4;
  });

  return (
    <>
      <hemisphereLight ref={fill} args={["#fff6ea", "#8aa0a8", 0.7]} />
      <directionalLight ref={sun} position={[2.4, 3.2, 2.2]} intensity={1.5} castShadow />
      <pointLight ref={aurora} position={[-1.2, 1.6, 1.4]} color="#6ee7c5" intensity={0} />
      <pointLight position={[1.4, 0.4, 1.2]} color="#ff5d73" intensity={0.25} />
    </>
  );
}

function Phone({ mobile }: { mobile: boolean }) {
  const group = useRef<THREE.Group>(null);
  const drag = useRef({ active: false, x: 0, rot: 0.35 });

  useFrame((state) => {
    if (!group.current) return;
    const idle = dayProgress.reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.04;
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, drag.current.rot + idle, 0.08);
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -0.08, 0.08);
    const lift = THREE.MathUtils.lerp(0, -0.15, dayProgress.current);
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, lift, 0.05);
  });

  return (
    <group
      ref={group}
      rotation={[ -0.08, 0.35, 0.02]}
      onPointerDown={(event) => {
        drag.current.active = true;
        drag.current.x = event.clientX;
        event.stopPropagation();
      }}
      onPointerUp={() => {
        drag.current.active = false;
      }}
      onPointerMove={(event) => {
        if (!drag.current.active) return;
        const dx = event.clientX - drag.current.x;
        drag.current.x = event.clientX;
        drag.current.rot = THREE.MathUtils.clamp(drag.current.rot + dx * 0.005, -0.4, 0.9);
      }}
    >
      <RoundedBox args={[1.08, 2.18, 0.12]} radius={0.12} smoothness={6} castShadow>
        <meshPhysicalMaterial color="#1a1c1f" roughness={0.28} metalness={0.7} clearcoat={0.6} />
      </RoundedBox>
      <mesh position={[0, 0, 0.062]}>
        <planeGeometry args={[0.96, 2.02]} />
        <meshPhysicalMaterial color="#d7ece8" roughness={0.15} metalness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.92, 0.066]}>
        <capsuleGeometry args={[0.035, 0.16, 4, 8]} />
        <meshStandardMaterial color="#111315" />
      </mesh>
      <group position={[0, 0.28, 0.12]} scale={mobile ? 0.92 : 1}>
        <NiagaraFallsScene mobile={mobile} />
      </group>
    </group>
  );
}

export default function SmartphoneScene({ mobile }: { mobile: boolean }) {
  return (
    <Canvas
      dpr={mobile ? [1, 1.25] : [1, 1.6]}
      camera={{ position: [0.15, 0.15, 4.3], fov: 32 }}
      gl={{ antialias: !mobile, alpha: true }}
      shadows={!mobile}
      frameloop={dayProgress.reduced ? "demand" : "always"}
    >
      <Lights />
      <Phone mobile={mobile} />
      {!mobile && <ContactShadows position={[0, -1.35, 0]} opacity={0.28} scale={6} blur={2.4} far={2.5} />}
    </Canvas>
  );
}
