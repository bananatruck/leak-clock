// Reading numbers as people type them at a meter: "18,402.3", "18402.3", "1 234,567" or "0,4521".

/**
 * Parses a meter reading or a price. Returns undefined for empty or unreadable input.
 * Rules: spaces are ignored; with a point present, commas are thousands separators;
 * with no point, a single comma followed by exactly three digits is a thousands separator,
 * and any other single comma is a decimal comma.
 */
export function parseNumber(text: string): number | undefined {
  let s = text.replace(/\s/g, '') // \s includes no-break spaces
  if (s === '') return undefined
  if (s.includes('.')) {
    s = s.replace(/,/g, '')
  } else {
    const commas = s.split(',').length - 1
    if (commas === 1 && !/,\d{3}$/.test(s)) s = s.replace(',', '.')
    else s = s.replace(/,/g, '')
  }
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}
