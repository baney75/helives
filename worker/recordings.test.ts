import { afterEach, expect, it, vi } from 'vitest'
import { serveRecording } from './recordings.ts'

const src = 'https://archive.org/download/example/chapter.mp3'
const assets = { fetch: async () => Response.json([src]) } as unknown as Fetcher
const req = (path = 'lv-1/1.mp3') => new Request('https://helives.dev/recordings/' + path, { headers: { Range: 'bytes=0-7', Cookie: 'private' } })
afterEach(() => vi.unstubAllGlobals())

it('streams a listed section and forwards the byte range without cookies', async () => {
  const upstream = vi.fn().mockResolvedValueOnce(Response.redirect('https://ia801.example.archive.org/chapter.mp3'))
    .mockResolvedValueOnce(new Response('12345678', { status: 206, headers: { 'content-range': 'bytes 0-7/80', 'content-type': 'audio/mpeg' } }))
  vi.stubGlobal('fetch', upstream)
  const result = await serveRecording(req(), assets)
  expect(result.status).toBe(206)
  expect(result.headers.get('content-range')).toBe('bytes 0-7/80')
  expect(await result.text()).toBe('12345678')
  expect([...upstream.mock.calls[1]![1].headers]).toEqual([['range', 'bytes=0-7']])
})

it('rejects unknown section IDs without contacting the archive', async () => {
  const upstream = vi.fn()
  vi.stubGlobal('fetch', upstream)
  expect((await serveRecording(req('lv-1/2.mp3'), assets)).status).toBe(404)
  expect((await serveRecording(req('example.com/file.mp3'), assets)).status).toBe(404)
  expect(upstream).not.toHaveBeenCalled()
})

it('rejects external redirect targets and HTML upstream errors', async () => {
  const upstream = vi.fn().mockResolvedValueOnce(Response.redirect('https://example.com/file.mp3'))
    .mockResolvedValueOnce(new Response('temporarily unavailable', { headers: { 'content-type': 'text/html' } }))
  vi.stubGlobal('fetch', upstream)
  expect((await serveRecording(req(), assets)).status).toBe(502)
  expect((await serveRecording(req(), assets)).status).toBe(502)
  expect(upstream).toHaveBeenCalledTimes(2)
})

it('returns a controlled error if the manifest binding fails', async () => {
  const failed = { fetch: vi.fn().mockRejectedValue(new Error('offline')) } as unknown as Fetcher
  expect((await serveRecording(req(), failed)).status).toBe(502)
})

it.each(['', 'bytes 8-15/80', 'bytes 0-7/5', 'bytes 0-3/80'])('rejects broken partial audio %s', async value => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('12345678', {
    status: 206, headers: { 'content-type': 'audio/mpeg', 'content-range': value },
  })))
  expect((await serveRecording(req(), assets)).status).toBe(502)
})

it('stops waiting when a recording host never returns headers', async () => {
  vi.useFakeTimers()
  try {
    vi.stubGlobal('fetch', vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('timeout')))
    })))
    const pending = serveRecording(req(), assets)
    await vi.advanceTimersByTimeAsync(15001)
    expect((await pending).status).toBe(502)
  } finally {
    vi.useRealTimers()
  }
})
