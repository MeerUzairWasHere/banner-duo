import { useRef, useState } from 'react'
import {
  Type,
  RotateCcw,
  Sparkles,
  ClipboardPaste,
  Bold,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  Image as Picture,
  SlidersHorizontal,
  Plus,
  Check,
  CaseSensitive,
  WandSparkles,
} from 'lucide-react'
import { art, fonts, swatches, themes, type Draft } from '@/lib/catalog'
import { useStudio } from '@/lib/studio'
import { Switch } from './ui/switch'
import { Paste, Prompt, Reset } from './modals'

function TextField({ top = false }: { top?: boolean }) {
  const { draft: d, edit } = useStudio()
  const ref = useRef<HTMLInputElement>(null)
  const field = top ? 'headline' : 'subline',
    bold = top ? 'boldTop' : 'boldBottom',
    label = top ? 'Headline' : 'Second line'
  const value = d[field],
    range = d[bold]
  const toggle = () => {
    const el = ref.current!
    const a = el.selectionStart ?? 0,
      b = el.selectionEnd ?? 0
    const next = [a === b ? 0 : a, a === b ? value.length : b]
    edit({ [bold]: range && (a === b || (range[0] === a && range[1] === b)) ? null : next })
    el.focus()
  }
  function update(next: string) {
    let adjusted = range
    if (range) {
      const delta = next.length - value.length
      const cursor = ref.current?.selectionStart ?? 0
      const before = cursor - delta
      if (range[0] === 0 && range[1] === value.length) adjusted = [0, next.length]
      else if (before <= range[0]) adjusted = [Math.max(0, range[0] + delta), range[1] + delta]
      else if (before <= range[1] || cursor < range[1])
        adjusted = [Math.min(range[0], cursor), Math.max(cursor, range[1] + delta)]
      if (adjusted && adjusted[0] >= adjusted[1] && next) adjusted = null
    }
    edit({ [field]: next, [bold]: adjusted }, field)
  }
  return (
    <div className="line-entry">
      <label htmlFor={field}>{label}</label>
      <div className="field">
        <input
          id={field}
          ref={ref}
          dir="auto"
          value={value}
          maxLength={240}
          placeholder={top ? 'Write a headline' : 'Add a second line'}
          onChange={(e) => update(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
              e.preventDefault()
              toggle()
            }
          }}
        />
        <button
          className="bold icon"
          aria-pressed={!!range}
          onMouseDown={(e) => e.preventDefault()}
          title="Select a phrase to bold it, or toggle the whole line"
          aria-label={'Bold ' + label.toLowerCase()}
          onClick={toggle}
        >
          <Bold size={16} strokeWidth={2.6} />
        </button>
      </div>
    </div>
  )
}

