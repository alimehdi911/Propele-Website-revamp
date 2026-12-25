"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as THREE from "three";
import { dayProgress, sampleSky } from "@/lib/day";
import { createProceduralTextures } from "./proceduralTextures";
import { SmartphoneModel } from "./SmartphoneModel";
import { NiagaraFallsScene } from "./NiagaraFallsScene";
import { AuroraLayer } from "./AuroraLayer";

/* ---------------- Scroll-driven camera & hero framing keyframes ---------------- */
type Keyframe = {
  t: number;
  x: number;
  y: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  camZ: number;
  camY: number;
};

const DESKTOP_KEYS: Keyframe[] = [
  // Morning / Hero: crisp right-hand editorial hero framing
  { t: 0.0, x: 1.38, y: -0.02, scale: 0.98, rotX: -0.18, rotY: -0.34, rotZ: 0.03, camZ: 5.15, camY: 0.14 },
  // Noon / Services: bright front-elevated canyon showcase beside accordion
  { t: 0.25, x: 1.48, y: 0.06, scale: 0.92, rotX: -0.12, rotY: -0.18, rotZ: -0.01, camZ: 5.35, camY: 0.28 },
  // Afternoon / Process: golden-hour side angle revealing gorge depth & brushed titanium
  { t: 0.48, x: 1.36, y: -0.04, scale: 1.0, rotX: -0.22, rotY: -0.48, rotZ: 0.02, camZ: 4.85, camY: 0.34 },
  // Evening / Work: gentle sunset close-up glowing rose & amber
  { t: 0.68, x: 1.44, y: -0.02, scale: 0.94, rotX: -0.16, rotY: -0.22, rotZ: -0.02, camZ: 5.2, camY: 0.18 },
  // Twilight / Why: poised drift slightly deeper behind translucent cards
  { t: 0.84, x: 1.12, y: 0.02, scale: 0.88, rotX: -0.18, rotY: -0.12, rotZ: 0.01, camZ: 5.55, camY: 0.22 },
  // Night / Aurora CTA: centers dramatically beneath the Northern Lights
  { t: 1.0, x: 0.0, y: -0.32, scale: 1.04, rotX: -0.24, rotY: 0.06, rotZ: 0.0, camZ: 5.35, camY: 0.26 },
];

const MOBILE_KEYS: Keyframe[] = [
  { t: 0.0, x: 0.0, y: -0.42, scale: 0.72, rotX: -0.22, rotY: -0.26, rotZ: 0.02, camZ: 5.4, camY: 0.25 },
  { t: 0.28, x: 0.0, y: -0.12, scale: 0.62, rotX: -0.18, rotY: -0.16, rotZ: 0.0, camZ: 6.1, camY: 0.28 },
  { t: 0.56, x: 0.0, y: -0.08, scale: 0.66, rotX: -0.24, rotY: -0.32, rotZ: 0.02, camZ: 5.9, camY: 0.3 },
  { t: 0.8, x: 0.0, y: -0.04, scale: 0.64, rotX: -0.2, rotY: -0.14, rotZ: 0.0, camZ: 6.0, camY: 0.22 },
  { t: 1.0, x: 0.0, y: -0.28, scale: 0.76, rotX: -0.24, rotY: 0.04, rotZ: 0.0, camZ: 5.5, camY: 0.26 },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function sampleKeyframes(keys: Keyframe[], p: number): Keyframe {
  const clamped = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < keys.length - 2 && clamped > keys[i + 1].t) i += 1;
  const a = keys[i];
  const b = keys[i + 1];
  const raw = (clamped - a.t) / (b.t - a.t || 1);
  const t = raw * raw * (3 - 2 * raw);
  return {
    t: clamped,
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    scale: lerp(a.scale, b.scale, t),
    rotX: lerp(a.rotX, b.rotX, t),
    rotY: lerp(a.rotY, b.rotY, t),
    rotZ: lerp(a.rotZ, b.rotZ, t),
    camZ: lerp(a.camZ, b.camZ, t),
    camY: lerp(a.camY, b.camY, t),
  };
}

/* ---------------- Synchronized Day-to-Night Lighting Rig ---------------- */
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _rimColor = new THREE.Color();

