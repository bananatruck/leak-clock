// Before and after the repair: two meter tests, compared without claiming more than the meter can show.
//
// Each test gives a range of gallons a year. A reported leak runs from one step below the shown change
// to one step above it; a change too small to show runs from none to its upper bound. The reduction is
// the before range minus the after range: at least (before low - after high), at most
// (before high - after low). A number is reported only when even the least reduction is above zero.

import { atLeast, fixed } from './format.ts'
import type { Outcome } from './meterTest.ts'

export interface YearRange {
  lowGalPerYear: number
  highGalPerYear: number
}

export type Comparison =
  | { kind: 'reduction'; before: YearRange; after: YearRange; lowGalPerYear: number; highGalPerYear: number }
  | { kind: 'cannot-show'; before: YearRange; after: YearRange }

/** The range a finished test supports, or undefined while a test is unfinished or has an error. */
export function yearRange(o: Outcome): YearRange | undefined {
  if (o.kind === 'leak') return { lowGalPerYear: o.lowGalPerYear, highGalPerYear: o.highGalPerYear }
  if (o.kind === 'unresolved') return { lowGalPerYear: 0, highGalPerYear: o.upperGalPerYear }
  return undefined
}

export function compare(before: YearRange, after: YearRange): Comparison {
  const low = before.lowGalPerYear - after.highGalPerYear
  // A tolerance, so float error in two equal ranges cannot report a reduction of a billionth of a gallon.
  if (!(low > 1e-9)) return { kind: 'cannot-show', before, after }
  return { kind: 'reduction', before, after, lowGalPerYear: low, highGalPerYear: before.highGalPerYear - after.lowGalPerYear }
}

/** The comparison in one or two plain sentences, for the copied text. */
export function comparisonText(c: Comparison): string {
  const beforeLow = fixed(c.before.lowGalPerYear, 0)
  const afterHigh = fixed(c.after.highGalPerYear, 0)
  if (c.kind === 'cannot-show') {
    return `This meter cannot show a reduction yet: before the repair the leak could be as low as ${beforeLow} gallons a year, and after it as high as ${afterHigh}. A longer wait on the test after the repair lets the meter show a smaller leak.`
  }
  return `Reduction: at least ${atLeast(c.lowGalPerYear)} gallons a year (${beforeLow} − ${afterHigh} = ${fixed(c.lowGalPerYear, 0)}, rounded down), at most ${fixed(c.highGalPerYear, 0)}.`
}
