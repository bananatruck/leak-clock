import { describe, expect, it } from 'vitest'
import { compare, comparisonText, yearRange } from '../src/core/compare.ts'
import { atLeast } from '../src/core/format.ts'
import { evaluate } from '../src/core/meterTest.ts'
import { workedSumText } from '../src/core/workedSum.ts'
import { SAMPLE, SAMPLE_AFTER } from '../src/ui/state.ts'

const test = (first: string, second: string, minutes = 120) => evaluate({ unit: 'gal', step: 0.1, first, second, minutes })

describe('atLeast', () => {
  it('rounds a lower bound down, never up', () => {
    expect(atLeast(3942)).toBe('3,900')
    expect(atLeast(3999.9)).toBe('3,900')
    expect(atLeast(4000)).toBe('4,000')
    expect(atLeast(57.9)).toBe('57')
    expect(atLeast(1.29)).toBe('1.2')
  })
})

describe('compare', () => {
  it('reads the sample before test as 4,818 gal a year, between 4,380 and 5,256', () => {
    const before = test(SAMPLE.first, SAMPLE.second)
    expect(before.kind).toBe('leak')
    if (before.kind !== 'leak') return
    expect(before.galPerYear).toBeCloseTo(4818, 6)
    expect(yearRange(before)!.lowGalPerYear).toBeCloseTo(4380, 6)
    expect(yearRange(before)!.highGalPerYear).toBeCloseTo(5256, 6)
  })
  it('a meter that holds still for 2 h after the sample shows at least 3,900 gal a year less', () => {
    const after = test(SAMPLE_AFTER.first, SAMPLE_AFTER.second, SAMPLE_AFTER.minutes)
    expect(after.kind).toBe('unresolved')
    expect(yearRange(after)).toEqual({ lowGalPerYear: 0, highGalPerYear: expect.closeTo(438, 6) })
    const c = compare(yearRange(test(SAMPLE.first, SAMPLE.second))!, yearRange(after)!)
    expect(c.kind).toBe('reduction')
    if (c.kind !== 'reduction') return
    expect(c.lowGalPerYear).toBeCloseTo(3942, 6) // 4,380 - 438
    expect(c.highGalPerYear).toBeCloseTo(5256, 6) // 5,256 - 0
    expect(atLeast(c.lowGalPerYear)).toBe('3,900')
    expect(comparisonText(c)).toBe('Reduction: at least 3,900 gallons a year (4,380 − 438 = 3,942, rounded down), at most 5,256.')
  })
  it('gives no number when the before test moved two steps and the after test one', () => {
    const before = test('100.0', '100.2') // between 438 and 1,314 gal a year
    const after = test('200.0', '200.1') // at most 876 gal a year
    const c = compare(yearRange(before)!, yearRange(after)!)
    expect(c.kind).toBe('cannot-show')
    expect(comparisonText(c)).toContain('This meter cannot show a reduction yet')
    expect(comparisonText(c)).not.toMatch(/at least/)
  })
  it('gives no number when the after test is as large as the before test', () => {
    const before = test('100.0', '101.1')
    expect(compare(yearRange(before)!, yearRange(before)!).kind).toBe('cannot-show')
  })
  it('has no range for an unfinished test', () => {
    expect(yearRange(test('100.0', ''))).toBeUndefined()
  })
})

describe('the copied text with a test before the repair', () => {
  it('writes out both tests, before first, then the comparison', () => {
    const before = test(SAMPLE.first, SAMPLE.second)
    const after = test(SAMPLE_AFTER.first, SAMPLE_AFTER.second)
    const text = workedSumText(after, { price: 6, unit: 'kgal' }, true, true, before)
    const lines = text.split('\n')
    expect(lines[0]).toBe('Leak Clock meter tests before and after the repair (sample readings, not a real test)')
    expect(text.indexOf('Before the repair')).toBeLessThan(text.indexOf('After the repair'))
    expect(text).toContain('18,403.4 gal  second reading')
    expect(text).toContain('18,431.7 gal  second reading')
    expect(text).toContain('× 365 4,818 gal  a year')
    expect(text).toContain('Too small for this meter to show in 2 h: at most 1.2 gallons a day.')
    expect(text).toContain('Reduction: at least 3,900 gallons a year')
    expect(text).toContain('The rate is a sample, not a real tariff.')
  })
  it('stays a single test without one', () => {
    const text = workedSumText(test('500.0', '500.6'), { price: undefined, unit: 'kgal' }, false, false)
    expect(text).not.toContain('Before the repair')
  })
})
