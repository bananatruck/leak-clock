// The hero walkthrough: the real result component, fed the sample readings as if typed at the meter.
// It loops with a pause control. Under reduced motion it is a still of the finished result.

import { useEffect, useMemo, useState } from 'react'
import { evaluate } from '../core/meterTest.ts'
import { parseNumber } from '../core/parse.ts'
import { SAMPLE, type State } from './state.ts'
import { clockText, Statement } from './Tool.tsx'

const FIRST = SAMPLE.first
const SECOND = SAMPLE.second
const WAIT = SAMPLE.minutes
const T_FIRST = 600
const T_CLOCK = 2200
const T_SECOND = 4700
const T_RESULT = 6300
export const LOOP_MS = 13000

/** What the walkthrough shows at a moment of its loop. Exported for tests. */
export function frameAt(t: number): Pick<State, 'first' | 'second' | 'minutes' | 'clockStartedAt'> {
  const typed = (text: string, from: number) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((t - from) / 170))))
  if (t < T_CLOCK) return { first: typed(FIRST, T_FIRST), second: '', minutes: 0, clockStartedAt: null }
  if (t < T_SECOND) return { first: FIRST, second: '', minutes: (WAIT * (t - T_CLOCK)) / (T_SECOND - 400 - T_CLOCK), clockStartedAt: 0 }
  return { first: FIRST, second: typed(SECOND, T_SECOND), minutes: WAIT, clockStartedAt: null }
}

function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches === true)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m) return
    const on = () => setReduced(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return reduced
}

export function HeroDemo() {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const [t, setT] = useState(T_RESULT)
  useEffect(() => {
    if (reduced || paused) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      setT((v) => (v + (now - last)) % LOOP_MS)
      last = now
    }, 100)
    return () => clearInterval(id)
  }, [reduced, paused])

  const f = reduced ? frameAt(LOOP_MS - 1) : frameAt(t)
  const minutes = Math.min(WAIT, f.minutes)
  const state: State = { ...SAMPLE, ...f, minutes }
  const outcome = useMemo(() => evaluate({ unit: state.unit, step: state.step, first: state.first, second: state.second, minutes }), [state.unit, state.step, state.first, state.second, minutes])
  const clockOn = f.clockStartedAt !== null

  return (
    <div className="window" role="group" aria-label="Walkthrough of the sample test">
      <div className="window-bar">
        <span className="window-title">Leak Clock</span>
        <span className="pill pill-quiet">Sample readings</span>
        {!reduced ? (
          <button type="button" className="pill pill-button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? 'Play the walkthrough' : 'Pause the walkthrough'}
          </button>
        ) : null}
      </div>
      <div className="window-body">
        <div className="demo-readings" aria-hidden="true">
          <div className="demo-field">
            <span className="demo-label">First reading</span>
            <span className="demo-value">
              {f.first || ' '}
              <span className="demo-unit">gal</span>
            </span>
          </div>
          <div className="demo-field">
            <span className="demo-label">{clockOn ? 'Clock running, no water used (sped up)' : 'Time with no water running'}</span>
            <span className="demo-value demo-clock">{clockText(minutes)}</span>
          </div>
          <div className="demo-field">
            <span className="demo-label">Second reading</span>
            <span className="demo-value">
              {f.second || ' '}
              <span className="demo-unit">gal</span>
            </span>
          </div>
        </div>
        <div className="demo-result">
          <Statement state={state} outcome={outcome} price={parseNumber(state.price)} minutes={minutes} headingId="demo-result" announce={false} />
        </div>
      </div>
    </div>
  )
}
