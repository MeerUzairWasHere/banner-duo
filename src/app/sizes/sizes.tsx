'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Copy, Check } from 'lucide-react'
import { Header, Modal, PlatformIcon, SearchBox } from '@/components/common'
import { Button } from '@/components/ui/button'
import { githubRepo } from '@/lib/github'
import {
  catalog,
  presets,
  presetMatch,
  pixels,
  slug,
  sources,
  phases,
  fileRule,
  fileType,
} from '@/lib/catalog'

function Request({ close }: { close: () => void }) {
  const [app, setApp] = useState('')
  const [placement, setPlacement] = useState('')
  const [help, setHelp] = useState('')
  const [copied, show] = useState('')
  const text = ['App: ' + app, 'Placement: ' + placement, help ? 'Public guidance: ' + help : '']
    .filter(Boolean)
    .join('\n')
  const url =
    (process.env.NEXT_PUBLIC_ISSUE_URL || githubRepo + '/issues/new') +
    '?' +
    new URLSearchParams({ title: 'Platform request – ' + app + ' ' + placement, body: text })
  const valid = !!(app.trim() && placement.trim() && (!help || /^https?:\/\/.+/i.test(help)))
  return (
    <Modal
      title="Request a platform"
      description="Prepare a request for the public GitHub issue tracker. Review and submit it there. Leave out private information."
      close={close}
    >
      <form
        className="grid gap-3"
        onChange={() => show('')}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) window.open(url, '_blank', 'noopener,noreferrer')
        }}
      >
        <label>
          App
          <input required maxLength={80} value={app} onChange={(e) => setApp(e.target.value)} />
        </label>
        <label>
          Placement
          <input
            required
            maxLength={100}
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
          />
        </label>
        <label>
          Public help link (optional)
          <input
            type="url"
            placeholder="https://"
            value={help}
            maxLength={500}
            onChange={(e) => setHelp(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!valid}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                show('ok')
              } catch {
                show('manual')
              }
            }}
          >
            {copied === 'ok' ? <Check /> : <Copy />}
            {copied === 'ok' ? 'Copied' : 'Copy request'}
          </Button>
          <Button disabled={!valid}>
            Open GitHub
            <ArrowUpRight />
          </Button>
        </div>
        {copied === 'manual' && (
          <textarea
            readOnly
            onFocus={(e) => e.target.select()}
            value={text}
            aria-label="Copy request manually"
          />
        )}
      </form>
    </Modal>
  )
}
export function Sizes() {
  const [query, search] = useState('')
  const [phase, set] = useState('')
  const [request, open] = useState(false)
  const list = presets.filter((p) => (!phase || p.phase === phase) && presetMatch(p, query))
  return (
    <>
      <Header />
      <main className="library">
        <div className="library-title">
          <div>
            <h1>Banner size guide</h1>
            <p>40 placements and custom sizes. Device crops are estimates.</p>
          </div>
          <button className="outline-btn" onClick={() => open(true)}>
            Request a platform
            <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="query">
          <SearchBox value={query} onChange={search} placeholder="Search platforms or dimensions" />
        </div>
        <div className="tabs">
          {Object.entries({ '': 'All', ...phases }).map(([key, label]) => (
            <button aria-pressed={phase === key} onClick={() => set(key)} key={key}>
              {label}
            </button>
          ))}
        </div>
        <div className="size-list">
          {list.map((p) => (
            <article key={p.id}>
              <Link href={'/' + slug(p)}>
                <PlatformIcon p={p} />
                {p.placement}
              </Link>
              <div>
                <strong>{pixels(p)}</strong>
                <small title={catalog.legend[p.sizeBasis]}>
                  {p.sizeBasis} · {fileType(p.preferredFormat)}
                </small>
              </div>
              <div>
                {p.access ?? p.previewNote}
                {p.fileLimitMB && <small>{fileRule(p)}</small>}
              </div>
              <a href={sources[p.sourceKeys[0]].url} target="_blank" rel="noreferrer" className="source">
                {p.sourceLabel}
                <ArrowUpRight size={14} />
              </a>
              <Link
                className="icon"
                aria-label={'Make a banner for ' + p.placement}
                href={'/' + slug(p)}
              >
                <ArrowRight size={18} />
              </Link>
            </article>
          ))}
          {!list.length && (
            <div className="nothing">
              No matching sizes. Choose Custom size in the editor to set your own dimensions.
            </div>
          )}
        </div>
        <p className="muted mt-6">
          Catalog reviewed {catalog.reviewDate}. Guide and derived sizes are starting points. Verify the
          latest requirements with each platform before uploading.
        </p>
      </main>
      {request && <Request close={() => open(false)} />}
    </>
  )
}
