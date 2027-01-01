import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAudiobooks } from '../lib/audiobooks.mjs'
import { buildSourceRecords, readRecords } from '../lib/source-records.mjs'
import { buildScriptureGuides } from '../lib/scripture-guides.mjs'
import { ROOT, loadLibrary } from '../lib/load.mjs'
import { join } from 'node:path'
import { readdirSync } from 'node:fs'

const directory = join(ROOT, 'data', 'sources')

test('published recordings have complete, ordered sections and a free source', () => {
  const books = readRecords(directory, 'audiobooks')
  const tracks = readRecords(directory, 'audiotracks')
  const pages = new Map()
  buildAudiobooks((path, output) => pages.set(path, String(output)), books, tracks)
  assert.equal(books.length, 307)
  assert.equal(tracks.length, 8170)
  for (const book of books) {
    assert.deepEqual(JSON.parse(pages.get('/recording-index/' + book.id + '.json')), book.tracks.map(t => t.audio_url))
  }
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
  const accounts = pages.get('/sources/nde/accounts/')
  assert.match(accounts, /steve_l_nde_33670\.htm/)
  assert.doesNotMatch(accounts, /defibrillator/i)
  assert.doesNotMatch(pages.get('/sources/nde/research/'), /nderf\.org\/Experiences/)
  assert.equal(readRecords(directory, 'books').length, 2414)
  const nde = readRecords(directory, 'nde')
  assert.equal(nde.length, 3934)
  const narratives = nde.filter(r => r.record_type === 'archive_account')
  assert.equal(narratives.length, 3908)
  assert.equal(new Set(narratives.map(r => r.source_url)).size, 3908)
  assert.equal(readRecords(directory, 'wesley').find(r => r.source_url.endsWith('sermons.vi.ii.html')).title, 'On the Trinity')
  for (const key of ['books','nde','miracles','wesley','arguments','possession']) {
    assert.ok(pages.get('/sources/' + key + '/').includes('/dl/sources/' + key + '.csv'))
  }
})

test('illustrated readings connect the plates to published chapters and actual recordings', () => {
  const { works, media } = loadLibrary()
  const bibleBooks = works.filter(w => w.collection === 'bible')
  const pages = new Map()
  const render = ctx => buildScriptureGuides((path, output) => pages.set(path, String(output)), ctx)
  render({ bibleBooks, media })
  assert.deepEqual(readdirSync(join(ROOT, 'public/media/guides')).filter(f => f.endsWith('.webp')).sort(), ['emmaus.webp', 'judgment.webp'])
  assert.match(pages.get('/guides/'), /Caravaggio, 1601.*commons\.wikimedia\.org.*Public domain/)
  assert.match(pages.get('/guides/hell/'), /John Martin, c. 1851.*commons\.wikimedia\.org.*Public domain/)
  const chapters = new Set(bibleBooks.flatMap(w => w.pages.map(p => '/bible/' + w.id.slice(4) + '/' + p.id + '/')))
  const plates = new Set()
  for (const part of ['old', 'new']) {
    const doc = pages.get('/guides/' + part + '-testament/')
    assert.match(doc, part === 'old' ? /the-creation-of-light/ : /the-resurrection/)
    for (const [, src] of doc.matchAll(/src="(\/media\/images\/dore-[^"]+)"/g)) plates.add(src)
  }
  assert.equal(plates.size, 220)
  for (const doc of pages.values()) {
    for (const [, url] of doc.matchAll(/href="(\/bible\/[^"#]+)/g)) assert.ok(chapters.has(url), url)
  }
  const tracks = new Set(readRecords(directory, 'audiotracks').map(t => t.book_id + '/#section-' + t.section_number))
  const links = [...pages.get('/guides/').matchAll(/href="\/audiobooks\/([^"]+)"/g)]
  assert.equal(links.length, 8)
  for (const [, target] of links) assert.ok(tracks.has(target), target)
  assert.throws(() => render({ bibleBooks: [], media }), /No illustrations/)
})
