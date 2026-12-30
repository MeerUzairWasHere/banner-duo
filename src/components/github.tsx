'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ArrowUpRight, CircleCheck, Star, X } from 'lucide-react'
import { githubProfile, githubRepo } from '@/lib/github'

const StarCount = createContext<number | null>(null)
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 })

export function GitHubStarsProvider({ children }: { children: ReactNode }) {
  const [stars, setStars] = useState<number | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/github-stars', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setStars(data?.stars ?? null))
      .catch(() => {})
    return () => controller.abort()
  }, [])
  return <StarCount.Provider value={stars}>{children}</StarCount.Provider>
}

export function GitHubStar() {
  const stars = useContext(StarCount)
  const label =
    'Star BannerDuo on GitHub' +
    (stars === null ? '' : ` · ${stars.toLocaleString('en')} ${stars === 1 ? 'star' : 'stars'}`)
  return (
    <a
      className="outline-btn github-star"
      href={githubRepo}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label + ' (opens in a new tab)'}
    >
      <Star size={16} color="#ad6900" fill="#ffcf57" />
      <span className="star-label">
        Star<span> on GitHub</span>
      </span>
      {stars !== null && <span className="star-count">{compact.format(stars)}</span>}
    </a>
  )
}

export function GitHubPrompt({ status, dismiss }: { status: string; dismiss: () => void }) {
  return (
    <aside className="github-prompt" aria-label="Support BannerDuo">
      <button
        className="icon absolute top-2 right-2"
        onClick={dismiss}
        aria-label="Dismiss GitHub prompt"
      >
        <X size={17} />
      </button>
      <div role="status" className="flex items-center gap-2 font-semibold">
        <CircleCheck size={18} color="#008151" />
        {status}
      </div>
      <p className="muted mt-2 mb-3 text-[13px]">
        Enjoying BannerDuo? Star the repo on GitHub and choose <strong>Watch</strong> to follow updates.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <GitHubStar />
        <a
          className="accent inline-flex items-center gap-1 text-[13px] font-semibold hover:underline"
          href={githubProfile}
          target="_blank"
          rel="noopener noreferrer"
          title="Follow @MeerUzairWasHere on GitHub (opens in a new tab)"
        >
          Follow creator <ArrowUpRight size={15} />
        </a>
      </div>
    </aside>
  )
}
