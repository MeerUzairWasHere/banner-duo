'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, Download, Redo2, Undo2, Share, LoaderCircle, Check, X } from 'lucide-react'
import { Popover } from 'radix-ui'
import { MotionConfig } from 'motion/react'
import { getPreset, fileType, fileRule, formats, pixels, type Draft, type Preset } from '@/lib/catalog'
import { useStudio } from '@/lib/studio'
import { prepare, render, type Result } from '@/lib/render'
import { download, encode } from '@/lib/download'
import { shouldPromptAfterExport } from '@/lib/github'
import { countExport } from '@/lib/usage'
import { Header, Modal } from './common'
import { GitHubPrompt } from './github'
import { Button } from './ui/button'
import Preview from './preview'
import { Sidebar } from './sidebar'

type Painted = { draft: Draft; error: string; result?: Result }
type Delivery = Awaited<ReturnType<typeof encode>>
export function Editor({
  preset,
  intro,
  children,
}: {
  preset?: Preset
  intro?: ReactNode
  children?: ReactNode
}) {
  const { draft, edit, ready, past, undo, future, redo } = useStudio()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [paint, setPaint] = useState<Painted>()
  const [rev, rerender] = useState(0)
  const [busy, loading] = useState(false)
  const [expanded, expand] = useState(false)
  const [menu, toggle] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [notice, notify] = useState<string | { githubPrompt: string }>('')
  const prompting = typeof notice !== 'string'
  const [delivery, present] = useState<Delivery>()
  const p = !ready && preset ? preset : getPreset(draft)
  const active = paint?.draft === draft ? paint : undefined
  const result = active?.result
  useEffect(() => {
    if (ready && preset) edit({ presetId: preset.id, format: preset.preferredFormat })
  }, [ready, preset, edit])
  useEffect(() => {
    let stopped = false
    if (!ready) return
    prepare(draft)
      .then((pic) => {
        if (stopped || !canvas.current) return
        const result = render(canvas.current, draft, getPreset(draft), pic)
        setPaint({ draft, result, error: '' })
      })
      .catch((e) => {
        if (!stopped) setPaint({ draft, error: e.message || 'Could not draw this design.' })
      })
    return () => {
      stopped = true
    }
  }, [draft, ready, rev])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'Escape') {
        if (prompting) notify('')
        else expand(false)
      }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 'z' || key === 'y') {
        e.preventDefault()
        if (e.shiftKey || key === 'y') redo()
        else undo()
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [redo, undo, prompting])
  useEffect(() => {
    if (!notice || typeof notice !== 'string') return
    const id = window.setTimeout(() => notify(''), 5000)
    return () => clearTimeout(id)
  }, [notice])
  const finishExport = useCallback((file?: File) => {
    countExport(file?.type)
    const status = file ? 'Download started' : 'Banner shared'
    if (shouldPromptAfterExport()) notify({ githubPrompt: status })
    else notify(file ? status + ' · ' + file.name : status)
  }, [])
  const save = useCallback(
    async (force = false) => {
      if (!canvas.current || !result || busy) return
      if (!force && result.warnings.length) {
        setConfirm(true)
        return
      }
      setConfirm(false)
      loading(true)
      try {
        const pkg = await encode(canvas.current, p, draft.format)
        if (pkg.alternative || pkg.overTarget || window.matchMedia('(max-width:740px)').matches)
          present(pkg)
        else {
          download(pkg.file)
          finishExport(pkg.file)
        }
      } catch (e) {
        notify(e instanceof Error ? e.message : 'Download failed. Please retry.')
      } finally {
        loading(false)
      }
    },
    [busy, p, draft.format, result, finishExport],
  )
  return (
    <MotionConfig reducedMotion="user">
      <div
        id="editor"
        className={'editor' + (expanded ? ' is-expanded' : '')}
        onPointerDown={prompting ? () => notify('') : undefined}
      >
        <Header>
          <div className="history">
            <button
              className="icon"
              disabled={!past.length}
              aria-label="Undo"
              title="Undo (⌘/Ctrl Z)"
              onClick={undo}
            >
              <Undo2 size={18} />
            </button>
            <button
              className="icon"
              disabled={!future.length}
              aria-label="Redo"
              title="Redo (⌘/Ctrl Shift Z)"
              onClick={redo}
            >
              <Redo2 size={18} />
            </button>
          </div>
          <div className="download">
            <button title={pixels(p)} onClick={() => save()} disabled={!result || result.empty || busy}>
              {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Download size={17} />}
              Download {fileType(draft.format)}
            </button>
            <Popover.Root open={menu} onOpenChange={toggle}>
              <Popover.Trigger aria-label="Download settings">
                <ChevronDown size={16} />
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  className="download-pop"
                  align="end"
                  sideOffset={9}
                  collisionPadding={12}
                >
                  <h3>File format</h3>
                  {formats.map((format) => (
                    <button
                      key={format}
                      aria-pressed={draft.format === format}
                      onClick={() => {
                        edit({ format })
                        toggle(false)
                      }}
                    >
                      {fileType(format)}
                      <small>{format === 'png' ? 'Lossless' : 'Compressed'}</small>
                      {format === draft.format && <Check size={16} />}
                    </button>
                  ))}
                  <p>
                    {pixels(p)} · {fileRule(p)}
                  </p>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </Header>
        {!expanded && intro}
        <div className="desk">
          {!expanded && <Sidebar artwork={canvas} result={result} />}
          <Preview
            p={p}
            canvas={canvas}
            result={result}
            error={active?.error || ''}
            retry={() => rerender((n) => n + 1)}
            expanded={expanded}
            toggle={() => expand(!expanded)}
          />
        </div>
      </div>
      {prompting ? (
        <GitHubPrompt status={notice.githubPrompt} dismiss={() => notify('')} />
      ) : (
        notice && (
          <div className="toast" role="status">
            {notice}
            <button aria-label="Dismiss" onClick={() => notify('')}>
              <X size={16} />
            </button>
          </div>
        )
      )}
      {confirm && (
        <Modal
          title="Check your banner"
          description={result?.warnings.join(' ') || ''}
          close={() => setConfirm(false)}
        >
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Keep editing
            </Button>
            <Button onClick={() => save(true)}>Download anyway</Button>
          </div>
        </Modal>
      )}
      {delivery && (
        <Modal
          title={delivery.alternative ? 'Use a smaller JPG?' : 'Your banner is ready'}
          description={delivery.file.name + ' · ' + Math.ceil(delivery.file.size / 1000) + ' KB'}
          close={() => present(undefined)}
        >
          {delivery.alternative && (
            <p>
              The PNG exceeds the {delivery.placement.fileLimitMB} MB upload limit. This JPG preserves
              the full {pixels(delivery.placement)} dimensions. You can also close this window and try a
              solid background.
            </p>
          )}
          {delivery.overTarget && (
            <p className="warning">
              Above the suggested {delivery.placement.targetKB} KB target. You can still save it or try a
              simpler background.
            </p>
          )}
          <Button
            onClick={() => {
              download(delivery.file)
              present(undefined)
              finishExport(delivery.file)
            }}
          >
            <Download />
            {delivery.alternative ? 'Save JPG' : 'Save file'}
          </Button>
          {navigator.canShare?.({ files: [delivery.file] }) && (
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.share({ files: [delivery.file] })
                  present(undefined)
                  finishExport()
                } catch (e) {
                  if ((e as Error).name !== 'AbortError')
                    notify('Sharing failed. Try Save file instead.')
                }
              }}
            >
              <Share />
              Share or save to photos
            </Button>
          )}
        </Modal>
      )}
      {children}
    </MotionConfig>
  )
}
