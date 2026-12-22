/**
 * Clean-room scroll choreography curves derived from the recovered
 * journey-B8CyvxC_.js and heroMediaFlight-Ns5y62fO.js architecture.
 */

export type RgbTuple = [number, number, number];

export interface JourneySample {
  progress: number;
  unfold: number;
  reveal: number;
  pan: number;
  isolate: number;
  context: number;
  colour: number;
}

export const clamp = (v: number, min = 0, max = 1): number =>
  Math.max(min, Math.min(max, v));

export const range = (v: number, a: number, b: number): number =>
  clamp((v - a) / Math.max(0.0001, b - a));

export const smoothstep = (v: number): number => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

export const cubicInOut = (v: number): number => {
  const t = clamp(v);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function mixRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  const u = clamp(t);
  return [
    Math.round(lerp(a[0], b[0], u)),
    Math.round(lerp(a[1], b[1], u)),
    Math.round(lerp(a[2], b[2], u)),
  ];
}

export function rgbCss(rgb: RgbTuple, alpha = 1): string {
  return alpha >= 1
    ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
    : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

/**
 * Computes the shared normalized journey state for a transition between
 * section index `from` and `to` given scroll progress `p` in [0, 1].
 */
export function sampleJourney(p: number): JourneySample {
  const progress = clamp(p);
  const unfold = range(progress, 0.0, 0.3);
  const reveal = smoothstep(range(progress, 0.02, 0.08));
  const pan = cubicInOut(progress);
  const isolate = smoothstep(range(progress, 0.5, 1.0));
  const context = reveal * (1 - isolate);
  const colour = smoothstep(range(progress, 0.11, 0.63));
  return { progress, unfold, reveal, pan, isolate, context, colour };
}

export interface SectionPalette {
  name: string;
  accent: RgbTuple;
  bg: RgbTuple;
}

export const EXPO_PALETTES: SectionPalette[] = [
  { name: 'Cobalt', accent: [56, 189, 248], bg: [6, 14, 38] },     // Blue / Cyan
  { name: 'Violet', accent: [167, 139, 250], bg: [18, 10, 42] },   // Purple
  { name: 'Rose', accent: [244, 114, 182], bg: [32, 8, 28] },      // Pink
  { name: 'Amber', accent: [251, 146, 60], bg: [30, 14, 6] },      // Orange
  { name: 'Slate', accent: [148, 163, 184], bg: [10, 14, 22] },    // Monochrome
];

export function sampleSectionPalette(
  sectionFloatIndex: number,
  palettes: SectionPalette[] = EXPO_PALETTES
): { accent: RgbTuple; bg: RgbTuple } {
  const n = palettes.length;
  const clamped = Math.max(0, sectionFloatIndex);
  const i0 = Math.floor(clamped) % n;
  const i1 = (i0 + 1) % n;
  const frac = smoothstep(range(clamped - Math.floor(clamped), 0.11, 0.63));
  return {
    accent: mixRgb(palettes[i0].accent, palettes[i1].accent, frac),
    bg: mixRgb(palettes[i0].bg, palettes[i1].bg, frac),
  };
}
