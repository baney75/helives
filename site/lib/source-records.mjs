// Build browsable pages from the same CSV files offered for download.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { html, number } from './html.mjs'
import { page } from './layout.mjs'
import { pager } from './pages.mjs'

const home = { title: 'Library', href: '/' }
const hub = { title: 'Source collections', href: '/sources/' }
const pageSize = 40

export function readRecords(directory, name) {
  const script = [
    'import csv, json, sys',
    'with open(sys.argv[1], newline="", encoding="utf-8-sig") as handle:',
    '    json.dump(list(csv.DictReader(handle)), sys.stdout, ensure_ascii=False)',
  ].join('\n')
  return JSON.parse(execFileSync('python3', ['-c', script, join(directory, name + '.csv')], {
    encoding: 'utf8', maxBuffer: 128 * 1024 * 1024,
  }))
}

function sourceLink(url, label) {
  if (!url) return ''
  if (!['https:', 'http:'].includes(new URL(url).protocol)) throw new Error('Unsupported source URL: ' + url)
  return html`<a href="${url}" rel="noopener">${label}</a>`
}

const ndeLabels = {
  clinical_study: 'Clinical study', clinical_case: 'Clinical case', witness_account: 'Witness account',
  review: 'Research review', measurement: 'Measurement', archive_account: 'Archive account',
}

function ndeRecord(r) {
  return html`<article class="exhibit"><h2>${sourceLink(r.source_url, r.title)}</h2>
<p class="meta">${[ndeLabels[r.record_type] || r.record_type, r.source_label, r.source_date].filter(Boolean).join(' · ')}</p>
<p>${r.evidence}</p><p><strong>Limits of the evidence.</strong> ${r.limitations}</p>
${r.index_url && r.index_url !== r.source_url ? html`<p>${sourceLink(r.index_url, 'Source index or supporting record')}</p>` : ''}
</article>`
}

function miracleRecord(r) {
  const healing = r.person_role === 'recipient'
  return html`<article class="exhibit" id="${r.id}"><h2>${r.person}</h2>
<p class="meta">${healing ? 'Lourdes healing recipient' : 'Intercessor named in decree'}</p>
${healing ? html`<p>${r.condition_reported_by_source}. Reported healing in ${r.healing_years}.</p>` : ''}
<p>${healing ? 'Recognized by the diocese of ' : 'Bulletin published by the '}${r.recognizing_authority} on <time datetime="${r.date}">${r.date}</time>.</p>
<p>${sourceLink(r.source_url, healing ? 'Sanctuary register' : 'Holy See bulletin')}${r.related_url ? html` · ${sourceLink(r.related_url, 'Related shrine record')}` : ''}</p></article>`
}

function bookRecord(r) {
  return html`<article class="exhibit"><h2>${sourceLink(r.catalog_url, r.title)}</h2>
${r.contributors ? html`<p>${r.contributors}</p>` : ''}
<p class="meta">${[r.language, r.edition_rights].filter(Boolean).join(' · ')}</p>
${r.subjects ? html`<p>${r.subjects}</p>` : ''}
</article>`
}

function groupsBy(rows, key) {
  const groups = new Map()
  for (const row of rows) {
    const label = key(row)
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label).push(row)
  }
  return groups
}

function bookGroups(rows) {
  const groups = groupsBy(rows, r => r.topic.split(';')[0].trim() || 'Other works')
  const titles = [...groups.keys()].toSorted((a, b) =>
    Number(b.startsWith('Requested authors')) - Number(a.startsWith('Requested authors')) || a.localeCompare(b))
  return titles.map(topic => ({
    title: topic === 'Requested authors' ? 'C. S. Lewis, Aristotle and Thomas Aquinas' : topic,
    slug: topic.toLowerCase().replace(/[^a-z0-9]+/g, '-'), rows: groups.get(topic),
  }))
}

const archive = r => r.record_type === 'archive_account'

function ndeGroups(rows) {
  const rank = ['clinical_study', 'clinical_case', 'witness_account', 'review', 'measurement']
  return [
    { title: 'Clinical research and supporting records', slug: 'research', rows: rows.filter(r => !archive(r))
      .toSorted((a, b) => rank.indexOf(a.record_type) - rank.indexOf(b.record_type)) },
    { title: 'Personal accounts in the archive', slug: 'accounts', rows: rows.filter(archive) },
  ]
}

function topicalGroups(rows) {
  return [...groupsBy(rows, r => r.category)].map(([title, entries]) => ({
    title, slug: title.toLowerCase().normalize('NFKD').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    rows: entries,
  }))
}

function annotatedRecord(r) {
  return html`<article class="exhibit"><h2>${sourceLink(r.source_url, r.title)}</h2>
<p>${r.evidence}</p><p>${r.limitations}</p></article>`
}

