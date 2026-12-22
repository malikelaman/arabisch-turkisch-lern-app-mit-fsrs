/** Zeichnet die App-Icons. Braucht Playwright mit Chromium: node scripts/build-icons.mjs */
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const font = readFileSync(new URL('../public/fonts/wurzel-quran.woff2', import.meta.url)).toString('base64')
const browser = await chromium.launch(), page = await browser.newPage()
for (const [name, size, scale] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable', 512, 0.8], ['apple-touch-icon', 180, 1]]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>@font-face{font-family:Q;src:url(data:font/woff2;base64,${font})}body{margin:0;width:${size}px;height:${size}px;background:#0b6477}svg{display:block}</style>
  <svg viewBox="0 0 100 100" width="${size}" height="${size}"><g transform="translate(50 50) scale(${scale}) translate(-50 -50)">
  <text x="50" y="50" text-anchor="middle" font-family="Q" font-size="50" fill="#fff">ج</text>
  <path d="M50 72v18M50 76c-6 2-14 3-20 10M50 76c6 2 14 3 20 10" fill="none" stroke="#ffd36b" stroke-width="4.5" stroke-linecap="round"/></g></svg>`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: new URL(`../public/${name}.png`, import.meta.url).pathname })
}
await browser.close()
