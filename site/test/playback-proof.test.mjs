import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verifyHighlight, verifyTiming } from '../../scripts/playback-proof.mjs'

test('an early highlight, a skipped ending and a pause followed by resume cannot pass', () => {
  const playing = { playing: true, stopped: false, ends: [], position: 11.8 }
  verifyHighlight(playing, 11.66, [])
  assert.throws(() => verifyHighlight({ ...playing, position: 1 }, 11.66, []), /outside recorded time/)
  assert.throws(() => verifyHighlight({ ...playing, stopped: true }, 11.66, []), /interrupted/)
  assert.throws(() => verifyHighlight(playing, 11.66, [109]), /completed chapters/)
  assert.throws(() => verifyHighlight({ ...playing, ends: [25] }, 11.66, [109]), /ended early/)
  verifyHighlight({ ...playing, ends: [109.1] }, 11.66, [109])
})

test('inspect every timing entry, even after the last expected highlight', () => {
  const check = entry => verifyTiming({ duration: 8, items: [{ id: 'v1', start: 1 }, { id: 'v2', start: 2 }, entry] })
  check({ id: 'v3', start: 3 })
  for (const start of [-1, 1.5, 2, 8, NaN]) assert.throws(() => check({ id: 'v3', start }), /Invalid start/)
  assert.throws(() => check({ id: 'v2', start: 3 }), /duplicate/)
})
