import { describe, expect, it } from 'vitest';
import { calculateMinorLosses, MINOR_LOSSES_DEFAULTS } from '../minorLosses';

describe('Minor Losses Calculation Engine', () => {
  it('computes minor head loss using (h1 - h2)(Sm/Sw - 1)', () => {
    const res = calculateMinorLosses({ ...MINOR_LOSSES_DEFAULTS, h1: 162, h2: 148 });
    expect(res.valid).toBe(true);
    expect(res.outputs.deltaH).toBeCloseTo(14, 6);
    expect(res.outputs.factor).toBeCloseTo(12.6, 6);
    expect(res.outputs.hL_mm).toBeCloseTo(176.4, 6);
    expect(res.outputs.hL_m).toBeCloseTo(0.1764, 6);
  });

  it('warns without modifying inputs when h1 < h2', () => {
    const res = calculateMinorLosses({ ...MINOR_LOSSES_DEFAULTS, h1: 140, h2: 160 });
    expect(res.valid).toBe(true);
    expect(res.outputs.deltaH).toBe(-20);
    expect(res.issues.some((i) => i.severity === 'warning')).toBe(true);
  });
});