const collections = [
  { key: 'nde', title: 'Near-death experiences',
    summary: 'Clinical studies identify what researchers checked against medical records or witness testimony. An NDERF archive link confirms publication of a personal account. Independent corroboration requires additional evidence.',
    groups: ndeGroups, record: ndeRecord },
  { key: 'miracles', title: 'Catholic miracles',
    summary: 'The Lourdes register confirms Church recognition of a healing and names its recipient. Holy See bulletins name the intercessor in a miracle decree. The linked records document those decisions.',
    groups: rows => [
      { title: 'Lourdes healings', slug: 'lourdes', rows: rows.filter(r => r.person_role === 'recipient') },
      { title: 'Holy See miracle decrees', slug: 'decrees', rows: rows.filter(r => r.person_role === 'intercessor') },
    ], record: miracleRecord },
  { key: 'arguments', title: 'Arguments for God, objections and replies',
    summary: 'Read the Five Ways, Lewis on conscience and reason, and primary texts on design, evil, hiddenness and belief.',
    groups: topicalGroups, record: annotatedRecord },
  { key: 'possession', title: 'Possession and exorcism sources',
    summary: 'A historical record can establish who reported an event or performed a rite. Each entry states what its sources support. Reports of possession require separate evidence for independent confirmation of their cause.',
    groups: topicalGroups, record: annotatedRecord },
  { key: 'wesley', title: "Wesley's writings and sermon collections",
    summary: 'Read writings by John Wesley alongside collected sermons by other preachers. Each entry identifies its source.',
    groups: topicalGroups, record: annotatedRecord },
  { key: 'books', title: 'Books and public-domain editions',
    summary: 'Browse by subject or author. Each catalog entry identifies the edition and where to read it.',
    groups: bookGroups, record: bookRecord },
]

function groupPath(key, group, n = 1) {
  const base = '/sources/' + key + '/' + group.slug + '/'
  return n === 1 ? base : base + n + '/'
}

export function buildSourceRecords(out, directory) {
  const shelfLinks = []
  for (const collection of collections) {
    const { key, title, summary, record } = collection
    const rows = readRecords(directory, key)
    const groups = collection.groups(rows).filter(group => group.rows.length)
    if (groups.reduce((sum, group) => sum + group.rows.length, 0) !== rows.length) {
      throw new Error('Unclassified source records in ' + key)
    }
    const shelf = { title, href: '/sources/' + key + '/' }
    shelfLinks.push(html`<li><h2><a href="${shelf.href}">${title}</a></h2><p>${summary}</p>
<p class="meta">${number(rows.length)} records</p></li>`)
    const download = html`<a href="/dl/sources/${key}.csv" download>Download all ${number(rows.length)} records as CSV</a>`
    const body = html`<div class="wrap narrow"><h1>${title}</h1><p class="lede">${summary}</p>
<ul>${groups.map(group => html`<li><a href="${groupPath(key, group)}">${group.title}</a> <span class="meta">(${number(group.rows.length)})</span></li>`)}</ul>
<p>${download}</p>${key === 'books' ? html`<p><a href="/audiobooks/">Browse audiobooks</a></p>` : ''}
</div>`
    out(shelf.href, page({ title, path: shelf.href, trail: [home, hub, shelf], body, description: summary }))

    for (const group of groups) {
      const total = Math.ceil(group.rows.length / pageSize)
      for (let n = 1; n <= total; n++) {
        const path = groupPath(key, group, n)
        const start = (n - 1) * pageSize
        const records = group.rows.slice(start, start + pageSize)
        const neighbor = num => num < 1 || num > total ? null : { title: 'Page ' + number(num), href: groupPath(key, group, num) }
        const nav = total > 1 ? pager(neighbor(n - 1), neighbor(n + 1)) : ''
        const recordPage = html`<div class="wrap narrow evidence"><h1>${group.title}</h1>
<p class="meta">Records ${number(start + 1)} to ${number(start + records.length)} of ${number(group.rows.length)}</p>
${nav}${records.map(record)}${nav}<p><a href="${shelf.href}">Browse ${title.toLowerCase()}</a></p></div>`
        out(path, page({ title: group.title + (total > 1 ? ' · Page ' + n : ''), path,
          trail: [home, hub, shelf, { title: group.title }], body: recordPage, description: summary }))
      }
    }
  }
  const body = html`<div class="wrap narrow"><h1>${hub.title}</h1><ul>${shelfLinks}
<li><h2><a href="/audiobooks/">Audiobooks</a></h2><p>Browse recordings and individual tracks.</p></li></ul></div>`
  out(hub.href, page({ title: hub.title, path: hub.href, trail: [home, hub], body,
    description: 'Near-death experiences, Catholic miracles, possession, arguments for God, Wesley, books and audiobooks with links to their sources.' }))
}
