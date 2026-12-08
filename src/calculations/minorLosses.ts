import { GLOBAL_CONSTANTS } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export const PIPE_FITTINGS = [
  '90° long bend',
  '90° sharp bend',
  'Ball valve 25.4 mm',
  'Gate valve 25.4 mm',
  'Non-return valve 25.4 mm',
  'Globe valve 25.4 mm',
  'Collar 25.4 mm',
  'Sudden expansion 15 × 27 mm',
  'Sudden contraction 27 × 15 mm',
] as const;

export type PipeFitting = (typeof PIPE_FITTINGS)[number];

export interface MinorLossesInputs {
  fitting: PipeFitting | string;
  h1: number; // mm Hg
  h2: number; // mm Hg
  S_m: number; // 13.6
  S_w: number; // 1
}

export const MINOR_LOSSES_DEFAULTS: MinorLossesInputs = {
  fitting: '90° long bend',
  h1: 162,
  h2: 148,
  S_m: GLOBAL_CONSTANTS.S_m,
  S_w: GLOBAL_CONSTANTS.S_w,
};

export function calculateMinorLosses(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const fitting = String(raw.fitting || '90° long bend');
  const h1 = requireFinite(Number(raw.h1), 'h1', 'Manometer reading h1', issues);
  const h2 = requireFinite(Number(raw.h2), 'h2', 'Manometer reading h2', issues);
  const S_m = requireFinite(raw.S_m !== undefined ? Number(raw.S_m) : GLOBAL_CONSTANTS.S_m, 'S_m', 'Specific gravity of mercury (S_m)', issues);
  const S_w = requireFinite(raw.S_w !== undefined ? Number(raw.S_w) : GLOBAL_CONSTANTS.S_w, 'S_w', 'Specific gravity of water (S_w)', issues);

  const ok =
    h1 !== null &&
    h2 !== null &&
    requirePositive(S_m, 'S_m', 'Specific gravity S_m', issues) &&
    requirePositive(S_w, 'S_w', 'Specific gravity S_w', issues);

  if (!ok || h1 === null || h2 === null || S_m === null || S_w === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Minor Head Loss (hL)',
      summaryValue: 'Invalid input',
    };
  }

  const deltaH_mm = h1 - h2;
  const deltaH_m = deltaH_mm / 1000;
  const factor = S_m / S_w - 1;
  const hL_mm = deltaH_mm * factor;
  const hL_m = deltaH_m * factor;
  const hL_std = 12.6 * deltaH_m;

  if (deltaH_mm < 0) {
    issues.push({
      id: 'negative-delta-h',
      severity: 'warning',
      field: 'h1',
      message: `Δh = ${formatSigFigs(deltaH_mm)} mm Hg is negative (h1 < h2). Inputs preserved without silent modification.`,
    });
  }

  const metrics: OutputMetric[] = [
    { key: 'hL_m', label: 'Minor Head Loss (m H₂O)', symbol: 'h_L', value: hL_m, formattedValue: formatSigFigs(hL_m), unit: 'm of H₂O', isPrimary: true, status: hL_m < 0 ? 'warning' : 'success' },
    { key: 'hL_mm', label: 'Minor Head Loss (mm H₂O)', symbol: 'h_L', value: hL_mm, formattedValue: formatSigFigs(hL_mm), unit: 'mm of H₂O', isPrimary: true },
    { key: 'deltaH', label: 'Manometer Difference (Δh)', symbol: 'Δh', value: deltaH_mm, formattedValue: formatSigFigs(deltaH_mm), unit: 'mm Hg', isPrimary: true },
    { key: 'factor', label: 'Specific Gravity Conversion Factor', symbol: 'S_m/S_w - 1', value: factor, formattedValue: formatSigFigs(factor), unit: '—' },
    { key: 'hL_std', label: 'Head Loss via Standard 12.6·Δh (m)', symbol: '12.6·Δh', value: hL_std, formattedValue: formatSigFigs(hL_std), unit: 'm of H₂O' },
    { key: 'fitting', label: 'Selected Fitting', symbol: 'Fitting', value: fitting, formattedValue: fitting, unit: '—' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'minor-delta-h',
      title: '1. Differential Mercury Manometer Head (Δh)',
      equationLatex: '\\Delta h = h_1 - h_2',
      substitutedLatex: `\\Delta h = ${formatLatexNum(h1)} - ${formatLatexNum(h2)} = ${formatLatexNum(deltaH_mm)}\\text{ mm Hg} = ${formatLatexNum(deltaH_m)}\\text{ m Hg}`,
      calculationSteps: [
        `Δh = ${formatSigFigs(h1)} - ${formatSigFigs(h2)} = ${formatSigFigs(deltaH_mm)} mm Hg`,
        `In meters: Δh = ${formatSigFigs(deltaH_mm)} / 1000 = ${formatSigFigs(deltaH_m)} m Hg`,
      ],
      variables: [
        { symbol: 'h₁', latexSymbol: 'h_1', description: 'Left limb mercury reading', unit: 'mm Hg', value: formatSigFigs(h1) },
        { symbol: 'h₂', latexSymbol: 'h_2', description: 'Right limb mercury reading', unit: 'mm Hg', value: formatSigFigs(h2) },
      ],
      finalValue: formatSigFigs(deltaH_mm),
      unit: 'mm Hg',
    },
    {
      id: 'minor-hL',
      title: '2. Minor Head Loss Across Fitting (hL)',
      equationLatex: 'h_L = (h_1 - h_2)\\left(\\frac{S_m}{S_w} - 1\\right) = 12.6 \\times \\Delta h',
      substitutedLatex: `h_L = ${formatLatexNum(deltaH_m)} \\times \\left(\\frac{${formatLatexNum(S_m)}}{${formatLatexNum(S_w)}} - 1\\right) = ${formatLatexNum(hL_m)}\\text{ m of H}_2\\text{O}`,
      calculationSteps: [
        `Conversion factor = (${formatSigFigs(S_m)} / ${formatSigFigs(S_w)}) - 1 = ${formatSigFigs(factor)}`,
        `h_L = ${formatSigFigs(deltaH_m)} × ${formatSigFigs(factor)} = ${formatSigFigs(hL_m)} m of water (${formatSigFigs(hL_mm)} mm of water)`,
      ],
      variables: [
        { symbol: 'S_m', latexSymbol: 'S_m', description: 'Specific gravity of mercury', unit: '—', value: formatSigFigs(S_m) },
        { symbol: 'S_w', latexSymbol: 'S_w', description: 'Specific gravity of water', unit: '—', value: formatSigFigs(S_w) },
        { symbol: 'Δh', latexSymbol: '\\Delta h', description: 'Manometer head difference', unit: 'm Hg', value: formatSigFigs(deltaH_m) },
      ],
      finalValue: formatSigFigs(hL_m),
      unit: 'm of H₂O',
    },
  ];

  return {
    valid: issues.every((i) => i.severity !== 'error'),
    outputs: {
      fitting,
      deltaH: deltaH_mm,
      deltaH_m,
      factor,
      hL_m,
      hL_mm,
      hL_std,
    },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Minor Head Loss (hL)',
    summaryValue: `${formatSigFigs(hL_m)} m`,
  };
}
