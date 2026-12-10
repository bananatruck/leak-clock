// Number formatting for the worked sum. Figures keep their digits; the headline is rounded and says "about".

const grouped = (decimals: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

export function fixed(n: number, decimals: number): string {
  return grouped(decimals).format(n)
}

/** Two significant figures for numbers of 100 and above, whole numbers from 10, one decimal below 10. */
export function about(n: number): string {
  if (n >= 100) {
    const mag = 10 ** (Math.floor(Math.log10(n)) - 1)
    return fixed(Math.round(n / mag) * mag, 0)
  }
  if (n >= 10) return fixed(Math.round(n), 0)
  return fixed(Math.round(n * 10) / 10, 1)
}

/** Rounds up, at the precision of `about`: for an upper bound, which must not be understated. */
export function atMost(n: number): string {
  if (n >= 100) {
    const mag = 10 ** (Math.floor(Math.log10(n)) - 1)
    return fixed(Math.ceil(n / mag - 1e-9) * mag, 0)
  }
  if (n >= 10) return fixed(Math.ceil(n - 1e-9), 0)
  return fixed(Math.ceil(n * 10 - 1e-9) / 10, 1)
}

/** Rounds down, at the precision of `about`: for a lower bound, which must not be overstated. */
export function atLeast(n: number): string {
  if (n >= 100) {
    const mag = 10 ** (Math.floor(Math.log10(n)) - 1)
    return fixed(Math.floor(n / mag + 1e-9) * mag, 0)
  }
  if (n >= 10) return fixed(Math.floor(n + 1e-9), 0)
  return fixed(Math.floor(n * 10 + 1e-9) / 10, 1)
}

/** The same rounding as `about`, as a number, for the animated figure. */
export function aboutValue(n: number): number {
  return Number(about(n).replace(/,/g, ''))
}

export function money(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n >= 100 ? 0 : 2 }).format(n)
}

export function duration(minutes: number): string {
  if (minutes < 1) return `${Math.round(minutes * 60)} s`
  const total = Math.round(minutes)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

/** Minutes as written in the sum: whole minutes plainly, otherwise to two decimals. */
export function minutesText(minutes: number): string {
  return Number.isInteger(minutes) ? fixed(minutes, 0) : fixed(minutes, 2)
}
