import { test } from 'node:test'
import assert from 'node:assert/strict'
import { observePlayback, verifyHighlight, verifyTiming, verifyProgress } from '../../scripts/playback-proof.mjs'

test('an early highlight, a skipped ending and a pause followed by resume cannot pass', () => {
  const playing = { duration: 60, playing: true, stopped: false, ends: [], position: 11.8 }
  verifyHighlight(playing, 11.66, [], 60)
  assert.throws(() => verifyHighlight({ ...playing, position: 1 }, 11.66, [], 60), /outside recorded time/)
  assert.throws(() => verifyHighlight({ ...playing, stopped: true }, 11.66, [], 60), /interrupted/)
  assert.throws(() => verifyHighlight(playing, 11.66, [109], 60), /completed chapters/)
  assert.throws(() => verifyHighlight({ ...playing, ends: [25] }, 11.66, [109], 60), /ended early/)
  verifyHighlight({ ...playing, ends: [109.1] }, 11.66, [109], 60)
})

test('inspect every timing entry, even after the last expected highlight', () => {
  const check = entry => verifyTiming({ duration: 8, items: [{ id: 'v1', start: 1 }, { id: 'v2', start: 2 }, entry] })
  check({ id: 'v3', start: 3 })
  for (const start of [-1, 1.5, 2, 8, NaN]) assert.throws(() => check({ id: 'v3', start }), /Invalid start/)
  assert.throws(() => check({ id: 'v2', start: 3 }), /duplicate/)
})

test('the actual observer retains interruptions across a real end event and a new source', () => {
  for (const interruption of ['seeking', 'pause', null]) {
    const control = { getAttribute: () => 'true' }
    const audio = Object.assign(new EventTarget(), { currentSrc: 'one', currentTime: 24, play() {} })
    observePlayback(control, audio)
    audio.play()
    const emit = name => audio.dispatchEvent(new Event(name))
    emit('playing')
    if (interruption) {
      audio.currentTime = 108.9
      emit(interruption)
      emit('playing')
    }
    audio.currentTime = 109
    audio.ended = true
    emit('pause')
    emit('ended')
    Object.assign(audio, { currentSrc: 'two', currentTime: 0, duration: 87, ended: false })
    assert.equal(control.snapshot().playing, false)
    emit('playing')
    const first = control.snapshot()
    assert.throws(() => verifyProgress(first, control.snapshot()), /stalled/)
    audio.currentTime = 0.1
    const next = control.snapshot()
    assert.throws(() => verifyHighlight(next, 0, [109], 90), /duration/)
    if (interruption) assert.throws(() => verifyHighlight(next, 0, [109], 87), /interrupted/)
    else {
      verifyHighlight(next, 0, [109], 87)
      verifyProgress(first, next)
    }
  }
})
