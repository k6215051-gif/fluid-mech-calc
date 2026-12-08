import { describe, expect, it } from 'vitest';
import { calculatePump, PUMP_DEFAULTS } from '../pumps';
import { calculateCompressor, COMPRESSOR_DEFAULTS } from '../compressor';
import { calculateBlower, BLOWER_DEFAULTS } from '../blower';
import { calculateReynolds, REYNOLDS_DEFAULTS } from '../reynolds';

describe('Machines & Reynolds Calculation Engine', () => {
  it('computes Single-Stage Centrifugal Pump parameters and Ns', () => {
    const res = calculatePump('single-stage', PUMP_DEFAULTS['single-stage']);
    expect(res.valid).toBe(true);
    const H = 10 * 1.2 + 0.0136 * 240;
    const Qa = (0.125 * 0.1) / 22;
    const IP = (5 * 3600 * 0.8 * 0.7) / (600 * 19);
    const OP = (9810 * Qa * H) / 1000;
    const eta = (OP / IP) * 100;
    const Ns = (2880 * Math.sqrt(Qa)) / Math.pow(H, 0.75);

    expect(res.outputs.H).toBeCloseTo(H, 6);
    expect(res.outputs.Qa).toBeCloseTo(Qa, 8);
    expect(res.outputs.IP).toBeCloseTo(IP, 6);
    expect(res.outputs.OP).toBeCloseTo(OP, 6);
    expect(res.outputs.eta).toBeCloseTo(eta, 6);
    expect(res.outputs.Ns).toBeCloseTo(Ns, 6);
  });

  it('computes Multi-Stage Pump using P2 only and omits Ns', () => {
    const res = calculatePump('multi-stage', PUMP_DEFAULTS['multi-stage']);
    expect(res.valid).toBe(true);
    expect(res.outputs.H).toBeCloseTo(10 * 2.2 + 0.0136 * 210, 6);
    expect(res.outputs.Ns).toBeUndefined();
  });

  it('computes Reciprocating Pump with C=200 and warns if efficiency > 100%', () => {
    const res = calculatePump('reciprocating', PUMP_DEFAULTS.reciprocating);
    expect(res.valid).toBe(true);
    expect(res.outputs.Ns).toBeDefined();

    const overEff = calculatePump('reciprocating', { ...PUMP_DEFAULTS.reciprocating, P: 12, T: 200 });
    expect(overEff.valid).toBe(true);
    expect(Number(overEff.outputs.eta)).toBeGreaterThan(100);
    expect(overEff.issues.some((i) => i.severity === 'warning')).toBe(true);
  });

  it('computes Two-Stage Air Compressor using 98066.5 Pa per kg/cm2 and W=12.684', () => {
    const res = calculateCompressor(COMPRESSOR_DEFAULTS);
    expect(res.valid).toBe(true);
    const hw_m = (115 - 75) / 1000;
    const ha = (hw_m * (1000 - 1.293)) / 1.293;
    const a = (Math.PI * 0.02 * 0.02) / 4;
    const Qa = 0.64 * a * Math.sqrt(2 * 9.81 * ha);
    const Qth = ((Math.PI * 0.07 * 0.07) / 4) * 0.085 * (450 / 60);
    const Ha = (4.5 * 98066.5) / (1.293 * 9.81);
    const IP = (3600 * 5 * 0.75) / (200 * 26);
    const OP = (12.684 * Qa * Ha) / 1000;

    expect(res.outputs.ha).toBeCloseTo(ha, 6);
    expect(res.outputs.Qa).toBeCloseTo(Qa, 8);
    expect(res.outputs.Qth).toBeCloseTo(Qth, 8);
    expect(res.outputs.Ha).toBeCloseTo(Ha, 4);
    expect(res.outputs.IP).toBeCloseTo(IP, 6);
    expect(res.outputs.OP).toBeCloseTo(OP, 6);
    expect(res.outputs.etaO).toBeCloseTo((OP / IP) * 100, 6);
    expect(res.outputs.etaVol).toBeCloseTo((Qa / Qth) * 100, 6);
  });

  it('computes Centrifugal Air Blower parameters', () => {
    const res = calculateBlower(BLOWER_DEFAULTS);
    expect(res.valid).toBe(true);
    const ha = (0.042 * (1000 - 1.293)) / 1.293;
    const hpa = (0.024 * (1000 - 1.293)) / 1.293;
    const V = 0.95 * Math.sqrt(2 * 9.81 * hpa);
    const Qa = 0.12 * V;
    const IP = (3600 * 5 * 0.7) / (200 * 22);
    const OP = (12.684 * Qa * ha) / 1000;
    expect(res.outputs.Qa).toBeCloseTo(Qa, 6);
    expect(res.outputs.eta).toBeCloseTo((OP / IP) * 100, 6);
  });

  it('computes Reynolds Number and dual Lab vs ANSYS regime classification', () => {
    const resDefault = calculateReynolds(REYNOLDS_DEFAULTS);
    expect(resDefault.valid).toBe(true);
    // (1 * 1 * 0.2) / 2e-3 = 100
    expect(resDefault.outputs.Re).toBeCloseTo(100, 6);
    expect(resDefault.outputs.nu).toBeCloseTo(0.002, 8);
    expect(resDefault.outputs.f).toBeCloseTo(0.16, 6);
    expect(resDefault.outputs.lOverD).toBeCloseTo(40, 6);
    expect(resDefault.outputs.labRegime).toBe('Laminar');
    expect(resDefault.outputs.ansysRegime).toBe('Laminar');

    const boundary = calculateReynolds({ ...REYNOLDS_DEFAULTS, V: 20.5 });
    // Re = 2050 -> Lab Transition, ANSYS Laminar
    expect(boundary.outputs.Re).toBeCloseTo(2050, 4);
    expect(boundary.outputs.labRegime).toBe('Transition');
    expect(boundary.outputs.ansysRegime).toBe('Laminar');
  });

  it('guards against negative sqrt and division by zero in compressor, blower, and pumps', () => {
    const compNegHw = calculateCompressor({ ...COMPRESSOR_DEFAULTS, h1: 50, h2: 100 });
    expect(compNegHw.valid).toBe(false);

    const compZeroT = calculateCompressor({ ...COMPRESSOR_DEFAULTS, T: 0 });
    expect(compZeroT.valid).toBe(false);

    const blowerZeroT = calculateBlower({ ...BLOWER_DEFAULTS, T: 0 });
    expect(blowerZeroT.valid).toBe(false);

    const pumpZeroT = calculatePump('single-stage', { ...PUMP_DEFAULTS['single-stage'], t: 0 });
    expect(pumpZeroT.valid).toBe(false);

    const reZeroMu = calculateReynolds({ ...REYNOLDS_DEFAULTS, mu: 0 });
    expect(reZeroMu.valid).toBe(false);
  });
});
