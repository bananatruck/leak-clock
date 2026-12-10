// Every reference figure the app shows, with the page it was read from and the date it was read.
// Each quote below was copied from the page on the date given. Nothing here is estimated by this project.

/** The date the reference figures used by the arithmetic were read. */
export const READ_ON = '2026-12-02'
/** The date the national context figures were read. */
export const CONTEXT_READ_ON = '2026-12-10'

export interface Source {
  id: 'epa' | 'wssc' | 'usgs'
  publisher: string
  title: string
  url: string
}

export const SOURCES: Record<Source['id'], Source> = {
  epa: {
    id: 'epa',
    publisher: 'U.S. Environmental Protection Agency, WaterSense',
    title: 'Fix a Leak Week',
    url: 'https://www.epa.gov/watersense/fix-leak-week',
  },
  wssc: {
    id: 'wssc',
    publisher: 'WSSC Water (Maryland water utility)',
    title: 'Save Water and Money - Repair Leaks!',
    url: 'https://www.wsscwater.com/leaks',
  },
  usgs: {
    id: 'usgs',
    publisher: 'U.S. Geological Survey, Water Science School',
    title: 'Drip calculator: How much water does a leaking faucet waste?',
    url: 'https://water.usgs.gov/edu/activity-drip.html',
  },
}

export interface Figure {
  source: Source['id']
  /** Words copied from the source page. */
  quote: string
  /** The date the quote was read on the page, as YYYY-MM-DD. */
  read: string
}

export const FIGURES = {
  meterTest: {
    source: 'epa',
    quote: 'Check your water meter before and after a two-hour period when no water is being used.',
    read: READ_ON,
  },
  meterChanges: {
    source: 'epa',
    // The sentence after the meter test on the same page, read later than the others.
    quote: 'If the meter changes at all, you probably have a leak.',
    read: '2026-12-10',
  },
  dyeTest: {
    source: 'epa',
    quote: 'If any color shows up in the bowl after 10 minutes, you have a leak.',
    read: READ_ON,
  },
  toilet: {
    source: 'wssc',
    quote: 'A small toilet leak can waste about 200 gallons each day.',
    read: READ_ON,
  },
  faucet: {
    source: 'epa',
    quote: 'A leaky faucet that drips at the rate of one drip per second can waste more than 3,000 gallons per year.',
    read: READ_ON,
  },
  showerhead: {
    source: 'epa',
    quote: 'A showerhead leaking at 10 drips per minute wastes more than 500 gallons per year.',
    read: READ_ON,
  },
  dripsPerGallon: {
    source: 'usgs',
    quote: 'One gallon = 15,140 drips',
    read: READ_ON,
  },
} as const satisfies Record<string, Figure>

/** USGS assumes a drip of 1/4 millilitre and says there is no scientific definition of a drip's volume. */
export const DRIPS_PER_GALLON = 15140
/** Default wait from the EPA meter test quoted above. */
export const SUGGESTED_MINUTES = 120

/**
 * Scale context for the landing page: what household leaks add up to across the United States.
 * Shown only as context, never as savings this app achieves, and never used in any calculation:
 * no module in src/core other than this one refers to these figures, and a test checks that.
 */
export const CONTEXT_FIGURES = {
  householdLeaks: {
    source: 'epa',
    quote:
      "The average household's leaks can account for more than 9,300 gallons of water wasted every year and nine percent of homes have leaks that waste 50 gallons or more per day.",
    read: CONTEXT_READ_ON,
  },
  nationalLeaks: {
    source: 'epa',
    quote: 'Household leaks can waste nearly 1 trillion gallons of water annually nationwide',
    read: CONTEXT_READ_ON,
  },
} as const satisfies Record<string, Figure>
