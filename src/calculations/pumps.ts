import { GLOBAL_CONSTANTS, tankDischarge } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { checkEfficiencyLimit, requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export type PumpType = 'single-stage' | 'multi-stage' | 'reciprocating';

export const PUMP_DEFAULTS: Record<PumpType, Record<string, number>> = {
  'single-stage': {
    P: 1.2,
    Pv: 240,
    t: 22,
    T: 19,
    N: 2880,
    A: 0.125,
    R: 0.1,
    Ha: 0.14,
    K: 5,
    C: 600,
    etaT: 0.8,
    etaM: 0.7,
    W: GLOBAL_CONSTANTS.W_water,
  },
  'multi-stage': {
    P2: 2.2,
    Pv: 210,
    t: 28,
    T: 17,
    A: 0.125,
    R: 0.1,
    Ha: 0.14,
    K: 5,
    C: 600,
    etaT: 0.8,
    etaM: 0.65,
    W: GLOBAL_CONSTANTS.W_water,
  },
  reciprocating: {
    P: 1.5,
    Pv: 180,
    t: 48,
    T: 32,
    N: 300,
    A: 0.125,
    R: 0.1,
    K: 5,
    C: 200,
    etaT: 0.8,
    etaM: 0.7,
    W: GLOBAL_CONSTANTS.W_water,
  },
};

export function calculatePump(
  pumpType: PumpType,
  raw: Record<string, number | string>
): CalculationResult {
  const issues: ValidationIssue[] = [];
  const pressureKey = pumpType === 'multi-stage' ? 'P2' : 'P';
  const pressureLabel =
    pumpType === 'multi-stage'
      ? 'Second-stage delivery pressure (P₂)'
      : 'Delivery pressure (P)';

  const P = requireFinite(Number(raw[pressureKey]), pressureKey, pressureLabel, issues);
  const Pv = requireFinite(Number(raw.Pv), 'Pv', 'Vacuum gauge reading (Pv)', issues);
  const t = requireFinite(Number(raw.t), 't', 'Tank collection time (t)', issues);
  const T = requireFinite(Number(raw.T), 'T', 'Energy meter time (T)', issues);
  const N =
    pumpType !== 'multi-stage'
      ? requireFinite(Number(raw.N), 'N', 'Pump speed (N)', issues)
      : null;

  const A = requireFinite(Number(raw.A), 'A', 'Tank area (A)', issues);
  const R = requireFinite(Number(raw.R), 'R', 'Tank rise (R)', issues);
  const K = requireFinite(Number(raw.K), 'K', 'Energy meter revolutions (K)', issues);
  const C = requireFinite(Number(raw.C), 'C', 'Energy meter constant (C)', issues);
  const etaT = requireFinite(
    raw.etaT !== undefined ? Number(raw.etaT) : 0.8,
    'etaT',
    'Transmission efficiency (ηT)',
    issues
  );
  const etaM = requireFinite(
    Number(raw.etaM),
    'etaM',
    'Motor efficiency (ηm)',
    issues
  );
  const W = requireFinite(
    raw.W !== undefined ? Number(raw.W) : GLOBAL_CONSTANTS.W_water,
    'W',
    'Specific weight of water (W)',
    issues
  );

  const ok =
    requirePositive(P, pressureKey, pressureLabel, issues, true) &&
    requirePositive(Pv, 'Pv', 'Vacuum gauge reading (Pv)', issues, true) &&
    requirePositive(t, 't', 'Tank collection time (t)', issues) &&
    requirePositive(T, 'T', 'Energy meter time (T)', issues) &&
    requirePositive(A, 'A', 'Tank area (A)', issues) &&
    requirePositive(R, 'R', 'Tank rise (R)', issues) &&
    requirePositive(K, 'K', 'Energy meter revolutions (K)', issues) &&
    requirePositive(C, 'C', 'Energy meter constant (C)', issues) &&
    requirePositive(etaT, 'etaT', 'Transmission efficiency (ηT)', issues) &&
    requirePositive(etaM, 'etaM', 'Motor efficiency (ηm)', issues) &&
    requirePositive(W, 'W', 'Specific weight (W)', issues) &&
    (pumpType === 'multi-stage' || requirePositive(N, 'N', 'Pump speed (N)', issues));

  if (!ok || P === null || Pv === null || t === null || T === null || A === null || R === null || K === null || C === null || etaT === null || etaM === null || W === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Pump Efficiency (η)',
      summaryValue: 'Invalid input',
    };
  }

  const H = 10 * P + 13.6e-3 * Pv;
  if (H <= 0) {
    issues.push({
      id: 'non-positive-head',
      severity: 'error',
      field: pressureKey,
      message: 'Total head H must be strictly positive.',
    });
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Pump Efficiency (η)',
      summaryValue: 'Invalid head',
    };
  }

  const Qa = tankDischarge(A, R, t);
  const IP = (K * 3600 * etaT * etaM) / (C * T);
  const OP = (W * Qa * H) / 1000;
  const eta = (OP / IP) * 100;
  const Ns =
    pumpType !== 'multi-stage' && N !== null
      ? (N * Math.sqrt(Qa)) / Math.pow(H, 0.75)
      : null;

  checkEfficiencyLimit(eta, 'Pump Efficiency (η)', issues);
  if (etaT > 1 || etaM > 1) {
    issues.push({
      id: 'eta-factor-gt-1',
      severity: 'warning',
      message: 'ηT and ηm should normally be expressed as decimals ≤ 1.0 (e.g., 0.80, 0.70).',
    });
  }

  const pSym = pumpType === 'multi-stage' ? 'P_2' : 'P';
  const metrics: OutputMetric[] = [
    { key: 'eta', label: 'Overall Pump Efficiency', symbol: 'η', value: eta, formattedValue: formatSigFigs(eta), unit: '%', isPrimary: true, status: eta > 100 || eta < 0 ? 'warning' : 'success' },
    { key: 'H', label: 'Total Dynamic Head', symbol: 'H', value: H, formattedValue: formatSigFigs(H), unit: 'm', isPrimary: true },
    { key: 'Qa', label: 'Actual Discharge', symbol: 'Q_a', value: Qa, formattedValue: formatSigFigs(Qa), unit: 'm³/s', isPrimary: true },
    { key: 'OP', label: 'Hydraulic Output Power', symbol: 'OP', value: OP, formattedValue: formatSigFigs(OP), unit: 'kW', isPrimary: true },
    { key: 'IP', label: 'Shaft Input Power', symbol: 'IP', value: IP, formattedValue: formatSigFigs(IP), unit: 'kW' },
  ];

  if (Ns !== null) {
    metrics.push({
      key: 'Ns',
      label: 'Specific Speed',
      symbol: 'N_s',
      value: Ns,
      formattedValue: formatSigFigs(Ns),
      unit: 'rpm·(m³/s)⁰·⁵/m⁰·⁷⁵',
    });
  }

  const formulas: FormulaStep[] = [
    {
      id: 'pump-H',
      title: '1. Total Head Developed (H)',
      equationLatex: `H = 10${pSym} + 13.6 \\times 10^{-3} P_v`,
      substitutedLatex: `H = 10(${formatLatexNum(P)}) + 0.0136(${formatLatexNum(Pv)}) = ${formatLatexNum(H)}\\text{ m}`,
      calculationSteps: [
        `Delivery head = 10 × ${formatSigFigs(P)} = ${formatSigFigs(10 * P)} m`,
        `Suction vacuum head = 0.0136 × ${formatSigFigs(Pv)} = ${formatSigFigs(0.0136 * Pv)} m`,
        `Total head H = ${formatSigFigs(H)} m`,
      ],
      variables: [
        { symbol: pSym, latexSymbol: pSym, description: pressureLabel, unit: 'kg/cm²', value: formatSigFigs(P) },
        { symbol: 'P_v', latexSymbol: 'P_v', description: 'Suction vacuum gauge reading', unit: 'mm Hg', value: formatSigFigs(Pv) },
      ],
      finalValue: formatSigFigs(H),
      unit: 'm',
    },
    {
      id: 'pump-Q',
      title: '2. Actual Discharge (Qa)',
      equationLatex: 'Q_a = \\frac{A \\cdot R}{t}',
      substitutedLatex: `Q_a = \\frac{${formatLatexNum(A)} \\times ${formatLatexNum(R)}}{${formatLatexNum(t)}} = ${formatLatexNum(Qa)}\\text{ m}^3/\\text{s}`,
      calculationSteps: [
        `Q_a = (${formatSigFigs(A)} × ${formatSigFigs(R)}) / ${formatSigFigs(t)} = ${formatSigFigs(Qa)} m³/s`,
      ],
      variables: [
        { symbol: 'A', latexSymbol: 'A', description: 'Collecting tank area', unit: 'm²', value: formatSigFigs(A) },
        { symbol: 'R', latexSymbol: 'R', description: 'Water rise in tank', unit: 'm', value: formatSigFigs(R) },
        { symbol: 't', latexSymbol: 't', description: 'Time for rise R', unit: 's', value: formatSigFigs(t) },
      ],
      finalValue: formatSigFigs(Qa),
      unit: 'm³/s',
    },
    {
      id: 'pump-power-eff',
      title: '3. Input Power, Output Power & Efficiency',
      equationLatex: 'IP = \\frac{K \\cdot 3600 \\cdot \\eta_T \\cdot \\eta_m}{C \\cdot T}, \\quad OP = \\frac{W \\cdot Q_a \\cdot H}{1000}, \\quad \\eta = \\frac{OP}{IP} \\times 100',
      substitutedLatex: `IP = ${formatLatexNum(IP)}\\text{ kW}, \\quad OP = ${formatLatexNum(OP)}\\text{ kW}, \\quad \\eta = \\frac{${formatLatexNum(OP)}}{${formatLatexNum(IP)}} \\times 100 = ${formatLatexNum(eta)}\\%`,
      calculationSteps: [
        `IP = (${formatSigFigs(K)} × 3600 × ${formatSigFigs(etaT)} × ${formatSigFigs(etaM)}) / (${formatSigFigs(C)} × ${formatSigFigs(T)}) = ${formatSigFigs(IP)} kW`,
        `OP = (${formatSigFigs(W)} × ${formatSigFigs(Qa)} × ${formatSigFigs(H)}) / 1000 = ${formatSigFigs(OP)} kW`,
        `η = (${formatSigFigs(OP)} / ${formatSigFigs(IP)}) × 100 = ${formatSigFigs(eta)} %`,
      ],
      variables: [
        { symbol: 'K', latexSymbol: 'K', description: 'Energy meter revolutions', unit: 'rev', value: formatSigFigs(K) },
        { symbol: 'C', latexSymbol: 'C', description: 'Energy meter constant', unit: 'rev/kWh', value: formatSigFigs(C) },
        { symbol: 'T', latexSymbol: 'T', description: 'Time for K revolutions', unit: 's', value: formatSigFigs(T) },
        { symbol: 'ηT', latexSymbol: '\\eta_T', description: 'Transmission efficiency', unit: '—', value: formatSigFigs(etaT) },
        { symbol: 'ηm', latexSymbol: '\\eta_m', description: 'Motor efficiency', unit: '—', value: formatSigFigs(etaM) },
        { symbol: 'W', latexSymbol: 'W', description: 'Specific weight of water', unit: 'N/m³', value: formatSigFigs(W) },
      ],
      finalValue: formatSigFigs(eta),
      unit: '%',
    },
  ];

  if (Ns !== null && N !== null) {
    formulas.push({
      id: 'pump-Ns',
      title: '4. Specific Speed (Ns)',
      equationLatex: 'N_s = \\frac{N \\sqrt{Q_a}}{H^{3/4}}',
      substitutedLatex: `N_s = \\frac{${formatLatexNum(N)} \\sqrt{${formatLatexNum(Qa)}}}{(${formatLatexNum(H)})^{3/4}} = ${formatLatexNum(Ns)}`,
      calculationSteps: [
        `√Qa = ${formatSigFigs(Math.sqrt(Qa))}`,
        `H^(3/4) = (${formatSigFigs(H)})^0.75 = ${formatSigFigs(Math.pow(H, 0.75))}`,
        `N_s = (${formatSigFigs(N)} × ${formatSigFigs(Math.sqrt(Qa))}) / ${formatSigFigs(Math.pow(H, 0.75))} = ${formatSigFigs(Ns)}`,
      ],
      variables: [
        { symbol: 'N', latexSymbol: 'N', description: 'Rotational speed', unit: 'rpm', value: formatSigFigs(N) },
        { symbol: 'Qa', latexSymbol: 'Q_a', description: 'Actual discharge', unit: 'm³/s', value: formatSigFigs(Qa) },
        { symbol: 'H', latexSymbol: 'H', description: 'Total head', unit: 'm', value: formatSigFigs(H) },
      ],
      finalValue: formatSigFigs(Ns),
      unit: 'specific speed units',
    });
  }

  return {
    valid: true,
    outputs: {
      H,
      Qa,
      IP,
      OP,
      eta,
      ...(Ns !== null ? { Ns } : {}),
    },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Efficiency (η)',
    summaryValue: `${formatSigFigs(eta)} %`,
  };
}
