import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { DRIP_PLACES, dripsToGalPerDay, rankChecks, tally, verdictText, type CheckId, type DripPlace, type DyeResult, type RankedCheck, type Tally } from '../core/checks.ts'
import { compare, yearRange } from '../core/compare.ts'
import { about, atLeast, atMost, duration, fixed, money } from '../core/format.ts'
import { evaluate, perDay, type Outcome } from '../core/meterTest.ts'
import { parseNumber } from '../core/parse.ts'
import { RATE_UNIT_NAME, RATE_UNITS, yearlyCost, type RateUnit } from '../core/rate.ts'
import { FIGURES, READ_ON, SOURCES, type Figure } from '../core/sources.ts'
import { decimalsOf, METER_UNITS, STEPS, UNIT_NAME } from '../core/units.ts'
import { workedSum, workedSumText, type Row } from '../core/workedSum.ts'
import { elapsedMinutes, load, reduce, STORAGE_KEY, type Action, type State } from './state.ts'
import { Stepper } from './Stepper.tsx'
import { YearlyFigure } from './YearlyFigure.tsx'

/** A YYYY-MM-DD date as "December 2, 2026". */
export function dateText(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export const READ_ON_TEXT = dateText(READ_ON)

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function useNow(running: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [running])
  return now
}

export function clockText(minutes: number): string {
  const s = Math.floor(minutes * 60)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function Tool() {
  const [state, dispatch] = useReducer(reduce, undefined, () => load(readStorage()))
  const running = state.clockStartedAt !== null
  const now = useNow(running)
  const minutes = state.clockStartedAt !== null ? elapsedMinutes(state.clockStartedAt, now) : state.minutes

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Private browsing can refuse storage; the test still works for this visit.
    }
  }, [state])

  const outcome = useMemo(
    () => evaluate({ unit: state.unit, step: state.step, first: state.first, second: state.second, minutes }),
    [state.unit, state.step, state.first, state.second, minutes],
  )
  const price = parseNumber(state.price)

  return (
    <section className="tool" id="app" aria-labelledby="app-heading">
      <div className="tool-head">
        <h2 id="app-heading" className="section-title">
          Run your own test
        </h2>
        {state.sample ? (
          <div className="sample-note" role="note">
            <p>
              <strong>Sample readings.</strong> These numbers are made up to show how the test works. They are not anyone's meter.
            </p>
            <button type="button" className="btn btn-accent" onClick={() => dispatch({ type: 'start-own' })}>
              Start my own test
            </button>
          </div>
        ) : (
          <p className="tool-sub">Your readings are saved in this browser only, so you can close the page while you wait.</p>
        )}
      </div>
      <div className="tool-grid">
        <TestForm state={state} dispatch={dispatch} minutes={minutes} outcome={outcome} />
        <div className="results">
          {state.before !== null ? <Compare state={state} dispatch={dispatch} outcome={outcome} /> : null}
          <Statement state={state} outcome={outcome} price={price} minutes={minutes} headingId="result" />
          {outcome.kind === 'leak' && state.before === null && !running ? <Retest sample={state.sample} dispatch={dispatch} /> : null}
          {outcome.kind === 'leak' ? <NextChecks state={state} dispatch={dispatch} outcome={outcome} /> : null}
          {outcome.kind === 'leak' || outcome.kind === 'unresolved' ? <CopySum state={state} outcome={outcome} price={price} /> : null}
        </div>
      </div>
    </section>
  )
}

interface FormProps {
  state: State
  dispatch: (a: Action) => void
  minutes: number
  outcome: Outcome
}

