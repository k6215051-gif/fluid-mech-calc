import { GLOBAL_CONSTANTS } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { checkCoefficientLimit, requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export type VaneType = 'flat' | 'inclined' | 'hemispherical';

export const IMPACT_JET_DEFAULTS: Record<
  VaneType,
  { d: number; Q_lpm: number; Fa: number; theta?: number; rho: number; g: number }
> = {
  flat: { d: 8, Q_lpm: 30, Fa: 0.48, rho: GLOBAL_CONSTANTS.rho_water, g: GLOBAL_CONSTANTS.g },
  inclined: { d: 8, Q_lpm: 30, Fa: 0.41, theta: 60, rho: GLOBAL_CONSTANTS.rho_water, g: GLOBAL_CONSTANTS.g },
  hemispherical: { d: 8, Q_lpm: 30, Fa: 0.94, rho: GLOBAL_CONSTANTS.rho_water, g: GLOBAL_CONSTANTS.g },
};

export function calculateImpactOfJet(
  vaneType: VaneType,
  raw: Record<string, number | string>
): CalculationResult {
  const issues: ValidationIssue[] = [];
  const d = requireFinite(Number(raw.d), 'd', 'Nozzle jet diameter (d)', issues);
  const Q_lpm = requireFinite(Number(raw.Q_lpm), 'Q_lpm', 'Discharge (Q)', issues);
  const Fa = requireFinite(Number(raw.Fa), 'Fa', 'Actual force on vane (Fa)', issues);
  const rho = requireFinite(raw.rho !== undefined ? Number(raw.rho) : GLOBAL_CONSTANTS.rho_water, 'rho', 'Density of water (ρ)', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);
  const thetaDeg =
    vaneType === 'inclined'
      ? requireFinite(raw.theta !== undefined ? Number(raw.theta) : 60, 'theta', 'Vane inclination angle (θ)', issues)
      : 90;

  const ok =
    requirePositive(d, 'd', 'Jet diameter (d)', issues) &&
    requirePositive(Q_lpm, 'Q_lpm', 'Discharge (Q)', issues) &&
    requirePositive(Fa, 'Fa', 'Actual force (Fa)', issues, true) &&
    requirePositive(rho, 'rho', 'Water density (ρ)', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues) &&
    (vaneType !== 'inclined' || requirePositive(thetaDeg, 'theta', 'Inclination angle (θ)', issues));

  if (!ok || d === null || Q_lpm === null || Fa === null || rho === null || g === null || thetaDeg === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Coefficient of Impact (Ci)',
      summaryValue: 'Invalid input',
    };
  }

  if (vaneType === 'inclined' && thetaDeg >= 180) {
    issues.push({
      id: 'invalid-inclined-angle',
      severity: 'error',
      field: 'theta',
      message: 'Inclination angle θ must be between 0° and 180°.',
    });
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Coefficient of Impact (Ci)',
      summaryValue: 'Invalid θ',
    };
  }

  const d_m = d / 1000;
  const A = (Math.PI * d_m * d_m) / 4;
  const Q_m3s = (Q_lpm * 1e-3) / 60;
  const V = Q_m3s / A;

  const baseForceKgf = (rho * A * V * V) / g;
  let Fth = baseForceKgf;
  let formulaLatex = 'F_{th} = \\frac{\\rho A V^2}{g}';
  let subLatex = `F_{th} = \\frac{${formatLatexNum(rho)} \\times ${formatLatexNum(A)} \\times (${formatLatexNum(V)})^2}{${formatLatexNum(g)}} = ${formatLatexNum(baseForceKgf)}\\text{ kgf}`;

  if (vaneType === 'inclined') {
    const thetaRad = (thetaDeg * Math.PI) / 180;
    const sinTheta = Math.sin(thetaRad);
    Fth = baseForceKgf * sinTheta;
    formulaLatex = 'F_{th} = \\frac{\\rho A V^2}{g} \\sin\\theta';
    subLatex = `F_{th} = \\frac{${formatLatexNum(rho)} \\times ${formatLatexNum(A)} \\times (${formatLatexNum(V)})^2}{${formatLatexNum(g)}} \\times \\sin(${formatLatexNum(thetaDeg)}^\\circ) = ${formatLatexNum(Fth)}\\text{ kgf}`;
  } else if (vaneType === 'hemispherical') {
    Fth = 2 * baseForceKgf;
    formulaLatex = 'F_{th} = \\frac{2 \\rho A V^2}{g}';
    subLatex = `F_{th} = \\frac{2 \\times ${formatLatexNum(rho)} \\times ${formatLatexNum(A)} \\times (${formatLatexNum(V)})^2}{${formatLatexNum(g)}} = ${formatLatexNum(Fth)}\\text{ kgf}`;
  }

  const Ci = Fa / Fth;
  checkCoefficientLimit(Ci, 'Ci', 1.0, issues);

  const metrics: OutputMetric[] = [
    { key: 'Ci', label: 'Coefficient of Impact', symbol: 'C_i', value: Ci, formattedValue: formatSigFigs(Ci), unit: '—', isPrimary: true, status: Ci > 1 || Ci <= 0 ? 'warning' : 'success' },
    { key: 'Fth', label: 'Theoretical Force', symbol: 'F_{th}', value: Fth, formattedValue: formatSigFigs(Fth), unit: 'kgf', isPrimary: true },
    { key: 'Fa', label: 'Actual Measured Force', symbol: 'F_a', value: Fa, formattedValue: formatSigFigs(Fa), unit: 'kgf', isPrimary: true },
    { key: 'V', label: 'Jet Velocity', symbol: 'V', value: V, formattedValue: formatSigFigs(V), unit: 'm/s', isPrimary: true },
    { key: 'A', label: 'Jet Cross-Sectional Area', symbol: 'A', value: A, formattedValue: formatSigFigs(A), unit: 'm²' },
    { key: 'Q_m3s', label: 'Volumetric Flow Rate', symbol: 'Q', value: Q_m3s, formattedValue: formatSigFigs(Q_m3s), unit: 'm³/s' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'jet-velocity',
      title: '1. Jet Area & Velocity',
      equationLatex: 'A = \\frac{\\pi d^2}{4}, \\quad V = \\frac{Q \\times 10^{-3}}{60 A}',
      substitutedLatex: `A = \\frac{\\pi (${formatLatexNum(d_m)})^2}{4} = ${formatLatexNum(A)}\\text{ m}^2, \\quad V = \\frac{${formatLatexNum(Q_lpm)} \\times 10^{-3}}{60 \\times ${formatLatexNum(A)}} = ${formatLatexNum(V)}\\text{ m/s}`,
      calculationSteps: [
        `d = ${formatSigFigs(d)} mm = ${formatSigFigs(d_m)} m`,
        `A = π × (${formatSigFigs(d_m)})² / 4 = ${formatSigFigs(A)} m²`,
        `Q = ${formatSigFigs(Q_lpm)} LPM = ${formatSigFigs(Q_m3s)} m³/s`,
        `V = ${formatSigFigs(Q_m3s)} / ${formatSigFigs(A)} = ${formatSigFigs(V)} m/s`,
      ],
      variables: [
        { symbol: 'd', latexSymbol: 'd', description: 'Nozzle jet diameter', unit: 'mm', value: formatSigFigs(d) },
        { symbol: 'Q', latexSymbol: 'Q', description: 'Flow rate in LPM', unit: 'LPM', value: formatSigFigs(Q_lpm) },
      ],
      finalValue: formatSigFigs(V),
      unit: 'm/s',
    },
    {
      id: 'jet-force',
      title: '2. Theoretical Jet Impact Force (Fth)',
      equationLatex: formulaLatex,
      substitutedLatex: subLatex,
      calculationSteps: [
        `Base momentum force ρAV²/g = (${formatSigFigs(rho)} × ${formatSigFigs(A)} × ${formatSigFigs(V * V)}) / ${formatSigFigs(g)} = ${formatSigFigs(baseForceKgf)} kgf`,
        vaneType === 'inclined'
          ? `F_th = ${formatSigFigs(baseForceKgf)} × sin(${formatSigFigs(thetaDeg)}°) = ${formatSigFigs(Fth)} kgf`
          : vaneType === 'hemispherical'
          ? `F_th = 2 × ${formatSigFigs(baseForceKgf)} = ${formatSigFigs(Fth)} kgf`
          : `F_th = ${formatSigFigs(Fth)} kgf`,
      ],
      variables: [
        { symbol: 'ρ', latexSymbol: '\\rho', description: 'Density of water', unit: 'kg/m³', value: formatSigFigs(rho) },
        { symbol: 'A', latexSymbol: 'A', description: 'Jet area', unit: 'm²', value: formatSigFigs(A) },
        { symbol: 'V', latexSymbol: 'V', description: 'Jet velocity', unit: 'm/s', value: formatSigFigs(V) },
        { symbol: 'g', latexSymbol: 'g', description: 'Gravity (converts N to kgf)', unit: 'm/s²', value: formatSigFigs(g) },
      ],
      finalValue: formatSigFigs(Fth),
      unit: 'kgf',
    },
    {
      id: 'jet-ci',
      title: '3. Coefficient of Impact (Ci)',
      equationLatex: 'C_i = \\frac{F_a}{F_{th}}',
      substitutedLatex: `C_i = \\frac{${formatLatexNum(Fa)}}{${formatLatexNum(Fth)}} = ${formatLatexNum(Ci)}`,
      calculationSteps: [
        `C_i = ${formatSigFigs(Fa)} / ${formatSigFigs(Fth)} = ${formatSigFigs(Ci)}`,
      ],
      variables: [
        { symbol: 'F_a', latexSymbol: 'F_a', description: 'Actual measured impact force', unit: 'kgf', value: formatSigFigs(Fa) },
        { symbol: 'F_th', latexSymbol: 'F_{th}', description: 'Theoretical impact force', unit: 'kgf', value: formatSigFigs(Fth) },
      ],
      finalValue: formatSigFigs(Ci),
      unit: 'dimensionless',
    },
  ];

  return {
    valid: true,
    outputs: { d_m, A, Q_m3s, V, Fth, Fa, Ci },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Coefficient of Impact (Ci)',
    summaryValue: formatSigFigs(Ci),
  };
}
