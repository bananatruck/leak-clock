// The two-reading meter test: read the meter, use no water for a while, read it again.
//
// Resolution rule. A reading is only as fine as the smallest step the person can read, so each reading
// may be off by up to one step in the direction the meter turns (a wheel shows the last step it passed).
// The true change therefore lies between (shown change - one step) and (shown change + one step).
// A leak is reported only when even the low end is above zero, that is when the shown change is more
// than one step. Otherwise the app says the leak is too small for this reading, with the upper bound.

import { decimalsOf, GALLONS_PER, type MeterUnit } from './units.ts'
import { parseNumber } from './parse.ts'

export const MINUTES_PER_DAY = 1440
export const DAYS_PER_YEAR = 365

export interface TestInput {
  unit: MeterUnit
  step: number
  first: string
  second: string
  minutes: number
}

export type Outcome =
  | { kind: 'incomplete'; need: 'first' | 'time' | 'second' }
  | { kind: 'error'; field: 'first' | 'second' | 'time'; message: string }
  | ({ kind: 'unresolved' } & Measured & { upperGalPerDay: number; upperGalPerYear: number })
  | ({ kind: 'leak' } & Measured & Rates)

export interface Measured {
  unit: MeterUnit
  step: number
  first: number
  second: number
  minutes: number
  /** Shown change in the meter's unit, rounded to the step's decimals. */
  delta: number
  deltaGal: number
  /** Smallest leak this test always reports, in gallons per day (two steps over the time waited). */
  floorGalPerDay: number
}

export interface Rates {
  galPerHour: number
  galPerDay: number
  galPerYear: number
  lowGalPerYear: number
  highGalPerYear: number
}

function round(n: number, decimals: number): number {
  const f = 10 ** decimals
  return Math.round(n * f) / f
}

export function perDay(changeInUnit: number, unit: MeterUnit, minutes: number): number {
  return (changeInUnit * GALLONS_PER[unit] * MINUTES_PER_DAY) / minutes
}

export function evaluate(input: TestInput): Outcome {
  const first = parseNumber(input.first)
  const second = parseNumber(input.second)
  if (input.first.trim() === '') return { kind: 'incomplete', need: 'first' }
  if (first === undefined) return { kind: 'error', field: 'first', message: 'Type the first reading as a number, for example 18402.3.' }
  if (!(input.minutes > 0)) return { kind: 'incomplete', need: 'time' }
  if (input.second.trim() === '') return { kind: 'incomplete', need: 'second' }
  if (second === undefined) return { kind: 'error', field: 'second', message: 'Type the second reading as a number, for example 18403.4.' }
  if (second < first) {
    return {
      kind: 'error',
      field: 'second',
      message: 'The second reading is lower than the first. Check both numbers; a meter only counts up.',
    }
  }
  const decimals = Math.max(decimalsOf(input.step), decimalsOf(first), decimalsOf(second))
  const delta = round(second - first, decimals)
  const measured: Measured = {
    unit: input.unit,
    step: input.step,
    first,
    second,
    minutes: input.minutes,
    delta,
    deltaGal: delta * GALLONS_PER[input.unit],
    floorGalPerDay: perDay(2 * input.step, input.unit, input.minutes),
  }
  // Compare in whole steps with a tolerance, so 0.1 + 0.2 style float error cannot flip the verdict.
  const steps = delta / input.step
  if (steps <= 1 + 1e-9) {
    const upperGalPerDay = perDay(delta + input.step, input.unit, input.minutes)
    return { kind: 'unresolved', ...measured, upperGalPerDay, upperGalPerYear: upperGalPerDay * DAYS_PER_YEAR }
  }
  const galPerDay = perDay(delta, input.unit, input.minutes)
  return {
    kind: 'leak',
    ...measured,
    galPerHour: galPerDay / 24,
    galPerDay,
    galPerYear: galPerDay * DAYS_PER_YEAR,
    lowGalPerYear: perDay(delta - input.step, input.unit, input.minutes) * DAYS_PER_YEAR,
    highGalPerYear: perDay(delta + input.step, input.unit, input.minutes) * DAYS_PER_YEAR,
  }
}
