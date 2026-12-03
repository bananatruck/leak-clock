import { describe, expect, it } from 'vitest'
import { parseNumber } from '../src/core/parse.ts'
import { evaluate, type TestInput } from '../src/core/meterTest.ts'
import { decimalsOf, GALLONS_PER } from '../src/core/units.ts'
import { GALLONS_PER_RATE_UNIT, yearlyCost } from '../src/core/rate.ts'
import { about, atMost, duration, money } from '../src/core/format.ts'

const base: TestInput = { unit: 'gal', step: 0.1, first: '18,402.3', second: '18,403.4', minutes: 120 }

describe('parseNumber', () => {
  it.each([
    ['18,402.3', 18402.3],
    ['18402.3', 18402.3],
    [' 18 402.3 ', 18402.3],
    ['1,234', 1234],
    ['0,4521', 0.4521],
    ['1234,5', 1234.5],
    ['1.234.567', undefined],
    ['12a', undefined],
    ['-5', undefined],
    ['', undefined],
    ['.5', 0.5],
  ])('reads %j as %s', (text, want) => {
    expect(parseNumber(text)).toBe(want)
  })
})

describe('unit conversions', () => {
  it('uses the exact definitions', () => {
    expect(GALLONS_PER.ft3).toBeCloseTo(7.48052, 5)
    expect(GALLONS_PER.m3).toBeCloseTo(264.172, 3)
    expect(GALLONS_PER_RATE_UNIT.hcf).toBeCloseTo(748.052, 3)
  })
  it('counts the decimals of a step', () => {
    expect([10, 1, 0.1, 0.01, 0.001, 0.0001].map(decimalsOf)).toEqual([0, 0, 1, 2, 3, 4])
  })
})

describe('evaluate', () => {
  it('asks for what is missing, in order', () => {
    expect(evaluate({ ...base, first: '' })).toEqual({ kind: 'incomplete', need: 'first' })
    expect(evaluate({ ...base, minutes: 0 })).toEqual({ kind: 'incomplete', need: 'time' })
    expect(evaluate({ ...base, second: '' })).toEqual({ kind: 'incomplete', need: 'second' })
  })

  it('refuses a second reading below the first', () => {
    const o = evaluate({ ...base, second: '18,402.0' })
    expect(o.kind).toBe('error')
  })

  it('works the sample: 1.1 gal in 2 h is 13.2 gal a day and 4,818 gal a year', () => {
    const o = evaluate(base)
    if (o.kind !== 'leak') throw new Error(o.kind)
    expect(o.delta).toBe(1.1)
    expect(o.galPerDay).toBeCloseTo(13.2, 10)
    expect(o.galPerYear).toBeCloseTo(4818, 6)
    expect(o.lowGalPerYear).toBeCloseTo(4380, 6)
    expect(o.highGalPerYear).toBeCloseTo(5256, 6)
    expect(o.floorGalPerDay).toBeCloseTo(2.4, 10)
  })

  it('does not report a change of zero as no leak, but as too small to see', () => {
    const o = evaluate({ ...base, second: '18,402.3' })
    if (o.kind !== 'unresolved') throw new Error(o.kind)
    expect(o.upperGalPerDay).toBeCloseTo(1.2, 10)
  })

  it('does not report a change of exactly one step, whatever the float error', () => {
    // 0.3 - 0.2 is 0.09999999999999998 in floating point.
    const o = evaluate({ ...base, first: '0.2', second: '0.3' })
    if (o.kind !== 'unresolved') throw new Error(o.kind)
    expect(o.delta).toBe(0.1)
    expect(o.upperGalPerDay).toBeCloseTo(2.4, 10)
  })

  it('reports two steps, with the low end one step above zero', () => {
    const o = evaluate({ ...base, first: '0.2', second: '0.4' })
    if (o.kind !== 'leak') throw new Error(o.kind)
    expect(o.lowGalPerYear).toBeCloseTo(1.2 * 365, 6)
  })

  it('converts cubic feet and cubic metres to gallons', () => {
    const ft = evaluate({ unit: 'ft3', step: 0.01, first: '1000.00', second: '1000.15', minutes: 60 })
    if (ft.kind !== 'leak') throw new Error(ft.kind)
    expect(ft.galPerDay).toBeCloseTo(0.15 * 24 * GALLONS_PER.ft3, 10)
    const m = evaluate({ unit: 'm3', step: 0.0001, first: '512,3456', second: '512,3501', minutes: 480 })
    if (m.kind !== 'leak') throw new Error(m.kind)
    expect(m.delta).toBe(0.0045)
    expect(m.galPerDay).toBeCloseTo(0.0045 * 3 * GALLONS_PER.m3, 10)
  })

  it('a coarse dial needs a longer wait: 1 cu ft steps cannot resolve a 13 gal a day leak in 2 h', () => {
    const o = evaluate({ unit: 'ft3', step: 1, first: '4810', second: '4810', minutes: 120 })
    if (o.kind !== 'unresolved') throw new Error(o.kind)
    expect(o.floorGalPerDay).toBeCloseTo(2 * GALLONS_PER.ft3 * 12, 10)
  })
})

