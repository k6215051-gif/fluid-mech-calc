import { describe, expect, it } from 'vitest';
import { calculateFlowMeter, FLOW_METER_DEFAULTS } from '../flowMeasurement';
import { calculateRectangularNotch, calculateVNotch, RECT_NOTCH_DEFAULTS, V_NOTCH_DEFAULTS } from '../notches';

describe('Flow Measurement & Notches Calculation Engine', () => {
  it('computes Venturimeter Cd, Qa, Qth, and d2/d1', () => {
    const res = calculateFlowMeter('venturimeter', FLOW_METER_DEFAULTS.venturimeter);
    expect(res.valid).toBe(true);
    expect(res.outputs.beta).toBeCloseTo(15 / 25, 6);
    expect(res.outputs.h).toBeCloseTo(((210 - 130) * 12.6) / 1000, 6);
    const A1 = (Math.PI * 0.025 * 0.025) / 4;
    const A2 = (Math.PI * 0.015 * 0.015) / 4;
    const h = 1.008;
    const Qth = A1 * A2 * Math.sqrt((2 * 9.81 * h) / (A1 * A1 - A2 * A2));
    const Qa = (0.125 * 0.1) / 24;
    expect(res.outputs.Qth).toBeCloseTo(Qth, 8);
    expect(res.outputs.Qa).toBeCloseTo(Qa, 8);
    expect(res.outputs.Cd).toBeCloseTo(Qa / Qth, 6);
  });

  it('blocks d2 >= d1 and negative manometer head difference', () => {
    const badDia = calculateFlowMeter('orifice-meter', {
      ...FLOW_METER_DEFAULTS['orifice-meter'],
      d2: 25,
    });
    expect(badDia.valid).toBe(false);

    const negHead = calculateFlowMeter('flow-nozzle', {
      ...FLOW_METER_DEFAULTS['flow-nozzle'],
      h1: 100,
      h2: 150,
    });
    expect(negHead.valid).toBe(false);
  });

  it('warns when Cd exceeds 1.0', () => {
    const highCd = calculateFlowMeter('venturimeter', {
      ...FLOW_METER_DEFAULTS.venturimeter,
      t: 2, // artificially tiny time -> huge Qa
    });
    expect(highCd.valid).toBe(true);
    expect(Number(highCd.outputs.Cd)).toBeGreaterThan(1);
    expect(highCd.issues.some((i) => i.severity === 'warning')).toBe(true);
  });

  it('computes V-Notch Qth = (8/15)*sqrt(2g)*H^(5/2)*tan(theta/2)', () => {
    const res = calculateVNotch({ ...V_NOTCH_DEFAULTS, H: 100, theta: 60, t: 30 });
    expect(res.valid).toBe(true);
    const QthExp = (8 / 15) * Math.sqrt(2 * 9.81) * Math.pow(0.1, 2.5) * Math.tan(Math.PI / 6);
    expect(res.outputs.Qth).toBeCloseTo(QthExp, 8);
    expect(res.outputs.Cd).toBeCloseTo((0.125 * 0.1) / 30 / QthExp, 6);
  });

  it('computes Rectangular Notch Qth = (2/3)*L*sqrt(2g)*H^(3/2)', () => {
    const res = calculateRectangularNotch({ ...RECT_NOTCH_DEFAULTS, H: 60, L: 150, t: 20 });
    expect(res.valid).toBe(true);
    const QthExp = (2 / 3) * 0.15 * Math.sqrt(2 * 9.81) * Math.pow(0.06, 1.5);
    expect(res.outputs.Qth).toBeCloseTo(QthExp, 8);
    expect(res.outputs.Cd).toBeCloseTo((0.125 * 0.1) / 20 / QthExp, 6);
  });
});
