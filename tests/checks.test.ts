import { describe, expect, it } from 'vitest'
import { CHECKS, dripsToGalPerDay, rankChecks, tally } from '../src/core/checks.ts'
import { FIGURES, READ_ON, SOURCES } from '../src/core/sources.ts'

describe('reference figures', () => {
  it('derive each reference flow from the number in its quote', () => {
    const toilet = CHECKS.find((c) => c.id === 'toilet')!
    expect(toilet.figure.quote).toContain('200 gallons each day')
    expect(toilet.refGalPerDay).toBe(200)
    const faucet = CHECKS.find((c) => c.id === 'faucet')!
    expect(faucet.figure.quote).toContain('3,000 gallons per year')
    expect(faucet.refGalPerDay).toBeCloseTo(8.219, 3)
    const shower = CHECKS.find((c) => c.id === 'showerhead')!
    expect(shower.figure.quote).toContain('500 gallons per year')
    expect(shower.refGalPerDay).toBeCloseTo(1.37, 2)
  })
  it('cite a fetched https page and the date it was read', () => {
    expect(READ_ON).toBe('2026-12-02')
    for (const f of Object.values(FIGURES)) expect(SOURCES[f.source].url).toMatch(/^https:\/\//)
  })
})

describe('rankChecks', () => {
  it('puts the toilet first for the sample leak and orders by share of the flow', () => {
    const r = rankChecks(13.2)
    expect(r.map((c) => c.id)).toEqual(['toilet', 'faucet', 'showerhead'])
    expect(r[0]!.share).toBe(1)
    expect(r[1]!.share).toBeCloseTo(8.219 / 13.2, 3)
  })
  it('keeps the listed order when every check could account for a tiny leak', () => {
    expect(rankChecks(1).map((c) => c.id)).toEqual(['toilet', 'faucet', 'showerhead'])
    expect(rankChecks(1).every((c) => c.share === 1)).toBe(true)
  })
})

describe('drips and the tally', () => {
  it('converts drips with the USGS drip size', () => {
    expect(dripsToGalPerDay(60)).toBeCloseTo((60 * 1440) / 15140, 10)
  })
  it('says the drips explain the leak when they cover it within the meter margin', () => {
    const t = tally(5.7, 1.2, [{ place: 'Kitchen sink', dripsPerMinute: 60 }], 'not-done')
    expect(t.verdict).toBe('drips-explain')
  })
  it('never turns a coloured bowl into a number', () => {
    const t = tally(13.2, 1.2, [], 'colour')
    expect(t.verdict).toBe('toilet-likely')
    expect(t.countedGalPerDay).toBe(0)
    expect(t.remainingGalPerDay).toBe(13.2)
  })
  it('calls the rest unexplained when the bowl is clear and the drips fall short', () => {
    const t = tally(13.2, 1.2, [{ place: 'Tub', dripsPerMinute: 20 }], 'clear')
    expect(t.verdict).toBe('unexplained')
    expect(t.remainingGalPerDay).toBeCloseTo(13.2 - (20 * 1440) / 15140, 10)
  })
  it('starts with nothing checked', () => {
    expect(tally(13.2, 1.2, [], 'not-done').verdict).toBe('nothing-checked')
  })
})
