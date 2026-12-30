import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../src/app/api/usage/route'

function event(name: string, headers: Record<string, string> = {}) {
  return POST(
    new Request('https://example.com/api/usage', {
      method: 'POST',
      headers: { 'X-BannerDuo-Event': name, ...headers },
    }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('usage counts', () => {
  it('ignores unknown events, bodies, cross-site calls and privacy signals', async () => {
    const log = vi.spyOn(console, 'info').mockImplementation(() => {})
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await event('banner text')).status).toBe(400)
    expect((await event('share', { 'content-length': '32' })).status).toBe(400)
    expect((await event('download-png', { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    expect((await event('first-visit', { 'sec-gpc': '1' })).status).toBe(204)
    expect((await event('return-visit', { dnt: '1' })).status).toBe(204)
    expect(log).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('increments a daily counter with a 90-day expiry and no visitor information', async () => {
    vi.stubEnv('KV_REST_API_URL', 'https://store.example.com')
    vi.stubEnv('KV_REST_API_TOKEN', 'private')
    const fetch = vi.fn().mockResolvedValue(Response.json([{ result: 3 }, { result: 1 }]))
    vi.stubGlobal('fetch', fetch)
    const log = vi.spyOn(console, 'info').mockImplementation(() => {})
    const response = await event('download-jpg', { cookie: 'secret', 'user-agent': 'my browser' })
    expect(response.status).toBe(204)
    expect(fetch).toHaveBeenCalledOnce()
    const [url, options] = fetch.mock.calls[0]
    expect(url.href).toBe('https://store.example.com/multi-exec')
    const key = 'bannerduo:usage:' + new Date().toISOString().slice(0, 10)
    expect(JSON.parse(options.body)).toEqual([
      ['HINCRBY', key, 'download-jpg', 1],
      ['EXPIRE', key, 7776000],
    ])
    expect(options.headers).toEqual({
      Authorization: 'Bearer private',
      'Content-Type': 'application/json',
    })
    expect(log).not.toHaveBeenCalled()
  })
  it('records only an event and the day in logs if the store is offline or unconfigured', async () => {
    vi.stubEnv('KV_REST_API_URL', 'https://store.example.com')
    vi.stubEnv('KV_REST_API_TOKEN', 'private')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')))
    const log = vi.spyOn(console, 'info').mockImplementation(() => {})
    expect((await event('return-visit')).status).toBe(204)
    vi.stubEnv('KV_REST_API_TOKEN', '')
    expect((await event('share')).status).toBe(204)
    const day = new Date().toISOString().slice(0, 10)
    expect(log.mock.calls).toEqual([
      ['bannerduo.usage', day, 'return-visit'],
      ['bannerduo.usage', day, 'share'],
    ])
  })
})
