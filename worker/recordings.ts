const notFound = () => new Response('Unknown recording', { status: 404 })
const unavailable = () => new Response('Recording temporarily unavailable', { status: 502 })

function archiveHost(url: URL) {
  return url.protocol === 'https:' && !url.port && !url.username && !url.password &&
    (url.hostname === 'archive.org' || url.hostname.endsWith('.archive.org'))
}

function validPartial(range: string | null, headers: Headers) {
  const actual = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(headers.get('content-range') || '')
  if (!range || !actual) return false
  const [, start, end, size] = actual.map(Number)
  if (!Number.isSafeInteger(size) || !(start! <= end! && end! < size!)) return false
  const [first, last] = range.slice(6).split('-')
  const lower = first ? Number(first) : Math.max(0, size! - Number(last))
  const upper = first && last ? Math.min(Number(last), size! - 1) : size! - 1
  return start === lower && end === upper &&
    (!headers.has('content-length') || Number(headers.get('content-length')) === upper - lower + 1)
}

// Limit the wait for response headers without cutting off a long chapter mid-stream.
async function requestAudio(target: URL, method: string, headers: Headers, deadline: number) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(0, deadline - Date.now()))
  try {
    return await fetch(target, { method, headers, redirect: 'manual', signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

// Only the build's catalog can choose the upstream MP3. Never forward cookies or authorization.
export async function serveRecording(request: Request, assets: Fetcher) {
  const path = new URL(request.url).pathname
  const match = /^\/recordings\/(lv-\d+)\/([1-9]\d*)\.mp3$/.exec(path)
  if (!match) return notFound()
  try {
    const manifest = await assets.fetch(new URL('/recording-index/' + match[1] + '.json', request.url))
    if (!manifest.ok) return manifest.status === 404 ? notFound() : unavailable()
    const urls = await manifest.json<string[]>()
    const src = urls[Number(match[2]) - 1]
    if (!src) return notFound()
    let target = new URL(src)
    if (target.hostname !== 'archive.org' || !target.pathname.startsWith('/download/') || !target.pathname.toLowerCase().endsWith('.mp3')) return unavailable()
    const headers = new Headers()
    const range = request.headers.get('Range')
    if (range) {
      if (!/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return new Response(null, { status: 416 })
      headers.set('Range', range)
    }
    const deadline = Date.now() + 15000
    for (let attempt = 0; attempt < 5 && archiveHost(target); attempt++) {
      const res = await requestAudio(target, request.method, headers, deadline)
      const location = res.headers.get('location')
      if ([301, 302, 303, 307, 308].includes(res.status) && location) {
        await res.body?.cancel()
        target = new URL(location, target)
        continue
      }
      if (res.status === 416) return new Response(null, { status: 416, headers: res.headers.has('content-range') ? { 'content-range': res.headers.get('content-range')! } : {} })
      const mime = res.headers.get('content-type')?.split(';')[0]?.toLowerCase()
      if (![200, 206].includes(res.status) || (res.status === 206 && !validPartial(range, res.headers)) ||
          !['audio/mpeg', 'audio/mp3', 'application/octet-stream'].includes(mime || '')) {
        await res.body?.cancel()
        return unavailable()
      }
      const responseHeaders = new Headers({ 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=3600' })
      for (const key of ['accept-ranges', 'content-length', 'content-range', 'last-modified', 'etag']) {
        const value = res.headers.get(key)
        if (value) responseHeaders.set(key, value)
      }
      return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers: responseHeaders })
    }
  } catch {
    return unavailable()
  }
  return unavailable()
}
