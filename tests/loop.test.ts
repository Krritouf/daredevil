import { describe, expect, it } from 'vitest';
import { FixedStepper } from '../src/engine/loop';

describe('fixed step loop', () => {
  it('runs one step per elapsed step and keeps the leftover', () => {
    const s = new FixedStepper(0.01);
    let n = 0;
    const alpha = s.advance(0.035, () => n++);
    expect(n).toBe(3);
    expect(alpha).toBeCloseTo(0.5);
    s.advance(0.005, () => n++);
    expect(n).toBe(4);
  });

  it('caps a long stall instead of catching up for seconds', () => {
    const s = new FixedStepper(1 / 64, 0.25); // exact in binary, so exactly 16 steps
    let n = 0;
    s.advance(10, () => n++);
    expect(n).toBe(16);
  });

  it('ignores time going backwards', () => {
    const s = new FixedStepper(0.01);
    let n = 0;
    s.advance(-1, () => n++);
    expect(n).toBe(0);
  });
});
