export const clamp = (v: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const range = (v: number, a: number, b: number): number =>
  clamp((v - a) / (b - a));

export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
