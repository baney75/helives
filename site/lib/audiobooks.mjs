import { html } from './html.mjs'
import { page } from './layout.mjs'

export function buildAudiobooks(out, books, tracks) {
  const byId = new Map()
  for (const book of books) {
    if (byId.has(book.id) || !/^lv-\d+$/.test(book.id) || !book.url.startsWith('https://librivox.org/') ||
        book.rights !== 'Public domain in the United States (text and recording)') throw new Error('Invalid recording ' + book.id)
    book.tracks = []
    byId.set(book.id, book)
  }
  for (const track of tracks) {
    const book = byId.get(track.book_id)
    if (!book || Number(track.section_number) !== book.tracks.length + 1 ||
        !/^https:\/\/archive\.org\/download\/[^?#]+\.mp3$/i.test(track.audio_url)) throw new Error('Invalid track ' + track.book_id)
    book.tracks.push(track)
  }
  for (const book of books) {
    if (!book.tracks.length || book.tracks.length !== Number(book.sections)) throw new Error('Incomplete recording ' + book.id)
  }
  const path = '/audiobooks/'
  const home = { title: 'Home', href: '/' }
  const index = { title: 'Audiobooks', href: path }
  const sorted = books.toSorted((a, b) => a.author.localeCompare(b.author) || a.title.localeCompare(b.title))
  out(path, page({ title: 'Audiobooks', path, trail: [home, index], body: html`<div class="wrap narrow">
<h1>Audiobooks</h1><p class="lede">Free LibriVox readings in the US public domain. Choose a book to play its chapters here.</p>
<form class="searchbox" data-nosubmit><label for="recording-filter" class="vh">Filter by title or author</label><input id="recording-filter" type="search" placeholder="Filter by title or author" data-filter=".list > li"></form>
<ul class="list">${sorted.map(b => html`<li data-text="${(b.title + ' ' + b.author).toLowerCase()}"><span><a href="${path + b.id}/">${b.title}</a><span class="sub">${b.author} · ${b.tracks.length} sections</span></span></li>`)}</ul>
<p class="meta" hidden data-empty>No matching recordings.</p><p><a download href="/dl/sources/audiobooks.csv">Download recording catalog</a> · <a download href="/dl/sources/audiotracks.csv">Download track list</a></p></div>` }))
  for (const book of books) {
    const bookPath = path + book.id + '/'
    const src = i => '/recordings/' + book.id + '/' + (i + 1) + '.mp3'
    out('/recording-index/' + book.id + '.json', JSON.stringify(book.tracks.map(t => t.audio_url)))
    out(bookPath, page({ title: book.title, path: bookPath, trail: [home, index, { title: book.title }], body: html`<div class="wrap narrow">
<h1>${book.title}</h1><p class="lede">${book.author}</p>
<p><a href="${book.url}">LibriVox recording and readers</a> · <a href="${book.rights_url}">Public-domain dedication</a></p>
<section data-recording><h2>Listen</h2><div class="recording-player"><p data-track-title aria-live="polite">${book.tracks[0].title}</p>
<audio controls preload="none" aria-label="Audiobook player" src="${src(0)}" style="width:100%"></audio>
<p data-play-error hidden>Audio could not load. Try the section again or <a href="${book.url}">listen at LibriVox</a>.</p></div>
<ol class="list">${book.tracks.map((t,i) => html`<li id="section-${i+1}"><a data-track href="${src(i)}" aria-current="${i === 0 ? 'true' : 'false'}">${i+1}. ${t.title}</a></li>`)}</ol></section>
<script defer src="/assets/audiobooks.js"></script></div>` }))
  }
}
