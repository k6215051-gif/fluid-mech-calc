import { GLOBAL_CONSTANTS, hh, tankDischarge } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export interface MajorLossesInputs {
  h1: number;       // mm Hg
  h2: number;       // mm Hg
  t: number;        // s
  d: number;        // mm (27, 19, 15 mm)
  L: number;        // m (default 1.5)
  A: number;        // m^2 (default 0.125)
  R: number;        // m (default 0.1)
  rho: number;      // kg/m^3 (default 1000)
  mu: number;       // Pa·s (default 0.001)
  roughness: number;// mm (default 0.15)
  g?: number;       // m/s^2 (default 9.81)
}

export const MAJOR_LOSSES_DEFAULTS: MajorLossesInputs = {
  h1: 185,
  h2: 145,
  t: 32,
  d: 27,
  L: 1.5,
  A: 0.125,
  R: 0.1,
  rho: GLOBAL_CONSTANTS.rho_water,
  mu: 0.001,
  roughness: 0.15,
  g: GLOBAL_CONSTANTS.g,
};

export function classifyFlowRegime(Re: number): 'Laminar' | 'Transition' | 'Turbulent' {
  if (Re < 2000) return 'Laminar';
  if (Re <= 4000) return 'Transition';
  return 'Turbulent';
}

export function calculateMajorLosses(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const h1 = requireFinite(Number(raw.h1), 'h1', 'Manometer reading h1', issues);
  const h2 = requireFinite(Number(raw.h2), 'h2', 'Manometer reading h2', issues);
  const t = requireFinite(Number(raw.t), 't', 'Time for rise (t)', issues);
  const d = requireFinite(Number(raw.d), 'd', 'Pipe diameter (d)', issues);
  const L = requireFinite(Number(raw.L), 'L', 'Pipe length (L)', issues);
  const A = requireFinite(Number(raw.A), 'A', 'Collecting tank area (A)', issues);
  const R = requireFinite(Number(raw.R), 'R', 'Collecting tank rise (R)', issues);
  const rho = requireFinite(Number(raw.rho), 'rho', 'Fluid density (ρ)', issues);
  const mu = requireFinite(Number(raw.mu), 'mu', 'Dynamic viscosity (μ)', issues);
  const roughness = requireFinite(Number(raw.roughness), 'roughness', 'Pipe roughness (k)', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);

  const ok =
    h1 !== null &&
    h2 !== null &&
    requirePositive(t, 't', 'Time for rise (t)', issues) &&
    requirePositive(d, 'd', 'Pipe diameter (d)', issues) &&
    requirePositive(L, 'L', 'Pipe length (L)', issues) &&
    requirePositive(A, 'A', 'Tank area (A)', issues) &&
    requirePositive(R, 'R', 'Tank rise (R)', issues) &&
    requirePositive(rho, 'rho', 'Density (ρ)', issues) &&
    requirePositive(mu, 'mu', 'Dynamic viscosity (μ)', issues) &&
    requirePositive(roughness, 'roughness', 'Roughness (k)', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues);

  if (!ok || h1 === null || h2 === null || t === null || d === null || L === null || A === null || R === null || rho === null || mu === null || roughness === null || g === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Friction Factor (f)',
      summaryValue: 'Invalid input',
    };
  }

  const hf = hh(h1, h2);
  if (hf < 0) {
    issues.push({
      id: 'negative-hf',
      severity: 'warning',
      field: 'h1',
      message: `Head loss hf = ${formatSigFigs(hf)} m is negative because h1 (${h1} mm Hg) < h2 (${h2} mm Hg). Input values were preserved without modification.`,
    });
  } else if (hf === 0) {
    issues.push({
      id: 'zero-hf',
      severity: 'warning',
      field: 'h1',
      message: 'h1 equals h2, resulting in zero head loss (hf = 0 m) and zero experimental friction factor.',
    });
  }

  const d_m = d / 1000;
  const k_m = roughness / 1000;
  const r_m = d_m / 2;
  const Q = tankDischarge(A, R, t);
  const a = (Math.PI * d_m * d_m) / 4;
  const V = Q / a;
  const V2 = V * V;
  const f = (2 * g * d_m * hf) / (4 * L * V2);
  const Re = (rho * V * d_m) / mu;
  const regime = classifyFlowRegime(Re);
  const f_laminar = 16 / Re;
  const f_smooth = 0.0791 / Math.pow(Re, 0.25);

  let f_rough: number | null = null;
  const ratioRK = r_m / k_m;
  if (ratioRK <= 0) {
    issues.push({
      id: 'invalid-roughness-ratio',
      severity: 'error',
      field: 'roughness',
      message: 'Relative radius r/k must be positive for logarithmic rough-pipe friction calculation.',
    });
  } else {
    const invSqrt4f = 2 * Math.log10(ratioRK) + 1.74;
    if (invSqrt4f <= 0) {
      issues.push({
        id: 'rough-pipe-domain',
        severity: 'warning',
        field: 'roughness',
        message: 'Roughness k is too large relative to pipe radius r (2 log10(r/k) + 1.74 <= 0).',
      });
    } else {
      f_rough = 1 / (4 * invSqrt4f * invSqrt4f);
    }
  }

  if (f > 0.1) {
    issues.push({
      id: 'high-friction-factor',
      severity: 'warning',
      message: `Computed friction factor f = ${formatSigFigs(f)} is unusually high (> 0.1). Verify head loss or time readings.`,
    });
  }

  const metrics: OutputMetric[] = [
    { key: 'hf', label: 'Frictional Head Loss', symbol: 'h_f', value: hf, formattedValue: formatSigFigs(hf), unit: 'm of H₂O', isPrimary: true },
    { key: 'f', label: 'Experimental Friction Factor', symbol: 'f', value: f, formattedValue: formatSigFigs(f), unit: '—', isPrimary: true, status: f < 0 ? 'warning' : 'success' },
    { key: 'Re', label: 'Reynolds Number', symbol: 'Re', value: Re, formattedValue: formatSigFigs(Re), unit: '—', isPrimary: true },
    { key: 'regime', label: 'Flow Regime', symbol: 'Regime', value: regime, formattedValue: regime, unit: '—', isPrimary: true, status: regime === 'Transition' ? 'warning' : 'success' },
    { key: 'Q', label: 'Actual Discharge', symbol: 'Q', value: Q, formattedValue: formatSigFigs(Q), unit: 'm³/s' },
    { key: 'a', label: 'Pipe Cross-Sectional Area', symbol: 'a', value: a, formattedValue: formatSigFigs(a), unit: 'm²' },
    { key: 'V', label: 'Flow Velocity', symbol: 'V', value: V, formattedValue: formatSigFigs(V), unit: 'm/s' },
    { key: 'V2', label: 'Velocity Squared', symbol: 'V²', value: V2, formattedValue: formatSigFigs(V2), unit: 'm²/s²' },
    { key: 'f_laminar', label: 'Laminar Theoretical Friction Factor', symbol: 'f_lam', value: f_laminar, formattedValue: formatSigFigs(f_laminar), unit: '—' },
    { key: 'f_smooth', label: 'Smooth Pipe Friction Factor (Blasius)', symbol: 'f_smooth', value: f_smooth, formattedValue: formatSigFigs(f_smooth), unit: '—' },
    { key: 'f_rough', label: 'Rough Pipe Friction Factor (Nikuradse)', symbol: 'f_rough', value: f_rough, formattedValue: formatSigFigs(f_rough), unit: '—' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'major-hf',
      title: '1. Head Loss in Meters of Water (hh)',
      equationLatex: 'h_f = \\frac{(h_1 - h_2) \\times 12.6}{1000}',
      substitutedLatex: `h_f = \\frac{(${formatLatexNum(h1)} - ${formatLatexNum(h2)}) \\times 12.6}{1000} = ${formatLatexNum(hf)}\\text{ m}`,
      calculationSteps: [
        `Δh = h₁ - h₂ = ${formatSigFigs(h1)} - ${formatSigFigs(h2)} = ${formatSigFigs(h1 - h2)} mm Hg`,
        `h_f = ${formatSigFigs(h1 - h2)} × 12.6 / 1000 = ${formatSigFigs(hf)} m of water`,
      ],
      variables: [
        { symbol: 'h₁', latexSymbol: 'h_1', description: 'Upstream mercury manometer limb', unit: 'mm Hg', value: formatSigFigs(h1) },
        { symbol: 'h₂', latexSymbol: 'h_2', description: 'Downstream mercury manometer limb', unit: 'mm Hg', value: formatSigFigs(h2) },
      ],
      finalValue: formatSigFigs(hf),
      unit: 'm',
    },
    {
      id: 'major-Q-V',
      title: '2. Discharge, Area & Velocity',
      equationLatex: 'Q = \\frac{A \\cdot R}{t}, \\quad a = \\frac{\\pi d^2}{4}, \\quad V = \\frac{Q}{a}',
      substitutedLatex: `Q = \\frac{${formatLatexNum(A)} \\times ${formatLatexNum(R)}}{${formatLatexNum(t)}} = ${formatLatexNum(Q)}\\text{ m}^3/\\text{s}, \\quad V = \\frac{${formatLatexNum(Q)}}{${formatLatexNum(a)}} = ${formatLatexNum(V)}\\text{ m/s}`,
      calculationSteps: [
        `d = ${formatSigFigs(d)} mm = ${formatSigFigs(d_m)} m`,
        `Q = (${formatSigFigs(A)} × ${formatSigFigs(R)}) / ${formatSigFigs(t)} = ${formatSigFigs(Q)} m³/s`,
        `a = π × (${formatSigFigs(d_m)})² / 4 = ${formatSigFigs(a)} m²`,
        `V = ${formatSigFigs(Q)} / ${formatSigFigs(a)} = ${formatSigFigs(V)} m/s,  V² = ${formatSigFigs(V2)} m²/s²`,
      ],
      variables: [
        { symbol: 'A', latexSymbol: 'A', description: 'Collecting tank cross-sectional area', unit: 'm²', value: formatSigFigs(A) },
        { symbol: 'R', latexSymbol: 'R', description: 'Rise of water in tank', unit: 'm', value: formatSigFigs(R) },
        { symbol: 't', latexSymbol: 't', description: 'Time for rise R', unit: 's', value: formatSigFigs(t) },
        { symbol: 'd', latexSymbol: 'd', description: 'Pipe internal diameter', unit: 'mm', value: formatSigFigs(d) },
      ],
      finalValue: formatSigFigs(V),
      unit: 'm/s',
    },
    {
      id: 'major-f',
      title: '3. Darcy-Fanning Friction Factor (f)',
      equationLatex: 'f = \\frac{2 g d h_f}{4 L V^2}',
      substitutedLatex: `f = \\frac{2 \\times ${formatLatexNum(g)} \\times ${formatLatexNum(d_m)} \\times ${formatLatexNum(hf)}}{4 \\times ${formatLatexNum(L)} \\times ${formatLatexNum(V2)}} = ${formatLatexNum(f)}`,
      calculationSteps: [
        `Numerator = 2 × ${formatSigFigs(g)} × ${formatSigFigs(d_m)} × ${formatSigFigs(hf)} = ${formatSigFigs(2 * g * d_m * hf)}`,
        `Denominator = 4 × ${formatSigFigs(L)} × ${formatSigFigs(V2)} = ${formatSigFigs(4 * L * V2)}`,
        `f = ${formatSigFigs(f)}`,
      ],
      variables: [
        { symbol: 'g', latexSymbol: 'g', description: 'Acceleration due to gravity', unit: 'm/s²', value: formatSigFigs(g) },
        { symbol: 'L', latexSymbol: 'L', description: 'Length of pipe test section', unit: 'm', value: formatSigFigs(L) },
        { symbol: 'h_f', latexSymbol: 'h_f', description: 'Frictional head loss', unit: 'm', value: formatSigFigs(hf) },
      ],
      finalValue: formatSigFigs(f),
      unit: 'dimensionless',
    },
    {
      id: 'major-Re',
      title: '4. Reynolds Number & Theoretical Comparisons',
      equationLatex: 'Re = \\frac{\\rho V d}{\\mu}, \\quad f_{\\text{lam}} = \\frac{16}{Re}, \\quad f_{\\text{smooth}} = \\frac{0.0791}{Re^{0.25}}, \\quad \\frac{1}{\\sqrt{4f_{\\text{rough}}}} = 2\\log_{10}\\left(\\frac{r}{k}\\right) + 1.74',
      substitutedLatex: `Re = \\frac{${formatLatexNum(rho)} \\times ${formatLatexNum(V)} \\times ${formatLatexNum(d_m)}}{${formatLatexNum(mu)}} = ${formatLatexNum(Re)}\\text{ (${regime})}`,
      calculationSteps: [
        `Re = (${formatSigFigs(rho)} × ${formatSigFigs(V)} × ${formatSigFigs(d_m)}) / ${formatSigFigs(mu)} = ${formatSigFigs(Re)} → ${regime}`,
        `f_laminar = 16 / ${formatSigFigs(Re)} = ${formatSigFigs(f_laminar)}`,
        `f_smooth = 0.0791 / (${formatSigFigs(Re)})^0.25 = ${formatSigFigs(f_smooth)}`,
        f_rough !== null
          ? `r/k = ${formatSigFigs(r_m)} / ${formatSigFigs(k_m)} = ${formatSigFigs(ratioRK)} → f_rough = ${formatSigFigs(f_rough)}`
          : 'Rough pipe friction factor unavailable for current r/k.',
      ],
      variables: [
        { symbol: 'ρ', latexSymbol: '\\rho', description: 'Fluid density', unit: 'kg/m³', value: formatSigFigs(rho) },
        { symbol: 'μ', latexSymbol: '\\mu', description: 'Dynamic viscosity', unit: 'Pa·s', value: formatSigFigs(mu) },
        { symbol: 'k', latexSymbol: 'k', description: 'Absolute pipe roughness', unit: 'mm', value: formatSigFigs(roughness) },
      ],
      finalValue: `${formatSigFigs(Re)} (${regime})`,
      unit: 'dimensionless',
    },
  ];

  return {
    valid: issues.every((i) => i.severity !== 'error'),
    outputs: {
      hf,
      Q,
      a,
      V,
      V2,
      f,
      Re,
      regime,
      f_laminar,
      f_smooth,
      f_rough,
    },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Friction Factor (f)',
    summaryValue: formatSigFigs(f),
  };
}