function DayNightRig() {
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const auroraFillRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const sky = sampleSky(dayProgress.current);
    state.gl.toneMappingExposure = sky.exposure;

    if (sunRef.current) {
      _sunColor.setRGB(sky.sunColor[0] / 255, sky.sunColor[1] / 255, sky.sunColor[2] / 255);
      sunRef.current.color.copy(_sunColor);
      sunRef.current.intensity = sky.sunIntensity;
      sunRef.current.position.set(sky.sunPos[0], sky.sunPos[1], sky.sunPos[2]);
    }
    if (hemiRef.current) {
      _hemiSky.setRGB(sky.hemiSky[0] / 255, sky.hemiSky[1] / 255, sky.hemiSky[2] / 255);
      _hemiGround.setRGB(sky.hemiGround[0] / 255, sky.hemiGround[1] / 255, sky.hemiGround[2] / 255);
      hemiRef.current.color.copy(_hemiSky);
      hemiRef.current.groundColor.copy(_hemiGround);
      hemiRef.current.intensity = sky.hemiIntensity;
    }
    if (rimRef.current) {
      _rimColor.setRGB(sky.rimColor[0] / 255, sky.rimColor[1] / 255, sky.rimColor[2] / 255);
      rimRef.current.color.copy(_rimColor);
      rimRef.current.intensity = sky.rimIntensity;
    }
    if (auroraFillRef.current) {
      auroraFillRef.current.intensity = sky.auroraIntensity * 2.2;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={["#fff0e0", "#7a8680", 1.05]} />
      <directionalLight
        ref={sunRef}
        position={[4.2, 2.8, 3.0]}
        intensity={2.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-3.2}
        shadow-camera-right={3.2}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-3.2}
      />
      {/* Cool/Warm atmospheric rim light separating brushed titanium silhouette */}
      <directionalLight ref={rimRef} position={[-3.4, 2.2, -2.6]} intensity={0.55} color="#ffc6a8" />
      {/* Aurora glow bounce kissing the waterfall at Night */}
      <pointLight ref={auroraFillRef} position={[-1.0, 1.9, 1.2]} color="#5cecc6" distance={6.5} decay={2} intensity={0} />
      {/* Subtle signature rose bounce accent */}
      <pointLight position={[2.2, -0.4, 1.6]} color="#ff5d73" distance={5.0} decay={2} intensity={0.28} />
    </>
  );
}

/* ---------------- Persistent Animated Hero Stage ---------------- */
function SceneStage({ mobile }: { mobile: boolean }) {
  const maxAniso = useThree((s) => Math.min(8, s.gl.capabilities.getMaxAnisotropy()));
  const rigRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Group>(null);

  const textures = useMemo(() => createProceduralTextures(maxAniso), [maxAniso]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const p = dayProgress.current;
    const kf = sampleKeyframes(mobile ? MOBILE_KEYS : DESKTOP_KEYS, p);
    const t = dayProgress.reduced ? 0 : state.clock.elapsedTime;
    const idleY = dayProgress.reduced ? 0 : Math.sin(t * 0.55) * 0.045;
    const idleRot = dayProgress.reduced ? 0 : Math.sin(t * 0.32) * 0.035;

    // Gentle damped return when user releases pointer drag
    if (!dayProgress.isDragging) {
      dayProgress.dragRotY = THREE.MathUtils.damp(dayProgress.dragRotY, 0, 2.6, dt);
      dayProgress.dragRotX = THREE.MathUtils.damp(dayProgress.dragRotX, 0, 2.6, dt);
    }

    const px = dayProgress.reduced ? 0 : dayProgress.pointerX;
    const py = dayProgress.reduced ? 0 : dayProgress.pointerY;

    if (rigRef.current) {
      rigRef.current.position.x = THREE.MathUtils.damp(rigRef.current.position.x, kf.x + px * 0.14, 4.5, dt);
      rigRef.current.position.y = THREE.MathUtils.damp(rigRef.current.position.y, kf.y + idleY - py * 0.08, 4.5, dt);
      const s = THREE.MathUtils.damp(rigRef.current.scale.x, kf.scale, 4.5, dt);
      rigRef.current.scale.setScalar(s);

      rigRef.current.rotation.x = THREE.MathUtils.damp(
        rigRef.current.rotation.x,
        kf.rotX + py * 0.08 + dayProgress.dragRotX,
        5.0,
        dt,
      );
      rigRef.current.rotation.y = THREE.MathUtils.damp(
        rigRef.current.rotation.y,
        kf.rotY + idleRot + px * 0.18 + dayProgress.dragRotY,
        5.0,
        dt,
      );
      rigRef.current.rotation.z = THREE.MathUtils.damp(rigRef.current.rotation.z, kf.rotZ, 5.0, dt);

      if (shadowRef.current) {
        shadowRef.current.position.x = rigRef.current.position.x;
        shadowRef.current.position.y = rigRef.current.position.y - 1.65 * s;
      }
    }

    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, kf.camZ, 4.0, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, kf.camY, 4.0, dt);
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <DayNightRig />
      <AuroraLayer mobile={mobile} />
      <group ref={rigRef} position={[mobile ? 0 : 1.38, mobile ? -0.42 : -0.02, 0]} scale={mobile ? 0.72 : 0.98}>
        <SmartphoneModel titaniumRoughness={textures.titaniumRoughness}>
          <NiagaraFallsScene mobile={mobile} textures={textures} />
        </SmartphoneModel>
      </group>
      {!mobile && (
        <group ref={shadowRef} position={[1.38, -1.65, 0]}>
          <ContactShadows opacity={0.28} scale={5.5} blur={2.4} far={3.0} />
        </group>
      )}
    </>
  );
}

export default function SmartphoneScene({ mobile }: { mobile: boolean }) {
  const envCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      envCleanupRef.current?.();
      envCleanupRef.current = null;
    };
  }, []);

  return (
    <Canvas
      dpr={mobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0.14, 5.15], fov: 32, near: 0.1, far: 40 }}
      gl={{
        antialias: !mobile,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
      }}
      shadows={!mobile}
      frameloop={dayProgress.reduced ? "demand" : "always"}
      onCreated={({ gl, scene }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        const pmrem = new THREE.PMREMGenerator(gl);
        const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envTarget.texture;
        envCleanupRef.current = () => {
          scene.environment = null;
          envTarget.dispose();
          pmrem.dispose();
        };
      }}
    >
      <SceneStage mobile={mobile} />
    </Canvas>
  );
}
