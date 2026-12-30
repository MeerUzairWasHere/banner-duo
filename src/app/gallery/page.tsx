import { Gallery } from './gallery'
import { gallery } from '@/lib/catalog'
export const metadata = {
  title: `Banner gallery · ${gallery.length} editable designs`,
  description:
    'Find a two-line design for your profile. Browse by topic or style, save favorites and customize any design for your platform.',
  alternates: { canonical: '/gallery' },
}
export default function Page() {
  return <Gallery />
}
