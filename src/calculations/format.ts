/**
 * Formats a numeric value to 4 significant figures (or configured sig figs)
 * without silent truncation or rounding surprises for very small/large values.
 */
export function formatSigFigs(value: number | null | undefined, sigFigs = 4): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  if (value === 0) {
    return '0';
  }

  const absVal = Math.abs(value);

  // Use scientific notation for extremely small or very large engineering values
  if (absVal < 1e-4 || absVal >= 1e6) {
    const expStr = value.toExponential(sigFigs - 1);
    return expStr.replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e');
  }

  const rounded = Number(value.toPrecision(sigFigs));
  // Format without unnecessary exponential notation inside [1e-4, 1e6)
  const str = rounded.toString();
  if (str.includes('e')) {
    return rounded.toFixed(Math.max(0, sigFigs - 1 - Math.floor(Math.log10(absVal))));
  }
  return str;
}

export function formatLatexNum(value: number | null | undefined, sigFigs = 4): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '\\text{—}';
  }
  if (value === 0) {
    return '0';
  }
  const absVal = Math.abs(value);
  if (absVal < 1e-4 || absVal >= 1e6) {
    const exp = Math.floor(Math.log10(absVal));
    const mantissa = value / Math.pow(10, exp);
    const mantissaStr = Number(mantissa.toPrecision(sigFigs)).toString();
    return `${mantissaStr} \\times 10^{${exp}}`;
  }
  return formatSigFigs(value, sigFigs);
}
