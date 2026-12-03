// App state, its reducer, and saving it on the phone so a test can run overnight with the page closed.

import { DRIP_PLACES, type Drip, type DripPlace, type DyeResult } from '../core/checks.ts'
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
}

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
      return { ...s, sample: false, first: '', second: '', minutes: SUGGESTED_MINUTES, clockStartedAt: null, drips: [], dye: 'not-done' }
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
  }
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
    }
  } catch {
    return SAMPLE
  }
}
