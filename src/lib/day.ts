export interface DayState {
  current: number;
  reduced: boolean;
  pointerX: number;
  pointerY: number;
  dragRotY: number;
  dragRotX: number;
  isDragging: boolean;
}

/**
 * Mutable singleton updated by GSAP ScrollTrigger and read directly inside
 * R3F useFrame loops so scroll + pointer motion cause zero React re-renders.
 */
export const dayProgress: DayState = {
  current: 0,
  reduced: false,
  pointerX: 0,
  pointerY: 0,
  dragRotY: 0,
  dragRotX: 0,
  isDragging: false,
};

type RGB = [number, number, number];

type Stop = {
  t: number;
  // DOM palette
  bg: RGB;
  paper: RGB;
  fg: RGB;
  muted: RGB;
  line: RGB;
  // 3D lighting & atmosphere
  sunColor: RGB;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: RGB;
  hemiGround: RGB;
  hemiIntensity: number;
  rimColor: RGB;
  rimIntensity: number;
  skyTop: RGB;
  skyHorizon: RGB;
  waterShallow: RGB;
  waterDeep: RGB;
  mistTint: RGB;
  auroraIntensity: number;
  lanternIntensity: number;
  rainbowOpacity: number;
  starOpacity: number;
  exposure: number;
};

/**
 * 6 carefully tuned stops for a seamless Canadian day-to-night progression:
 *   0.00 Morning (warm cream & soft sunrise)
 *   0.26 Noon (crisp daylight & clear blue sky)
 *   0.48 Afternoon (golden hour sandstone)
 *   0.68 Evening (amber, rose & pink sunset)
 *   0.83 Twilight (deep indigo dusk)
 *   1.00 Night (midnight navy & Aurora Borealis)
 */
const stops: Stop[] = [
  {
    t: 0.0,
    bg: [246, 241, 233],
    paper: [252, 250, 246],
    fg: [36, 35, 35],
    muted: [108, 102, 96],
    line: [224, 214, 200],
    sunColor: [255, 214, 172],
    sunIntensity: 2.35,
    sunPos: [4.2, 2.8, 3.0],
    hemiSky: [255, 240, 224],
    hemiGround: [122, 134, 128],
    hemiIntensity: 1.05,
    rimColor: [255, 198, 168],
    rimIntensity: 0.55,
    skyTop: [220, 228, 236],
    skyHorizon: [252, 232, 210],
    waterShallow: [130, 206, 208],
    waterDeep: [54, 126, 146],
    mistTint: [255, 244, 234],
    auroraIntensity: 0.0,
    lanternIntensity: 0.05,
    rainbowOpacity: 0.34,
    starOpacity: 0.0,
    exposure: 1.12,
  },
  {
    t: 0.26,
    bg: [232, 242, 249],
    paper: [249, 252, 255],
    fg: [27, 35, 44],
    muted: [82, 96, 112],
    line: [200, 216, 228],
    sunColor: [255, 250, 240],
    sunIntensity: 2.85,
    sunPos: [1.4, 5.2, 2.6],
    hemiSky: [198, 228, 255],
    hemiGround: [112, 136, 118],
    hemiIntensity: 1.28,
    rimColor: [188, 228, 255],
    rimIntensity: 0.45,
    skyTop: [132, 190, 238],
    skyHorizon: [226, 240, 250],
    waterShallow: [116, 212, 222],
    waterDeep: [30, 122, 162],
    mistTint: [244, 250, 255],
    auroraIntensity: 0.0,
    lanternIntensity: 0.0,
    rainbowOpacity: 0.42,
    starOpacity: 0.0,
    exposure: 1.16,
  },
  {
    t: 0.48,
    bg: [241, 224, 196],
    paper: [251, 244, 230],
    fg: [44, 34, 26],
    muted: [112, 90, 74],
    line: [216, 194, 164],
    sunColor: [255, 194, 122],
    sunIntensity: 2.65,
    sunPos: [-3.4, 2.5, 2.8],
    hemiSky: [255, 224, 182],
    hemiGround: [114, 92, 72],
    hemiIntensity: 0.98,
    rimColor: [255, 178, 108],
    rimIntensity: 0.85,
    skyTop: [176, 192, 214],
    skyHorizon: [248, 206, 148],
    waterShallow: [132, 196, 194],
    waterDeep: [50, 108, 132],
    mistTint: [255, 228, 196],
    auroraIntensity: 0.0,
    lanternIntensity: 0.25,
    rainbowOpacity: 0.22,
    starOpacity: 0.0,
    exposure: 1.12,
  },
  {
    t: 0.68,
    bg: [214, 152, 138],
    paper: [242, 214, 204],
    fg: [44, 24, 30],
    muted: [92, 56, 62],
    line: [178, 118, 110],
    sunColor: [255, 130, 106],
    sunIntensity: 1.95,
    sunPos: [-4.6, 1.15, 2.2],
    hemiSky: [232, 156, 162],
    hemiGround: [78, 52, 68],
    hemiIntensity: 0.78,
    rimColor: [255, 112, 140],
    rimIntensity: 1.15,
    skyTop: [96, 104, 156],
    skyHorizon: [246, 150, 134],
    waterShallow: [164, 156, 182],
    waterDeep: [56, 74, 114],
    mistTint: [255, 188, 176],
    auroraIntensity: 0.14,
    lanternIntensity: 1.4,
    rainbowOpacity: 0.0,
    starOpacity: 0.18,
    exposure: 1.08,
  },
  {
    t: 0.82,
    bg: [36, 38, 66],
    paper: [48, 50, 82],
    fg: [246, 241, 233],
    muted: [192, 188, 210],
    line: [72, 74, 108],
    sunColor: [134, 146, 224],
    sunIntensity: 0.85,
    sunPos: [-2.8, 1.6, 2.6],
    hemiSky: [76, 98, 156],
    hemiGround: [28, 36, 58],
    hemiIntensity: 0.56,
    rimColor: [98, 222, 198],
    rimIntensity: 1.15,
    skyTop: [22, 28, 56],
    skyHorizon: [84, 72, 112],
    waterShallow: [84, 158, 176],
    waterDeep: [26, 56, 86],
    mistTint: [144, 194, 212],
    auroraIntensity: 0.62,
    lanternIntensity: 2.3,
    rainbowOpacity: 0.0,
    starOpacity: 0.72,
    exposure: 1.08,
  },
  {
    t: 1.0,
    bg: [11, 16, 32],
    paper: [18, 26, 48],
    fg: [246, 241, 233],
    muted: [174, 184, 206],
    line: [42, 52, 82],
    sunColor: [120, 146, 235],
    sunIntensity: 0.62,
    sunPos: [-1.4, 2.4, 2.8],
    hemiSky: [58, 108, 142],
    hemiGround: [16, 24, 42],
    hemiIntensity: 0.48,
    rimColor: [84, 238, 198],
    rimIntensity: 1.65,
    skyTop: [6, 10, 24],
    skyHorizon: [18, 32, 58],
    waterShallow: [78, 210, 196],
    waterDeep: [16, 52, 82],
    mistTint: [120, 228, 214],
    auroraIntensity: 1.0,
    lanternIntensity: 2.8,
    rainbowOpacity: 0.0,
    starOpacity: 1.0,
    exposure: 1.14,
  },
];

