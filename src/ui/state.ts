// App state, its reducer, and saving it on the phone so a test can run overnight with the page closed.

import { DRIP_PLACES, type Drip, type DripPlace, type DyeResult } from '../core/checks.ts'
import { evaluate } from '../core/meterTest.ts'
import { isRateUnit, SAMPLE_RATE, type RateUnit } from '../core/rate.ts'
import { SUGGESTED_MINUTES } from '../core/sources.ts'
import { DEFAULT_STEP, isMeterUnit, STEPS, type MeterUnit } from '../core/units.ts'

export interface State {
  /** True while the readings are the bundled sample. Only "Start my own test" clears it. */
  sample: boolean
  unit: MeterUnit
  step: number
  first: string
  second: string
  minutes: number
  /** When the clock was started (ms since epoch), or null when the time is typed or the clock is stopped. */
  clockStartedAt: number | null
  price: string
  rateUnit: RateUnit
  rateIsSample: boolean
  drips: Drip[]
  dye: DyeResult
  /** The leak test from before the repair, kept to compare with the test after it, or null. */
  before: Before | null
}

/** A finished meter test that showed a leak, as typed. */
export interface Before {
  unit: MeterUnit
  step: number
  first: string
  second: string
  minutes: number
}

export const SAMPLE: State = {
  sample: true,
  unit: 'gal',
  step: 0.1,
  first: '18,402.3',
  second: '18,403.4',
  minutes: SUGGESTED_MINUTES,
  clockStartedAt: null,
  price: SAMPLE_RATE.price,
  rateUnit: SAMPLE_RATE.unit,
  rateIsSample: true,
  drips: [],
  dye: 'not-done',
  before: null,
}

/**
 * Made-up readings for the test after the repair, shown only from the sample and labelled as a sample:
 * the meter does not move in 2 hours with no water running.
 */
export const SAMPLE_AFTER = { first: '18,431.7', second: '18,431.7', minutes: SUGGESTED_MINUTES }

export type Action =
  | { type: 'start-own' }
  | { type: 'unit'; unit: MeterUnit }
  | { type: 'step'; step: number }
  | { type: 'first'; text: string }
  | { type: 'second'; text: string; now: number }
  | { type: 'minutes'; minutes: number }
  | { type: 'clock-start'; now: number }
  | { type: 'clock-stop'; now: number }
  | { type: 'price'; text: string }
  | { type: 'rate-unit'; unit: RateUnit }
  | { type: 'drip-add'; place: DripPlace }
  | { type: 'drip-set'; index: number; dripsPerMinute: number }
  | { type: 'drip-remove'; index: number }
  | { type: 'dye'; dye: DyeResult }
  | { type: 'retest' }
  | { type: 'before-clear' }

export function elapsedMinutes(startedAt: number, now: number): number {
  return Math.max(0, (now - startedAt) / 60000)
}

