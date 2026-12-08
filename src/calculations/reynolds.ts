import { formatLatexNum, formatSigFigs } from './format';
import { requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export const REYNOLDS_DEFAULTS = {
  rho: 1.0,
  V: 1.0,
  D: 0.2,
  mu: 2e-3,
  L: 8.0,
};

export function classifyLabRegime(Re: number): 'Laminar' | 'Transition' | 'Turbulent' {
  if (Re < 2000) return 'Laminar';
  if (Re <= 4000) return 'Transition';
  return 'Turbulent';
}

export function classifyAnsysRegime(Re: number): 'Laminar' | 'Transition' | 'Turbulent' {
  if (Re < 2100) return 'Laminar';
  if (Re <= 4000) return 'Transition';
  return 'Turbulent';
}

export function calculateReynolds(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const rho = requireFinite(Number(raw.rho), 'rho', 'Fluid density (ρ)', issues);
  const V = requireFinite(Number(raw.V), 'V', 'Flow velocity (V)', issues);
  const D = requireFinite(Number(raw.D), 'D', 'Characteristic diameter (D)', issues);
  const mu = requireFinite(Number(raw.mu), 'mu', 'Dynamic viscosity (μ)', issues);
  const L = requireFinite(raw.L !== undefined ? Number(raw.L) : 8.0, 'L', 'Pipe length (L)', issues);

  const ok =
    requirePositive(rho, 'rho', 'Density (ρ)', issues) &&
    requirePositive(V, 'V', 'Velocity (V)', issues) &&
    requirePositive(D, 'D', 'Diameter (D)', issues) &&
    requirePositive(mu, 'mu', 'Dynamic viscosity (μ)', issues) &&
    requirePositive(L, 'L', 'Pipe length (L)', issues);

  if (!ok || rho === null || V === null || D === null || mu === null || L === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Reynolds Number (Re)',
      summaryValue: 'Invalid input',
    };
  }

  const Re = (rho * V * D) / mu;
  const nu = mu / rho;
  const f = 16 / Re;
  const lOverD = L / D;
  const labRegime = classifyLabRegime(Re);
  const ansysRegime = classifyAnsysRegime(Re);

  if (labRegime !== ansysRegime) {
    issues.push({
      id: 'regime-boundary-note',
      severity: 'info',
      message: `Re = ${formatSigFigs(Re)} lies between 2000 and 2100: Lab Manual classifies it as ${labRegime}, whereas ANSYS Fluent threshold (2100) classifies it as ${ansysRegime}.`,
    });
  }

  const metrics: OutputMetric[] = [
    { key: 'Re', label: 'Reynolds Number', symbol: 'Re', value: Re, formattedValue: formatSigFigs(Re), unit: '—', isPrimary: true },
    { key: 'labRegime', label: 'Lab Regime (2000 / 4000)', symbol: 'Lab', value: labRegime, formattedValue: labRegime, unit: '—', isPrimary: true, status: labRegime === 'Transition' ? 'warning' : 'success' },
    { key: 'ansysRegime', label: 'ANSYS Regime (2100 / 4000)', symbol: 'ANSYS', value: ansysRegime, formattedValue: ansysRegime, unit: '—', isPrimary: true, status: ansysRegime === 'Transition' ? 'warning' : 'success' },
    { key: 'nu', label: 'Kinematic Viscosity', symbol: 'ν', value: nu, formattedValue: formatSigFigs(nu), unit: 'm²/s', isPrimary: true },
    { key: 'f', label: 'Laminar Friction Factor (16/Re)', symbol: 'f', value: f, formattedValue: formatSigFigs(f), unit: '—' },
    { key: 'lOverD', label: 'Length-to-Diameter Ratio (L/D)', symbol: 'L/D', value: lOverD, formattedValue: formatSigFigs(lOverD), unit: '—' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 're-main',
      title: '1. Reynolds Number & Kinematic Viscosity',
      equationLatex: 'Re = \\frac{\\rho V D}{\\mu}, \\quad \\nu = \\frac{\\mu}{\\rho}',
      substitutedLatex: `Re = \\frac{${formatLatexNum(rho)} \\times ${formatLatexNum(V)} \\times ${formatLatexNum(D)}}{${formatLatexNum(mu)}} = ${formatLatexNum(Re)}, \\quad \\nu = \\frac{${formatLatexNum(mu)}}{${formatLatexNum(rho)}} = ${formatLatexNum(nu)}\\text{ m}^2/\\text{s}`,
      calculationSteps: [
        `Re = (${formatSigFigs(rho)} × ${formatSigFigs(V)} × ${formatSigFigs(D)}) / ${formatSigFigs(mu)} = ${formatSigFigs(Re)}`,
        `ν = ${formatSigFigs(mu)} / ${formatSigFigs(rho)} = ${formatSigFigs(nu)} m²/s`,
        `Lab regime limits (<2000, 2000–4000, >4000): ${labRegime}`,
        `ANSYS regime limits (<2100, 2100–4000, >4000): ${ansysRegime}`,
      ],
      variables: [
        { symbol: 'ρ', latexSymbol: '\\rho', description: 'Fluid density', unit: 'kg/m³', value: formatSigFigs(rho) },
        { symbol: 'V', latexSymbol: 'V', description: 'Mean flow velocity', unit: 'm/s', value: formatSigFigs(V) },
        { symbol: 'D', latexSymbol: 'D', description: 'Pipe diameter', unit: 'm', value: formatSigFigs(D) },
        { symbol: 'μ', latexSymbol: '\\mu', description: 'Dynamic viscosity', unit: 'Pa·s', value: formatSigFigs(mu) },
      ],
      finalValue: formatSigFigs(Re),
      unit: 'dimensionless',
    },
    {
      id: 're-f-ld',
      title: '2. Laminar Friction Factor & L/D Ratio',
      equationLatex: 'f = \\frac{16}{Re}, \\quad \\frac{L}{D}',
      substitutedLatex: `f = \\frac{16}{${formatLatexNum(Re)}} = ${formatLatexNum(f)}, \\quad \\frac{L}{D} = \\frac{${formatLatexNum(L)}}{${formatLatexNum(D)}} = ${formatLatexNum(lOverD)}`,
      calculationSteps: [
        `f = 16 / ${formatSigFigs(Re)} = ${formatSigFigs(f)}`,
        `L / D = ${formatSigFigs(L)} / ${formatSigFigs(D)} = ${formatSigFigs(lOverD)}`,
      ],
      variables: [
        { symbol: 'L', latexSymbol: 'L', description: 'Pipe length', unit: 'm', value: formatSigFigs(L) },
        { symbol: 'D', latexSymbol: 'D', description: 'Pipe diameter', unit: 'm', value: formatSigFigs(D) },
      ],
      finalValue: formatSigFigs(f),
      unit: 'dimensionless',
    },
  ];

  return {
    valid: true,
    outputs: { V, Re, nu, f, lOverD, labRegime, ansysRegime },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Reynolds Number (Re)',
    summaryValue: `${formatSigFigs(Re)} (${labRegime})`,
  };
}
