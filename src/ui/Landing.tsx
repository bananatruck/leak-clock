import type { ReactNode } from 'react'
import { rankChecks } from '../core/checks.ts'
import { about, fixed } from '../core/format.ts'
import { evaluate } from '../core/meterTest.ts'
import { parseNumber } from '../core/parse.ts'
import { CONTEXT_FIGURES, CONTEXT_READ_ON, SOURCES, type Figure } from '../core/sources.ts'
import { workedSum } from '../core/workedSum.ts'
import { HeroDemo } from './HeroDemo.tsx'
import { SAMPLE } from './state.ts'
import { dateText, READ_ON_TEXT, Statement, SumTable } from './Tool.tsx'

const REPO = 'https://github.com/bananatruck/leak-clock'
const sampleOutcome = evaluate(SAMPLE)
const sampleRows = workedSum(sampleOutcome, { price: parseNumber(SAMPLE.price), unit: SAMPLE.rateUnit })
const tinyState = { ...SAMPLE, second: '18,402.4' }
const tinyOutcome = evaluate(tinyState)
const sampleDay = sampleOutcome.kind === 'leak' ? sampleOutcome.galPerDay : 0
const sampleYear = sampleOutcome.kind === 'leak' ? sampleOutcome.galPerYear : 0

function Arrow() {
  return (
    <svg className="arrow" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path d="M3 9h11M10 4.5 14.5 9 10 13.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <nav className="nav" aria-label="Main">
        <a className="wordmark" href="#top">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M11 11V5.5M11 11l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Leak Clock
        </a>
        <div className="nav-links">
          <a href="#how">How it works</a>
          <a href="#example">Example</a>
          <a href="#limits">Limits</a>
        </div>
        <div className="nav-end">
          <a className="quiet" href={REPO}>
            Source
          </a>
          <a className="btn btn-ink" href="#app">
            Open the app
          </a>
        </div>
      </nav>
    </header>
  )
}

export function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-heading">
      <div className="hero-grid">
        <div className="hero-left">
          <p className="pill pill-status">Runs in your browser, no account</p>
          <h1 id="hero-heading">Find out tonight if your water is leaking away</h1>
        </div>
        <div className="hero-right">
          <p>
            Read your water meter, use no water for two hours, and read it again. Leak Clock turns the two numbers into gallons a year and shows every step of the sum.
          </p>
          <a className="btn btn-accent btn-large" href="#app">
            Start a meter test <Arrow />
          </a>
        </div>
      </div>
      <ul className="tags" aria-label="Handles">
        {['Gallons', 'Cubic feet', 'Cubic metres', 'Toilet dye test', 'Drip count', 'Your own water rate'].map((t) => (
          <li key={t} className="pill pill-tag">
            {t}
          </li>
        ))}
      </ul>
      <div className="painted">
        <HeroDemo />
      </div>
    </section>
  )
}

function Fact({ figure, children }: { figure: string; children: ReactNode }) {
  return (
    <li className="fact">
      <span className="fact-figure">{figure}</span>
      <span className="fact-text">{children}</span>
    </li>
  )
}

export function Facts() {
  return (
    <section className="band" aria-labelledby="facts-heading">
      <h2 id="facts-heading" className="visually-hidden">
        Facts you can check
      </h2>
      <ul className="facts">
        <Fact figure="3 units">Meters that count in gallons, cubic feet or cubic metres, each with its own dial step.</Fact>
        <Fact figure="1 step">A change of one meter step or less is never called a leak. The app says it is too small to show.</Fact>
        <Fact figure="3 sources">Every reference figure is quoted from the EPA, the USGS or WSSC Water, with its link and the date it was read.</Fact>
        <Fact figure="0 servers">No account and no upload. Your readings stay in this browser.</Fact>
      </ul>
    </section>
  )
}

