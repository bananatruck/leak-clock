// Browser smoke test of the production build at 1440 and 390 pixels wide.
// Usage: pnpm build && pnpm smoke [screenshot-dir]   (CHROMIUM_PATH may point at any Chromium or Chrome binary)

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, type Browser, type Page } from 'playwright-core'
import { chromiumPath, serveDist } from './serve.ts'

const outDir = process.argv[2] ?? join(import.meta.dirname, '..', '.cache', 'smoke')
mkdirSync(outDir, { recursive: true })
let checks = 0

function check(cond: unknown, message: string): void {
  if (!cond) throw new Error(`smoke check failed: ${message}`)
  checks++
  console.log(`ok - ${message}`)
}

async function shot(page: Page, name: string, full = false): Promise<void> {
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: full })
}

async function scenario(browser: Browser, url: string, width: number, height: number): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number }
    w.__cls = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto(url)
  await page.locator('.hero h1').waitFor()
  check((await page.locator('h1').innerText()).includes('Find out tonight'), `${width}px: the landing page opens on the person's outcome`)
  check((await page.locator('.window .pill-quiet').innerText()) === 'Sample readings', `${width}px: the hero product is labelled as sample readings`)
  await page.waitForTimeout(2000)
  await shot(page, `first-screen-${width}`)

  // The walkthrough loops inside a window of fixed height, so nothing below it moves.
  const heights = new Set<number>()
  for (let i = 0; i < 12; i++) {
    heights.add(Math.round((await page.locator('.window').boundingBox())!.height))
    await page.waitForTimeout(600)
  }
  check(heights.size === 1, `${width}px: the walkthrough window keeps one height through its loop (${[...heights].join(', ')} px)`)
  const pause = page.getByRole('button', { name: 'Pause the walkthrough' })
  await pause.focus()
  await page.keyboard.press('Enter')
  check((await page.getByRole('button', { name: 'Play the walkthrough' }).getAttribute('aria-pressed')) === 'true', `${width}px: the walkthrough pauses from the keyboard`)
  const frozen = await page.locator('.window-body').innerText()
  await page.waitForTimeout(800)
  check((await page.locator('.window-body').innerText()) === frozen, `${width}px: a paused walkthrough does not change`)
  const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
  check(cls < 0.05, `${width}px: cumulative layout shift while loading and looping is ${cls.toFixed(4)}`)
  await shot(page, `landing-${width}`, true)
  const context = page.locator('#context')
  check(
    (await context.locator('.pill').innerText()) === 'Context, not a result of this app' && (await context.locator('figure a').count()) === 2,
    `${width}px: the national figures sit in one block labelled as context, each with its link`,
  )
  await context.screenshot({ path: join(outDir, `context-${width}.png`) })

  // Skip link first in tab order, then into the app.
  await page.reload()
  await page.locator('.hero h1').waitFor()
  await page.keyboard.press('Tab')
  check((await page.evaluate(() => document.activeElement?.textContent)) === 'Skip to the app', `${width}px: the first tab stop is the skip link`)

  const app = page.locator('#app')
  check((await app.locator('.sample-note').innerText()).includes('Sample readings.'), `${width}px: the app labels its sample readings`)
  check((await app.locator('.sum').first().innerText()).includes('4,818'), `${width}px: the sample sum reaches 4,818 gallons a year`)
  await app.scrollIntoViewIfNeeded()
  await shot(page, `app-sample-${width}`)

  // Before and after the repair, from the sample, driven from the keyboard.
  const retest = app.getByRole('button', { name: 'Test again after the repair' })
  await retest.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  const retestOutline = await app.locator('.retest .btn:focus-visible').evaluate((el) => getComputedStyle(el).outlineStyle).catch(() => 'none')
  check(retestOutline === 'solid', `${width}px: the re-test button is reached from the keyboard and shows a solid focus outline`)
  await page.keyboard.press('Enter')
  const compare = app.locator('.compare')
  await compare.waitFor()
  await page.waitForFunction(() => document.activeElement?.id === 'compare-heading', undefined, { timeout: 2000 }).catch(() => undefined)
  check((await page.evaluate(() => document.activeElement?.id)) === 'compare-heading', `${width}px: after the re-test button, focus moves to the before and after panel`)
  const compareText = (await compare.innerText()).replace(/\s+/g, ' ')
  check(compareText.includes('At least 3,900'), `${width}px: the sample before and after shows at least 3,900 gallons a year less`)
  check(compareText.includes('4,380 − 438 = 3,942'), `${width}px: the comparison shows its subtraction`)
  check((await compare.locator('.tag').innerText()).trim() === 'sample' && compareText.includes('Sample readings.'), `${width}px: the sample before and after is labelled as a sample`)
  const compareOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  check(compareOverflow <= 0, `${width}px: the before and after panel causes no horizontal scrolling`)
  await compare.screenshot({ path: join(outDir, `app-compare-${width}.png`) })

  await app.getByRole('button', { name: 'Start my own test' }).click()
  check((await app.locator('.sample-note').count()) === 0, `${width}px: starting my own test removes the sample label`)
  await app.getByLabel('First reading').fill('500.0')
  await app.getByRole('button', { name: 'Start the clock' }).click()
  const before = await app.locator('.clock-face').innerText()
  await page.waitForTimeout(2100)
  check((await app.locator('.clock-face').innerText()) !== before, `${width}px: the clock runs after the first reading`)
  check((await app.locator('.statement').innerText()).includes('this test reports any leak above'), `${width}px: while waiting, the app states the smallest leak it can report`)
  await app.locator('.test').screenshot({ path: join(outDir, `app-clock-${width}.png`) })
  await app.getByLabel('Second reading').fill('500.1')
  check((await app.locator('.clock-face').count()) === 0, `${width}px: typing the second reading stops the clock`)
  check((await app.locator('.verdict').innerText()) === 'Too small for this meter to show', `${width}px: a one-step change is not reported as a leak`)
  await app.locator('.results').screenshot({ path: join(outDir, `app-too-small-${width}.png`) })

  // A full test with typed time: 0.6 gal in 2 h.
  await app.getByLabel('Hours', { exact: true }).fill('2')
  await app.getByLabel('Minutes', { exact: true }).fill('0')
  await app.getByLabel('Second reading').fill('500.6')
  await page.waitForTimeout(1800)
  check((await app.locator('.headline').innerText()).replace(/\s+/g, ' ').includes('2,600'), `${width}px: 0.6 gal in 2 h resolves to about 2,600 gallons a year`)
  check((await app.locator('.sum').innerText()).includes('2,628'), `${width}px: the worked sum shows 2,628`)
  await app.locator('.results').screenshot({ path: join(outDir, `app-result-${width}.png`) })

  await app.getByRole('button', { name: 'Count kitchen sink' }).click()
  await app.getByLabel('Kitchen sink, drips in one minute', { exact: true }).fill('30')
  await app.getByLabel('Bowl stayed clear').check({ force: true })
  check((await app.locator('.verdict-box').innerText()).includes('is not explained by what you checked'), `${width}px: counted drips and a clear bowl leave the rest unexplained`)
  await app.getByLabel('Colour in the bowl').check({ force: true })
  check((await app.locator('.verdict-box').innerText()).includes('Colour in the bowl means'), `${width}px: a coloured bowl points at the toilet`)
  await app.locator('.next').screenshot({ path: join(outDir, `app-checks-${width}.png`) })

  // The user's own test after the repair: 0.6 gal in 2 h before, the meter holding still for 2 h after.
  await app.getByRole('button', { name: 'Test again after the repair' }).click()
  await app.getByLabel('First reading').fill('612.4')
  await app.getByLabel('Second reading').fill('612.4')
  check(
    (await app.locator('.compare').innerText()).replace(/\s+/g, ' ').includes('At least 1,700'),
    `${width}px: a still meter after a 2,628 gallon a year leak shows at least 1,700 gallons a year less`,
  )
  await app.getByRole('button', { name: 'Forget the test from before the repair' }).click()
  check((await app.locator('.compare').count()) === 0, `${width}px: the test from before the repair can be forgotten`)

  // Visible focus on a segmented radio, reached from the keyboard.
  await app.getByLabel('Smallest step you can read').focus()
  await page.keyboard.press('Shift+Tab')
  const outline = await app.locator('.segment input:focus-visible + span').evaluate((el) => getComputedStyle(el).outlineStyle).catch(() => 'none')
  check(outline === 'solid', `${width}px: a focused unit option shows a solid outline`)

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  check(overflow <= 0, `${width}px: no horizontal scrolling`)
  check(errors.length === 0, `${width}px: no page errors (${errors.join(' | ')})`)
  await page.close()
}

async function reducedMotion(browser: Browser, url: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await page.goto(url)
  await page.locator('.window').waitFor()
  check((await page.getByRole('button', { name: /walkthrough/ }).count()) === 0, 'reduced motion: the walkthrough is a still with no pause control')
  check((await page.locator('.window .headline').innerText()).replace(/\s+/g, ' ').includes('4,800'), 'reduced motion: the yearly figure is shown at once')
  const app = page.locator('#app')
  await app.getByRole('button', { name: 'Test again after the repair' }).click()
  check((await app.locator('.compare .headline').innerText()).replace(/\s+/g, ' ').includes('At least 3,900'), 'reduced motion: the before and after figure is shown at once')
  await shot(page, 'reduced-motion-390')
  await page.close()
}

const { server, url } = await serveDist()
const browser = await chromium.launch({ executablePath: chromiumPath() })
try {
  await scenario(browser, url, 1440, 900)
  await scenario(browser, url, 390, 844)
  await reducedMotion(browser, url)
  console.log(`smoke passed: ${checks} checks`)
} finally {
  await browser.close()
  server.close()
}