function TestForm({ state, dispatch, minutes, outcome }: FormProps) {
  const u = UNIT_NAME[state.unit]
  const running = state.clockStartedAt !== null
  const sampleTag = state.sample ? <span className="tag">sample</span> : null
  const firstError = outcome.kind === 'error' && outcome.field === 'first' ? outcome.message : null
  const secondError = outcome.kind === 'error' && outcome.field === 'second' ? outcome.message : null
  const h = Math.floor(Math.round(minutes) / 60)
  const m = Math.round(minutes) % 60
  return (
    <section className="test" aria-labelledby="test-heading">
      <h3 id="test-heading" className="statement-title">{state.before !== null ? 'Your meter test after the repair' : 'Your meter test'}</h3>
      {state.before !== null ? <p className="hint">The test from before the repair is kept for the comparison. Read the meter the same way as before.</p> : null}

      <fieldset className="units">
        <legend>Your meter counts in</legend>
        <div className="segmented">
          {METER_UNITS.map((unit) => (
            <label key={unit} className="segment">
              <input type="radio" name="unit" value={unit} checked={state.unit === unit} onChange={() => dispatch({ type: 'unit', unit })} />
              <span>{UNIT_NAME[unit].many[0]!.toUpperCase() + UNIT_NAME[unit].many.slice(1)}</span>
            </label>
          ))}
        </div>
        <p className="hint">The unit is printed on the meter face.</p>
      </fieldset>

      <div className="field">
        <label htmlFor="step">Smallest step you can read</label>
        <select id="step" className="select" value={state.step} onChange={(e) => dispatch({ type: 'step', step: Number(e.currentTarget.value) })}>
          {STEPS[state.unit].map((s) => (
            <option key={s} value={s}>
              {fixed(s, decimalsOf(s))} {u.short}
            </option>
          ))}
        </select>
        <p className="hint">The finest mark on the dial or the last wheel you can read for sure. The app will not report a leak smaller than this step can show.</p>
      </div>

      <ol className="sequence">
        <li>
          <h4>Read the meter</h4>
          <ReadingField id="first" label="First reading" unit={u.short} value={state.first} tag={sampleTag} error={firstError} onChange={(text) => dispatch({ type: 'first', text })} />
          {!state.sample ? (
            running ? (
              <p className="clock" role="timer" aria-live="off">
                Clock running <span className="clock-face">{clockText(minutes)}</span>
              </p>
            ) : (
              <button type="button" className="btn" disabled={state.first.trim() === ''} onClick={() => dispatch({ type: 'clock-start', now: Date.now() })}>
                Start the clock
              </button>
            )
          ) : null}
        </li>
        <li>
          <h4>Use no water</h4>
          <p className="hint">
            No taps, flushes, dishwasher or washing machine. The EPA suggests two hours: <Quote figure={FIGURES.meterTest} />
          </p>
          {running ? (
            <div className="clock-actions">
              <p className="hint">The clock stops by itself when you type the second reading.</p>
              <button type="button" className="btn" onClick={() => dispatch({ type: 'clock-stop', now: Date.now() })}>
                Stop the clock
              </button>
            </div>
          ) : (
            <div className="duration" role="group" aria-label="Time with no water running">
              <Stepper id="hours" label="Hours" value={h} max={168} onChange={(n) => dispatch({ type: 'minutes', minutes: n * 60 + m })} />
              <Stepper id="mins" label="Minutes" value={m} step={5} max={59} onChange={(n) => dispatch({ type: 'minutes', minutes: h * 60 + n })} />
            </div>
          )}
        </li>
        <li>
          <h4>Read it again</h4>
          <ReadingField
            id="second"
            label="Second reading"
            unit={u.short}
            value={state.second}
            tag={sampleTag}
            error={secondError}
            onChange={(text) => dispatch({ type: 'second', text, now: Date.now() })}
          />
        </li>
      </ol>

      <div className="field rate">
        <label htmlFor="price">Your water rate {state.rateIsSample ? <span className="tag">sample</span> : null}</label>
        <div className="rate-row">
          <span className="currency" aria-hidden="true">
            $
          </span>
          <input id="price" className="num" type="text" inputMode="decimal" autoComplete="off" value={state.price} onChange={(e) => dispatch({ type: 'price', text: e.currentTarget.value })} />
          <select aria-label="Rate is charged" className="select" value={state.rateUnit} onChange={(e) => dispatch({ type: 'rate-unit', unit: e.currentTarget.value as RateUnit })}>
            {RATE_UNITS.map((r) => (
              <option key={r} value={r}>
                {RATE_UNIT_NAME[r]}
              </option>
            ))}
          </select>
        </div>
        <p className="hint">
          {state.rateIsSample ? 'A sample rate, not any city’s tariff. ' : ''}Use the water rate on your bill. If the bill also charges sewer by the unit of water, add that rate too.
        </p>
      </div>
    </section>
  )
}