function ContextQuote({ figure }: { figure: Figure }) {
  const src = SOURCES[figure.source]
  return (
    <figure className="context-quote">
      <blockquote>“{figure.quote}”</blockquote>
      <figcaption>
        <a href={src.url}>
          {src.publisher}, {src.title}
        </a>
        , read {dateText(figure.read)}.
      </figcaption>
    </figure>
  )
}

/** National figures, shown as context only. Leak Clock does not compute, use or claim them. */
export function Context() {
  return (
    <section className="band" id="context" aria-labelledby="context-heading">
      <div className="context">
        <p className="pill pill-quiet">Context, not a result of this app</p>
        <h2 id="context-heading" className="section-title">
          Household leaks add up
        </h2>
        <ContextQuote figure={CONTEXT_FIGURES.householdLeaks} />
        <ContextQuote figure={CONTEXT_FIGURES.nationalLeaks} />
        <p className="context-note">
          These are the EPA’s figures, quoted as written. Leak Clock does not use them in any calculation and does not claim any of that water as saved. It measures one home’s leak, from that
          home’s own readings.
        </p>
      </div>
    </section>
  )
}

export function HowItWorks() {
  const steps: [string, string][] = [
    ['Read the meter', 'Type the number on the dial.'],
    ['Use no water', 'Two hours, or overnight. The clock keeps time.'],
    ['Read it again', 'Type the new number.'],
    ['Do the sum', 'Difference ÷ time waited × 365 days.'],
    ['Check in order', 'Toilet, faucets, showerhead: largest published typical leak first.'],
  ]
  return (
    <section className="band" id="how" aria-labelledby="how-heading">
      <div className="section-head">
        <h2 id="how-heading" className="section-title">
          How it works
        </h2>
        <p>Your meter counts every drop that passes it. With nothing turned on, anything it counts is a leak.</p>
      </div>
      <div className="diagram">
        <ol className="flow">
          {steps.map(([title, text], i) => (
            <li key={title} className={i === 3 ? 'flow-node flow-sum' : 'flow-node'}>
              <span className="flow-num">{i + 1}</span>
              <span className="flow-title">{title}</span>
              <span className="flow-text">{text}</span>
            </li>
          ))}
        </ol>
        <div className="flow-rule">
          <span className="flow-rule-label">The honesty rule</span>
          <p>
            A reading can be off by one step on the dial. If the meter moved one step or less, the leak could be zero, so Leak Clock says “too small for this meter to show” and tells you how long to wait to see a smaller leak.
          </p>
        </div>
      </div>
    </section>
  )
}

