import { afterEach, expect, it, vi } from 'vitest'
import { GET } from '../src/app/api/github-stars/route'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it.each(['0', '1', '124'])(
  'returns an exact badge count of %s without spending API quota',
  async (message) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ label: 'stars', message }))
    vi.stubGlobal('fetch', fetch)
    expect(await (await GET()).json()).toEqual({ stars: Number(message) })
    expect(fetch).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledWith(
      'https://img.shields.io/github/stars/MeerUzairWasHere/banner-duo.json?style=flat',
      expect.objectContaining({ next: { revalidate: 300 } }),
    )
  },
)

it.each(['1.2k', 'unavailable', '', '-4'])(
  'tries GitHub for a non-exact badge value of "%s"',
  async (message) => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ label: 'stars', message }))
      .mockResolvedValueOnce(Response.json({ stargazers_count: 1234 }))
    vi.stubGlobal('fetch', fetch)
    expect(await (await GET()).json()).toEqual({ stars: 1234 })
    expect(fetch.mock.calls[1][0]).toBe('https://api.github.com/repos/MeerUzairWasHere/banner-duo')
  },
)

it('honors GitHub’s reset time if the badge service is offline', async () => {
  vi.useFakeTimers()
  const reset = Math.floor(Date.now() / 1000) + 1800
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(Error('timeout'))
    .mockResolvedValueOnce(
      new Response(null, { status: 403, headers: { 'x-ratelimit-reset': String(reset) } }),
    )
    .mockRejectedValueOnce(Error('timeout'))
    .mockRejectedValueOnce(Error('timeout'))
    .mockResolvedValueOnce(Response.json({ stargazers_count: 2 }))
  vi.stubGlobal('fetch', fetch)
  expect(await (await GET()).json()).toEqual({ stars: null })
  vi.advanceTimersByTime(300000)
  expect(await (await GET()).json()).toEqual({ stars: null })
  expect(fetch).toHaveBeenCalledTimes(3)
  vi.setSystemTime(reset * 1000 + 1)
  expect(await (await GET()).json()).toEqual({ stars: 2 })
})
