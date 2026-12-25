"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { dayProgress, sampleSky } from "@/lib/day";

function createRoundedRectShape(width: number, height: number, radius: number) {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

const screenVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const screenFragment = `
  varying vec2 vUv;
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uWaterColor;
  uniform float uAurora;
  uniform float uTime;

  void main() {
    // Soft sky-to-mist gradient behind the erupting 3D Niagara Falls
    float h = vUv.y;
    vec3 sky = mix(uHorizonColor, uTopColor, smoothstep(0.28, 0.96, h));
    vec3 base = mix(uWaterColor, sky, smoothstep(0.08, 0.42, h));

    // Subtle atmospheric sun/glow bloom near upper center
    vec2 sunCenter = vec2(0.5 + sin(uTime * 0.12) * 0.04, 0.68);
    float glow = exp(-length((vUv - sunCenter) * vec2(1.2, 1.5)) * 2.8);
    base += mix(vec3(1.0, 0.92, 0.8), vec3(0.32, 0.88, 0.78), uAurora) * glow * (0.14 + uAurora * 0.16);

    // Subtle aurora shimmer reflected on OLED screen at night
    float wave = sin(vUv.x * 7.5 + uTime * 0.55) * 0.07 + cos(vUv.x * 13.0 - uTime * 0.35) * 0.03;
    float band = smoothstep(0.54, 0.68, vUv.y + wave) * smoothstep(0.95, 0.72, vUv.y + wave);
    vec3 auroraCol = mix(vec3(0.25, 0.94, 0.74), vec3(0.52, 0.44, 0.98), clamp(vUv.x * 1.15 - 0.1, 0.0, 1.0));
    base += auroraCol * band * uAurora * 0.46;

    // Gentle vignette around glass border
    vec2 q = abs(vUv - 0.5) * 2.0;
    float vig = 1.0 - smoothstep(0.75, 1.18, length(q * vec2(0.95, 0.88)));
    base *= mix(0.86, 1.0, vig);

    gl_FragColor = vec4(base, 1.0);
  }
`;

const _cTop = new THREE.Color();
const _cHorizon = new THREE.Color();
const _cWater = new THREE.Color();

export function SmartphoneModel({
  titaniumRoughness,
  children,
}: {
  titaniumRoughness: THREE.CanvasTexture;
  children?: React.ReactNode;
}) {
  const screenMatRef = useRef<THREE.ShaderMaterial>(null);

  const geometries = useMemo(() => {
    const bodyShape = createRoundedRectShape(1.42, 2.86, 0.22);
    const body = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.115,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 5,
      curveSegments: 20,
    });
    body.center();

    const innerRimShape = createRoundedRectShape(1.36, 2.80, 0.195);
    const bezel = new THREE.ShapeGeometry(innerRimShape, 20);

    const screenShape = createRoundedRectShape(1.27, 2.71, 0.165);
    const screen = new THREE.ShapeGeometry(screenShape, 20);
    // Normalize UVs into [0,1] for the procedural OLED sky shader
    const pos = screen.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i += 1) {
      uvs[i * 2] = (pos.getX(i) + 1.27 / 2) / 1.27;
      uvs[i * 2 + 1] = (pos.getY(i) + 2.71 / 2) / 2.71;
    }
    screen.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const cameraBumpShape = createRoundedRectShape(0.54, 0.56, 0.11);
    const cameraBump = new THREE.ExtrudeGeometry(cameraBumpShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 12,
    });
    cameraBump.center();

    const glassFrameShape = createRoundedRectShape(1.29, 2.73, 0.172);
    const hole = createRoundedRectShape(1.24, 2.68, 0.156);
    glassFrameShape.holes.push(hole);
    const glassTrim = new THREE.ExtrudeGeometry(glassFrameShape, {
      depth: 0.008,
      bevelEnabled: false,
      curveSegments: 20,
    });
    glassTrim.center();

    return { body, bezel, screen, cameraBump, glassTrim };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const screenUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color("#dce4ec") },
      uHorizonColor: { value: new THREE.Color("#fce8d2") },
      uWaterColor: { value: new THREE.Color("#367e92") },
      uAurora: { value: 0 },
      uTime: { value: 0 },
    }),
    [],
  );

  useFrame(({ clock }) => {
    if (!screenMatRef.current) return;
    const sky = sampleSky(dayProgress.current);
    _cTop.setRGB(sky.skyTop[0] / 255, sky.skyTop[1] / 255, sky.skyTop[2] / 255);
    _cHorizon.setRGB(sky.skyHorizon[0] / 255, sky.skyHorizon[1] / 255, sky.skyHorizon[2] / 255);
    _cWater.setRGB(sky.waterDeep[0] / 255, sky.waterDeep[1] / 255, sky.waterDeep[2] / 255);
    screenMatRef.current.uniforms.uTopColor.value.lerp(_cTop, 0.14);
    screenMatRef.current.uniforms.uHorizonColor.value.lerp(_cHorizon, 0.14);
    screenMatRef.current.uniforms.uWaterColor.value.lerp(_cWater, 0.14);
    screenMatRef.current.uniforms.uAurora.value = sky.auroraIntensity;
    screenMatRef.current.uniforms.uTime.value = dayProgress.reduced ? 0 : clock.elapsedTime;
  });

  const lensOffsets: [number, number][] = [
    [-0.125, 0.13],
    [-0.125, -0.13],
    [0.125, 0.0],
  ];

  return (
    <group name="propele-smartphone">
      {/* 1. Brushed dark titanium chassis */}
      <mesh geometry={geometries.body} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#23262c"
          metalness={0.86}
          roughness={0.28}
          roughnessMap={titaniumRoughness}
          clearcoat={0.25}
          clearcoatRoughness={0.35}
        />
      </mesh>

      {/* 2. Rear frosted glass backplate */}
      <mesh position={[0, 0, -0.081]} rotation={[0, Math.PI, 0]} receiveShadow>
        <primitive object={geometries.bezel} attach="geometry" />
        <meshPhysicalMaterial color="#181b21" roughness={0.55} metalness={0.18} clearcoat={0.35} />
      </mesh>

      {/* 3. Front deep OLED bezel plate */}
      <mesh position={[0, 0, 0.081]}>
        <primitive object={geometries.bezel} attach="geometry" />
        <meshPhysicalMaterial color="#0b0d11" roughness={0.12} metalness={0.2} clearcoat={1} />
      </mesh>

      {/* 4. Living OLED display sky backdrop */}
      <mesh position={[0, 0, 0.0835]} geometry={geometries.screen}>
        <shaderMaterial
          ref={screenMatRef}
          vertexShader={screenVertex}
          fragmentShader={screenFragment}
          uniforms={screenUniforms}
        />
      </mesh>

      {/* 5. Chamfered metallic display frame trim */}
      <mesh position={[0, 0, 0.085]} geometry={geometries.glassTrim}>
        <meshStandardMaterial color="#454a54" metalness={0.92} roughness={0.22} />
      </mesh>

      {/* 6. Dynamic Island pill + optical front lens */}
      <group position={[0, 1.21, 0.089]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.042, 0.22, 6, 12]} />
          <meshStandardMaterial color="#060709" roughness={0.18} metalness={0.4} />
        </mesh>
        <mesh position={[0.085, 0, 0.036]}>
          <circleGeometry args={[0.021, 16]} />
          <meshPhysicalMaterial color="#16283e" roughness={0.05} metalness={0.8} clearcoat={1} />
        </mesh>
      </group>

      {/* 7. Bottom glass home indicator bar */}
      <mesh position={[0, -1.26, 0.087]}>
        <planeGeometry args={[0.42, 0.018]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.42} />
      </mesh>

      {/* 8. Side hardware buttons — power (right) */}
      <mesh position={[0.735, 0.42, 0]} castShadow>
        <boxGeometry args={[0.028, 0.36, 0.042]} />
        <meshStandardMaterial color="#3c414b" metalness={0.9} roughness={0.22} />
      </mesh>

      {/* 9. Side hardware buttons — mute & volume (left) */}
      <mesh position={[-0.735, 0.72, 0]} castShadow>
        <boxGeometry args={[0.024, 0.14, 0.038]} />
        <meshStandardMaterial color="#3c414b" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[-0.735, 0.44, 0]} castShadow>
        <boxGeometry args={[0.026, 0.24, 0.04]} />
        <meshStandardMaterial color="#3c414b" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[-0.735, 0.14, 0]} castShadow>
        <boxGeometry args={[0.026, 0.24, 0.04]} />
        <meshStandardMaterial color="#3c414b" metalness={0.9} roughness={0.22} />
      </mesh>

      {/* 10. Bottom USB-C port & precision speaker grille */}
      <mesh position={[0, -1.452, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.018, 0.11, 4, 8]} />
        <meshStandardMaterial color="#090b0f" roughness={0.6} metalness={0.5} />
      </mesh>
      {[-0.36, -0.3, -0.24, 0.24, 0.3, 0.36].map((x) => (
        <mesh key={x} position={[x, -1.452, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.01, 8]} />
          <meshStandardMaterial color="#090b0f" roughness={0.7} />
        </mesh>
      ))}

      {/* 11. Rear triple camera island (shows detail during orbit/rotation) */}
      <group position={[0.31, 0.94, -0.095]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={geometries.cameraBump} castShadow>
          <meshPhysicalMaterial color="#1f2329" metalness={0.55} roughness={0.22} clearcoat={0.9} />
        </mesh>
        {lensOffsets.map(([lx, ly], idx) => (
          <group key={idx} position={[lx, ly, 0.024]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.105, 0.108, 0.022, 24]} />
              <meshStandardMaterial color="#585f6b" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0, 0.012]}>
              <circleGeometry args={[0.088, 24]} />
              <meshPhysicalMaterial color="#090e18" roughness={0.04} metalness={0.6} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0, 0.0135]}>
              <circleGeometry args={[0.036, 18]} />
              <meshPhysicalMaterial color="#183254" roughness={0.08} metalness={0.85} clearcoat={1} />
            </mesh>
          </group>
        ))}
        {/* Flash LED & LiDAR dot */}
        <mesh position={[0.125, 0.155, 0.022]}>
          <circleGeometry args={[0.036, 16]} />
          <meshStandardMaterial color="#f5e6cb" roughness={0.35} />
        </mesh>
        <mesh position={[0.125, -0.155, 0.022]}>
          <circleGeometry args={[0.03, 16]} />
          <meshStandardMaterial color="#0e1116" roughness={0.25} />
        </mesh>
      </group>

      {/* 12. Subtle extruded Niagara diorama portal frame */}
      <group position={[0, 0.0, 0.09]}>{children}</group>
    </group>
  );
}
