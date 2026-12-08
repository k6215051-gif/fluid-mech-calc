import { GLOBAL_CONSTANTS } from './constants';
import { formatLatexNum, formatSigFigs } from './format';
import { checkEfficiencyLimit, requireFinite, requirePositive } from './validation';
import { CalculationResult, FormulaStep, OutputMetric, ValidationIssue } from '../types/experiment';

export const COMPRESSOR_DEFAULTS = {
  h1: 115, // mm H2O
  h2: 75,  // mm H2O
  Pd: 4.5, // kg/cm^2
  N: 450,  // rpm
  T: 26,   // s
  Cd: 0.64,
  d: 0.02,  // m
  D: 0.07,  // m
  L: 0.085, // m
  K: 5,
  C: 200,
  etaT: 0.75,
  W: GLOBAL_CONSTANTS.W_air,
  Patm: GLOBAL_CONSTANTS.atmPressureKpa,
  rho_water: GLOBAL_CONSTANTS.rho_water,
  rho_air: GLOBAL_CONSTANTS.rho_air,
  g: GLOBAL_CONSTANTS.g,
};

export function calculateCompressor(raw: Record<string, number | string>): CalculationResult {
  const issues: ValidationIssue[] = [];
  const h1 = requireFinite(Number(raw.h1), 'h1', 'Orifice water manometer h1', issues);
  const h2 = requireFinite(Number(raw.h2), 'h2', 'Orifice water manometer h2', issues);
  const Pd = requireFinite(Number(raw.Pd), 'Pd', 'Delivery pressure (Pd)', issues);
  const N = requireFinite(Number(raw.N), 'N', 'Compressor speed (N)', issues);
  const T = requireFinite(Number(raw.T), 'T', 'Energy meter time (T)', issues);

  const Cd = requireFinite(Number(raw.Cd), 'Cd', 'Orifice coefficient (Cd)', issues);
  const d = requireFinite(Number(raw.d), 'd', 'Orifice diameter (d)', issues);
  const D = requireFinite(Number(raw.D), 'D', 'Cylinder bore (D)', issues);
  const L = requireFinite(Number(raw.L), 'L', 'Stroke length (L)', issues);
  const K = requireFinite(Number(raw.K), 'K', 'Energy meter revolutions (K)', issues);
  const C = requireFinite(Number(raw.C), 'C', 'Energy meter constant (C)', issues);
  const etaT = requireFinite(Number(raw.etaT), 'etaT', 'Transmission efficiency (ηT)', issues);
  const W = requireFinite(raw.W !== undefined ? Number(raw.W) : GLOBAL_CONSTANTS.W_air, 'W', 'Specific weight of air (W)', issues);
  const Patm = requireFinite(raw.Patm !== undefined ? Number(raw.Patm) : GLOBAL_CONSTANTS.atmPressureKpa, 'Patm', 'Atmospheric pressure (Patm)', issues);
  const rhoWater = requireFinite(raw.rho_water !== undefined ? Number(raw.rho_water) : GLOBAL_CONSTANTS.rho_water, 'rho_water', 'Water density', issues);
  const rhoAir = requireFinite(raw.rho_air !== undefined ? Number(raw.rho_air) : GLOBAL_CONSTANTS.rho_air, 'rho_air', 'Air density', issues);
  const g = requireFinite(raw.g !== undefined ? Number(raw.g) : GLOBAL_CONSTANTS.g, 'g', 'Gravity (g)', issues);

  const ok =
    h1 !== null &&
    h2 !== null &&
    requirePositive(Pd, 'Pd', 'Delivery pressure (Pd)', issues, true) &&
    requirePositive(N, 'N', 'Compressor speed (N)', issues) &&
    requirePositive(T, 'T', 'Energy meter time (T)', issues) &&
    requirePositive(Cd, 'Cd', 'Orifice Cd', issues) &&
    requirePositive(d, 'd', 'Orifice diameter (d)', issues) &&
    requirePositive(D, 'D', 'Cylinder bore (D)', issues) &&
    requirePositive(L, 'L', 'Stroke length (L)', issues) &&
    requirePositive(K, 'K', 'Revolutions (K)', issues) &&
    requirePositive(C, 'C', 'Meter constant (C)', issues) &&
    requirePositive(etaT, 'etaT', 'Transmission efficiency (ηT)', issues) &&
    requirePositive(W, 'W', 'Specific weight of air (W)', issues) &&
    requirePositive(Patm, 'Patm', 'Atmospheric pressure', issues) &&
    requirePositive(rhoWater, 'rho_water', 'Water density', issues) &&
    requirePositive(rhoAir, 'rho_air', 'Air density', issues) &&
    requirePositive(g, 'g', 'Gravity (g)', issues);

  if (!ok || h1 === null || h2 === null || Pd === null || N === null || T === null || Cd === null || d === null || D === null || L === null || K === null || C === null || etaT === null || W === null || Patm === null || rhoWater === null || rhoAir === null || g === null) {
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Overall Efficiency (ηo)',
      summaryValue: 'Invalid input',
    };
  }

  const hw_mm = h1 - h2;
  const hw_m = hw_mm / 1000;
  if (hw_m < 0) {
    issues.push({
      id: 'negative-hw',
      severity: 'error',
      field: 'h1',
      message: `Water manometer difference hw = ${formatSigFigs(hw_mm)} mm is negative (h1 < h2), producing a negative square root in √(2g·ha).`,
    });
    return {
      valid: false,
      outputs: {},
      metrics: [],
      formulas: [],
      issues,
      summaryLabel: 'Overall Efficiency (ηo)',
      summaryValue: 'Negative head',
    };
  }

  const ha = (hw_m * (rhoWater - rhoAir)) / rhoAir;
  const a = (Math.PI * d * d) / 4;
  const Qa = Cd * a * Math.sqrt(2 * g * ha);
  const Qth = ((Math.PI * D * D) / 4) * L * (N / 60);
  const IP = (3600 * K * etaT) / (C * T);
  const Pd_Pa = Pd * GLOBAL_CONSTANTS.paPerKgCm2;
  const Ha = Pd_Pa / (rhoAir * g);
  const OP = (W * Qa * Ha) / 1000;
  const etaO = (OP / IP) * 100;
  const etaVol = (Qa / Qth) * 100;
  const Pd_abs_kPa = Pd_Pa / 1000 + Patm;

  checkEfficiencyLimit(etaO, 'Overall Efficiency (ηo)', issues);
  checkEfficiencyLimit(etaVol, 'Volumetric Efficiency (ηvol)', issues);

  const metrics: OutputMetric[] = [
    { key: 'etaO', label: 'Overall Efficiency', symbol: 'η_o', value: etaO, formattedValue: formatSigFigs(etaO), unit: '%', isPrimary: true, status: etaO > 100 ? 'warning' : 'success' },
    { key: 'etaVol', label: 'Volumetric Efficiency', symbol: 'η_vol', value: etaVol, formattedValue: formatSigFigs(etaVol), unit: '%', isPrimary: true, status: etaVol > 100 ? 'warning' : 'success' },
    { key: 'Qa', label: 'Actual Free Air Delivered', symbol: 'Q_a', value: Qa, formattedValue: formatSigFigs(Qa), unit: 'm³/s', isPrimary: true },
    { key: 'Qth', label: 'Theoretical Swept Volume Flow', symbol: 'Q_{th}', value: Qth, formattedValue: formatSigFigs(Qth), unit: 'm³/s', isPrimary: true },
    { key: 'hw_m', label: 'Water Manometer Head', symbol: 'h_w', value: hw_m, formattedValue: formatSigFigs(hw_m), unit: 'm of H₂O' },
    { key: 'ha', label: 'Equivalent Air Head', symbol: 'h_a', value: ha, formattedValue: formatSigFigs(ha), unit: 'm of air' },
    { key: 'Ha', label: 'Delivery Air Head', symbol: 'H_a', value: Ha, formattedValue: formatSigFigs(Ha), unit: 'm of air' },
    { key: 'IP', label: 'Shaft Input Power', symbol: 'IP', value: IP, formattedValue: formatSigFigs(IP), unit: 'kW' },
    { key: 'OP', label: 'Air Output Power', symbol: 'OP', value: OP, formattedValue: formatSigFigs(OP), unit: 'kW' },
    { key: 'Pd_abs_kPa', label: 'Absolute Delivery Pressure (Ref)', symbol: 'P_{abs}', value: Pd_abs_kPa, formattedValue: formatSigFigs(Pd_abs_kPa), unit: 'kPa' },
  ];

  const formulas: FormulaStep[] = [
    {
      id: 'comp-ha',
      title: '1. Manometer Air Head & Actual Free Air Delivery (Qa)',
      equationLatex: 'h_w = h_1 - h_2, \\quad h_a = h_w \\frac{\\rho_w - \\rho_a}{\\rho_a}, \\quad a = \\frac{\\pi d^2}{4}, \\quad Q_a = C_d \\, a \\sqrt{2g h_a}',
      substitutedLatex: `h_a = ${formatLatexNum(hw_m)} \\times \\frac{${formatLatexNum(rhoWater)} - ${formatLatexNum(rhoAir)}}{${formatLatexNum(rhoAir)}} = ${formatLatexNum(ha)}\\text{ m}, \\quad Q_a = ${formatLatexNum(Qa)}\\text{ m}^3/\\text{s}`,
      calculationSteps: [
        `hw = ${formatSigFigs(h1)} - ${formatSigFigs(h2)} = ${formatSigFigs(hw_mm)} mm H₂O = ${formatSigFigs(hw_m)} m H₂O`,
        `ha = ${formatSigFigs(hw_m)} × (${formatSigFigs(rhoWater)} - ${formatSigFigs(rhoAir)}) / ${formatSigFigs(rhoAir)} = ${formatSigFigs(ha)} m of air`,
        `a = π × (${formatSigFigs(d)})² / 4 = ${formatSigFigs(a)} m²`,
        `Qa = ${formatSigFigs(Cd)} × ${formatSigFigs(a)} × √(2 × ${formatSigFigs(g)} × ${formatSigFigs(ha)}) = ${formatSigFigs(Qa)} m³/s`,
      ],
      variables: [
        { symbol: 'Cd', latexSymbol: 'C_d', description: 'Orifice discharge coefficient', unit: '—', value: formatSigFigs(Cd) },
        { symbol: 'd', latexSymbol: 'd', description: 'Orifice diameter', unit: 'm', value: formatSigFigs(d) },
        { symbol: 'ρw', latexSymbol: '\\rho_w', description: 'Water density', unit: 'kg/m³', value: formatSigFigs(rhoWater) },
        { symbol: 'ρa', latexSymbol: '\\rho_a', description: 'Air density', unit: 'kg/m³', value: formatSigFigs(rhoAir) },
      ],
      finalValue: formatSigFigs(Qa),
      unit: 'm³/s',
    },
    {
      id: 'comp-qth-vol',
      title: '2. Theoretical Swept Flow & Volumetric Efficiency (ηvol)',
      equationLatex: 'Q_{th} = \\frac{\\pi D^2}{4} L \\frac{N}{60}, \\quad \\eta_{vol} = \\frac{Q_a}{Q_{th}} \\times 100',
      substitutedLatex: `Q_{th} = \\frac{\\pi (${formatLatexNum(D)})^2}{4} \\times ${formatLatexNum(L)} \\times \\frac{${formatLatexNum(N)}}{60} = ${formatLatexNum(Qth)}\\text{ m}^3/\\text{s}, \\quad \\eta_{vol} = ${formatLatexNum(etaVol)}\\%`,
      calculationSteps: [
        `Q_th = (π × (${formatSigFigs(D)})² / 4) × ${formatSigFigs(L)} × (${formatSigFigs(N)} / 60) = ${formatSigFigs(Qth)} m³/s`,
        `η_vol = (${formatSigFigs(Qa)} / ${formatSigFigs(Qth)}) × 100 = ${formatSigFigs(etaVol)} %`,
      ],
      variables: [
        { symbol: 'D', latexSymbol: 'D', description: 'LP cylinder bore diameter', unit: 'm', value: formatSigFigs(D) },
        { symbol: 'L', latexSymbol: 'L', description: 'Stroke length', unit: 'm', value: formatSigFigs(L) },
        { symbol: 'N', latexSymbol: 'N', description: 'Compressor speed', unit: 'rpm', value: formatSigFigs(N) },
      ],
      finalValue: formatSigFigs(etaVol),
      unit: '%',
    },
    {
      id: 'comp-power-eff',
      title: '3. Delivery Air Head, Power & Overall Efficiency (ηo)',
      equationLatex: 'H_a = \\frac{P_d \\times 98066.5}{\\rho_a g}, \\quad IP = \\frac{3600 K \\eta_T}{C T}, \\quad OP = \\frac{W Q_a H_a}{1000}, \\quad \\eta_o = \\frac{OP}{IP}\\times 100',
      substitutedLatex: `H_a = ${formatLatexNum(Ha)}\\text{ m}, \\quad IP = ${formatLatexNum(IP)}\\text{ kW}, \\quad OP = ${formatLatexNum(OP)}\\text{ kW}, \\quad \\eta_o = ${formatLatexNum(etaO)}\\%`,
      calculationSteps: [
        `Pd = ${formatSigFigs(Pd)} kg/cm² × 98066.5 = ${formatSigFigs(Pd_Pa)} Pa  (Absolute = ${formatSigFigs(Pd_abs_kPa)} kPa with Patm = ${formatSigFigs(Patm)} kPa)`,
        `Ha = ${formatSigFigs(Pd_Pa)} / (${formatSigFigs(rhoAir)} × ${formatSigFigs(g)}) = ${formatSigFigs(Ha)} m of air`,
        `IP = (3600 × ${formatSigFigs(K)} × ${formatSigFigs(etaT)}) / (${formatSigFigs(C)} × ${formatSigFigs(T)}) = ${formatSigFigs(IP)} kW`,
        `OP = (${formatSigFigs(W)} × ${formatSigFigs(Qa)} × ${formatSigFigs(Ha)}) / 1000 = ${formatSigFigs(OP)} kW`,
        `η_o = (${formatSigFigs(OP)} / ${formatSigFigs(IP)}) × 100 = ${formatSigFigs(etaO)} %`,
      ],
      variables: [
        { symbol: 'Pd', latexSymbol: 'P_d', description: 'Delivery gauge pressure', unit: 'kg/cm²', value: formatSigFigs(Pd) },
        { symbol: 'W', latexSymbol: 'W', description: 'Specific weight of air', unit: 'N/m³', value: formatSigFigs(W) },
        { symbol: 'K, C, T', latexSymbol: 'K, C, T', description: 'Energy meter parameters', unit: 'rev, rev/kWh, s', value: `${K}, ${C}, ${T}` },
      ],
      finalValue: formatSigFigs(etaO),
      unit: '%',
    },
  ];

  return {
    valid: true,
    outputs: {
      hw_mm,
      hw_m,
      ha,
      a,
      Qa,
      Qth,
      IP,
      Pd_Pa,
      Ha,
      OP,
      etaO,
      etaVol,
      Pd_abs_kPa,
    },
    metrics,
    formulas,
    issues,
    summaryLabel: 'Overall Efficiency (ηo)',
    summaryValue: `${formatSigFigs(etaO)} %`,
  };
}
