'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Heart, Shuffle } from 'lucide-react'
import { ElementIcon } from '@/components/element-icon'
import { Header, SearchBox } from '@/components/common'
import { useStudio } from '@/lib/studio'
import { design, gallery, swatches, matches, type Idea } from '@/lib/catalog'
import { Button } from '@/components/ui/button'

const categories = ['All', ...Array.from(new Set(gallery.map((i) => i.category))).sort()]
const styles = Array.from(new Set(gallery.map((i) => i.style))).sort((a, b) => a.localeCompare(b, 'en'))
export function Gallery() {
  const { draft, edit, favorites, favorite, ready } = useStudio()
  const [query, search] = useState('')
  const [category, choose] = useState('All')
  const [style, setStyle] = useState('')
  const [liked, filter] = useState(false)
  const router = useRouter()
  function apply(idea: Idea) {
    edit(design(idea))
    router.push('/')
  }
  const list = gallery.filter(
    (i) =>
      (category === 'All' || category === i.category) &&
      (!liked || favorites.includes(i.id)) &&
      (!style || style === i.style) &&
      matches(
        query,
        i.headline,
        i.subline,
        i.category,
        i.style,
        i.font,
        i.arrow !== 'off' ? i.element : undefined,
      ),
  )
  function surprise() {
    const choices = list.filter((i) => i.headline !== draft.headline)
    apply(choices.length ? choices[Math.floor(Math.random() * choices.length)] : list[0])
  }
  return (
    <>
      <Header />
      <main className="library">
        <div className="library-title">
          <div>
            <h1>Design gallery</h1>
            <p>Choose from {gallery.length} editable designs. Your banner size stays the same.</p>
          </div>
          <button className="primary" onClick={surprise} disabled={!ready || !list.length}>
            <Shuffle size={16} />
            Surprise me
          </button>
        </div>
        <div className="query">
          <SearchBox value={query} onChange={search} placeholder="Search designs" />
          <div className="filter">
            <select
              aria-label="Filter by style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
            >
              <option value="">All styles</option>
              {styles.map((s) => (
                <option value={s} key={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <button className="outline-btn" aria-pressed={liked} onClick={() => filter(!liked)}>
            <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
            Favorites ({favorites.length})
          </button>
        </div>
        <div className="tabs gallery-topics">
          {categories.map((name) => (
            <button key={name} aria-pressed={category === name} onClick={() => choose(name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="gallery">
          {list.map((i) => {
            const [background, color] = swatches[i.style]
            const saved = favorites.includes(i.id)
            const regular = i.subline.slice(0, -i.boldSuffix.length)
            const mono = i.font === 'JetBrains Mono'
            const scale = Math.min(8, (mono ? 98 : 115) / i.headline.length, 162 / i.subline.length)
            return (
              <article key={i.id}>
                <button
                  className={'sample ' + (i.scene ?? '')}
                  style={{
                    backgroundColor: background,
                    color,
                    fontFamily: '"' + i.font + ' Variable", sans-serif',
                  }}
                  disabled={!ready}
                  onClick={() => apply(i)}
                  aria-label={'Use ' + i.headline}
                >
                  {i.arrow !== 'off' && <ElementIcon name={i.element} />}
                  <span style={{ fontSize: scale + 'cqw' }}>
                    <strong>{i.headline}</strong>
                    <span>
                      {regular}
                      <b>{i.boldSuffix}</b>
                    </span>
                  </span>
                </button>
                <div className="sample-meta">
                  <button
                    className="icon"
                    disabled={!ready}
                    aria-pressed={saved}
                    aria-label={(saved ? 'Unfavorite ' : 'Favorite ') + i.headline}
                    onClick={() => favorite(i.id)}
                  >
                    <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                  <span>{i.category}</span>
                  <button disabled={!ready} className="source" onClick={() => apply(i)}>
                    Use this design <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
        {!list.length && (
          <section className="nothing">
            <h2>
              {liked && !favorites.length
                ? 'Save a favorite with the heart on a design.'
                : 'No designs match these filters.'}
            </h2>
            <Button
              variant="outline"
              onClick={() => {
                choose('All')
                filter(false)
                setStyle('')
                search('')
              }}
            >
              Show all designs
            </Button>
          </section>
        )}
      </main>
    </>
  )
}
