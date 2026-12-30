import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react'
import { ChevronDown, FlipHorizontal2, Link2, Link2Off, X } from 'lucide-react'
import { Popover } from 'radix-ui'
import { elementGroups, elementSizes, type ElementName } from '@/lib/elements'
import { useStudio } from '@/lib/studio'
import type { Result } from '@/lib/render'
import { ElementIcon } from './element-icon'
import { Switch } from './ui/switch'
import styles from './element-picker.module.css'

export type ArtworkProps = { artwork: RefObject<HTMLCanvasElement | null>; result?: Result }

const narrowScreen = '(max-width: 900px)'
function subscribeScreen(update: () => void) {
  const query = window.matchMedia(narrowScreen)
  query.addEventListener('change', update)
  return () => query.removeEventListener('change', update)
}

// On small screens the editor preview is above the controls and may be offscreen.
function SmallPreview({ artwork, result }: ArtworkProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const source = artwork.current
    const target = ref.current
    if (!result || !source || !target) return
    const scale = Math.min(1, 640 / source.width, 190 / source.height)
    target.width = Math.max(1, Math.round(source.width * scale))
    target.height = Math.max(1, Math.round(source.height * scale))
    target.getContext('2d')?.drawImage(source, 0, 0, target.width, target.height)
  }, [artwork, result])
  return <canvas className={styles.preview} ref={ref} aria-label="Full banner preview" />
}

export function ElementPicker({ artwork, result }: ArtworkProps) {
  const { draft: d, edit } = useStudio()
  const mobile = useSyncExternalStore(
    subscribeScreen,
    () => window.matchMedia(narrowScreen).matches,
    () => false,
  )
  const linked = d.elementColor === null
  const isArrow = d.element in elementGroups.Arrows
  return (
    <Popover.Root modal={mobile}>
      <div className={'setting ' + styles.row}>
        <Popover.Anchor className={styles.anchor} aria-hidden />
        <span>Element</span>
        <Popover.Trigger className={styles.trigger} aria-label={'Choose element, ' + d.element}>
          <ElementIcon name={d.element} flip={d.elementFlip} />
          {d.element}
          <ChevronDown size={15} />
        </Popover.Trigger>
        <Switch
          checked={d.showElement}
          aria-label={isArrow ? 'Curved arrow' : 'Doodle'}
          onCheckedChange={(showElement) => edit({ showElement })}
        />
      </div>
      <Popover.Portal>
        <Popover.Content
          className={styles.panel}
          aria-label="Choose an element"
          side="top"
          align="center"
          sideOffset={10}
          collisionPadding={12}
        >
          {mobile && <SmallPreview artwork={artwork} result={result} />}
          {Object.entries(elementGroups).map(([label, group], index) => (
            <div key={label}>
              <div className={styles.heading}>
                {label}
                {index === 0 && (
                  <Popover.Close aria-label="Close elements" className={styles.close}>
                    <X size={16} />
                  </Popover.Close>
                )}
              </div>
              <div role="group" aria-label={label} className={styles.options}>
                {(Object.keys(group) as ElementName[]).map((element) => (
                  <button
                    key={element}
                    aria-pressed={d.showElement && d.element === element}
                    onClick={() => edit({ element, showElement: true })}
                  >
                    <ElementIcon name={element} flip={d.elementFlip} />
                    {element}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className={styles.actions}>
            <div role="group" aria-label="Element size" className={styles.sizes}>
              {(Object.keys(elementSizes) as (keyof typeof elementSizes)[]).map((size) => (
                <button
                  key={size}
                  title={size}
                  aria-label={size + ' element'}
                  aria-pressed={size === d.elementSize}
                  onClick={() => edit({ elementSize: size, showElement: true })}
                >
                  {size[0]}
                </button>
              ))}
            </div>
            <button
              className={styles.flip}
              aria-pressed={d.elementFlip}
              title="Flip horizontally"
              onClick={() => edit({ elementFlip: !d.elementFlip, showElement: true })}
            >
              <FlipHorizontal2 size={16} />
              Flip
            </button>
            <div className={styles.tint}>
              <label title="Element color">
                <span style={{ background: d.elementColor ?? d.fg }} />
                <input
                  aria-label="Element color"
                  type="color"
                  value={d.elementColor ?? d.fg}
                  onChange={(e) =>
                    edit({ elementColor: e.target.value, showElement: true }, 'elementColor')
                  }
                />
              </label>
              <button
                title={linked ? 'Using text color. Click to unlink.' : 'Match text color'}
                aria-label="Match text color"
                aria-pressed={linked}
                onClick={() => edit({ elementColor: linked ? d.fg : null })}
              >
                {linked ? <Link2 size={16} /> : <Link2Off size={16} />}
              </button>
            </div>
          </div>
          {d.showElement && result && !result.element && !result.empty && (
            <span className={styles.hint} role="status">
              Hidden to fit. Try smaller text or change the alignment.
            </span>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
