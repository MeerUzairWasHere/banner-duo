import { repoPath } from '@/lib/github'

export const dynamic = 'force-static'
export const revalidate = 300

export async function GET() {
  try {
    const response = await fetch('https://api.github.com/repos/' + repoPath, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'BannerDuo' },
      signal: AbortSignal.timeout(3000),
    })
    if (response.ok) {
      const { stargazers_count: stars } = await response.json()
      if (Number.isSafeInteger(stars) && stars >= 0) return Response.json({ stars })
    }
  } catch {
    // The editor and GitHub links should still work if the count is unavailable.
  }
  return Response.json({ stars: null })
}
