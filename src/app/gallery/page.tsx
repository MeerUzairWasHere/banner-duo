import { Gallery } from './gallery'
export const metadata = {
  title: 'Banner gallery · 24 editable designs',
  description:
    'Find a two-line design for your profile. Browse by topic or style, save favorites and customize any design for your platform.',
  alternates: { canonical: '/gallery' },
}
export default function Page() {
  return <Gallery />
}
