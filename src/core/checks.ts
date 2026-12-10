// What to check next, with the share of the measured flow each kind of leak would account for,
// using the cited reference figure for that kind of leak. A reference is a scale, not a ceiling:
// a faucet dripping faster than once a second wastes more than the figure says.
// Because the shares are capped at the measured flow and the references are listed largest first,
// sorting by share never changes the listed order: the order is that of the published typical sizes.

import { fixed } from './format.ts'
import { DAYS_PER_YEAR, MINUTES_PER_DAY } from './meterTest.ts'
import { DRIPS_PER_GALLON, FIGURES, type Figure } from './sources.ts'

export type CheckId = 'toilet' | 'faucet' | 'showerhead'

export interface CheckDef {
  id: CheckId
  name: string
  how: string
  /** The reference flow in gallons per day, derived from the figure by the arithmetic in `basis`. */
  refGalPerDay: number
  basis: string
  figure: Figure
}

/** WSSC Water's figure for a small toilet leak, in gallons a day (quoted in `FIGURES.toilet`). */
export const SMALL_TOILET_LEAK_GAL_PER_DAY = 200

export const CHECKS: readonly CheckDef[] = [
  {
    id: 'toilet',
    name: 'Toilet dye test',
    how: 'Put a few drops of food colouring in the toilet tank, do not flush, and look at the bowl after 10 minutes.',
    refGalPerDay: SMALL_TOILET_LEAK_GAL_PER_DAY,
    basis: '200 gal a day, as stated',
    figure: FIGURES.toilet,
  },
  {
    id: 'faucet',
    name: 'Faucet drip count',
    how: 'Close each faucet fully, then count the drips from it for one minute.',
    refGalPerDay: 3000 / DAYS_PER_YEAR,
    basis: '3,000 gal ÷ 365 days = 8.2 gal a day',
    figure: FIGURES.faucet,
  },
  {
    id: 'showerhead',
    name: 'Showerhead drip count',
    how: 'With the shower off, count the drips from the showerhead for one minute.',
    refGalPerDay: 500 / DAYS_PER_YEAR,
    basis: '500 gal ÷ 365 days = 1.4 gal a day',
    figure: FIGURES.showerhead,
  },
]

export interface RankedCheck extends CheckDef {
  /** Share of the measured flow the reference leak would account for, from 0 to 1. */
  share: number
}

export function rankChecks(measuredGalPerDay: number): RankedCheck[] {
  return CHECKS.map((c) => ({ ...c, share: measuredGalPerDay > 0 ? Math.min(c.refGalPerDay, measuredGalPerDay) / measuredGalPerDay : 0 }))
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.share - a.c.share || a.i - b.i)
    .map(({ c }) => c)
}

/** Gallons a day from a drip count, using the USGS drip size (15,140 drips to the gallon). */
export function dripsToGalPerDay(dripsPerMinute: number): number {
  return (dripsPerMinute * MINUTES_PER_DAY) / DRIPS_PER_GALLON
}

export type DyeResult = 'not-done' | 'colour' | 'clear'

export interface Drip {
  place: DripPlace
  dripsPerMinute: number
}

export const DRIP_PLACES = ['Kitchen sink', 'Bathroom sink', 'Tub', 'Shower', 'Outdoor tap'] as const
export type DripPlace = (typeof DRIP_PLACES)[number]

export interface Tally {
  countedGalPerDay: number
  remainingGalPerDay: number
  verdict: 'nothing-checked' | 'toilet-likely' | 'drips-explain' | 'unexplained' | 'partly-checked'
}

/**
 * Adds up what the person found. Drips are measured, so they are subtracted from the leak.
 * A coloured bowl is not measured, so it is reported as likely, never as a number.
 * "Explained" allows for the meter's own resolution: counted drips within that margin explain the leak.
 */
export function tally(leakGalPerDay: number, marginGalPerDay: number, drips: readonly Drip[], dye: DyeResult): Tally {
  const countedGalPerDay = drips.reduce((s, d) => s + dripsToGalPerDay(d.dripsPerMinute), 0)
  const remainingGalPerDay = Math.max(0, leakGalPerDay - countedGalPerDay)
  let verdict: Tally['verdict']
  if (countedGalPerDay > 0 && remainingGalPerDay <= marginGalPerDay) verdict = 'drips-explain'
  else if (dye === 'colour') verdict = 'toilet-likely'
  else if (dye === 'clear' && drips.length > 0) verdict = 'unexplained'
  else if (dye === 'not-done' && drips.length === 0) verdict = 'nothing-checked'
  else verdict = 'partly-checked'
  return { countedGalPerDay, remainingGalPerDay, verdict }
}

/**
 * What the tally means, in words, or null before anything is checked.
 * `measured` is the leak the meter showed, in gallons a day.
 */
export function verdictText(t: Tally, measured: number): string | null {
  const counted = fixed(t.countedGalPerDay, 1)
  const remaining = fixed(t.remainingGalPerDay, 1)
  switch (t.verdict) {
    case 'nothing-checked':
      return null
    case 'drips-explain':
      return `The drips you counted, ${counted} gal a day, account for the ${fixed(measured, 1)} gal a day your meter showed, within what the meter can read. Get them fixed, then run the meter test again to confirm the meter holds still.`
    case 'toilet-likely': {
      const colour = 'Colour in the bowl means water is leaking from the tank into the bowl.'
      const drips = t.countedGalPerDay > 0
      if (t.remainingGalPerDay <= SMALL_TOILET_LEAK_GAL_PER_DAY) {
        return `${colour} ${drips ? `After the ${counted} gal a day of drips you counted, ${remaining} gal a day is left; a` : 'A'} small toilet leak can be about 200 gal a day, so the toilet can account for all of it. Tell your landlord, and run the meter test again after the repair.`
      }
      // More is left than the cited small toilet leak, so the figure cannot be said to cover it.
      return `${colour} ${drips ? `After the ${counted} gal a day of drips you counted, ${remaining} gal a day is left. ` : ''}A small toilet leak can be about 200 gal a day, less than the ${remaining} gal a day ${drips ? 'left' : 'here'}. The toilet may be leaking faster than that, or there may be another leak as well. Tell your landlord, run the meter test again after the repair, and if the meter still moves, look for another leak.`
    }
    case 'unexplained':
      return `The drips you counted account for ${counted} of ${fixed(measured, 1)} gal a day, and the bowl stayed clear. The other ${remaining} gal a day is not explained by what you checked. It may be a leak you cannot see. Tell your landlord or the water utility and show them the worked sum.`
    case 'partly-checked':
      return `Counted so far: ${counted} of ${fixed(measured, 1)} gal a day. Do the checks you have not done yet.`
  }
}
