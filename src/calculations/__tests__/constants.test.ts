import { describe, expect, it } from 'vitest';
import { GLOBAL_CONSTANTS, hh, tankDischarge } from '../constants';
import { formatSigFigs } from '../format';

describe('Global Constants & Helper Equations', () => {
  it('defines exact manual constants', () => {
    expect(GLOBAL_CONSTANTS.g).toBe(9.81);
    expect(GLOBAL_CONSTANTS.rho_water).toBe(1000);
    expect(GLOBAL_CONSTANTS.rho_air).toBe(1.293);
    expect(GLOBAL_CONSTANTS.S_m).toBe(13.6);
    expect(GLOBAL_CONSTANTS.S_w).toBe(1);
    expect(GLOBAL_CONSTANTS.mercuryToWaterFactor).toBe(12.6);
    expect(GLOBAL_CONSTANTS.paPerKgCm2).toBe(98066.5);
    expect(GLOBAL_CONSTANTS.atmPressureKpa).toBe(101.325);
  });

  it('computes hh(h1, h2) in meters of water', () => {
    expect(hh(200, 100)).toBeCloseTo(1.26, 6);
    expect(hh(150, 150)).toBe(0);
    expect(hh(100, 120)).toBeCloseTo(-0.252, 6);
  });

  it('computes tank discharge Q = A * R / t', () => {
    expect(tankDischarge(0.125, 0.1, 25)).toBeCloseTo(0.0005, 8);
    expect(Number.isNaN(tankDischarge(0.125, 0.1, 0))).toBe(true);
  });

  it('formats outputs to 4 significant figures', () => {
    expect(formatSigFigs(0.00051234)).toBe('0.0005123');
    expect(formatSigFigs(123.456)).toBe('123.5');
    expect(formatSigFigs(0)).toBe('0');
    expect(formatSigFigs(NaN)).toBe('—');
  });
});
