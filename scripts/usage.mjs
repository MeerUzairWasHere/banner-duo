import { readFile } from 'node:fs/promises'

const events = ['first-visit', 'return-visit', 'download-png', 'download-jpg', 'share']
const counts = {}

function add(day, event, value) {
  if (!events.includes(event)) return
  const row = (counts[day] ??= Object.fromEntries(events.map((name) => [name, 0])))
  row[event] += Number(value)
}

if (process.argv[2]) {
  const logs = await readFile(process.argv[2], 'utf8')
  // Next.js development logs wrap individual arguments in escaped quotes.
  const usage = /bannerduo\.usage[\s"\\]+(\d{4}-\d{2}-\d{2})[\s"\\]+([a-z-]+)\b/g
  for (const [, day, event] of logs.matchAll(usage)) {
    add(day, event, 1)
  }
} else {
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_READ_ONLY_TOKEN || process.env.KV_REST_API_TOKEN
  if (!url || !token) {
    console.error('Pass a runtime log file or configure the KV REST credentials in .env.local.')
    process.exit(1)
  }
  const today = Date.now()
  const days = Array.from({ length: 28 }, (_, i) =>
    new Date(today - i * 86400000).toISOString().slice(0, 10),
  )
  const response = await fetch(new URL('/pipeline', url), {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(days.map((day) => ['HMGET', 'bannerduo:usage:' + day, ...events])),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error('Could not read usage counts. Check your KV configuration.')
  const rows = await response.json()
  rows.forEach(({ result }, i) => {
    if (!Array.isArray(result)) throw Error('Could not read daily usage counts.')
    result.forEach((value, j) => {
      if (value !== null) add(days[i], events[j], value)
    })
  })
}

const report = Object.keys(counts)
  .sort()
  .map((day) => {
    const row = counts[day]
    return { day, ...row, downloads: row['download-png'] + row['download-jpg'] }
  })
if (report.length) console.table(report)
else console.log('No usage events found.')
