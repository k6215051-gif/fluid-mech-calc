import { describe, expect, it } from 'vitest';
import { calculateImpactOfJet, IMPACT_JET_DEFAULTS } from '../impactOfJet';

describe('Impact of Jet Calculation Engine', () => {
  it('computes flat vane force in kgf and Ci', () => {
    const res = calculateImpactOfJet('flat', IMPACT_JET_DEFAULTS.flat);
    expect(res.valid).toBe(true);
    const A = (Math.PI * 0.008 * 0.008) / 4;
    const V = (30 * 1e-3) / (60 * A);
    const Fth = (1000 * A * V * V) / 9.81;
    expect(res.outputs.A).toBeCloseTo(A, 10);
    expect(res.outputs.V).toBeCloseTo(V, 6);
    expect(res.outputs.Fth).toBeCloseTo(Fth, 6);
    expect(res.outputs.Ci).toBeCloseTo(0.48 / Fth, 6);
  });

  it('computes inclined vane force with sin(theta) factor', () => {
    const res = calculateImpactOfJet('inclined', IMPACT_JET_DEFAULTS.inclined);
    expect(res.valid).toBe(true);
    const A = (Math.PI * 0.008 * 0.008) / 4;
    const V = (30 * 1e-3) / (60 * A);
    const Fth = ((1000 * A * V * V) / 9.81) * Math.sin((60 * Math.PI) / 180);
    expect(res.outputs.Fth).toBeCloseTo(Fth, 6);
  });

  it('computes hemispherical vane force with 2x multiplier', () => {
    const res = calculateImpactOfJet('hemispherical', IMPACT_JET_DEFAULTS.hemispherical);
    expect(res.valid).toBe(true);
    const A = (Math.PI * 0.008 * 0.008) / 4;
    const V = (30 * 1e-3) / (60 * A);
    const Fth = (2 * 1000 * A * V * V) / 9.81;
    expect(res.outputs.Fth).toBeCloseTo(Fth, 6);
  });

  it('warns if Ci > 1.0', () => {
    const res = calculateImpactOfJet('flat', { ...IMPACT_JET_DEFAULTS.flat, Fa: 5 });
    expect(res.valid).toBe(true);
    expect(Number(res.outputs.Ci)).toBeGreaterThan(1);
    expect(res.issues.some((i) => i.severity === 'warning')).toBe(true);
  });
});
