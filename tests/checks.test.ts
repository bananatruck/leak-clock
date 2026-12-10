import { describe, expect, it } from 'vitest'
import { CHECKS, dripsToGalPerDay, rankChecks, tally, verdictText } from '../src/core/checks.ts'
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
    for (const f of Object.values(FIGURES)) {
      expect(SOURCES[f.source].url).toMatch(/^https:\/\//)
      expect(f.read).toMatch(/^2026-12-(02|10)$/)
    }
  })
})

describe('rankChecks', () => {
  it('puts the toilet first for the sample leak and orders by share of the flow', () => {
    const r = rankChecks(13.2)
    expect(r.map((c) => c.id)).toEqual(['toilet', 'faucet', 'showerhead'])
    expect(r[0]!.share).toBe(1)
    expect(r[1]!.share).toBeCloseTo(8.219 / 13.2, 3)
  })
  it('never moves a check out of the order of published typical sizes, whatever the flow', () => {
    for (const flow of [0, 0.5, 1.4, 5, 8.2, 13.2, 150, 200, 1200, 1e6]) expect(rankChecks(flow).map((c) => c.id)).toEqual(['toilet', 'faucet', 'showerhead'])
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

describe('the toilet verdict', () => {
  it('says a small toilet leak can account for all of a flow within its 200 gal a day', () => {
    const t = tally(13.2, 1.2, [], 'colour')
    expect(verdictText(t, 13.2)).toContain('A small toilet leak can be about 200 gal a day, so the toilet can account for all of it.')
  })
  it('does not say the toilet accounts for all of a flow far above 200 gal a day', () => {
    // 50 gal in 60 min is 1,200 gal a day: six times the cited small toilet leak.
    const t = tally(1200, 1.2 * 24, [], 'colour')
    expect(t.verdict).toBe('toilet-likely')
    expect(t.remainingGalPerDay).toBe(1200)
    const text = verdictText(t, 1200)!
    expect(text).not.toContain('can account for all of it')
    expect(text).toContain('A small toilet leak can be about 200 gal a day, less than the 1,200.0 gal a day here.')
    expect(text).toContain('run the meter test again after the repair')
  })
  it('compares the cited figure with what is left after counted drips', () => {
    const t = tally(1200, 1.2 * 24, [{ place: 'Tub', dripsPerMinute: 60 }], 'colour')
    const text = verdictText(t, 1200)!
    expect(text).toContain(`After the 5.7 gal a day of drips you counted, 1,194.3 gal a day is left.`)
    expect(text).not.toContain('can account for all of it')
  })
  it('stays silent before anything is checked', () => {
    expect(verdictText(tally(13.2, 1.2, [], 'not-done'), 13.2)).toBeNull()
  })
})
