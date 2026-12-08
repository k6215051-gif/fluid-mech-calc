import { ValidationIssue } from '../types/experiment';

export function requireFinite(
  value: unknown,
  field: string,
  label: string,
  issues: ValidationIssue[]
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    issues.push({
      id: `invalid-${field}`,
      severity: 'error',
      field,
      message: `${label} must be a valid finite number.`,
    });
    return null;
  }
  return value;
}

export function requirePositive(
  value: number | null,
  field: string,
  label: string,
  issues: ValidationIssue[],
  allowZero = false
): boolean {
  if (value === null) return false;
  if (allowZero ? value < 0 : value <= 0) {
    issues.push({
      id: `non-positive-${field}`,
      severity: 'error',
      field,
      message: allowZero
        ? `${label} cannot be negative (received ${value}).`
        : `${label} must be strictly greater than zero (received ${value}).`,
    });
    return false;
  }
  return true;
}

export function checkEfficiencyLimit(
  efficiencyPct: number,
  label: string,
  issues: ValidationIssue[]
): void {
  if (!Number.isFinite(efficiencyPct)) return;
  if (efficiencyPct > 100) {
    issues.push({
      id: `eff-over-100-${label}`,
      severity: 'warning',
      message: `${label} (${efficiencyPct.toPrecision(4)}%) exceeds 100%. Verify power readings, manometer heads, or motor/transmission efficiency constants.`,
    });
  } else if (efficiencyPct < 0) {
    issues.push({
      id: `eff-negative-${label}`,
      severity: 'warning',
      message: `${label} (${efficiencyPct.toPrecision(4)}%) is negative. Check pressure or manometer sign.`,
    });
  }
}

export function checkCoefficientLimit(
  coeff: number,
  symbol: string,
  expectedMax: number,
  issues: ValidationIssue[]
): void {
  if (!Number.isFinite(coeff)) return;
  if (coeff > expectedMax) {
    issues.push({
      id: `coeff-high-${symbol}`,
      severity: 'warning',
      message: `${symbol} (${coeff.toPrecision(4)}) exceeds expected physical limit of ${expectedMax}. Verify tank time, dimensions, or manometer readings.`,
    });
  } else if (coeff <= 0) {
    issues.push({
      id: `coeff-low-${symbol}`,
      severity: 'warning',
      message: `${symbol} (${coeff.toPrecision(4)}) is non-positive. Check observed readings.`,
    });
  }
}
