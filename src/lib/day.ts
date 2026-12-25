export const dayProgress = { current: 0, reduced: false };

type Stop = {
  t: number;
  bg: [number, number, number];
  fg: [number, number, number];
  muted: [number, number, number];
  line: [number, number, number];
};

const stops: Stop[] = [
  { t: 0, bg: [246, 241, 233], fg: [36, 35, 35], muted: [119, 115, 111], line: [226, 216, 204] },
  { t: 0.22, bg: [244, 247, 248], fg: [36, 35, 35], muted: [96, 104, 112], line: [214, 222, 226] },
  { t: 0.42, bg: [243, 232, 214], fg: [42, 34, 30], muted: [122, 104, 92], line: [220, 204, 184] },
  { t: 0.62, bg: [214, 154, 122], fg: [42, 28, 28], muted: [92, 58, 52], line: [176, 112, 96] },
  { t: 0.78, bg: [46, 42, 68], fg: [246, 241, 233], muted: [196, 186, 196], line: [78, 72, 98] },
  { t: 1, bg: [11, 16, 32], fg: [246, 241, 233], muted: [176, 184, 204], line: [42, 50, 74] },
];

function mix(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

function rgb(values: [number, number, number]) {
  return `rgb(${values[0]} ${values[1]} ${values[2]})`;
}

export function sampleDay(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  let i = 0;
  while (i < stops.length - 2 && p > stops[i + 1].t) i += 1;
  const a = stops[i];
  const b = stops[i + 1];
  const t = (p - a.t) / (b.t - a.t || 1);
  const blend = (key: "bg" | "fg" | "muted" | "line") =>
    rgb([
      mix(a[key][0], b[key][0], t),
      mix(a[key][1], b[key][1], t),
      mix(a[key][2], b[key][2], t),
    ]);
  return {
    bg: blend("bg"),
    fg: blend("fg"),
    muted: blend("muted"),
    line: blend("line"),
    night: p > 0.72,
  };
}