describe('cost and formatting', () => {
  it('prices a year of leak at the given rate', () => {
    expect(yearlyCost(4818, 6, 'kgal')).toBeCloseTo(28.908, 6)
    expect(yearlyCost(748.052, 5, 'hcf')).toBeCloseTo(5, 3)
  })
  it('rounds the headline and keeps the arithmetic', () => {
    expect(about(4818)).toBe('4,800')
    expect(about(438)).toBe('440')
    expect(about(13.2)).toBe('13')
    expect(about(1.37)).toBe('1.4')
    expect(money(28.908)).toBe('$28.91')
    expect(money(1234.5)).toBe('$1,235')
    expect(duration(120)).toBe('2 h')
    expect(duration(65)).toBe('1 h 05 min')
    expect(duration(45)).toBe('45 min')
  })
})

import { workedSum, workedSumText } from '../src/core/workedSum.ts'

describe('workedSum', () => {
  it('sets out the sample sum line by line', () => {
    const rows = workedSum(evaluate(base), { price: 6, unit: 'kgal' })
    expect(rows.map((r) => [r.op, r.value, r.unit])).toEqual([
      ['', '18,403.4', 'gal'],
      ['−', '18,402.3', 'gal'],
      ['=', '1.1', 'gal'],
      ['× 1,440 ÷ 120', '13.2', 'gal'],
      ['× 365', '4,818', 'gal'],
      ['× $6.00 ÷ 1,000 gal', '$28.91', ''],
    ])
  })
  it('adds the conversion row for a cubic-foot meter', () => {
    const rows = workedSum(evaluate({ unit: 'ft3', step: 0.01, first: '1000.00', second: '1000.15', minutes: 60 }), { price: undefined, unit: 'hcf' })
    expect(rows[3]).toMatchObject({ op: '× 7.4805', value: '1.12', unit: 'gal' })
    expect(rows.at(-1)!.note).toBe('a year')
  })
  it('stops at the change when the change is too small to read', () => {
    const o = evaluate({ ...base, second: '18,402.4' })
    expect(workedSum(o, { price: 6, unit: 'kgal' })).toHaveLength(3)
    expect(workedSumText(o, { price: 6, unit: 'kgal' }, true, false)).toContain('at most 2.4 gallons a day')
  })
  it('labels sample readings and a sample rate in the copied text', () => {
    const text = workedSumText(evaluate(base), { price: 6, unit: 'kgal' }, true, true)
    expect(text).toContain('sample readings, not a real test')
    expect(text).toContain('The rate is a sample')
    expect(text).toContain('between 4,400 and 5,300 gallons a year')
  })
})

describe('a clock stopped part way through a minute', () => {
  it('keeps the seconds in the sum instead of rounding the wait to zero', () => {
    const o = evaluate({ ...base, first: '0.0', second: '0.3', minutes: 0.5 })
    if (o.kind !== 'leak') throw new Error(o.kind)
    const rows = workedSum(o, { price: undefined, unit: 'kgal' })
    expect(rows[3]!.op).toBe('× 1,440 ÷ 0.50')
    expect(rows[2]!.note).toBe('used in 30 s with no water running')
  })
})

describe('atMost', () => {
  it('rounds an upper bound up, never down', () => {
    expect(atMost(8640)).toBe('8,700')
    expect(atMost(876)).toBe('880')
    expect(atMost(2.4)).toBe('2.4')
    expect(atMost(2.41)).toBe('2.5')
    expect(atMost(12.2)).toBe('13')
  })
})