/** Elapsed time to the whole second, in minutes, as kept when the clock stops. */
function stoppedMinutes(startedAt: number, now: number): number {
  return Math.round(elapsedMinutes(startedAt, now) * 60) / 60
}

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'start-own':
      return { ...s, sample: false, first: '', second: '', minutes: SUGGESTED_MINUTES, clockStartedAt: null, drips: [], dye: 'not-done', before: null }
    case 'unit':
      return { ...s, unit: a.unit, step: DEFAULT_STEP[a.unit] }
    case 'step':
      return STEPS[s.unit].includes(a.step) ? { ...s, step: a.step } : s
    case 'first':
      return { ...s, first: a.text }
    case 'second':
      // Typing the second reading stops a running clock at that moment: the reading and the time belong together.
      if (s.clockStartedAt !== null && a.text.trim() !== '') {
        return { ...s, second: a.text, minutes: stoppedMinutes(s.clockStartedAt, a.now), clockStartedAt: null }
      }
      return { ...s, second: a.text }
    case 'minutes':
      return { ...s, minutes: Math.max(0, Math.min(7 * 1440, Math.round(a.minutes))), clockStartedAt: null }
    case 'clock-start':
      return { ...s, clockStartedAt: a.now, second: '' }
    case 'clock-stop':
      return s.clockStartedAt === null ? s : { ...s, minutes: stoppedMinutes(s.clockStartedAt, a.now), clockStartedAt: null }
    case 'price':
      return { ...s, price: a.text, rateIsSample: false }
    case 'rate-unit':
      return { ...s, rateUnit: a.unit, rateIsSample: false }
    case 'drip-add':
      return { ...s, drips: [...s.drips, { place: a.place, dripsPerMinute: 0 }] }
    case 'drip-set':
      return { ...s, drips: s.drips.map((d, i) => (i === a.index ? { ...d, dripsPerMinute: Math.max(0, Math.min(600, Math.round(a.dripsPerMinute))) } : d)) }
    case 'drip-remove':
      return { ...s, drips: s.drips.filter((_, i) => i !== a.index) }
    case 'dye':
      return { ...s, dye: a.dye }
    case 'retest': {
      // Keep the leak result as "before" and clear the readings for the test after the repair.
      // From the sample, the test after is filled with sample readings so the comparison shows at once.
      if (s.clockStartedAt !== null) return s
      const before: Before = { unit: s.unit, step: s.step, first: s.first, second: s.second, minutes: s.minutes }
      if (evaluate(before).kind !== 'leak') return s
      const after = s.sample ? SAMPLE_AFTER : { first: '', second: '', minutes: SUGGESTED_MINUTES }
      return { ...s, ...after, clockStartedAt: null, drips: [], dye: 'not-done', before }
    }
    case 'before-clear':
      return { ...s, before: null }
  }
}

/** Accepts a saved "before" test only if it is well formed and still shows a leak; otherwise drops it. */
function loadBefore(v: unknown): Before | null {
  if (typeof v !== 'object' || v === null) return null
  const b = v as Partial<Record<keyof Before, unknown>>
  if (!isMeterUnit(b.unit) || typeof b.step !== 'number' || !STEPS[b.unit].includes(b.step)) return null
  if (typeof b.first !== 'string' || typeof b.second !== 'string' || typeof b.minutes !== 'number' || !(b.minutes > 0)) return null
  const before: Before = { unit: b.unit, step: b.step, first: b.first.slice(0, 20), second: b.second.slice(0, 20), minutes: b.minutes }
  return evaluate(before).kind === 'leak' ? before : null
}

export const STORAGE_KEY = 'leak-clock:v1'

/** Reads saved state, accepting only well-formed values; anything else falls back to the sample. */
export function load(raw: string | null): State {
  if (!raw) return SAMPLE
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof State, unknown>>
    const unit = isMeterUnit(v.unit) ? v.unit : SAMPLE.unit
    const step = typeof v.step === 'number' && STEPS[unit].includes(v.step) ? v.step : DEFAULT_STEP[unit]
    const drips = Array.isArray(v.drips)
      ? v.drips.flatMap((d: unknown) => {
          const o = d as { place?: unknown; dripsPerMinute?: unknown }
          return (DRIP_PLACES as readonly unknown[]).includes(o?.place) && typeof o.dripsPerMinute === 'number' && o.dripsPerMinute >= 0
            ? [{ place: o.place as DripPlace, dripsPerMinute: o.dripsPerMinute }]
            : []
        })
      : []
    return {
      sample: v.sample === true,
      unit,
      step,
      first: typeof v.first === 'string' ? v.first.slice(0, 20) : '',
      second: typeof v.second === 'string' ? v.second.slice(0, 20) : '',
      minutes: typeof v.minutes === 'number' && v.minutes >= 0 ? v.minutes : SUGGESTED_MINUTES,
      clockStartedAt: typeof v.clockStartedAt === 'number' ? v.clockStartedAt : null,
      price: typeof v.price === 'string' ? v.price.slice(0, 12) : SAMPLE.price,
      rateUnit: isRateUnit(v.rateUnit) ? v.rateUnit : SAMPLE.rateUnit,
      rateIsSample: v.rateIsSample !== false,
      drips,
      dye: v.dye === 'colour' || v.dye === 'clear' ? v.dye : 'not-done',
      before: loadBefore(v.before),
    }
  } catch {
    return SAMPLE
  }
}
