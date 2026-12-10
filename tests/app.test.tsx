import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/ui/App.tsx'
import { STORAGE_KEY } from '../src/ui/state.ts'

beforeEach(() => {
  window.localStorage.clear()
})
afterEach(() => cleanup())

function tool() {
  return within(document.getElementById('app')!)
}

async function ownTest(first: string, second: string) {
  const user = userEvent.setup()
  render(<App />)
  await user.click(tool().getByRole('button', { name: 'Start my own test' }))
  await user.type(tool().getByLabelText('First reading'), first)
  await user.type(tool().getByLabelText('Second reading'), second)
  return user
}

describe('the app', () => {
  it('opens on the landing page and labels the sample everywhere it shows it', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Find out tonight if your water is leaking away')
    expect(screen.getAllByText('Sample readings').length).toBeGreaterThanOrEqual(1)
    expect(tool().getByRole('note')).toHaveTextContent('Sample readings. These numbers are made up')
    expect(tool().getByRole('heading', { name: 'Result for the sample readings' })).toBeInTheDocument()
    expect(screen.getByText('Scenario, not a real person')).toBeInTheDocument()
  })

  it('works the sample sum on screen, with the rate marked as a sample', () => {
    render(<App />)
    const t = tool()
    expect(t.getByText('4,818')).toBeInTheDocument()
    expect(t.getByText(/at the sample rate/)).toBeInTheDocument()
    expect(t.getByText(/between 4,400 and 5,300 gallons a year/)).toBeInTheDocument()
  })

  it('computes the user’s own test and drops the sample labels', async () => {
    await ownTest('500.0', '500.6')
    const t = tool()
    expect(t.queryByRole('note')).toBeNull()
    expect(t.getByRole('heading', { name: 'Your result' })).toBeInTheDocument()
    const sum = within(t.getAllByRole('table')[0]!)
    expect(sum.getByText('7.2')).toBeInTheDocument() // 0.6 gal in 2 h
    expect(sum.getByText('2,628')).toBeInTheDocument()
  })

  it('refuses to report a change of one step and says how small the leak must be', async () => {
    await ownTest('500.0', '500.1')
    const t = tool()
    expect(t.getByText('Too small for this meter to show')).toBeInTheDocument()
    expect(t.getByText(/2\.4 gal a day/)).toBeInTheDocument()
    expect(t.queryByText('What to check next')).toBeNull()
  })

  it('flags a second reading lower than the first', async () => {
    await ownTest('500.0', '499.0')
    expect(tool().getByLabelText('Second reading')).toHaveAttribute('aria-invalid', 'true')
    expect(tool().getByText(/a meter only counts up/)).toHaveAttribute('id', 'second-error')
    expect(tool().getByText('The second reading needs fixing.')).toBeInTheDocument()
  })

  it('offers the steps of a cubic-metre meter', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(tool().getByLabelText('Cubic metres'))
    const options = within(tool().getByLabelText('Smallest step you can read')).getAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual(['0.0001 m³', '0.001 m³', '0.01 m³'])
  })

  it('lists the checks largest published typical leak first, each figure with its source and the date read', () => {
    render(<App />)
    const checks = tool().getAllByRole('listitem').filter((li) => li.classList.contains('check'))
    expect(checks.map((c) => c.querySelector('h4')!.textContent)).toEqual(['Toilet dye test', 'Faucet drip count', 'Showerhead drip count'])
    expect(checks[0]).toHaveTextContent('A small toilet leak can waste about 200 gallons each day.')
    expect(within(checks[0]!).getByRole('link', { name: /WSSC Water/ })).toHaveAttribute('href', 'https://www.wsscwater.com/leaks')
    expect(checks[0]).toHaveTextContent('read December 2, 2026')
  })

  it('subtracts counted drips and says when they explain the leak', async () => {
    const user = await ownTest('500.0', '500.6') // 7.2 gal a day
    await user.click(tool().getByRole('button', { name: 'Count kitchen sink' }))
    const field = tool().getByLabelText('Kitchen sink, drips in one minute')
    await user.clear(field)
    await user.type(field, '76') // 76 drips a minute is 7.23 gal a day at 15,140 drips to the gallon
    expect(tool().getByText(/account for the 7\.2 gal a day your meter showed/)).toBeInTheDocument()
  })

  it('reports a coloured bowl as likely, never as a measured number', async () => {
    const user = await ownTest('500.0', '500.6')
    await user.click(tool().getByLabelText('Colour in the bowl'))
    expect(tool().getByText(/Colour in the bowl means water is leaking from the tank/)).toBeInTheDocument()
    expect(tool().getByText(/into the bowl\. A small toilet leak can be about 200 gal a day/)).toBeInTheDocument()
  })

  it('copies the worked sum as plain text', async () => {
    const user = await ownTest('500.0', '500.6')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await user.click(tool().getByRole('button', { name: 'Copy the worked sum' }))
    expect(writeText).toHaveBeenCalledOnce()
    const text = writeText.mock.calls[0]![0] as string
    expect(text).toContain('500.6 gal  second reading')
    expect(text).toContain('× 365 2,628 gal  a year')
    expect(text).toContain('The rate is a sample')
    expect(await tool().findByText('Copied the worked sum.')).toBeInTheDocument()
  })

  it('saves the test in this browser so it survives a reload', async () => {
    await ownTest('500.0', '500.6')
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)
    expect(saved).toMatchObject({ sample: false, first: '500.0', second: '500.6' })
    cleanup()
    render(<App />)
    expect(tool().getByLabelText('First reading')).toHaveValue('500.0')
  })

  it('shows the sample before and after the repair in one click, labelled as a sample', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(tool().getByRole('button', { name: 'Test again after the repair' }))
    const panel = within(tool().getByRole('region', { name: /Before and after the repair/ }))
    expect(panel.getByText('sample')).toBeInTheDocument()
    expect(panel.getByText(/Both tests are made up/)).toBeInTheDocument()
    expect(panel.getByText('3,900')).toBeInTheDocument()
    expect(panel.getByText(/4,380 − 438 = 3,942 gal a year/)).toBeInTheDocument()
    expect(tool().getByRole('heading', { name: 'Result after the repair, sample readings' })).toBeInTheDocument()
    await vi.waitFor(() => expect(document.activeElement).toHaveAttribute('id', 'compare-heading'))
  })

  it('gives no number when the meter cannot show a reduction', async () => {
    const user = await ownTest('100.0', '100.2') // two steps
    await user.click(tool().getByRole('button', { name: 'Test again after the repair' }))
    expect(tool().getByRole('heading', { name: 'Your meter test after the repair' })).toBeInTheDocument()
    await user.type(tool().getByLabelText('First reading'), '200.0')
    await user.type(tool().getByLabelText('Second reading'), '200.1') // one step
    const panel = within(tool().getByRole('region', { name: /Before and after the repair/ }))
    expect(panel.getByText('This meter cannot show a reduction yet')).toBeInTheDocument()
    expect(panel.queryByText(/At least/)).toBeNull()
    await user.click(panel.getByRole('button', { name: 'Forget the test from before the repair' }))
    expect(tool().queryByRole('region', { name: /Before and after the repair/ })).toBeNull()
  })

  it('quotes the EPA on a meter that moved one step, but not on one that did not move', async () => {
    const user = await ownTest('500.0', '500.1')
    const quote = 'If the meter changes at all, you probably have a leak.'
    expect(tool().getByText('Too small for this meter to show')).toBeInTheDocument()
    expect(tool().getByText(new RegExp(quote.replace(/\./g, '\\.')))).toHaveTextContent('read December 10, 2026')
    expect(tool().getByText(/To see a smaller leak, wait longer/)).toBeInTheDocument()
    await user.clear(tool().getByLabelText('Second reading'))
    await user.type(tool().getByLabelText('Second reading'), '500.0')
    expect(tool().getByText('Too small for this meter to show')).toBeInTheDocument()
    expect(tool().queryByText(new RegExp(quote.replace(/\./g, '\\.')))).toBeNull()
    expect(tool().getByText(/To see a smaller leak, wait longer/)).toBeInTheDocument()
  })
})
