import { isStarCount, repoPath } from '../../../lib/github'

export const dynamic = 'force-static'
export const revalidate = 300

// Avoid spending the server's shared anonymous GitHub quota on each development reload.
// Shields sometimes abbreviates larger counts. Only accept exact integers from the badge.
async function badgeCount() {
  try {
    const response = await fetch(`https://img.shields.io/github/stars/${repoPath}.json?style=flat`, {
      next: { revalidate },
      signal: AbortSignal.timeout(2500),
    })
    if (!response.ok) return null
    const { message, label } = await response.json()
    if (label !== 'stars' || typeof message !== 'string' || !/^\d+$/.test(message)) return null
    const count = Number(message)
    return isStarCount(count) ? count : null
  } catch {
    return null
  }
}

let retryAt = 0
async function githubCount() {
  if (Date.now() < retryAt) return null
  try {
    const response = await fetch('https://api.github.com/repos/' + repoPath, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'BannerDuo' },
      next: { revalidate },
      signal: AbortSignal.timeout(3000),
    })
    if (response.status === 403 || response.status === 429) {
      const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000
      const wait = Number(response.headers.get('retry-after')) * 1000
      retryAt = Math.max(reset || 0, Date.now() + (wait || 60000))
    }
    if (!response.ok) return null
    const { stargazers_count: stars } = await response.json()
    return isStarCount(stars) ? stars : null
  } catch {
    return null
  }
}

export async function GET() {
  const stars = (await badgeCount()) ?? (await githubCount())
  return Response.json({ stars })
}
