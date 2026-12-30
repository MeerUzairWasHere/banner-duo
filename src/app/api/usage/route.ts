import { usageEvents } from '../../../lib/usage'

export async function POST(request: Request) {
  const headers = request.headers
  const site = headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return new Response(null, { status: 403 })
  const event = usageEvents.find((name) => name === headers.get('x-bannerduo-event'))
  if (!event || Number(headers.get('content-length')) > 0 || headers.has('transfer-encoding'))
    return new Response(null, { status: 400 })
  if (headers.get('dnt') === '1' || headers.get('sec-gpc') === '1')
    return new Response(null, { status: 204 })

  const day = new Date().toISOString().slice(0, 10)
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_TOKEN
  if (url && token) {
    const key = 'bannerduo:usage:' + day
    try {
      const result = await fetch(new URL('/multi-exec', url), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify([
          ['HINCRBY', key, event, 1],
          ['EXPIRE', key, 90 * 86400],
        ]),
        signal: AbortSignal.timeout(2000),
      })
      if (result.ok) {
        const commands = await result.json()
        if (Number.isInteger(commands[0]?.result) && commands[1]?.result === 1)
          return new Response(null, { status: 204 })
      }
    } catch {
      // Keep the same minimal event in runtime logs if the counter store is unavailable.
    }
  }
  console.info('bannerduo.usage', day, event)
  return new Response(null, { status: 204 })
}