export function Proofs() {
  const ranked = rankChecks(sampleDay)
  return (
    <section className="band proofs" aria-labelledby="proofs-heading">
      <h2 id="proofs-heading" className="visually-hidden">
        What the app shows
      </h2>
      <div className="proof">
        <div className="proof-copy">
          <h3 className="proof-title">The whole sum, on screen</h3>
          <p>No black box. Every line of the arithmetic is shown, so you can redo it with a pencil or paste it into a message to your landlord.</p>
          <p className="proof-note">The readings, worked by the app.</p>
        </div>
        <div className="proof-shot">
          <SumTable rows={sampleRows} />
        </div>
      </div>
      <div className="proof proof-flip">
        <div className="proof-copy">
          <h3 className="proof-title">It says when the meter cannot tell</h3>
          <p>If the meter barely moved, Leak Clock will not invent a number. It gives the most the leak could be and how long to wait to see more.</p>
          <p className="proof-note">The second reading is one step higher.</p>
        </div>
        <div className="proof-shot">
          <Statement state={tinyState} outcome={tinyOutcome} price={parseNumber(SAMPLE.price)} minutes={SAMPLE.minutes} headingId="proof-tiny" announce={false} />
        </div>
      </div>
      <div className="proof">
        <div className="proof-copy">
          <h3 className="proof-title">The checks, with each one’s share</h3>
          <p>
            The checks follow the order of their published typical leak sizes, largest first. Each bar shows how much of your measured flow a typical leak of that kind would account for, and every
            figure links to its source.
          </p>
          <p className="proof-note">A leak of {fixed(sampleDay, 1)} gallons a day.</p>
        </div>
        <div className="proof-shot">
          <ol className="mini-checks">
            {ranked.map((c) => (
              <li key={c.id}>
                <span className="mini-name">{c.name}</span>
                <span className="mini-val">
                  {fixed(Math.min(c.refGalPerDay, sampleDay), 1)} of {fixed(sampleDay, 1)} gal a day
                </span>
                <span className="bar" aria-hidden="true">
                  <span className="bar-fill" style={{ width: `${Math.round(c.share * 100)}%` }} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export function WorkedExample() {
  return (
    <section className="band" id="example" aria-labelledby="example-heading">
      <div className="example">
        <p className="pill pill-quiet">Scenario, not a real person</p>
        <h2 id="example-heading" className="section-title">
          Rosa’s bill went up and nothing at home had changed
        </h2>
        <ol className="example-steps">
          <li>
            Rosa rents a flat in Long Beach. Her water bill jumped, and she does not know if something is leaking or if the bill is wrong.
          </li>
          <li>
            At 9 pm she reads the meter: <span className="mono">18,402.3</span> gallons. Nobody uses water for two hours. At 11 pm it reads <span className="mono">18,403.4</span>.
          </li>
          <li>
            Leak Clock shows the sum: 1.1 gallons in 2 hours is <span className="accent-ink">{fixed(sampleDay, 1)} gallons a day</span>, about <span className="accent-ink">{about(sampleYear)} gallons a year</span>.
          </li>
          <li>The checks start with the toilet, whose published typical leak is the largest of the three. She drops food colouring in the tank, and after 10 minutes the bowl has turned blue.</li>
          <li>She copies the worked sum into a message to her landlord. After the repair she runs the test again to see the meter hold still.</li>
        </ol>
        <p className="example-note">Rosa is made up. Her readings are the app’s sample readings, and the arithmetic is what the app does with them.</p>
      </div>
    </section>
  )
}

export function Limits() {
  return (
    <section className="band" id="limits" aria-labelledby="limits-heading">
      <div className="section-head">
        <h2 id="limits-heading" className="section-title">
          What it does not do
        </h2>
        <p>Plainly, so you know what the number means.</p>
      </div>
      <ul className="limits">
        <li>It measures water passing the meter while none is used on purpose. An ice maker, a water softener or a shared meter will read as a leak.</li>
        <li>It is only as fine as the step you can read. A change of one step or less is never reported as a leak.</li>
        <li>A yearly figure assumes the leak runs at the same rate all year. Toilet leaks often come and go.</li>
        <li>The cost uses one rate, and the default is a sample, not any city’s tariff. Tiers, sewer charges and fixed fees are not modelled.</li>
        <li>Drip sizes vary. The EPA and USGS figures do not agree on how big a drip is, and the app says which one it uses.</li>
        <li>It never contacts your landlord or utility. It gives you the sum to send yourself.</li>
      </ul>
    </section>
  )
}

export function CtaBand() {
  return (
    <section className="cta" aria-labelledby="cta-heading">
      <h2 id="cta-heading">Two readings, two hours, one honest number</h2>
      <a className="btn btn-ink btn-large" href="#app">
        Start a meter test <Arrow />
      </a>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <p className="footer-mark">Leak Clock</p>
          <p>
            Built for Green Shift Hacks 2026 by AI coding agents directed by its author. MIT licence. <a href={REPO}>Source code</a>, <a href={`${REPO}/blob/main/THIRD_PARTY_NOTICES.md`}>third-party notices</a>.
          </p>
        </div>
        <div>
          <p className="footer-mark">
            Sources, read {READ_ON_TEXT} and {dateText(CONTEXT_READ_ON)}
          </p>
          <ul className="sources">
            {Object.values(SOURCES).map((s) => (
              <li key={s.id}>
                {s.publisher}: <a href={s.url}>{s.title}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