function ReadingField(props: { id: string; label: string; unit: string; value: string; tag: ReactNode; error: string | null; onChange: (t: string) => void }) {
  const errId = `${props.id}-error`
  return (
    <div className="field">
      <label htmlFor={props.id}>
        {props.label} {props.tag}
      </label>
      <div className="reading-row">
        <input
          id={props.id}
          className="num reading"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          value={props.value}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={props.error ? errId : undefined}
          onChange={(e) => props.onChange(e.currentTarget.value)}
        />
        <span className="reading-unit">{props.unit}</span>
      </div>
      {props.error ? (
        <p className="error" id={errId}>
          {props.error}
        </p>
      ) : null}
    </div>
  )
}

export function Statement({
  state,
  outcome,
  price,
  minutes,
  headingId,
  announce = true,
}: {
  state: State
  outcome: Outcome
  price: number | undefined
  minutes: number
  headingId: string
  announce?: boolean
}) {
  const rows = workedSum(outcome, { price, unit: state.rateUnit })
  const u = UNIT_NAME[state.unit]
  const stepText = `${fixed(state.step, decimalsOf(state.step))} ${u.short}`
  let body: ReactNode
  let live = ''
  switch (outcome.kind) {
    case 'incomplete': {
      const floor = minutes > 0 ? perDay(2 * state.step, state.unit, minutes) : undefined
      body = (
        <div className="waiting">
          <p className="lead">
            {outcome.need === 'first'
              ? 'Read your meter and type the first reading.'
              : outcome.need === 'time'
                ? 'Set how long no water was used.'
                : state.clockStartedAt !== null
                  ? 'Use no water. When the time is up, read the meter again and type the second reading.'
                  : 'Type the second reading.'}
          </p>
          {floor !== undefined && outcome.need !== 'first' ? (
            <p>
              With steps of {stepText} and {duration(minutes)} of waiting, this test reports any leak above <span className="data">{fixed(floor, 1)} gal a day</span>. The longer you
              wait, the smaller the leak it can show.
            </p>
          ) : null}
        </div>
      )
      break
    }
    case 'error':
      body = <p className="lead">{outcome.field === 'first' ? 'The first reading needs fixing.' : outcome.field === 'second' ? 'The second reading needs fixing.' : 'The time needs fixing.'}</p>
      break
    case 'unresolved': {
      const overnight = perDay(2 * state.step, state.unit, 8 * 60)
      live = `Too small for this meter to show. At most ${atMost(outcome.upperGalPerDay)} gallons a day.`
      body = (
        <>
          <p className="verdict">Too small for this meter to show</p>
          <p className="lead">
            In {duration(outcome.minutes)} the meter moved {fixed(outcome.delta, decimalsOf(state.step))} {u.short}, which is {outcome.delta === 0 ? 'not even one step' : 'one step'}. A leak could be anywhere from none
            to <span className="data">{atMost(outcome.upperGalPerDay)} gal a day</span> ({atMost(outcome.upperGalPerYear)} gal a year), so the app does not report a number.
          </p>
          {outcome.delta > 0 ? (
            <p>
              The meter did move, and the EPA says: <Quote figure={FIGURES.meterChanges} /> One step can also come from how the dial is read, so a longer wait settles it.
            </p>
          ) : null}
          <p>
            To see a smaller leak, wait longer. Over 8 hours, steps of {stepText} report any leak above {fixed(overnight, 1)} gal a day.
          </p>
        </>
      )
      break
    }
    case 'leak': {
      const cost = price !== undefined ? yearlyCost(outcome.galPerYear, price, state.rateUnit) : undefined
      live = `About ${about(outcome.galPerYear)} gallons a year, ${fixed(outcome.galPerDay, 1)} gallons a day.`
      body = (
        <>
          <p className="headline">
            <span className="about">About</span> <YearlyFigure value={Number(about(outcome.galPerYear).replace(/,/g, ''))} />
            <span className="headline-unit">gallons a year</span>
          </p>
          <p className="rate-line">
            <span className="data">{fixed(outcome.galPerDay, 1)} gal a day</span>, {fixed(outcome.galPerHour, 2)} gal an hour
            {cost !== undefined ? (
              <>
                , {money(cost)} a year{state.rateIsSample ? ' at the sample rate' : ' at your rate'}
              </>
            ) : null}
          </p>
          <p className="range">
            Your meter reads to {stepText}, so the true change was between {fixed(outcome.delta - outcome.step, decimalsOf(state.step))} and {fixed(outcome.delta + outcome.step, decimalsOf(state.step))}{' '}
            {u.short}: between {about(outcome.lowGalPerYear)} and {about(outcome.highGalPerYear)} gallons a year.
          </p>
        </>
      )
      break
    }
  }
  return (
    <section className="statement" aria-labelledby={headingId}>
      <h3 id={headingId} className="statement-title">
        {state.before !== null ? (state.sample ? 'Result after the repair, sample readings' : 'Your result after the repair') : state.sample ? 'Result for the sample readings' : 'Your result'}
      </h3>
      {body}
      {announce ? (
        <p className="visually-hidden" aria-live="polite">
          {live}
        </p>
      ) : null}
      {rows.length > 0 ? <SumTable rows={rows} /> : null}
      {outcome.kind === 'leak' ? (
        <p className="impact">
          What these numbers show: until it is fixed, this leak passes about {about(outcome.galPerYear)} gallons a year through the meter that nobody uses. Fixing it saves that water at the source, and
          you can prove the fix by running the same test again and seeing the meter hold still.
        </p>
      ) : null}
    </section>
  )
}

