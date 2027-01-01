import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAudiobooks } from '../lib/audiobooks.mjs'
import { buildSourceRecords, readRecords } from '../lib/source-records.mjs'
import { ROOT } from '../lib/load.mjs'
import { join } from 'node:path'

const directory = join(ROOT, 'data', 'sources')

test('published recordings have complete, ordered sections and a free source', () => {
  const books = readRecords(directory, 'audiobooks')
  const tracks = readRecords(directory, 'audiotracks')
  const pages = new Map()
  buildAudiobooks((path, output) => pages.set(path, String(output)), books, tracks)
  assert.equal(pages.size, 1 + 2 * books.length)
  assert.equal(books.reduce((n,b) => n + b.tracks.length, 0), tracks.length)
  assert.match(pages.get('/audiobooks/lv-17488/'), /Dymer/)
  assert.match(pages.get('/audiobooks/lv-230/'), /Spirits in Bondage/)
  assert.equal(books.filter(b => /Summa Theologica - \d+/.test(b.title)).length, 14)
  assert.ok(books.some(b => b.author.includes('Wesley')))
})

test('clinical studies and archive narratives are separately browsable', () => {
  const pages = new Map()
  buildSourceRecords((path, output) => pages.set(path, String(output)), directory)
  assert.match(pages.get('/sources/nde/research/'), /defibrillator/i)
  assert.match(pages.get('/sources/nde/accounts/'), /archive/i)
  for (const key of ['books','nde','miracles','wesley','arguments','possession']) {
    assert.ok(pages.get('/sources/' + key + '/').includes('/dl/sources/' + key + '.csv'))
  }
})
