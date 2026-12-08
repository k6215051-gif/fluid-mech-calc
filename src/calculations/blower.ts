import { GLOBAL_CONSTANTS } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { checkEfficiencyLimit, requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export const BLOWER_DEFAULTS = {
  gateOpening: 75, // %
  hw: 42, // mm H2O
  hp: 24, // mm H2O
  T: 22,  // s
  N: 1500,
  etaM: 0.7,
  K: 5,
  C: 200,
  A: 0.12,
  Cv: 0.95,
  W: GLOBAL_CONSTANTS.W_air,
  rho_water: GLOBAL_CONSTANTS.rho_water,
  rho_air: GLOBAL_CONSTANTS.rho_air,
  g: GLOBAL_CONSTANTS.g,
};

export function calculateBlower(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const gateOpening = requireFinite(Number(raw.gateOpening), 'gateOpening', 'Gate opening', issues);
  const hw_mm = requireFinite(Number(raw.hw), 'hw', 'Static delivery water head (hw)', issues);
  const hp_mm = requireFinite(Number(raw.hp), 'hp', 'Pitot tube water head (hp)', issues);
  const T = requireFinite(Number(raw.T), 'T', 'Energy meter time (T)', issues);

  const N = requireFinite(Number(raw.N), 'N', 'Blower speed (N)', issues);
  const etaM = requireFinite(Number(raw.etaM), 'etaM', 'Motor efficiency (ηm)', issues);
  const K = requireFinite(Number(raw.K), 'K', 'Energy meter revolutions (K)', issues);
  const C = requireFinite(Number(raw.C), 'C', 'Energy meter constant (C)', issues);
  const A = requireFinite(Number(raw.A), 'A', 'Duct cross-sectional area (A)', issues);
  const Cv = requireFinite(Number(raw.Cv), 'Cv', 'Pitot velocity coefficient (Cv)', issues);
  const W = requireFinite(raw.W !== undefined ? Number(raw.W) : GLOBAL_CONSTANTS.W_air, 'W', 'Specific weight of air (W)', issues);
  const rhoWater = requireFinite(raw.rho_water !== undefined ? Number(raw.rho_water) : GLOBAL_CONSTANTS.rho_water, 'rho_water', 'Water density', issues);
  const rhoAir = requireFinite(raw.rho_air !== undefined ? Number(raw.rho_air) : GLOBAL_CONSTANTS.rho_air, 'rho_air', 'Air density', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);

  const ok =
    requirePositive(gateOpening, 'gateOpening', 'Gate opening', issues) &&
    requirePositive(hw_mm, 'hw', 'Delivery water head (hw)', issues, true) &&
    requirePositive(hp_mm, 'hp', 'Pitot water head (hp)', issues, true) &&
    requirePositive(T, 'T', 'Energy meter time (T)', issues) &&
    requirePositive(N, 'N', 'Speed (N)', issues) &&
    requirePositive(etaM, 'etaM', 'Motor efficiency (ηm)', issues) &&
    requirePositive(K, 'K', 'Revolutions (K)', issues) &&
    requirePositive(C, 'C', 'Meter constant (C)', issues) &&
    requirePositive(A, 'A', 'Duct area (A)', issues) &&
    requirePositive(Cv, 'Cv', 'Velocity coefficient (Cv)', issues) &&
    requirePositive(W, 'W', 'Specific weight of air (W)', issues) &&
    requirePositive(rhoWater, 'rho_water', 'Water density', issues) &&
    requirePositive(rhoAir, 'rho_air', 'Air density', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues);

  if (!ok || gateOpening === null || hw_mm === null || hp_mm === null || T === null || N === null || etaM === null || K === null || C === null || A === null || Cv === null || W === null || rhoWater === null || rhoAir === null || g === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Blower Efficiency (η)',
      summaryValue: 'Invalid input',
    };
  }

  const hw_m = hw_mm / 1000;
  const hp_m = hp_mm / 1000;
  const ha = (hw_m * (rhoWater - rhoAir)) / rhoAir;
  const hpa = (hp_m * (rhoWater - rhoAir)) / rhoAir;
  const V = Cv * Math.sqrt(2 * g * hpa);
  const Qa = A * V;
  const IP = (3600 * K * etaM) / (C * T);
  const OP = (W * Qa * ha) / 1000;
  const eta = (OP / IP) * 100;

  checkEfficiencyLimit(eta, 'Blower Efficiency (η)', issues);

  const metrics: OutputMetric[] = [
    { key: 'eta', label: 'Blower Efficiency', symbol: 'η', value: eta, formattedValue: formatSigFigs(eta), unit: '%', isPrimary: true, status: eta > 100 ? 'warning' : 'success' },
    { key: 'Qa', label: 'Actual Air Discharge', symbol: 'Q_a', value: Qa, formattedValue: formatSigFigs(Qa), unit: 'm³/s', isPrimary: true },
    { key: 'V', label: 'Air Velocity', symbol: 'V', value: V, formattedValue: formatSigFigs(V), unit: 'm/s', isPrimary: true },
    { key: 'OP', label: 'Air Output Power', symbol: 'OP', value: OP, formattedValue: formatSigFigs(OP), unit: 'kW', isPrimary: true },
    { key: 'IP', label: 'Input Power', symbol: 'IP', value: IP, formattedValue: formatSigFigs(IP), unit: 'kW' },
    { key: 'ha', label: 'Static Air Head', symbol: 'h_a', value: ha, formattedValue: formatSigFigs(ha), unit: 'm of air' },
    { key: 'hpa', label: 'Pitot Air Head', symbol: 'h_{pa}', value: hpa, formattedValue: formatSigFigs(hpa), unit: 'm of air' },
    { key: 'gateOpening', label: 'Gate Opening', symbol: 'Gate', value: gateOpening, formattedValue: `${gateOpening}%`, unit: '%' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'blower-heads',
      title: '1. Equivalent Air Heads (ha & hpa)',
      equationLatex: 'h_a = h_w \\frac{\\rho_w - \\rho_a}{\\rho_a}, \\quad h_{pa} = h_p \\frac{\\rho_w - \\rho_a}{\\rho_a}',
      substitutedLatex: `h_a = ${formatLatexNum(hw_m)} \\times \\frac{${formatLatexNum(rhoWater)} - ${formatLatexNum(rhoAir)}}{${formatLatexNum(rhoAir)}} = ${formatLatexNum(ha)}\\text{ m}, \\quad h_{pa} = ${formatLatexNum(hpa)}\\text{ m}`,
      calculationSteps: [
        `hw = ${formatSigFigs(hw_mm)} mm = ${formatSigFigs(hw_m)} m → ha = ${formatSigFigs(ha)} m of air`,
        `hp = ${formatSigFigs(hp_mm)} mm = ${formatSigFigs(hp_m)} m → hpa = ${formatSigFigs(hpa)} m of air`,
      ],
      variables: [
        { symbol: 'hw', latexSymbol: 'h_w', description: 'Static delivery manometer head', unit: 'm H₂O', value: formatSigFigs(hw_m) },
        { symbol: 'hp', latexSymbol: 'h_p', description: 'Pitot tube manometer head', unit: 'm H₂O', value: formatSigFigs(hp_m) },
      ],
      finalValue: formatSigFigs(ha),
      unit: 'm of air',
    },
    {
      id: 'blower-flow',
      title: '2. Air Velocity & Volumetric Discharge',
      equationLatex: 'V = C_v \\sqrt{2 g h_{pa}}, \\quad Q_a = A \\cdot V',
      substitutedLatex: `V = ${formatLatexNum(Cv)} \\sqrt{2 \\times ${formatLatexNum(g)} \\times ${formatLatexNum(hpa)}} = ${formatLatexNum(V)}\\text{ m/s}, \\quad Q_a = ${formatLatexNum(A)} \\times ${formatLatexNum(V)} = ${formatLatexNum(Qa)}\\text{ m}^3/\\text{s}`,
      calculationSteps: [
        `V = ${formatSigFigs(Cv)} × √(2 × ${formatSigFigs(g)} × ${formatSigFigs(hpa)}) = ${formatSigFigs(V)} m/s`,
        `Qa = ${formatSigFigs(A)} × ${formatSigFigs(V)} = ${formatSigFigs(Qa)} m³/s`,
      ],
      variables: [
        { symbol: 'Cv', latexSymbol: 'C_v', description: 'Pitot velocity coefficient', unit: '—', value: formatSigFigs(Cv) },
        { symbol: 'A', latexSymbol: 'A', description: 'Duct cross-sectional area', unit: 'm²', value: formatSigFigs(A) },
      ],
      finalValue: formatSigFigs(Qa),
      unit: 'm³/s',
    },
    {
      id: 'blower-power-eff',
      title: '3. Input Power, Output Power & Blower Efficiency',
      equationLatex: 'IP = \\frac{3600 K \\eta_m}{C T}, \\quad OP = \\frac{W Q_a h_a}{1000}, \\quad \\eta = \\frac{OP}{IP} \\times 100',
      substitutedLatex: `IP = ${formatLatexNum(IP)}\\text{ kW}, \\quad OP = ${formatLatexNum(OP)}\\text{ kW}, \\quad \\eta = \\frac{${formatLatexNum(OP)}}{${formatLatexNum(IP)}} \\times 100 = ${formatLatexNum(eta)}\\%`,
      calculationSteps: [
        `IP = (3600 × ${formatSigFigs(K)} × ${formatSigFigs(etaM)}) / (${formatSigFigs(C)} × ${formatSigFigs(T)}) = ${formatSigFigs(IP)} kW`,
        `OP = (${formatSigFigs(W)} × ${formatSigFigs(Qa)} × ${formatSigFigs(ha)}) / 1000 = ${formatSigFigs(OP)} kW`,
        `η = (${formatSigFigs(OP)} / ${formatSigFigs(IP)}) × 100 = ${formatSigFigs(eta)} %`,
      ],
      variables: [
        { symbol: 'ηm', latexSymbol: '\\eta_m', description: 'Motor efficiency', unit: '—', value: formatSigFigs(etaM) },
        { symbol: 'W', latexSymbol: 'W', description: 'Specific weight of air', unit: 'N/m³', value: formatSigFigs(W) },
        { symbol: 'N', latexSymbol: 'N', description: 'Blower rotational speed', unit: 'rpm', value: formatSigFigs(N) },
      ],
      finalValue: formatSigFigs(eta),
      unit: '%',
    },
  ];

  return {
    valid: true,
    outputs: { gateOpening, hw_m, hp_m, ha, hpa, V, Qa, IP, OP, eta },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Blower Efficiency (η)',
    summaryValue: `${formatSigFigs(eta)} %`,
  };
}