function Backgrounds() {
  const { draft: d, edit } = useStudio()
  const custom = !d.scene && !Object.values(themes).some(([c]) => c === d.bg)
  function change(name: string, scene: Draft['scene']) {
    const [bg, fg] = swatches[name]
    edit({ bg, fg, scene })
  }
  return (
    <section className="backgrounds">
      <h2>
        <Picture />
        Background
      </h2>
      <div className="art">
        {art.map((name) => (
          <button
            key={name}
            className={name}
            title={name}
            aria-label={name + ' background'}
            aria-pressed={name === d.scene}
            onClick={() => change(name, name)}
          >
            {name === d.scene && (
              <span>
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="swatches">
        {Object.entries(themes).map(([name, [bg, fg]]) => {
          const selected = !d.scene && bg === d.bg
          return (
            <button
              key={name}
              style={{ background: bg, color: fg }}
              title={name}
              aria-label={name + ' background'}
              aria-pressed={selected}
              onClick={() => change(name, null)}
            >
              {selected && <Check size={17} />}
            </button>
          )
        })}
        <label
          title="Custom background"
          className={'pick-color ' + (custom ? 'chosen' : '')}
          style={custom ? { background: d.bg } : undefined}
        >
          <Plus size={16} strokeWidth={2.2} />
          <input
            type="color"
            value={d.bg}
            aria-label="Custom background"
            onChange={(e) => edit({ scene: null, bg: e.target.value }, 'bg')}
          />
        </label>
      </div>
    </section>
  )
}
export function Sidebar() {
  const [modal, set] = useState<'prompt' | 'paste' | 'reset' | null>(null)
  const { draft: d, edit } = useStudio()
  const close = () => set(null)
  return (
    <aside className="sidebar">
      <section>
        <div className="section-head">
          <h2>
            <Type />
            Banner text
          </h2>
          <button className="reset" onClick={() => set('reset')}>
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
        <TextField top />
        <TextField />
        <div className="writer-buttons">
          <button className="outline-btn" onClick={() => set('prompt')}>
            <Sparkles size={16} />
            Copy prompt
          </button>
          <button className="outline-btn" onClick={() => set('paste')}>
            <ClipboardPaste size={16} />
            Paste ideas
          </button>
        </div>
      </section>
      <section className="appearance">
        <h2>
          <SlidersHorizontal />
          Style
        </h2>
        <div className="style-pair">
          <div>
            <label htmlFor="font">Font</label>
            <div className="field font">
              <CaseSensitive size={21} />
              <select
                id="font"
                value={d.font}
                onChange={(e) => edit({ font: e.target.value as Draft['font'] })}
              >
                {fonts.map((f) => (
                  <option value={f} key={f}>
                    {f}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </div>
          </div>
          <div>
            <label htmlFor="text-color">Text color</label>
            <div className="field color">
              <i style={{ background: d.fg }} />
              {d.fg.toUpperCase()}
              <input
                id="text-color"
                type="color"
                value={d.fg}
                onChange={(e) => edit({ fg: e.target.value }, 'fg')}
              />
            </div>
          </div>
        </div>
        <div className="setting">
          <label htmlFor="scale">Text size</label>
          <input
            id="scale"
            type="range"
            min={55}
            max={140}
            value={Math.round(d.scale * 100)}
            aria-valuetext={Math.round(d.scale * 100) + '%'}
            style={{
              background:
                'linear-gradient(to right,var(--purple) ' +
                ((d.scale - 0.55) / 0.85) * 100 +
                '%,#e7e7ef 0)',
            }}
            onChange={(e) => edit({ scale: Number(e.target.value) / 100 }, 'scale')}
          />
          <button title="Auto-fit text" className="auto" onClick={() => edit({ scale: 1 })}>
            {d.scale === 1 ? (
              <>
                <WandSparkles size={13} />
                Auto
              </>
            ) : (
              Math.round(d.scale * 100) + '%'
            )}
          </button>
        </div>
        <div className="setting">
          <span>Alignment</span>
          <div className="align" role="group" aria-label="Text alignment">
            {(
              [
                ['left', AlignLeft],
                ['center', AlignCenter],
                ['right', AlignRight],
              ] as const
            ).map(([name, Icon]) => (
              <button
                key={name}
                title={'Align ' + name}
                aria-label={'Align ' + name}
                aria-pressed={d.align === name}
                onClick={() => edit({ align: name })}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        </div>
        <div className="setting">
          <label htmlFor="arrow">
            Curved arrow{' '}
            <svg width="37" height="20" viewBox="0 0 160 82" fill="none" aria-hidden>
              <path
                stroke="currentColor"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M155 31C136 8 93 1 77 22C53 56 103 56 93 30C84 8 31 35 6 75M11 51Q9 64 6 75L32 70"
              />
            </svg>
          </label>
          <Switch id="arrow" checked={d.arrow} onCheckedChange={(arrow) => edit({ arrow })} />
        </div>
      </section>
      <Backgrounds />
      {modal === 'prompt' && <Prompt close={close} />}
      {modal === 'paste' && <Paste close={close} />}
      {modal === 'reset' && <Reset close={close} />}
    </aside>
  )
}
