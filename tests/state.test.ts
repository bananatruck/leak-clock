import { describe, expect, it } from 'vitest'
import { load, reduce, SAMPLE, SAMPLE_AFTER, STORAGE_KEY } from '../src/ui/state.ts'
import { frameAt, LOOP_MS } from '../src/ui/HeroDemo.tsx'
import { parseNumber } from '../src/core/parse.ts'

describe('reduce', () => {
  it('clears the sample readings and keeps them cleared', () => {
    const s = reduce(SAMPLE, { type: 'start-own' })
    expect(s).toMatchObject({ sample: false, first: '', second: '', drips: [], dye: 'not-done' })
    expect(reduce(s, { type: 'first', text: '5' }).sample).toBe(false)
  })
  it('stops a running clock when the second reading is typed, and uses the elapsed time', () => {
    let s = reduce({ ...SAMPLE, sample: false, second: '' }, { type: 'clock-start', now: 0 })
    expect(s.clockStartedAt).toBe(0)
    s = reduce(s, { type: 'second', text: '1', now: 95 * 60000 })
    expect(s.clockStartedAt).toBeNull()
    expect(s.minutes).toBe(95)
  })
  it('stops the clock when the time is typed by hand', () => {
    const s = reduce(reduce(SAMPLE, { type: 'clock-start', now: 0 }), { type: 'minutes', minutes: 30 })
    expect(s).toMatchObject({ clockStartedAt: null, minutes: 30 })
  })
  it('resets the step when the unit changes, and refuses a step the unit does not offer', () => {
    const s = reduce(SAMPLE, { type: 'unit', unit: 'm3' })
    expect(s.step).toBe(0.001)
    expect(reduce(s, { type: 'step', step: 10 }).step).toBe(0.001)
  })
  it('marks the rate as the user’s own once it is edited', () => {
    expect(reduce(SAMPLE, { type: 'price', text: '7.10' }).rateIsSample).toBe(false)
    expect(reduce(SAMPLE, { type: 'rate-unit', unit: 'hcf' }).rateIsSample).toBe(false)
  })
  it('keeps drip counts whole and within range', () => {
    let s = reduce(SAMPLE, { type: 'drip-add', place: 'Tub' })
    s = reduce(s, { type: 'drip-set', index: 0, dripsPerMinute: 12.6 })
    expect(s.drips[0]!.dripsPerMinute).toBe(13)
    expect(reduce(s, { type: 'drip-set', index: 0, dripsPerMinute: -4 }).drips[0]!.dripsPerMinute).toBe(0)
    expect(reduce(s, { type: 'drip-remove', index: 0 }).drips).toEqual([])
  })
})

describe('load', () => {
  it('starts on the sample when nothing is saved or the saved text is broken', () => {
    expect(load(null)).toBe(SAMPLE)
    expect(load('{not json')).toBe(SAMPLE)
  })
  it('round-trips a saved test', () => {
    const s = { ...reduce(SAMPLE, { type: 'start-own' }), first: '12.5', clockStartedAt: 1000 }
    expect(load(JSON.stringify(s))).toEqual(s)
  })
  it('drops values it does not recognise', () => {
    const s = load(JSON.stringify({ unit: 'litres', step: 3, drips: [{ place: 'Roof', dripsPerMinute: 4 }, { place: 'Tub', dripsPerMinute: 2 }], dye: 'maybe' }))
    expect(s).toMatchObject({ unit: 'gal', step: 0.1, drips: [{ place: 'Tub', dripsPerMinute: 2 }], dye: 'not-done', sample: false })
  })
  it('uses a versioned key', () => {
    expect(STORAGE_KEY).toBe('leak-clock:v1')
  })
})

describe('the test before the repair', () => {
  it('keeps a leak result and clears the readings for the test after', () => {
    const own = { ...reduce(SAMPLE, { type: 'start-own' }), first: '500.0', second: '500.6' }
    const s = reduce(own, { type: 'retest' })
    expect(s.before).toEqual({ unit: 'gal', step: 0.1, first: '500.0', second: '500.6', minutes: 120 })
    expect(s).toMatchObject({ sample: false, first: '', second: '', drips: [], dye: 'not-done' })
  })
  it('fills the sample test after the repair with sample readings, still labelled as the sample', () => {
    const s = reduce(SAMPLE, { type: 'retest' })
    expect(s).toMatchObject({ sample: true, first: SAMPLE_AFTER.first, second: SAMPLE_AFTER.second, minutes: SAMPLE_AFTER.minutes })
    expect(s.before).toMatchObject({ first: SAMPLE.first, second: SAMPLE.second })
  })
  it('refuses to keep a result that is not a leak', () => {
    const s = { ...reduce(SAMPLE, { type: 'start-own' }), first: '500.0', second: '500.1' }
    expect(reduce(s, { type: 'retest' })).toBe(s)
  })
  it('is forgotten on request and when starting my own test', () => {
    const s = reduce(SAMPLE, { type: 'retest' })
    expect(reduce(s, { type: 'before-clear' }).before).toBeNull()
    expect(reduce(s, { type: 'start-own' }).before).toBeNull()
  })
  it('survives saving and loading under the same key', () => {
    const s = reduce({ ...reduce(SAMPLE, { type: 'start-own' }), first: '500.0', second: '500.6' }, { type: 'retest' })
    expect(load(JSON.stringify(s))).toEqual(s)
    expect(STORAGE_KEY).toBe('leak-clock:v1')
  })
  it('drops a malformed saved snapshot and keeps the rest', () => {
    const base = { ...reduce(SAMPLE, { type: 'start-own' }), first: '7.5' }
    const bad: unknown[] = [
      'yes',
      { unit: 'litres', step: 0.1, first: '1', second: '2', minutes: 120 },
      { unit: 'gal', step: 3, first: '1', second: '2', minutes: 120 },
      { unit: 'gal', step: 0.1, first: 1, second: '2', minutes: 120 },
      { unit: 'gal', step: 0.1, first: '1', second: '2', minutes: 0 },
      { unit: 'gal', step: 0.1, first: '1.0', second: '1.1', minutes: 120 }, // one step: not a leak
    ]
    for (const before of bad) {
      const s = load(JSON.stringify({ ...base, before }))
      expect(s.before).toBeNull()
      expect(s.first).toBe('7.5')
    }
    expect(load(JSON.stringify({ ...base, before: undefined })).before).toBeNull()
  })
})

describe('hero walkthrough', () => {
  it('types the first reading, runs the clock to the sample wait, then types the second reading', () => {
    expect(frameAt(0)).toMatchObject({ first: '', second: '' })
    expect(frameAt(3000)).toMatchObject({ first: SAMPLE.first, second: '', clockStartedAt: 0 })
    const end = frameAt(LOOP_MS - 1)
    expect(end).toMatchObject({ first: SAMPLE.first, second: SAMPLE.second, minutes: SAMPLE.minutes })
  })
})

describe('parseNumber with no-break spaces', () => {
  it('ignores them like ordinary spaces', () => {
    expect(parseNumber('1 234,5')).toBe(1234.5)
    expect(parseNumber('18 402.3')).toBe(18402.3)
  })
})

describe('a short clock run', () => {
  it('keeps whole seconds rather than rounding to zero minutes', () => {
    let s = reduce({ ...SAMPLE, sample: false, second: '' }, { type: 'clock-start', now: 0 })
    s = reduce(s, { type: 'clock-stop', now: 2_400 })
    expect(s.minutes).toBeCloseTo(2 / 60, 10)
  })
})