export function SumTable({ rows }: { rows: Row[] }) {
  return (
    <table className="sum">
      <caption>The arithmetic</caption>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={[r.total ? 'total' : '', r.data ? 'data-row' : ''].join(' ').trim() || undefined}>
            <td className="op">{r.op}</td>
            <td className="val">
              {r.value}
              {r.unit ? <span className="u"> {r.unit}</span> : null}
            </td>
            <td className="note">{r.note}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Quote({ figure }: { figure: Figure }) {
  const src = SOURCES[figure.source]
  return (
    <span className="quote">
      “{figure.quote}” <a href={src.url}>{src.publisher.split(',')[0]}</a>, read {dateText(figure.read)}.
    </span>
  )
}

function NextChecks({ state, dispatch, outcome }: { state: State; dispatch: (a: Action) => void; outcome: Extract<Outcome, { kind: 'leak' }> }) {
  const ranked = rankChecks(outcome.galPerDay)
  const margin = perDay(outcome.step, outcome.unit, outcome.minutes)
  const t = tally(outcome.galPerDay, margin, state.drips, state.dye)
  return (
    <section className="next" aria-labelledby="next-heading">
      <h3 id="next-heading" className="statement-title">What to check next</h3>
      <p className="hint">
        In the order of their published typical leak sizes, largest first. Each bar shows how much of your {fixed(outcome.galPerDay, 1)} gal a day a typical leak of that kind would account for. A
        figure is a typical size, not a limit.
      </p>
      <ol className="checks">
        {ranked.map((c) => (
          <CheckItem key={c.id} check={c} measured={outcome.galPerDay} state={state} dispatch={dispatch} />
        ))}
      </ol>
      <Verdict t={t} measured={outcome.galPerDay} />
    </section>
  )
}

const PLACES_FOR: Record<Exclude<CheckId, 'toilet'>, readonly DripPlace[]> = {
  faucet: DRIP_PLACES.filter((p) => p !== 'Shower'),
  showerhead: ['Shower'],
}

function CheckItem({ check, measured, state, dispatch }: { check: RankedCheck; measured: number; state: State; dispatch: (a: Action) => void }) {
  const accounted = Math.min(check.refGalPerDay, measured)
  return (
    <li className="check">
      <h4>{check.name}</h4>
      <p className="share">
        <span className="data">{fixed(accounted, 1)}</span> of your {fixed(measured, 1)} gal a day
        <span className="bar" aria-hidden="true">
          <span className="bar-fill" style={{ width: `${Math.round(check.share * 100)}%` }} />
        </span>
      </p>
      <p>{check.how}</p>
      <p className="figure">
        <Quote figure={check.figure} /> That is {check.basis}.
      </p>
      {check.id === 'toilet' ? (
        <fieldset className="dye">
          <legend>What did you see?</legend>
          <div className="segmented">
            {(
              [
                ['not-done', 'Not done yet'],
                ['colour', 'Colour in the bowl'],
                ['clear', 'Bowl stayed clear'],
              ] as [DyeResult, string][]
            ).map(([v, label]) => (
              <label key={v} className="segment">
                <input type="radio" name="dye" value={v} checked={state.dye === v} onChange={() => dispatch({ type: 'dye', dye: v })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <Drips places={PLACES_FOR[check.id]} state={state} dispatch={dispatch} />
      )}
    </li>
  )
}

function Drips({ places, state, dispatch }: { places: readonly DripPlace[]; state: State; dispatch: (a: Action) => void }) {
  const rows = state.drips.map((d, index) => ({ d, index })).filter(({ d }) => places.includes(d.place))
  return (
    <div className="drips">
      {rows.map(({ d, index }) => (
        <div key={index} className="drip">
          <Stepper id={`drip-${index}`} label={`${d.place}, drips in one minute`} value={d.dripsPerMinute} max={600} onChange={(n) => dispatch({ type: 'drip-set', index, dripsPerMinute: n })} />
          <p className="drip-out">
            = <span className="data">{fixed(dripsToGalPerDay(d.dripsPerMinute), 2)} gal a day</span>
            <button type="button" className="link-button" onClick={() => dispatch({ type: 'drip-remove', index })}>
              Remove {d.place.toLowerCase()}
            </button>
          </p>
        </div>
      ))}
      <div className="add-places" role="group" aria-label="Count drips at">
        {places.map((p) => (
          <button key={p} type="button" className="btn btn-small" onClick={() => dispatch({ type: 'drip-add', place: p })}>
            Count {p.toLowerCase()}
          </button>
        ))}
      </div>
      {rows.length > 0 ? (
        <p className="hint">
          Drips are turned into gallons at <Quote figure={FIGURES.dripsPerGallon} /> The USGS assumes a drip of a quarter millilitre and says a drip has no exact size.
        </p>
      ) : null}
    </div>
  )
}

function Verdict({ t, measured }: { t: Tally; measured: number }) {
  const text = verdictText(t, measured)
  if (text === null) return null
  return (
    <p className="verdict-box" role="status">
      {text}
    </p>
  )
}

function focusSoon(id: string): void {
  // After the click has re-rendered the panel, so keyboard and screen reader users land on what changed.
  setTimeout(() => document.getElementById(id)?.focus(), 0)
}

function Retest({ sample, dispatch }: { sample: boolean; dispatch: (a: Action) => void }) {
  return (
    <section className="retest" aria-labelledby="retest-heading">
      <h3 id="retest-heading" className="statement-title">
        After the repair
      </h3>
      <p className="hint">
        {sample
          ? 'Once a leak is fixed, the same test shows how much less the meter counts. With the sample, the test after the repair is filled in with sample readings: the meter does not move in 2 hours.'
          : 'Once the leak is fixed, run the same test again. Leak Clock keeps this result and shows how much less the meter counts.'}
      </p>
      <button
        type="button"
        className="btn btn-accent"
        onClick={() => {
          dispatch({ type: 'retest' })
          focusSoon('compare-heading')
        }}
      >
        Test again after the repair
      </button>
    </section>
  )
}

function Compare({ state, dispatch, outcome }: { state: State; dispatch: (a: Action) => void; outcome: Outcome }) {
  const beforeOutcome = evaluate(state.before!)
  const before = yearRange(beforeOutcome)
  if (beforeOutcome.kind !== 'leak' || before === undefined) return null
  const after = yearRange(outcome)
  const c = after !== undefined ? compare(before, after) : undefined
  return (
    <section className="compare" aria-labelledby="compare-heading">
      <h3 id="compare-heading" className="statement-title" tabIndex={-1}>
        Before and after the repair {state.sample ? <span className="tag">sample</span> : null}
      </h3>
      {state.sample ? (
        <p className="sample-line">
          <strong>Sample readings.</strong> Both tests are made up to show the comparison. The test after the repair has the meter not moving in 2 hours.
        </p>
      ) : null}
      <dl className="compare-tests">
        <div>
          <dt>Before</dt>
          <dd>
            between <span className="data">{fixed(before.lowGalPerYear, 0)}</span> and <span className="data">{fixed(before.highGalPerYear, 0)}</span> gal a year
          </dd>
        </div>
        <div>
          <dt>After</dt>
          <dd>
            {after === undefined ? (
              'not finished yet'
            ) : outcome.kind === 'leak' ? (
              <>
                between <span className="data">{fixed(after.lowGalPerYear, 0)}</span> and <span className="data">{fixed(after.highGalPerYear, 0)}</span> gal a year
              </>
            ) : (
              <>
                at most <span className="data">{fixed(after.highGalPerYear, 0)}</span> gal a year
              </>
            )}
          </dd>
        </div>
      </dl>
      {c === undefined ? (
        <p className="lead">Read the meter again with no water running. The comparison appears when the test after the repair is finished.</p>
      ) : c.kind === 'reduction' ? (
        <>
          <p className="headline">
            <span className="about">At least</span> <span className="yearly-figure">{atLeast(c.lowGalPerYear)}</span>
            <span className="headline-unit">gallons a year less through the meter</span>
          </p>
          <p className="range">
            The least the leak could have been before, minus the most it could be after: {fixed(before.lowGalPerYear, 0)} − {fixed(c.after.highGalPerYear, 0)} = {fixed(c.lowGalPerYear, 0)} gal a year,
            rounded down. At most {fixed(c.highGalPerYear, 0)}.
          </p>
        </>
      ) : (
        <>
          <p className="verdict">This meter cannot show a reduction yet</p>
          <p className="lead">
            Before the repair the leak could be as low as {fixed(before.lowGalPerYear, 0)} gal a year, and after it as high as {fixed(c.after.highGalPerYear, 0)}, so these readings do not show
            that less water passes. A longer wait on the test after the repair lets the meter show a smaller leak.
          </p>
        </>
      )}
      <p className="visually-hidden" aria-live="polite">
        {c === undefined ? '' : c.kind === 'reduction' ? `At least ${atLeast(c.lowGalPerYear)} gallons a year less through the meter.` : 'This meter cannot show a reduction yet.'}
      </p>
      <button type="button" className="link-button compare-clear" onClick={() => dispatch({ type: 'before-clear' })}>
        Forget the test from before the repair
      </button>
    </section>
  )
}

function CopySum({ state, outcome, price }: { state: State; outcome: Outcome; price: number | undefined }) {
  const [status, setStatus] = useState('')
  const before = state.before !== null ? evaluate(state.before) : undefined
  const text = workedSumText(outcome, { price, unit: state.rateUnit }, state.rateIsSample, state.sample, before)
  return (
    <section className="copy" aria-labelledby="copy-heading">
      <h3 id="copy-heading" className="statement-title">Send it to your landlord</h3>
      <p className="hint">The worked sum as plain text, to paste into a message. Nothing is sent from this page.</p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          navigator.clipboard
            ?.writeText(text)
            .then(() => setStatus('Copied the worked sum.'))
            .catch(() => setStatus('Copy did not work here. Select the text below instead.'))
          if (!navigator.clipboard) setStatus('Copy did not work here. Select the text below instead.')
        }}
      >
        Copy the worked sum
      </button>
      <p className="copy-status" role="status">
        {status}
      </p>
      {status.startsWith('Copy did not') ? <pre className="copy-text">{text}</pre> : null}
    </section>
  )
}
