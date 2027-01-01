// Verify real playback against Psalm 23 and First Clement chapters 1 and 2 in local R2.
// Usage: node scripts/check-listen.mjs http://localhost:8841
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { verifyHighlight, verifyTiming } from './playback-proof.mjs'

const base = process.argv[2] || 'http://localhost:8841'
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
const problems = []
page.on('pageerror', (error) => problems.push(error.message))
page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`) })

async function checkReading(path, sections) {
  await page.goto(base + path)
  const button = page.locator('.desk-tools [data-listen]')
  assert.equal(await button.count(), 1, `Missing Listen control on ${path}. Check the staged audio manifest.`)
  const playlist = JSON.parse(await button.getAttribute('data-listen'))
  assert.deepEqual(playlist.map(item => item.s), sections.map(section => section.id), 'Unexpected audio sections on ' + path)

  // Start the timeout at playback, after all timing metadata has arrived.
  const timings = await Promise.all(playlist.map(async item => {
    const response = await page.request.get(new URL(item.t, base).href)
    assert.ok(response.ok(), 'Missing timing file ' + item.t)
    const timing = await response.json()
    assert.equal(timing.section, item.s)
    verifyTiming(timing)
    return timing
  }))
  // The reader plays a detached Audio. Observe native events without replacing playback.
  await button.evaluate(control => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function (...args) {
      HTMLMediaElement.prototype.play = play
      const audio = this
      const proof = { stopped: false, ends: [] }
      audio.addEventListener('pause', () => { if (!audio.ended) proof.stopped = true })
      audio.addEventListener('ended', () => proof.ends.push(audio.currentTime), true)
      control.snapshot = () => ({
        ...proof, position: audio.currentTime, src: audio.currentSrc,
        playing: !audio.paused && !audio.ended && control.getAttribute('aria-pressed') === 'true',
      })
      return play.apply(audio, args)
    }
  })
  await button.click()
  let elapsed = 0
  let previous = 0
  for (const [i, section] of sections.entries()) {
    const timing = timings[i]
    for (const [id, target] of section.highlights) {
      const start = timing.items.find(item => item.id === id)?.start
      assert.ok(Number.isFinite(start) && start >= 0 && start < timing.duration, 'Invalid timing for ' + target)
      const expected = elapsed + start
      assert.ok(expected >= previous, 'Out-of-order timing for ' + target)
      // Wait through the recorded speech and allow four seconds for loading and event delivery.
      const timeout = Math.ceil((expected - previous) * 1000) + 4000
      await page.waitForFunction(want => {
        const el = document.querySelector('.reading')
        return el && (el.getAttribute('data-v') || el.getAttribute('data-b')) === want
      }, target, { timeout })
      const snapshot = await button.evaluate(control => control.snapshot())
      assert.equal(snapshot.src, new URL(playlist[i].src, base).href)
      verifyHighlight(snapshot, start, timings.slice(0, i).map(t => t.duration))
      console.log('ok', path, target, 'highlighted during playback')
      previous = expected
    }
    elapsed += timing.duration
  }
}

try {
  const checks = [
    ['/bible/psalms/23/', [{ id: '23', highlights: [['v1', '1'], ['v2', '2']] }]],
    ['/read/first-clement/introductory-note-to-the-first-epistle-of/', [
      { id: 'chapter-1', highlights: [['b0', 'chapter-1:0'], ['b1', 'chapter-1:1']] },
      { id: 'chapter-2', highlights: [['b0', 'chapter-2:0']] },
    ]],
  ]
  for (const [path, sections] of checks) {
    try {
      await checkReading(path, sections)
    } catch (error) {
      problems.push(`${path} ${error.message}`)
    }
  }
} finally {
  await browser.close()
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else {
  console.log('listen checks passed')
}
