import { GLOBAL_CONSTANTS, hh, tankDischarge } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { checkCoefficientLimit, requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export type FlowMeterType = 'venturimeter' | 'orifice-meter' | 'flow-nozzle';

export const FLOW_METER_DEFAULTS: Record<
  FlowMeterType,
  { d1: number; d2: number; h1: number; h2: number; t: number; A: number; R: number; g: number }
> = {
  venturimeter: { d1: 25, d2: 15, h1: 210, h2: 130, t: 24, A: 0.125, R: 0.1, g: GLOBAL_CONSTANTS.g },
  'orifice-meter': { d1: 25, d2: 12.5, h1: 235, h2: 115, t: 31, A: 0.125, R: 0.1, g: GLOBAL_CONSTANTS.g },
  'flow-nozzle': { d1: 25, d2: 14, h1: 220, h2: 125, t: 26, A: 0.125, R: 0.1, g: GLOBAL_CONSTANTS.g },
};

const METER_LABELS: Record<FlowMeterType, { name: string; throatLabel: string }> = {
  venturimeter: { name: 'Venturimeter', throatLabel: 'Throat' },
  'orifice-meter': { name: 'Orifice Meter', throatLabel: 'Orifice' },
  'flow-nozzle': { name: 'Flow Nozzle', throatLabel: 'Nozzle Throat' },
};

export function calculateFlowMeter(
  meterType: FlowMeterType,
  raw: Record<string, number | string>
): CalculationResult {
  const issues: ValidationIssue[] = [];
  const meta = METER_LABELS[meterType];

  const d1 = requireFinite(Number(raw.d1), 'd1', 'Inlet pipe diameter (d1)', issues);
  const d2 = requireFinite(Number(raw.d2), 'd2', `${meta.throatLabel} diameter (d2)`, issues);
  const h1 = requireFinite(Number(raw.h1), 'h1', 'Manometer reading h1', issues);
  const h2 = requireFinite(Number(raw.h2), 'h2', 'Manometer reading h2', issues);
  const t = requireFinite(Number(raw.t), 't', 'Time for tank rise (t)', issues);
  const A = requireFinite(Number(raw.A), 'A', 'Collecting tank area (A)', issues);
  const R = requireFinite(Number(raw.R), 'R', 'Collecting tank rise (R)', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);

  const ok =
    requirePositive(d1, 'd1', 'Inlet diameter (d1)', issues) &&
    requirePositive(d2, 'd2', `${meta.throatLabel} diameter (d2)`, issues) &&
    h1 !== null &&
    h2 !== null &&
    requirePositive(t, 't', 'Time (t)', issues) &&
    requirePositive(A, 'A', 'Tank area (A)', issues) &&
    requirePositive(R, 'R', 'Tank rise (R)', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues);

  if (!ok || d1 === null || d2 === null || h1 === null || h2 === null || t === null || A === null || R === null || g === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Coefficient of Discharge (Cd)',
      summaryValue: 'Invalid input',
    };
  }

  if (d2 >= d1) {
    issues.push({
      id: 'diameter-ratio-error',
      severity: 'error',
      field: 'd2',
      message: `${meta.throatLabel} diameter d2 (${d2} mm) must be strictly smaller than inlet diameter d1 (${d1} mm) so A1² - A2² > 0.`,
    });
  }

  const h = hh(h1, h2);
  if (h < 0) {
    issues.push({
      id: 'negative-head',
      severity: 'error',
      field: 'h1',
      message: `Differential head h = ${formatSigFigs(h)} m is negative (h1 < h2), which creates a negative square-root argument in √(2gh).`,
    });
  } else if (h === 0) {
    issues.push({
      id: 'zero-head',
      severity: 'error',
      field: 'h1',
      message: 'Differential head h = 0 m produces Qth = 0 and division by zero in Cd = Qa / Qth.',
    });
  }

  if (issues.some((i) => i.severity === 'error')) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Coefficient of Discharge (Cd)',
      summaryValue: 'Check errors',
    };
  }

  const d1_m = d1 / 1000;
  const d2_m = d2 / 1000;
  const beta = d2 / d1;
  const A1 = (Math.PI * d1_m * d1_m) / 4;
  const A2 = (Math.PI * d2_m * d2_m) / 4;
  const Qth = A1 * A2 * Math.sqrt((2 * g * h) / (A1 * A1 - A2 * A2));
  const Qa = tankDischarge(A, R, t);
  const Cd = Qa / Qth;

  checkCoefficientLimit(Cd, 'Cd', 1.0, issues);

  const metrics: OutputMetric[] = [
    { key: 'Cd', label: 'Coefficient of Discharge', symbol: 'C_d', value: Cd, formattedValue: formatSigFigs(Cd), unit: '—', isPrimary: true, status: Cd > 1 || Cd <= 0 ? 'warning' : 'success' },
    { key: 'Qa', label: 'Actual Discharge', symbol: 'Q_a', value: Qa, formattedValue: formatSigFigs(Qa), unit: 'm³/s', isPrimary: true },
    { key: 'Qth', label: 'Theoretical Discharge', symbol: 'Q_{th}', value: Qth, formattedValue: formatSigFigs(Qth), unit: 'm³/s', isPrimary: true },
    { key: 'beta', label: 'Diameter Ratio (d₂ / d₁)', symbol: 'd₂/d₁', value: beta, formattedValue: formatSigFigs(beta), unit: '—', isPrimary: true },
    { key: 'h', label: 'Differential Water Head', symbol: 'h', value: h, formattedValue: formatSigFigs(h), unit: 'm of H₂O' },
    { key: 'A1', label: 'Inlet Cross-Sectional Area', symbol: 'A₁', value: A1, formattedValue: formatSigFigs(A1), unit: 'm²' },
    { key: 'A2', label: `${meta.throatLabel} Area`, symbol: 'A₂', value: A2, formattedValue: formatSigFigs(A2), unit: 'm²' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'flow-head',
      title: '1. Differential Pressure Head (h)',
      equationLatex: 'h = \\frac{(h_1 - h_2) \\times 12.6}{1000}',
      substitutedLatex: `h = \\frac{(${formatLatexNum(h1)} - ${formatLatexNum(h2)}) \\times 12.6}{1000} = ${formatLatexNum(h)}\\text{ m}`,
      calculationSteps: [
        `h = (${formatSigFigs(h1)} - ${formatSigFigs(h2)}) × 12.6 / 1000 = ${formatSigFigs(h)} m of water`,
      ],
      variables: [
        { symbol: 'h₁', latexSymbol: 'h_1', description: 'Upstream manometer reading', unit: 'mm Hg', value: formatSigFigs(h1) },
        { symbol: 'h₂', latexSymbol: 'h_2', description: 'Throat manometer reading', unit: 'mm Hg', value: formatSigFigs(h2) },
      ],
      finalValue: formatSigFigs(h),
      unit: 'm',
    },
    {
      id: 'flow-areas',
      title: '2. Cross-Sectional Areas & Diameter Ratio',
      equationLatex: 'A_1 = \\frac{\\pi d_1^2}{4}, \\quad A_2 = \\frac{\\pi d_2^2}{4}, \\quad \\beta = \\frac{d_2}{d_1}',
      substitutedLatex: `A_1 = ${formatLatexNum(A1)}\\text{ m}^2, \\quad A_2 = ${formatLatexNum(A2)}\\text{ m}^2, \\quad \\frac{d_2}{d_1} = ${formatLatexNum(beta)}`,
      calculationSteps: [
        `d₁ = ${formatSigFigs(d1)} mm = ${formatSigFigs(d1_m)} m → A₁ = π(${formatSigFigs(d1_m)})² / 4 = ${formatSigFigs(A1)} m²`,
        `d₂ = ${formatSigFigs(d2)} mm = ${formatSigFigs(d2_m)} m → A₂ = π(${formatSigFigs(d2_m)})² / 4 = ${formatSigFigs(A2)} m²`,
        `d₂ / d₁ = ${formatSigFigs(d2)} / ${formatSigFigs(d1)} = ${formatSigFigs(beta)}`,
      ],
      variables: [
        { symbol: 'd₁', latexSymbol: 'd_1', description: 'Inlet pipe diameter', unit: 'mm', value: formatSigFigs(d1) },
        { symbol: 'd₂', latexSymbol: 'd_2', description: `${meta.throatLabel} diameter`, unit: 'mm', value: formatSigFigs(d2) },
      ],
      finalValue: formatSigFigs(beta),
      unit: 'd₂/d₁',
    },
    {
      id: 'flow-Qth',
      title: '3. Theoretical Discharge (Qth)',
      equationLatex: 'Q_{th} = \\frac{A_1 A_2 \\sqrt{2gh}}{\\sqrt{A_1^2 - A_2^2}}',
      substitutedLatex: `Q_{th} = ${formatLatexNum(A1)} \\times ${formatLatexNum(A2)} \\times \\sqrt{\\frac{2 \\times ${formatLatexNum(g)} \\times ${formatLatexNum(h)}}{(${formatLatexNum(A1)})^2 - (${formatLatexNum(A2)})^2}} = ${formatLatexNum(Qth)}\\text{ m}^3/\\text{s}`,
      calculationSteps: [
        `A₁² - A₂² = ${formatSigFigs(A1 * A1 - A2 * A2)} m⁴`,
        `2gh = 2 × ${formatSigFigs(g)} × ${formatSigFigs(h)} = ${formatSigFigs(2 * g * h)} m²/s²`,
        `Q_th = ${formatSigFigs(Qth)} m³/s`,
      ],
      variables: [
        { symbol: 'A₁', latexSymbol: 'A_1', description: 'Inlet area', unit: 'm²', value: formatSigFigs(A1) },
        { symbol: 'A₂', latexSymbol: 'A_2', description: `${meta.throatLabel} area`, unit: 'm²', value: formatSigFigs(A2) },
        { symbol: 'h', latexSymbol: 'h', description: 'Water head difference', unit: 'm', value: formatSigFigs(h) },
      ],
      finalValue: formatSigFigs(Qth),
      unit: 'm³/s',
    },
    {
      id: 'flow-Qa-Cd',
      title: '4. Actual Discharge & Coefficient of Discharge (Cd)',
      equationLatex: 'Q_a = \\frac{A \\cdot R}{t}, \\quad C_d = \\frac{Q_a}{Q_{th}}',
      substitutedLatex: `Q_a = \\frac{${formatLatexNum(A)} \\times ${formatLatexNum(R)}}{${formatLatexNum(t)}} = ${formatLatexNum(Qa)}\\text{ m}^3/\\text{s}, \\quad C_d = \\frac{${formatLatexNum(Qa)}}{${formatLatexNum(Qth)}} = ${formatLatexNum(Cd)}`,
      calculationSteps: [
        `Q_a = (${formatSigFigs(A)} × ${formatSigFigs(R)}) / ${formatSigFigs(t)} = ${formatSigFigs(Qa)} m³/s`,
        `C_d = ${formatSigFigs(Qa)} / ${formatSigFigs(Qth)} = ${formatSigFigs(Cd)}`,
      ],
      variables: [
        { symbol: 'A', latexSymbol: 'A', description: 'Collecting tank area', unit: 'm²', value: formatSigFigs(A) },
        { symbol: 'R', latexSymbol: 'R', description: 'Water rise in tank', unit: 'm', value: formatSigFigs(R) },
        { symbol: 't', latexSymbol: 't', description: 'Collection time', unit: 's', value: formatSigFigs(t) },
      ],
      finalValue: formatSigFigs(Cd),
      unit: 'dimensionless',
    },
  ];

  return {
    valid: true,
    outputs: {
      h,
      A1,
      A2,
      beta,
      Qth,
      Qa,
      Cd,
    },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Coefficient of Discharge (Cd)',
    summaryValue: formatSigFigs(Cd),
  };
}
