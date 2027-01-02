import assert from 'node:assert/strict'

export function verifyTiming(timing) {
  assert.ok(Number.isFinite(timing.duration) && timing.duration > 0, 'Invalid duration')
  const ids = new Set()
  let previous = -1
  for (const { id, start } of timing.items) {
    assert.ok(typeof id === 'string' && id && !ids.has(id), 'Invalid or duplicate timing ID')
    assert.ok(Number.isFinite(start) && start >= 0 && start < timing.duration && start > previous, 'Invalid start for ' + id)
    ids.add(id)
    previous = start
  }
}

// Runs in Chromium and in the event-driven regression tests. Do not capture module state.
export function observePlayback(control, prototype = HTMLMediaElement.prototype) {
  const play = prototype.play
  prototype.play = function (...args) {
    prototype.play = play
    const audio = this
    const proof = { stopped: false, ends: [] }
    let playingSrc = null
    audio.addEventListener('seeking', () => { proof.stopped = true })
    audio.addEventListener('pause', () => { if (!audio.ended) proof.stopped = true })
    audio.addEventListener('playing', () => { playingSrc = audio.currentSrc })
    audio.addEventListener('ended', () => {
      proof.ends.push(audio.currentTime)
      playingSrc = null
    }, true)
    control.snapshot = () => ({
      ...proof, position: audio.currentTime, duration: audio.duration, src: audio.currentSrc,
      playing: playingSrc === audio.currentSrc && !audio.paused && !audio.ended &&
        control.getAttribute('aria-pressed') === 'true',
    })
    return play.apply(audio, args)
  }
}

export function verifyHighlight(snapshot, start, previousDurations, duration) {
  assert.ok(Math.abs(snapshot.duration - duration) < 0.5, 'Unexpected media duration')
  assert.ok(!snapshot.stopped && snapshot.playing, 'Playback interrupted')
  assert.equal(snapshot.ends.length, previousDurations.length, 'Wrong number of completed chapters')
  for (const [i, duration] of previousDurations.entries()) {
    assert.ok(Math.abs(snapshot.ends[i] - duration) < 0.5, 'Chapter ended early or duration changed')
  }
  assert.ok(snapshot.position >= start - 0.05 && snapshot.position < start + 4, 'Highlight outside recorded time')
}

export function verifyProgress(first, next) {
  assert.ok(first.src === next.src && next.position > first.position, 'Playback stalled or source changed')
}
