// Every reference figure the app shows, with the page it was read from and the date it was read.
// Each quote below was copied from the page on the date given. Nothing here is estimated by this project.

export const READ_ON = '2026-12-02'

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
    title: 'Leaks',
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
}

export const FIGURES = {
  meterTest: {
    source: 'epa',
    quote: 'Check your water meter before and after a two-hour period when no water is being used.',
  },
  dyeTest: {
    source: 'epa',
    quote: 'If any color shows up in the bowl after 10 minutes, you have a leak.',
  },
  toilet: {
    source: 'wssc',
    quote: 'A small toilet leak can waste about 200 gallons each day.',
  },
  faucet: {
    source: 'epa',
    quote: 'A leaky faucet that drips at the rate of one drip per second can waste more than 3,000 gallons per year.',
  },
  showerhead: {
    source: 'epa',
    quote: 'A showerhead leaking at 10 drips per minute wastes more than 500 gallons per year.',
  },
  dripsPerGallon: {
    source: 'usgs',
    quote: 'One gallon = 15,140 drips',
  },
} as const satisfies Record<string, Figure>

/** USGS assumes a drip of 1/4 millilitre and says there is no scientific definition of a drip's volume. */
export const DRIPS_PER_GALLON = 15140
/** Default wait from the EPA meter test quoted above. */
export const SUGGESTED_MINUTES = 120