function lerpNum(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function mixByte(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

function rgbStr(values: RGB) {
  return `rgb(${values[0]} ${values[1]} ${values[2]})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [mixByte(a[0], b[0], t), mixByte(a[1], b[1], t), mixByte(a[2], b[2], t)];
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

export function getSegment(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  let i = 0;
  while (i < stops.length - 2 && p > stops[i + 1].t) i += 1;
  const a = stops[i];
  const b = stops[i + 1];
  const raw = (p - a.t) / (b.t - a.t || 1);
  return { a, b, t: smooth(Math.min(1, Math.max(0, raw))), p };
}

/** Sample DOM CSS tokens for continuous scroll color grading. */
export function sampleDay(progress: number) {
  const { a, b, t, p } = getSegment(progress);
  const bgRgb = mixRgb(a.bg, b.bg, t);
  const paperRgb = mixRgb(a.paper, b.paper, t);
  const fgRgb = mixRgb(a.fg, b.fg, t);
  const mutedRgb = mixRgb(a.muted, b.muted, t);
  const lineRgb = mixRgb(a.line, b.line, t);
  return {
    bg: rgbStr(bgRgb),
    paper: rgbStr(paperRgb),
    fg: rgbStr(fgRgb),
    muted: rgbStr(mutedRgb),
    line: rgbStr(lineRgb),
    night: p > 0.74,
    auroraOpacity: lerpNum(a.auroraIntensity, b.auroraIntensity, t),
  };
}

export interface SkySample {
  sunColor: RGB;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: RGB;
  hemiGround: RGB;
  hemiIntensity: number;
  rimColor: RGB;
  rimIntensity: number;
  skyTop: RGB;
  skyHorizon: RGB;
  waterShallow: RGB;
  waterDeep: RGB;
  mistTint: RGB;
  auroraIntensity: number;
  lanternIntensity: number;
  rainbowOpacity: number;
  starOpacity: number;
  exposure: number;
}

/** Sample interpolated 3D atmospheric & lighting parameters. */
export function sampleSky(progress: number): SkySample {
  const { a, b, t } = getSegment(progress);
  return {
    sunColor: mixRgb(a.sunColor, b.sunColor, t),
    sunIntensity: lerpNum(a.sunIntensity, b.sunIntensity, t),
    sunPos: [
      lerpNum(a.sunPos[0], b.sunPos[0], t),
      lerpNum(a.sunPos[1], b.sunPos[1], t),
      lerpNum(a.sunPos[2], b.sunPos[2], t),
    ],
    hemiSky: mixRgb(a.hemiSky, b.hemiSky, t),
    hemiGround: mixRgb(a.hemiGround, b.hemiGround, t),
    hemiIntensity: lerpNum(a.hemiIntensity, b.hemiIntensity, t),
    rimColor: mixRgb(a.rimColor, b.rimColor, t),
    rimIntensity: lerpNum(a.rimIntensity, b.rimIntensity, t),
    skyTop: mixRgb(a.skyTop, b.skyTop, t),
    skyHorizon: mixRgb(a.skyHorizon, b.skyHorizon, t),
    waterShallow: mixRgb(a.waterShallow, b.waterShallow, t),
    waterDeep: mixRgb(a.waterDeep, b.waterDeep, t),
    mistTint: mixRgb(a.mistTint, b.mistTint, t),
    auroraIntensity: lerpNum(a.auroraIntensity, b.auroraIntensity, t),
    lanternIntensity: lerpNum(a.lanternIntensity, b.lanternIntensity, t),
    rainbowOpacity: lerpNum(a.rainbowOpacity, b.rainbowOpacity, t),
    starOpacity: lerpNum(a.starOpacity, b.starOpacity, t),
    exposure: lerpNum(a.exposure, b.exposure, t),
  };
}

/** Stage metadata for scroll-driven scene choreography. */
export function getDayStageName(progress: number) {
  if (progress < 0.16) return "morning";
  if (progress < 0.36) return "noon";
  if (progress < 0.56) return "afternoon";
  if (progress < 0.74) return "evening";
  return "night";
}
