'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { countVisit, setUsagePreference, usagePreference } from '@/lib/usage'

export function CountVisit() {
  useEffect(() => {
    const visit = () => {
      if (document.visibilityState === 'visible') countVisit()
    }
    visit()
    document.addEventListener('visibilitychange', visit)
    return () => document.removeEventListener('visibilitychange', visit)
  }, [])
  return null
}

function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  window.addEventListener('usage-change', refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener('usage-change', refresh)
  }
}

export function UsagePreference() {
  const setting = useSyncExternalStore(subscribe, usagePreference, () => 'loading')
  const [error, setError] = useState(false)
  return (
    <div className="mt-5 rounded-xl bg-[#f7f6fc] p-4">
      <label className="flex items-center gap-3 font-semibold">
        <input
          type="checkbox"
          className="size-4 accent-[#6943eb]"
          checked={setting === 'on'}
          disabled={setting === 'loading' || setting === 'blocked'}
          onChange={(e) => {
            try {
              setUsagePreference(e.target.checked)
              window.dispatchEvent(new Event('usage-change'))
              setError(false)
            } catch {
              setError(true)
            }
          }}
        />
        Allow anonymous usage counts on this browser
      </label>
      {setting === 'blocked' && (
        <p>Usage counts are off because of your browser’s privacy or storage settings.</p>
      )}
      {error && (
        <p role="alert">This browser couldn’t save your preference. Check your site storage settings.</p>
      )}
    </div>
  )
}
