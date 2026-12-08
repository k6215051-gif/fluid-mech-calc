/**
 * Global physical constants and standard conversion factors specified by the
 * Fluid Mechanics Laboratory Manual (B.Tech Aerospace Engineering).
 */
export const GLOBAL_CONSTANTS = {
  /** Acceleration due to gravity (m/s^2) */
  g: 9.81,
  /** Density of water (kg/m^3) */
  rho_water: 1000,
  /** Density of air at standard lab conditions (kg/m^3) */
  rho_air: 1.293,
  /** Specific gravity of mercury */
  S_m: 13.6,
  /** Specific gravity of water */
  S_w: 1,
  /** Mercury-to-water manometer conversion factor (S_m / S_w - 1) */
  mercuryToWaterFactor: 12.6,
  /** Specific weight of water W = rho_water * g (N/m^3) */
  W_water: 9810,
  /** Specific weight of air W = rho_air * g rounded per manual (N/m^3) */
  W_air: 12.684,
  /** Conversion from kgf/cm^2 to Pascals (Pa) */
  paPerKgCm2: 98066.5,
  /** Standard atmospheric pressure (kPa) */
  atmPressureKpa: 101.325,
} as const;

/**
 * Converts differential mercury manometer reading (h1, h2 in mm Hg)
 * to equivalent head in meters of water:
 * hh(h1, h2) = (h1 - h2) * 12.6 / 1000
 */
export function hh(h1MmHg: number, h2MmHg: number): number {
  return ((h1MmHg - h2MmHg) * GLOBAL_CONSTANTS.mercuryToWaterFactor) / 1000;
}

/**
 * Computes actual volumetric discharge from collecting tank rise:
 * Q = A * R / t (m^3/s)
 */
export function tankDischarge(areaM2: number, riseM: number, timeS: number): number {
  if (timeS === 0) {
    return NaN;
  }
  return (areaM2 * riseM) / timeS;
}
