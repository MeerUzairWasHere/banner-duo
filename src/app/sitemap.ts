import { presets, slug } from '@/lib/catalog'
export default function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://bannerduo.com'
  return ['', 'gallery', 'sizes', 'about', 'privacy', ...presets.map(slug)].map((path) => ({
    url: new URL('/' + path, base).href,
  }))
}
