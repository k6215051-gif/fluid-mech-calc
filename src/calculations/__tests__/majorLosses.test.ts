import { describe, expect, it } from 'vitest';
import { calculateMajorLosses, classifyFlowRegime, MAJOR_LOSSES_DEFAULTS } from '../majorLosses';

describe('Major Losses Calculation Engine', () => {
  it('computes major losses accurately for default 27 mm pipe', () => {
    const res = calculateMajorLosses({ ...MAJOR_LOSSES_DEFAULTS });
    expect(res.valid).toBe(true);

    // hf = (185 - 145) * 12.6 / 1000 = 0.504 m
    expect(res.outputs.hf).toBeCloseTo(0.504, 6);
    // Q = 0.125 * 0.1 / 32 = 0.000390625 m^3/s
    expect(res.outputs.Q).toBeCloseTo(0.000390625, 9);
    const d_m = 0.027;
    const a = (Math.PI * d_m * d_m) / 4;
    const V = 0.000390625 / a;
    expect(res.outputs.a).toBeCloseTo(a, 8);
    expect(res.outputs.V).toBeCloseTo(V, 6);
    expect(res.outputs.V2).toBeCloseTo(V * V, 6);

    const fExpected = (2 * 9.81 * d_m * 0.504) / (4 * 1.5 * V * V);
    expect(res.outputs.f).toBeCloseTo(fExpected, 6);

    const ReExpected = (1000 * V * d_m) / 0.001;
    expect(res.outputs.Re).toBeCloseTo(ReExpected, 4);
    expect(res.outputs.regime).toBe('Turbulent');
    expect(res.outputs.f_laminar).toBeCloseTo(16 / ReExpected, 6);
    expect(res.outputs.f_smooth).toBeCloseTo(0.0791 / Math.pow(ReExpected, 0.25), 6);

    const invSqrt4f = 2 * Math.log10((d_m / 2) / 0.00015) + 1.74;
    expect(res.outputs.f_rough).toBeCloseTo(1 / (4 * invSqrt4f * invSqrt4f), 6);
  });

  it('classifies laminar, transition, and turbulent regimes properly', () => {
    expect(classifyFlowRegime(1500)).toBe('Laminar');
    expect(classifyFlowRegime(2000)).toBe('Transition');
    expect(classifyFlowRegime(3500)).toBe('Transition');
    expect(classifyFlowRegime(4001)).toBe('Turbulent');
  });

  it('rejects zero time or zero diameter', () => {
    const resZeroT = calculateMajorLosses({ ...MAJOR_LOSSES_DEFAULTS, t: 0 });
    expect(resZeroT.valid).toBe(false);
    expect(resZeroT.issues.some((i) => i.severity === 'error')).toBe(true);

    const resZeroD = calculateMajorLosses({ ...MAJOR_LOSSES_DEFAULTS, d: 0 });
    expect(resZeroD.valid).toBe(false);
  });
});
