import { GLOBAL_CONSTANTS, tankDischarge } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { checkCoefficientLimit, requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export const V_NOTCH_DEFAULTS = {
  H: 85, // mm
  theta: 60, // degrees
  t: 38, // s
  A: 0.125, // m^2
  R: 0.1, // m
  g: GLOBAL_CONSTANTS.g,
};

export const RECT_NOTCH_DEFAULTS = {
  H: 65, // mm
  L: 150, // mm
  t: 18, // s
  A: 0.125, // m^2
  R: 0.1, // m
  g: GLOBAL_CONSTANTS.g,
};

export function calculateVNotch(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const H_mm = requireFinite(Number(raw.H), 'H', 'Head over crest (H)', issues);
  const thetaDeg = requireFinite(Number(raw.theta), 'theta', 'Notch angle (θ)', issues);
  const t = requireFinite(Number(raw.t), 't', 'Time for rise (t)', issues);
  const A = requireFinite(Number(raw.A), 'A', 'Tank area (A)', issues);
  const R = requireFinite(Number(raw.R), 'R', 'Tank rise (R)', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);

  const ok =
    requirePositive(H_mm, 'H', 'Head over crest (H)', issues) &&
    requirePositive(thetaDeg, 'theta', 'Notch angle (θ)', issues) &&
    requirePositive(t, 't', 'Time for rise (t)', issues) &&
    requirePositive(A, 'A', 'Tank area (A)', issues) &&
    requirePositive(R, 'R', 'Tank rise (R)', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues);

  if (!ok || H_mm === null || thetaDeg === null || t === null || A === null || R === null || g === null) {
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

  if (thetaDeg >= 180) {
    issues.push({
      id: 'invalid-theta',
      severity: 'error',
      field: 'theta',
      message: 'Notch angle θ must be strictly less than 180°.',
    });
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Coefficient of Discharge (Cd)',
      summaryValue: 'Invalid θ',
    };
  }

  const H_m = H_mm / 1000;
  const halfAngleRad = ((thetaDeg / 2) * Math.PI) / 180;
  const tanHalf = Math.tan(halfAngleRad);
  const Qth = (8 / 15) * Math.sqrt(2 * g) * Math.pow(H_m, 2.5) * tanHalf;
  const Qa = tankDischarge(A, R, t);
  const Cd = Qa / Qth;

  checkCoefficientLimit(Cd, 'Cd', 1.0, issues);

  const metrics: OutputMetric[] = [
    { key: 'Cd', label: 'Coefficient of Discharge', symbol: 'C_d', value: Cd, formattedValue: formatSigFigs(Cd), unit: '—', isPrimary: true, status: Cd > 1 || Cd <= 0 ? 'warning' : 'success' },
    { key: 'Qa', label: 'Actual Discharge', symbol: 'Q_a', value: Qa, formattedValue: formatSigFigs(Qa), unit: 'm³/s', isPrimary: true },
    { key: 'Qth', label: 'Theoretical Discharge', symbol: 'Q_{th}', value: Qth, formattedValue: formatSigFigs(Qth), unit: 'm³/s', isPrimary: true },
    { key: 'H_m', label: 'Head Over Crest', symbol: 'H', value: H_m, formattedValue: formatSigFigs(H_m), unit: 'm', isPrimary: true },
    { key: 'tanHalf', label: 'tan(θ/2)', symbol: 'tan(θ/2)', value: tanHalf, formattedValue: formatSigFigs(tanHalf), unit: '—' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'vnotch-qth',
      title: '1. Theoretical Discharge for V-Notch (Qth)',
      equationLatex: 'Q_{th} = \\frac{8}{15} \\sqrt{2g} \\, H^{5/2} \\tan\\left(\\frac{\\theta}{2}\\right)',
      substitutedLatex: `Q_{th} = \\frac{8}{15} \\sqrt{2 \\times ${formatLatexNum(g)}} \\times (${formatLatexNum(H_m)})^{2.5} \\times \\tan(${formatLatexNum(thetaDeg / 2)}^\\circ) = ${formatLatexNum(Qth)}\\text{ m}^3/\\text{s}`,
      calculationSteps: [
        `H = ${formatSigFigs(H_mm)} mm = ${formatSigFigs(H_m)} m`,
        `tan(${formatSigFigs(thetaDeg)}° / 2) = tan(${formatSigFigs(thetaDeg / 2)}°) = ${formatSigFigs(tanHalf)}`,
        `Q_th = (8/15) × ${formatSigFigs(Math.sqrt(2 * g))} × ${formatSigFigs(Math.pow(H_m, 2.5))} × ${formatSigFigs(tanHalf)} = ${formatSigFigs(Qth)} m³/s`,
      ],
      variables: [
        { symbol: 'H', latexSymbol: 'H', description: 'Head over V-notch crest', unit: 'm', value: formatSigFigs(H_m) },
        { symbol: 'θ', latexSymbol: '\\theta', description: 'Included notch angle', unit: 'deg', value: formatSigFigs(thetaDeg) },
        { symbol: 'g', latexSymbol: 'g', description: 'Acceleration due to gravity', unit: 'm/s²', value: formatSigFigs(g) },
      ],
      finalValue: formatSigFigs(Qth),
      unit: 'm³/s',
    },
    {
      id: 'vnotch-cd',
      title: '2. Actual Discharge & Coefficient of Discharge',
      equationLatex: 'Q_a = \\frac{A \\cdot R}{t}, \\quad C_d = \\frac{Q_a}{Q_{th}}',
      substitutedLatex: `Q_a = \\frac{${formatLatexNum(A)} \\times ${formatLatexNum(R)}}{${formatLatexNum(t)}} = ${formatLatexNum(Qa)}\\text{ m}^3/\\text{s}, \\quad C_d = \\frac{${formatLatexNum(Qa)}}{${formatLatexNum(Qth)}} = ${formatLatexNum(Cd)}`,
      calculationSteps: [
        `Q_a = (${formatSigFigs(A)} × ${formatSigFigs(R)}) / ${formatSigFigs(t)} = ${formatSigFigs(Qa)} m³/s`,
        `C_d = ${formatSigFigs(Qa)} / ${formatSigFigs(Qth)} = ${formatSigFigs(Cd)}`,
      ],
      variables: [
        { symbol: 'A', latexSymbol: 'A', description: 'Collecting tank area', unit: 'm²', value: formatSigFigs(A) },
        { symbol: 'R', latexSymbol: 'R', description: 'Water rise in tank', unit: 'm', value: formatSigFigs(R) },
        { symbol: 't', latexSymbol: 't', description: 'Time for rise', unit: 's', value: formatSigFigs(t) },
      ],
      finalValue: formatSigFigs(Cd),
      unit: 'dimensionless',
    },
  ];

  return {
    valid: true,
    outputs: { H_m, tanHalf, Qth, Qa, Cd },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Coefficient of Discharge (Cd)',
    summaryValue: formatSigFigs(Cd),
  };
}

export function calculateRectangularNotch(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const H_mm = requireFinite(Number(raw.H), 'H', 'Head over crest (H)', issues);
  const L_mm = requireFinite(Number(raw.L), 'L', 'Crest length (L)', issues);
  const t = requireFinite(Number(raw.t), 't', 'Time for rise (t)', issues);
  const A = requireFinite(Number(raw.A), 'A', 'Tank area (A)', issues);
  const R = requireFinite(Number(raw.R), 'R', 'Tank rise (R)', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);

  const ok =
    requirePositive(H_mm, 'H', 'Head over crest (H)', issues) &&
    requirePositive(L_mm, 'L', 'Crest length (L)', issues) &&
    requirePositive(t, 't', 'Time for rise (t)', issues) &&
    requirePositive(A, 'A', 'Tank area (A)', issues) &&
    requirePositive(R, 'R', 'Tank rise (R)', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues);

  if (!ok || H_mm === null || L_mm === null || t === null || A === null || R === null || g === null) {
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

  const H_m = H_mm / 1000;
  const L_m = L_mm / 1000;
  const Qth = (2 / 3) * L_m * Math.sqrt(2 * g) * Math.pow(H_m, 1.5);
  const Qa = tankDischarge(A, R, t);
  const Cd = Qa / Qth;

  checkCoefficientLimit(Cd, 'Cd', 1.0, issues);

  const metrics: OutputMetric[] = [
    { key: 'Cd', label: 'Coefficient of Discharge', symbol: 'C_d', value: Cd, formattedValue: formatSigFigs(Cd), unit: '—', isPrimary: true, status: Cd > 1 || Cd <= 0 ? 'warning' : 'success' },
    { key: 'Qa', label: 'Actual Discharge', symbol: 'Q_a', value: Qa, formattedValue: formatSigFigs(Qa), unit: 'm³/s', isPrimary: true },
    { key: 'Qth', label: 'Theoretical Discharge', symbol: 'Q_{th}', value: Qth, formattedValue: formatSigFigs(Qth), unit: 'm³/s', isPrimary: true },
    { key: 'H_m', label: 'Head Over Crest', symbol: 'H', value: H_m, formattedValue: formatSigFigs(H_m), unit: 'm', isPrimary: true },
    { key: 'L_m', label: 'Notch Width', symbol: 'L', value: L_m, formattedValue: formatSigFigs(L_m), unit: 'm' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'rectnotch-qth',
      title: '1. Theoretical Discharge for Rectangular Notch (Qth)',
      equationLatex: 'Q_{th} = \\frac{2}{3} L \\sqrt{2g} \\, H^{3/2}',
      substitutedLatex: `Q_{th} = \\frac{2}{3} \\times ${formatLatexNum(L_m)} \\times \\sqrt{2 \\times ${formatLatexNum(g)}} \\times (${formatLatexNum(H_m)})^{1.5} = ${formatLatexNum(Qth)}\\text{ m}^3/\\text{s}`,
      calculationSteps: [
        `L = ${formatSigFigs(L_mm)} mm = ${formatSigFigs(L_m)} m,  H = ${formatSigFigs(H_mm)} mm = ${formatSigFigs(H_m)} m`,
        `Q_th = (2/3) × ${formatSigFigs(L_m)} × ${formatSigFigs(Math.sqrt(2 * g))} × ${formatSigFigs(Math.pow(H_m, 1.5))} = ${formatSigFigs(Qth)} m³/s`,
      ],
      variables: [
        { symbol: 'L', latexSymbol: 'L', description: 'Width of rectangular notch', unit: 'm', value: formatSigFigs(L_m) },
        { symbol: 'H', latexSymbol: 'H', description: 'Head over crest', unit: 'm', value: formatSigFigs(H_m) },
        { symbol: 'g', latexSymbol: 'g', description: 'Acceleration due to gravity', unit: 'm/s²', value: formatSigFigs(g) },
      ],
      finalValue: formatSigFigs(Qth),
      unit: 'm³/s',
    },
    {
      id: 'rectnotch-cd',
      title: '2. Actual Discharge & Coefficient of Discharge',
      equationLatex: 'Q_a = \\frac{A \\cdot R}{t}, \\quad C_d = \\frac{Q_a}{Q_{th}}',
      substitutedLatex: `Q_a = \\frac{${formatLatexNum(A)} \\times ${formatLatexNum(R)}}{${formatLatexNum(t)}} = ${formatLatexNum(Qa)}\\text{ m}^3/\\text{s}, \\quad C_d = \\frac{${formatLatexNum(Qa)}}{${formatLatexNum(Qth)}} = ${formatLatexNum(Cd)}`,
      calculationSteps: [
        `Q_a = (${formatSigFigs(A)} × ${formatSigFigs(R)}) / ${formatSigFigs(t)} = ${formatSigFigs(Qa)} m³/s`,
        `C_d = ${formatSigFigs(Qa)} / ${formatSigFigs(Qth)} = ${formatSigFigs(Cd)}`,
      ],
      variables: [
        { symbol: 'A', latexSymbol: 'A', description: 'Collecting tank area', unit: 'm²', value: formatSigFigs(A) },
        { symbol: 'R', latexSymbol: 'R', description: 'Water rise in tank', unit: 'm', value: formatSigFigs(R) },
        { symbol: 't', latexSymbol: 't', description: 'Time for rise', unit: 's', value: formatSigFigs(t) },
      ],
      finalValue: formatSigFigs(Cd),
      unit: 'dimensionless',
    },
  ];

  return {
    valid: true,
    outputs: { H_m, L_m, Qth, Qa, Cd },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Coefficient of Discharge (Cd)',
    summaryValue: formatSigFigs(Cd),
  };
}
