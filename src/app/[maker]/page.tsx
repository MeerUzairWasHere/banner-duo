import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import {
  catalog,
  gallery,
  presets,
  pixels,
  slug,
  fileType,
  fileRule,
  sources,
  design,
} from '@/lib/catalog'
import { Editor } from '@/components/editor'
type Props = { params: Promise<{ maker: string }> }
export const dynamicParams = false
export function generateStaticParams() {
  return presets.map((p) => ({ maker: slug(p) }))
}
async function lookup(props: Props) {
  const { maker } = await props.params
  return presets.find((p) => slug(p) === maker) ?? notFound()
}
export async function generateMetadata(props: Props) {
  const p = await lookup(props)
  const title = p.placement + (/banner|header|cover/.test(p.placement) ? ' maker' : ' banner maker')
  return {
    title,
    description:
      'Make a ' +
      pixels(p) +
      ' cover for ' +
      p.placement +
      '. ' +
      p.previewNote +
      ' Preview your design and download it for free.',
    alternates: { canonical: '/' + slug(p) },
  }
}
export default async function Maker(props: Props) {
  const p = await lookup(props)
  const index = presets.indexOf(p)
  return (
    <Editor preset={p}>
      <section className="about">
        <div>
          <h2>
            {p.placement} · {pixels(p)}
          </h2>
          <p>
            {p.previewNote} {p.access} {catalog.legend[p.sizeBasis]}
          </p>
          <p>
            Suggested export · {fileType(p.preferredFormat)} · {fileRule(p)}
          </p>
          <p>Device previews are estimates. Check the final upload on your devices.</p>
          <div className="flex flex-wrap gap-4">
            <a className="source" href={sources[p.sourceKeys[0]].url} target="_blank" rel="noreferrer">
              {p.sourceLabel} guidance <ArrowUpRight size={14} />
            </a>
            <Link className="source" href="/sizes">
              All banner sizes
            </Link>
          </div>
        </div>
        <div>
          <h2>Two-line ideas</h2>
          {[0, 1].map((n) => {
            const idea = gallery[(index + n * 5) % gallery.length]
            const { fg, bg } = design(idea)
            return (
              <Link key={n} className="example" style={{ color: fg, background: bg }} href="/gallery">
                <strong>{idea.headline}</strong> {idea.subline}
              </Link>
            )
          })}
        </div>
      </section>
    </Editor>
  )
}
