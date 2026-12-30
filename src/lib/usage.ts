export const usageEvents = [
  'first-visit',
  'return-visit',
  'download-png',
  'download-jpg',
  'share',
] as const
type UsageEvent = (typeof usageEvents)[number]

// The value is either a UTC calendar date or the opt-out preference. It never leaves the browser.
const key = 'bannerduo.usage.v1'
export function usagePreference() {
  if (
    navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)
  )
    return 'blocked'
  try {
    return localStorage.getItem(key) === 'off' ? 'off' : 'on'
  } catch {
    return 'blocked'
  }
}

export function setUsagePreference(enabled: boolean) {
  if (enabled) localStorage.removeItem(key)
  else localStorage.setItem(key, 'off')
}

async function send(event: UsageEvent) {
  try {
    await fetch('/api/usage', {
      method: 'POST',
      headers: { 'X-BannerDuo-Event': event },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    })
  } catch {
    // Network failures must never interrupt an export.
  }
}

export function countVisit() {
  if (usagePreference() !== 'on') return
  try {
    const today = new Date().toISOString().slice(0, 10)
    const last = localStorage.getItem(key)
    if (last === today) return
    localStorage.setItem(key, today)
    void send(last ? 'return-visit' : 'first-visit')
  } catch {
    // Skip the visit when the browser cannot remember it.
  }
}

export function countExport(mime?: string) {
  if (usagePreference() !== 'on') return
  void send(!mime ? 'share' : mime === 'image/jpeg' ? 'download-jpg' : 'download-png')
}
