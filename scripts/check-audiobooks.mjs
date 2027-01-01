// Uses real archive audio through the site's Worker, then tests the source fallback offline.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.argv[2] || 'http://localhost:8841'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const tab = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await tab.goto(base)
  await tab.getByRole('link', { name: 'Audiobooks', exact: true }).first().click()
  await tab.getByLabel('Filter by title or author').fill('dymer')
  await tab.getByRole('link', { name: 'Dymer', exact: true }).click()
  const player = tab.locator('audio')
  await player.evaluate(el => { el.muted = true })
  const chapters = tab.locator('[data-track]')
  await chapters.first().click()
  await tab.waitForFunction(() => document.querySelector('audio').currentTime > 0.2)
  await player.evaluate(el => { el.currentTime = 30 })
  await tab.waitForFunction(() => {
    const el = document.querySelector('audio')
    return !el.seeking && el.currentTime > 30
  })
  await player.evaluate(el => { el.currentTime = el.duration - 0.5 })
  await tab.waitForFunction(() => document.querySelectorAll('[data-track]')[1].getAttribute('aria-current') === 'true')
  await tab.waitForFunction(() => document.querySelector('audio').currentTime > 0.2)
  await player.evaluate(el => el.pause())
  const range = await tab.request.get(new URL(await chapters.first().getAttribute('href'), base).href, { headers: { Range: 'bytes=0-15' } })
  assert.equal(range.status(), 206)
  assert.equal((await range.body()).length, 16)
  await tab.route('**/recordings/**', route => route.fulfill({ status: 502, body: 'Unavailable' }))
  await chapters.last().click()
  await tab.locator('[data-play-error]').waitFor({ state: 'visible' })
  assert.match(await tab.locator('[data-play-error] a').getAttribute('href'), /^https:\/\/librivox\.org\//)
  console.log('Passed mobile discovery, real playback, seeking, automatic next section, byte range and source fallback.')
} finally {
  await browser.close()
}
