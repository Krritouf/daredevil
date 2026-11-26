export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Triangle wave: 0 at t = 0, 1 at t = 1, back to 0 at t = 2, and so on. */
export function tri(t: number): number {
  const m = ((t % 2) + 2) % 2;
  return 1 - Math.abs(m - 1);
}

export const DEG = Math.PI / 180;
