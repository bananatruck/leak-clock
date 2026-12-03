// Meter units, the smallest step a person can read on each, and exact conversions to US gallons.
// The conversions are definitions, not measurements: 1 US gallon is 231 cubic inches,
// a cubic foot is 1,728 cubic inches, and 1 US gallon is 3.785411784 litres.

export type MeterUnit = 'gal' | 'ft3' | 'm3'

export const METER_UNITS: readonly MeterUnit[] = ['gal', 'ft3', 'm3']

export const GALLONS_PER: Record<MeterUnit, number> = {
  gal: 1,
  ft3: 1728 / 231,
  m3: 1000 / 3.785411784,
}

export const UNIT_NAME: Record<MeterUnit, { one: string; many: string; short: string }> = {
  gal: { one: 'gallon', many: 'gallons', short: 'gal' },
  ft3: { one: 'cubic foot', many: 'cubic feet', short: 'cu ft' },
  m3: { one: 'cubic metre', many: 'cubic metres', short: 'm³' },
}

/** Steps a person might be able to read on the dial or last odometer wheel, smallest first. */
export const STEPS: Record<MeterUnit, readonly number[]> = {
  gal: [0.01, 0.1, 1, 10],
  ft3: [0.01, 0.1, 1],
  m3: [0.0001, 0.001, 0.01],
}

export const DEFAULT_STEP: Record<MeterUnit, number> = { gal: 0.1, ft3: 0.1, m3: 0.001 }

/** Number of decimal places needed to write a step exactly (0.001 -> 3, 10 -> 0). */
export function decimalsOf(step: number): number {
  let d = 0
  while (d < 8 && Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) > 1e-9) d++
  return d
}

export function isMeterUnit(v: unknown): v is MeterUnit {
  return v === 'gal' || v === 'ft3' || v === 'm3'
}
