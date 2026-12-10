import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTEXT_FIGURES, CONTEXT_READ_ON, FIGURES, READ_ON, SOURCES } from '../src/core/sources.ts'
import { App } from '../src/ui/App.tsx'

afterEach(() => cleanup())

describe('the national context figures', () => {
  it('are the EPA Fix a Leak Week wording, read on 2026-12-10, while the reference figures keep 2026-12-02', () => {
    expect(CONTEXT_FIGURES.householdLeaks.quote).toBe(
      "The average household's leaks can account for more than 9,300 gallons of water wasted every year and nine percent of homes have leaks that waste 50 gallons or more per day.",
    )
    expect(CONTEXT_FIGURES.nationalLeaks.quote).toBe('Household leaks can waste nearly 1 trillion gallons of water annually nationwide')
    for (const f of Object.values(CONTEXT_FIGURES)) {
      expect(SOURCES[f.source].url).toBe('https://www.epa.gov/watersense/fix-leak-week')
      expect(f.read).toBe(CONTEXT_READ_ON)
    }
    expect(CONTEXT_READ_ON).toBe('2026-12-10')
    expect(FIGURES.toilet.read).toBe(READ_ON)
  })

  it('render in one block labelled as context, each with its link and the date read', () => {
    render(<App />)
    const block = screen.getByRole('region', { name: 'Household leaks add up' })
    expect(within(block).getByText('Context, not a result of this app')).toBeInTheDocument()
    const quotes = block.querySelectorAll('figure')
    expect(quotes).toHaveLength(2)
    for (const [i, f] of Object.values(CONTEXT_FIGURES).entries()) {
      const q = quotes[i]!
      expect(q).toHaveTextContent(f.quote)
      expect(within(q as HTMLElement).getByRole('link')).toHaveAttribute('href', 'https://www.epa.gov/watersense/fix-leak-week')
      expect(q).toHaveTextContent('read December 10, 2026')
    }
    expect(block).toHaveTextContent('does not use them in any calculation')
  })

  it('are not imported by any arithmetic module', () => {
    const dir = join(import.meta.dirname, '..', 'src', 'core')
    for (const name of readdirSync(dir)) {
      if (name === 'sources.ts') continue
      expect(readFileSync(join(dir, name), 'utf8'), name).not.toMatch(/CONTEXT_FIGURES|CONTEXT_READ_ON/)
    }
  })
})
