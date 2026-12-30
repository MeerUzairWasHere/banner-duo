import { useRef, useState } from 'react'
import { Check, Clipboard, Copy, ArrowUpRight, Settings2, Upload, Trash2 } from 'lucide-react'
import {
  catalog,
  getPreset,
  dimensions,
  parseIdeas,
  phases,
  presets,
  presetMatch,
  pixels,
  type Preset,
  fileRule,
  sources,
  initialDraft,
} from '@/lib/catalog'
import { defaultProfile, useStudio } from '@/lib/studio'
import { Modal, SearchBox, Choice, PlatformIcon } from './common'
import { Button } from './ui/button'

type Props = { close: () => void }
export function PlatformPicker({ close }: Props) {
  const { draft, edit } = useStudio()
  const [search, set] = useState('')
  const [custom, toggle] = useState(false)
  const [width, setW] = useState(String(draft.custom.width))
  const [height, setH] = useState(String(draft.custom.height))
  const result = dimensions.safeParse({ width: Number(width), height: Number(height) })
  const filtered = presets.filter((p) => presetMatch(p, search))
  return (
    <Modal
      title="Choose a size"
      description="Keep your design and fit it to another placement."
      close={close}
    >
      <SearchBox
        value={search}
        onChange={(v) => {
          set(v)
          toggle(false)
        }}
        placeholder="Search platforms or dimensions"
      />
      <button className="custom-choice" aria-expanded={custom} onClick={() => toggle(!custom)}>
        <Settings2 size={17} />
        Custom size
      </button>
      {custom ? (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (result.success) {
              edit({ custom: result.data, presetId: 'custom', format: 'png' })
              close()
            }
          }}
        >
          <div className="form-grid">
            <label>
              Width (px)
              <input
                type="number"
                value={width}
                min={64}
                max={8192}
                onChange={(e) => setW(e.target.value)}
              />
            </label>
            <label>
              Height (px)
              <input
                type="number"
                value={height}
                min={64}
                max={8192}
                onChange={(e) => setH(e.target.value)}
              />
            </label>
          </div>
          <p className={result.success ? 'muted' : 'warning'}>
            Use whole numbers from 64 to 8,192 px, up to 16 million pixels total.
          </p>
          <Button disabled={!result.success}>Apply size</Button>
        </form>
      ) : (
        <div className="platforms">
          {Object.entries(phases).map(([key, label]) => {
            const list = filtered.filter((p) => p.phase === key)
            return (
              list.length > 0 && (
                <section key={key}>
                  <h3>{label}</h3>
                  {list.map((p) => (
                    <Choice
                      key={p.id}
                      selected={draft.presetId === p.id}
                      onClick={() => {
                        edit({ presetId: p.id, format: p.preferredFormat })
                        close()
                      }}
                    >
                      <PlatformIcon p={p} />
                      {p.placement}
                      <small className="ml-auto">{pixels(p)}</small>
                    </Choice>
                  ))}
                </section>
              )
            )
          })}
          {!filtered.length && (
            <p className="muted p-3">No results. Try a different search or a custom size.</p>
          )}
        </div>
      )}
    </Modal>
  )
}
export function Prompt({ close }: Props) {
  const { draft } = useStudio()
  const data = catalog.copyPrompt
  const [values, set] = useState({ ...data.defaults, placement: getPreset(draft).placement })
  const [status, show] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const text = data.template.replace(/{{(\w+)}}/g, (_, key: keyof typeof values) => values[key])
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      show('Copied')
    } catch {
      ref.current?.focus()
      ref.current?.select()
      show('Copy the selected text manually.')
    }
  }
  return (
    <Modal
      title="Copy prompt"
      description="Customize this prompt for your AI chat, then paste the reply back into BannerDuo."
      close={close}
    >
      <div className="form-grid">
        {Object.entries(values).map(([name, value]) => (
          <label key={name} className={name === 'placement' ? 'col-span-2' : ''}>
            {name.charAt(0).toUpperCase() + name.slice(1)}
            <input
              value={value}
              onChange={(e) => {
                set({ ...values, [name]: e.target.value })
                show('')
              }}
            />
          </label>
        ))}
      </div>
      <textarea aria-label="Prompt preview" ref={ref} readOnly value={text} rows={8} />
      <Button onClick={copy}>
        {status === 'Copied' ? <Check /> : <Copy />}
        {status === 'Copied' ? 'Copied' : 'Copy prompt'}
      </Button>
      {status && status !== 'Copied' && <p role="status">{status}</p>}
    </Modal>
  )
}
export function Paste({ close }: Props) {
  const { edit } = useStudio()
  const [text, set] = useState('')
  const pairs = parseIdeas(text)
  const valid = pairs.every(
    (lines) => lines.length === 2 && lines.every((line) => line.length && line.length <= 240),
  )
  return (
    <Modal
      title="Paste ideas"
      description="Use two lines per idea. Separate ideas with a blank line, then choose a pair."
      close={close}
    >
      <textarea
        value={text}
        aria-label="Ideas"
        rows={5}
        onChange={(e) => set(e.target.value)}
        placeholder={catalog.copyPrompt.exampleResult}
      />
      {text.trim() &&
        (valid ? (
          <div className="ideas">
            {pairs.map(([headline, subline], index) => (
              <button
                key={index}
                onClick={() => {
                  edit({ headline, subline, boldTop: [0, headline.length], boldBottom: null })
                  close()
                }}
              >
                <span dir="auto">
                  <strong>{headline}</strong>
                  <br />
                  {subline}
                </span>
                <span>
                  <Clipboard size={14} />
                  Use these lines
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p role="alert" className="warning">
            Each idea needs exactly two lines of up to 240 characters. Edit the text above to continue.
          </p>
        ))}
    </Modal>
  )
}
export function Profile({ close }: Props) {
  const { profile, personalize } = useStudio()
  const [v, set] = useState(profile)
  const [error, show] = useState('')
  return (
    <Modal
      title="Preview profile"
      description="Only visible in the mockup. Your details and photo stay in memory and are excluded from downloads."
      close={close}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          personalize(v)
          close()
        }}
      >
        <div className="flex gap-3 items-center">
          <label className="outline-btn relative cursor-pointer">
            <Upload size={15} />
            Choose photo
            <input
              className="sr-only"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                if (
                  !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
                  file.size > 8000000
                ) {
                  show('Choose a JPG, PNG or WebP under 8 MB.')
                  return
                }
                const reader = new FileReader()
                reader.onload = async () => {
                  const pic = new Image()
                  pic.src = reader.result as string
                  try {
                    await pic.decode()
                    set((prev) => ({ ...prev, photo: pic.src }))
                    show('')
                  } catch {
                    show('Could not read this image.')
                  }
                }
                reader.onerror = () => show('Could not read this image.')
                reader.readAsDataURL(file)
              }}
            />
          </label>
          {v.photo && (
            <>
              <span className="mini-photo" style={{ backgroundImage: 'url(' + v.photo + ')' }} />
              <button
                type="button"
                className="icon"
                aria-label="Remove photo"
                onClick={() => set({ ...v, photo: '' })}
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>
        {error && <p className="warning">{error}</p>}
        <label>
          Display name
          <input value={v.name} maxLength={60} onChange={(e) => set({ ...v, name: e.target.value })} />
        </label>
        <label>
          Profile headline
          <input value={v.role} maxLength={110} onChange={(e) => set({ ...v, role: e.target.value })} />
        </label>
        <div className="flex justify-between">
          <Button type="button" variant="ghost" onClick={() => set(defaultProfile)}>
            Use example
          </Button>
          <Button>Save preview</Button>
        </div>
      </form>
    </Modal>
  )
}
export function Reset({ close }: Props) {
  const { edit, clear } = useStudio()
  return (
    <Modal
      title="Reset design?"
      description="Restore the example on your current platform. You can undo a reset. Deleting the draft also clears your history and preview profile. Favorites stay saved."
      close={close}
    >
      <div className="flex justify-between flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            clear()
            close()
          }}
        >
          Delete local draft
        </Button>
        <Button
          onClick={() => {
            const { headline, subline, boldTop, boldBottom, font, align, scene, bg, fg, arrow, scale } =
              initialDraft()
            edit({ headline, subline, boldTop, boldBottom, font, align, scene, bg, fg, arrow, scale })
            close()
          }}
        >
          Reset design
        </Button>
      </div>
    </Modal>
  )
}
export function Notes({ p, close }: { p: Preset } & Props) {
  return (
    <Modal close={close} title={p.placement} description={pixels(p) + ' · ' + fileRule(p)}>
      <p>{p.access ?? p.previewNote}</p>
      {p.id !== 'custom' && (
        <>
          <p>
            Device crops and avatar positions are estimates. Check your upload on the actual app. Only
            the artwork in Full image is exported.
          </p>
          {p.id === 'teams-storyline' && (
            <p>
              The crop test reproduces an older mobile sample using its proportions. It does not verify
              the current upload size.
            </p>
          )}
          <p className="muted">
            {catalog.legend[p.sizeBasis]} Catalog reviewed {catalog.reviewDate}.
          </p>
          {p.sourceKeys.map((k) => (
            <a key={k} className="source" target="_blank" rel="noreferrer" href={sources[k].url}>
              {sources[k].name}
              <ArrowUpRight size={14} />
            </a>
          ))}
        </>
      )}
    </Modal>
  )
}
