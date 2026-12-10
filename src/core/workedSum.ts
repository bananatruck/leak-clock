// The arithmetic on screen, row by row, so the reader can redo it with a pencil.

import { compare, comparisonText, yearRange } from './compare.ts'
import { DAYS_PER_YEAR, MINUTES_PER_DAY, type Outcome } from './meterTest.ts'
import { GALLONS_PER_RATE_UNIT, yearlyCost, type RateUnit } from './rate.ts'
import { about, atMost, duration, fixed, minutesText, money } from './format.ts'
import { decimalsOf, GALLONS_PER, UNIT_NAME } from './units.ts'

export interface Row {
  op: string
  value: string
  unit: string
  note: string
  /** Rows that carry the leak's measured size are drawn in the data colour. */
  data?: boolean
  total?: boolean
}

export interface Rate {
  price: number | undefined
  unit: RateUnit
}

const RATE_DIVISOR: Record<RateUnit, string> = { kgal: '1,000 gal', hcf: '748.05 gal', m3: '264.17 gal' }

export function workedSum(o: Outcome, rate: Rate): Row[] {
  if (o.kind !== 'leak' && o.kind !== 'unresolved') return []
  const u = UNIT_NAME[o.unit].short
  const d = Math.max(decimalsOf(o.step), decimalsOf(o.first), decimalsOf(o.second))
  const rows: Row[] = [
    { op: '', value: fixed(o.second, d), unit: u, note: 'second reading' },
    { op: '−', value: fixed(o.first, d), unit: u, note: 'first reading' },
    { op: '=', value: fixed(o.delta, d), unit: u, note: `used in ${duration(o.minutes)} with no water running`, total: true },
  ]
  if (o.kind === 'unresolved') return rows
  if (o.unit !== 'gal') {
    rows.push({ op: `× ${fixed(GALLONS_PER[o.unit], 4)}`, value: fixed(o.deltaGal, 2), unit: 'gal', note: `gallons in one ${UNIT_NAME[o.unit].one}` })
  }
  rows.push({
    op: `× ${fixed(MINUTES_PER_DAY, 0)} ÷ ${minutesText(o.minutes)}`,
    value: fixed(o.galPerDay, 1),
    unit: 'gal',
    note: `a day (${fixed(MINUTES_PER_DAY, 0)} minutes in a day, ${minutesText(o.minutes)} waited)`,
    data: true,
  })
  rows.push({ op: `× ${DAYS_PER_YEAR}`, value: fixed(o.galPerYear, 0), unit: 'gal', note: 'a year', data: true, total: true })
  if (rate.price !== undefined) {
    rows.push({
      op: `× ${money(rate.price)} ÷ ${RATE_DIVISOR[rate.unit]}`,
      value: money(yearlyCost(o.galPerYear, rate.price, rate.unit)),
      unit: '',
      note: 'a year at the rate entered',
    })
  }
  return rows
}

/**
 * The worked sum as plain text, for pasting into a message to a landlord or the utility.
 * With a `before` leak test, both tests are written out, before first, and then the comparison.
 */
export function workedSumText(o: Outcome, rate: Rate, rateIsSample: boolean, sample: boolean, before?: Outcome): string {
  const rows = workedSum(o, rate)
  if (rows.length === 0) return ''
  const both = before?.kind === 'leak'
  const lines = [
    both
      ? sample
        ? 'Leak Clock meter tests before and after the repair (sample readings, not a real test)'
        : 'Leak Clock meter tests before and after the repair, two readings each with no water running'
      : sample
        ? 'Leak Clock meter test (sample readings, not a real test)'
        : 'Leak Clock meter test, two readings with no water running',
  ]
  if (both) {
    lines.push('', 'Before the repair')
    testLines(lines, before, rate)
    lines.push('', 'After the repair')
  }
  testLines(lines, o, rate)
  if (both) {
    const after = yearRange(o)
    if (after) lines.push('', comparisonText(compare(yearRange(before)!, after)))
  }
  const priced = rate.price !== undefined && (o.kind === 'leak' || both)
  if (rateIsSample && priced) lines.push('The rate is a sample, not a real tariff.')
  return lines.join('\n')
}

function testLines(lines: string[], o: Outcome, rate: Rate): void {
  for (const r of workedSum(o, rate)) lines.push(`${r.op ? r.op + ' ' : ''}${r.value}${r.unit ? ' ' + r.unit : ''}  ${r.note}`.trim())
  if (o.kind === 'leak') {
    lines.push(`Meter step ${fixed(o.step, decimalsOf(o.step))} ${UNIT_NAME[o.unit].short}: between ${about(o.lowGalPerYear)} and ${about(o.highGalPerYear)} gallons a year.`)
  } else if (o.kind === 'unresolved') {
    lines.push(`Too small for this meter to show in ${duration(o.minutes)}: at most ${atMost(o.upperGalPerDay)} gallons a day.`)
  }
}

export { GALLONS_PER_RATE_UNIT }
