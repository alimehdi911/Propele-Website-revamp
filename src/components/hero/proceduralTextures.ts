import * as THREE from "three";
import { createSeededRandom, fbm2D } from "@/lib/sceneMath";

export interface ProceduralTextureSet {
  rockMap: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  titaniumRoughness: THREE.CanvasTexture;
  mistSprite: THREE.CanvasTexture;
  screenBackdrop: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  return { canvas, ctx };
}

/**
 * Generates zero-404 procedural PBR textures for the Niagara Falls limestone
 * cliffs, brushed titanium smartphone frame, soft volumetric mist sprite,
 * and subtle glass display backing.
 */
export function createProceduralTextures(maxAnisotropy = 4): ProceduralTextureSet {
  const rand = createSeededRandom(4242);

  // 1. Stratified Niagara dolostone & shale rock albedo + bump
  const rockSize = 256;
  const rockC = makeCanvas(rockSize, rockSize);
  const bumpC = makeCanvas(rockSize, rockSize);
  if (rockC.ctx && bumpC.ctx) {
    const rImg = rockC.ctx.createImageData(rockSize, rockSize);
    const bImg = bumpC.ctx.createImageData(rockSize, rockSize);
    for (let y = 0; y < rockSize; y += 1) {
      const strata = Math.sin((y / rockSize) * Math.PI * 16) * 0.5 + 0.5;
      const microStrata = Math.sin((y / rockSize) * Math.PI * 44) * 0.5 + 0.5;
      for (let x = 0; x < rockSize; x += 1) {
        const n = fbm2D(x * 0.04, y * 0.06, 4);
        const crack = fbm2D(x * 0.09 + 11, y * 0.02 + 3, 3);
        const h = 0.4 * n + 0.35 * strata + 0.15 * microStrata + 0.1 * crack;
        const idx = (y * rockSize + x) * 4;
        // Cool grey-brown limestone strata with warm mineral bands
        const base = 78 + h * 92;
        const warm = strata * 18;
        rImg.data[idx] = Math.min(255, Math.round(base + warm));
        rImg.data[idx + 1] = Math.min(255, Math.round(base + warm * 0.55 - 2));
        rImg.data[idx + 2] = Math.min(255, Math.round(base - 6 + n * 14));
        rImg.data[idx + 3] = 255;

        const bv = Math.min(255, Math.round(h * 255));
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
    rockC.ctx.putImageData(rImg, 0, 0);
    bumpC.ctx.putImageData(bImg, 0, 0);
  }
  const rockMap = new THREE.CanvasTexture(rockC.canvas);
  rockMap.colorSpace = THREE.SRGBColorSpace;
  rockMap.wrapS = rockMap.wrapT = THREE.RepeatWrapping;
  rockMap.repeat.set(2, 1.5);
  rockMap.anisotropy = maxAnisotropy;

  const rockBump = new THREE.CanvasTexture(bumpC.canvas);
  rockBump.wrapS = rockBump.wrapT = THREE.RepeatWrapping;
  rockBump.repeat.set(2, 1.5);
  rockBump.anisotropy = maxAnisotropy;

  // 2. Anisotropic brushed titanium roughness map
  const tiC = makeCanvas(128, 256);
  if (tiC.ctx) {
    tiC.ctx.fillStyle = "rgb(72, 72, 72)";
    tiC.ctx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 1) {
      const shade = 52 + Math.floor(rand() * 44);
      tiC.ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      tiC.ctx.fillRect(0, y, 128, 1);
    }
  }
  const titaniumRoughness = new THREE.CanvasTexture(tiC.canvas);
  titaniumRoughness.wrapS = titaniumRoughness.wrapT = THREE.RepeatWrapping;
  titaniumRoughness.anisotropy = maxAnisotropy;

  // 3. Soft radial cloud/mist sprite texture (eliminates square points)
  const mistC = makeCanvas(128, 128);
  if (mistC.ctx) {
    const grad = mistC.ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, "rgba(255, 255, 255, 0.92)");
    grad.addColorStop(0.32, "rgba(246, 252, 255, 0.56)");
    grad.addColorStop(0.68, "rgba(232, 246, 255, 0.16)");
    grad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    mistC.ctx.fillStyle = grad;
    mistC.ctx.fillRect(0, 0, 128, 128);
  }
  const mistSprite = new THREE.CanvasTexture(mistC.canvas);
  mistSprite.colorSpace = THREE.SRGBColorSpace;

  // 4. Clean subtle OLED display backdrop (depth glow behind diorama)
  const scrC = makeCanvas(256, 512);
  if (scrC.ctx) {
    const g = scrC.ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, "#eef3f6");
    g.addColorStop(0.45, "#d8e8ec");
    g.addColorStop(0.75, "#9ec4ca");
    g.addColorStop(1.0, "#4c7b88");
    scrC.ctx.fillStyle = g;
    scrC.ctx.fillRect(0, 0, 256, 512);

    // Subtle soft atmospheric contour rings for depth
    const glow = scrC.ctx.createRadialGradient(128, 220, 10, 128, 220, 180);
    glow.addColorStop(0, "rgba(255, 246, 232, 0.48)");
    glow.addColorStop(1, "rgba(255, 246, 232, 0.0)");
    scrC.ctx.fillStyle = glow;
    scrC.ctx.fillRect(0, 0, 256, 512);
  }
  const screenBackdrop = new THREE.CanvasTexture(scrC.canvas);
  screenBackdrop.colorSpace = THREE.SRGBColorSpace;
  screenBackdrop.anisotropy = maxAnisotropy;

  return {
    rockMap,
    rockBump,
    titaniumRoughness,
    mistSprite,
    screenBackdrop,
    dispose: () => {
      rockMap.dispose();
      rockBump.dispose();
      titaniumRoughness.dispose();
      mistSprite.dispose();
      screenBackdrop.dispose();
    },
  };
}
