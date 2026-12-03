// The user's water rate. Utilities bill per 1,000 gallons, per hundred cubic feet (HCF) or per cubic metre.

import { GALLONS_PER } from './units.ts'

export type RateUnit = 'kgal' | 'hcf' | 'm3'

export const RATE_UNITS: readonly RateUnit[] = ['kgal', 'hcf', 'm3']

export const GALLONS_PER_RATE_UNIT: Record<RateUnit, number> = {
  kgal: 1000,
  hcf: 100 * GALLONS_PER.ft3,
  m3: GALLONS_PER.m3,
}

export const RATE_UNIT_NAME: Record<RateUnit, string> = {
  kgal: 'per 1,000 gallons',
  hcf: 'per 100 cubic feet (HCF)',
  m3: 'per cubic metre',
}

/** The bundled sample rate. It is not any utility's tariff; the app labels it as a sample wherever it is used. */
export const SAMPLE_RATE = { price: '6.00', unit: 'kgal' as RateUnit }

export function isRateUnit(v: unknown): v is RateUnit {
  return v === 'kgal' || v === 'hcf' || v === 'm3'
}

export function yearlyCost(gallonsPerYear: number, price: number, unit: RateUnit): number {
  return (gallonsPerYear / GALLONS_PER_RATE_UNIT[unit]) * price
}
