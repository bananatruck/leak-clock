// Full-page screenshots of the production build at desktop and phone widths, for visual review.
// Usage: pnpm build && node scripts/shots.ts <out-dir>
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { chromiumPath, serveDist } from './serve.ts'

const out = process.argv[2] ?? join(import.meta.dirname, '..', '.cache', 'shots')
mkdirSync(out, { recursive: true })
const { server, url } = await serveDist()
const browser = await chromium.launch({ executablePath: chromiumPath() })
try {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    await page.goto(url)
    await page.waitForTimeout(2500)
    await page.screenshot({ path: join(out, `landing-${w}.png`), fullPage: true })
    await page.screenshot({ path: join(out, `first-screen-${w}.png`) })
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
}
