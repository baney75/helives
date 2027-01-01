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

export function verifyHighlight(snapshot, start, previousDurations) {
  assert.ok(!snapshot.stopped && snapshot.playing, 'Playback interrupted')
  assert.equal(snapshot.ends.length, previousDurations.length, 'Wrong number of completed chapters')
  for (const [i, duration] of previousDurations.entries()) {
    assert.ok(Math.abs(snapshot.ends[i] - duration) < 0.5, 'Chapter ended early or duration changed')
  }
  assert.ok(snapshot.position >= start - 0.05 && snapshot.position < start + 4, 'Highlight outside recorded time')
}
