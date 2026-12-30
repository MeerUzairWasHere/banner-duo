import { useId, useState, type RefObject } from 'react'
import {
  Camera,
  Pencil,
  Monitor,
  Smartphone,
  Image as Picture,
  Tv,
  Scan,
  Maximize,
  Minimize,
  Info,
  CircleCheck,
  TriangleAlert,
  ChevronDown,
  Shuffle,
  type LucideIcon,
  BookMarked,
  CalendarDays,
  FileText,
  Mail,
  Play,
  ShoppingBag,
  UsersRound,
  MonitorPlay,
} from 'lucide-react'
import { motion } from 'motion/react'
import { type Preset, type View, design, gallery, pixels } from '@/lib/catalog'
import { frameFor, layoutArea, type Frame, type Rect } from '@/lib/geometry'
import { type Result } from '@/lib/render'
import { useStudio } from '@/lib/studio'
import { PlatformIcon } from './common'
import { Notes, PlatformPicker, Profile } from './modals'
import { Switch } from './ui/switch'

const viewNames: Record<View, string> = {
  desktop: 'Desktop',
  mobile: 'Mobile',
  TV: 'TV',
  'observed-crop-test': 'Crop test',
  'full image': 'Full image',
}
const icons = {
  desktop: Monitor,
  mobile: Smartphone,
  TV: Tv,
  'observed-crop-test': Scan,
  'full image': Picture,
}

function percent(n: number) {
  return n * 100 + '%'
}
function position(b: Rect, f: Rect) {
  return {
    left: percent((b.x - f.x) / f.w),
    top: percent((b.y - f.y) / f.h),
    width: percent(b.w / f.w),
    height: percent(b.h / f.h),
  }
}
function SafeGuide({ p, frame }: { p: Preset; frame: Frame }) {
  const id = useId()
  const { visible, frames } = layoutArea(p)
  const bounds = {
    x: visible.x + visible.w * 0.024,
    y: visible.y + visible.h * 0.05,
    width: visible.w * 0.952,
    height: visible.h * 0.9,
  }
  const avatars = frames.map((f) => f.avatar).filter((a) => !!a)
  const viewBox = [frame.x, frame.y, frame.w, frame.h].join(' ')
  return (
    <svg
      aria-hidden
      className="guide"
      data-testid="safe-area"
      viewBox={viewBox}
      preserveAspectRatio="none"
    >
      <defs>
        <mask id={id}>
          <rect {...bounds} fill="white" />
          {avatars.map(({ x, y, r }, i) => (
            <circle key={i} cx={x} cy={y} r={r + visible.w * 0.01} fill="black" />
          ))}
        </mask>
        <mask id={id + '-outside'}>
          <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} fill="white" />
          <rect {...bounds} mask={'url(#' + id + ')'} fill="black" />
        </mask>
      </defs>
      <rect
        x={frame.x}
        y={frame.y}
        width={frame.w}
        height={frame.h}
        fill="#140f34"
        opacity=".42"
        mask={'url(#' + id + '-outside)'}
      />
      <rect
        {...bounds}
        fill="none"
        stroke="#fff"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.75"
        strokeDasharray="6 4"
      />
    </svg>
  )
}

// Non-profile placements get a matching context instead of an avatar mask.
function caption(p: Preset, name: string, role: string): [LucideIcon, string, string] {
  const handle = name.toLowerCase().replace(/\s/g, '')
  const id = p.id
  if (id === 'github-repo') return [BookMarked, handle + ' / repository', 'github.com · ' + role]
  if (id === 'substack-email') return [Mail, 'Newsletter from ' + name, 'To me · Inbox']
  if (id === 'etsy-receipt') return [ShoppingBag, 'Thanks for your order', name + ' · Order receipt']
  if (/etsy|fiverr|gumroad/.test(id)) return [ShoppingBag, name, p.placement]
  if (/google-|notion-/.test(id)) return [FileText, role, name + ' · ' + p.placement]
  if (/event|meetup/.test(id)) return [CalendarDays, role + ' meetup', 'Hosted by ' + name]
  if (/group/.test(id)) return [UsersRound, role + ' community', p.placement]
  if (id === 'youtube-channel') return [Play, name, '@' + handle]
  if (/kick/.test(id)) return [MonitorPlay, name, 'Channel offline']
  return [Picture, p.placement, name + ' · ' + role]
}
function ContextCaption({ p }: { p: Preset }) {
  const {
    profile: { name, role },
  } = useStudio()
  const [Icon, title, detail] = caption(p, name, role)
  return (
    <div className="context-caption">
      <i>
        <Icon />
      </i>
      <div className="profile-copy">
        <div>{title}</div>
        <span>{detail}</span>
      </div>
    </div>
  )
}

type Props = {
  p: Preset
  canvas: RefObject<HTMLCanvasElement | null>
  result?: Result
  error: string
  retry: () => void
  expanded: boolean
  toggle: () => void
}
export default function Preview({ p, canvas, result, error, retry, expanded, toggle }: Props) {
  const { draft, profile, edit } = useStudio()
  const [chosen, setView] = useState<View>('mobile')
  const [safe, guide] = useState(false)
  const [modal, open] = useState<'profile' | 'preset' | 'notes' | null>(null)
  const close = () => open(null)
  const views = Array.from(new Set<View>([...p.views, 'full image']))
  const view = views.includes(chosen) ? chosen : views.includes('mobile') ? 'mobile' : views[0]
  const f = frameFor(p, view)
  const a = f.avatar
  const phone = view === 'mobile' || view === 'observed-crop-test'
  const imageOnly = view === 'full image' || view === 'TV'
  const { width: w, height: h } = p.exportPx
  const avatarSize = a ? percent((2 * a.r) / f.w) : '0'
  const initials =
    profile.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((t) => Array.from(t)[0])
      .join('')
      .toUpperCase() || 'A'
  const warnings = result?.warnings || []
  const fullHeight = f.h / f.w > 0.43
  return (
    <main className={'workspace' + (expanded ? ' expanded' : '')}>
      <h1 className="sr-only">{p.placement} banner editor</h1>
      <div className="workspace-head">
        <div className="placement">
          <button className="picker" aria-haspopup="dialog" onClick={() => open('preset')}>
            <PlatformIcon p={p} />
            <span>{p.placement}</span>
            <ChevronDown size={16} />
          </button>
          <button className="dimensions" title="Size and upload details" onClick={() => open('notes')}>
            {pixels(p)}
          </button>
        </div>
        <div className="tools">
          <label htmlFor="safe">Safe area</label>
          <Switch id="safe" checked={safe} onCheckedChange={guide} />
          <button
            className="icon expand"
            onClick={toggle}
            title={expanded ? 'Exit expanded view' : 'Expand preview'}
            aria-label={expanded ? 'Exit expanded view' : 'Expand preview'}
          >
            {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
      <div className="stage">
        <div
          className={'artboard' + (phone ? ' phone' : '') + (imageOnly ? ' image-only' : '')}
          style={{
            maxWidth: fullHeight
              ? 'min(' + (phone ? 405 : 1024) + 'px, ' + (f.w / f.h) * (imageOnly ? 52 : 42) + 'dvh)'
              : undefined,
          }}
        >
          <div className="profile-card">
            <div className="cutout" style={{ aspectRatio: f.w + '/' + f.h }}>
              <canvas
                ref={canvas}
                aria-label={'Banner artwork. ' + draft.headline + ' ' + draft.subline}
                role="img"
                style={position({ x: 0, y: 0, w, h }, f)}
              />
              {safe && result && <SafeGuide p={p} frame={f} />}
            </div>
            {!imageOnly && (
              <div
                className={'bio' + (!a ? ' compact' : '')}
                style={{ paddingTop: a ? percent((a.y + a.r - f.y - f.h) / f.w + 0.019) : undefined }}
              >
                {a && (
                  <div
                    className="avatar"
                    style={{
                      left: percent((a.x - a.r - f.x) / f.w),
                      width: avatarSize,
                      marginTop: percent((a.y - a.r - f.y - f.h) / f.w),
                      backgroundImage: profile.photo ? 'url(' + profile.photo + ')' : undefined,
                    }}
                  >
                    {!profile.photo && initials}
                    <button
                      className="camera"
                      aria-label="Change preview photo"
                      onClick={() => open('profile')}
                    >
                      <Camera size={15} />
                    </button>
                  </div>
                )}
                <button
                  aria-label="Edit preview profile"
                  title="Edit preview profile"
                  className="pencil icon"
                  onClick={() => open('profile')}
                >
                  <Pencil size={17} />
                </button>
                {a ? (
                  <div className="profile-copy">
                    <div>{profile.name}</div>
                    <span>{profile.role}</span>
                  </div>
                ) : (
                  <ContextCaption p={p} />
                )}
              </div>
            )}
          </div>
        </div>
        {views.length > 1 && (
          <div className="device-switch" role="group" aria-label="Preview device">
            {views.map((v) => {
              const Icon = icons[v]
              return (
                <button key={v} aria-pressed={v === view} onClick={() => setView(v)}>
                  {v === view && (
                    <motion.span
                      className="active-view"
                      layoutId="active-device"
                      transition={{ type: 'spring', stiffness: 480, damping: 39 }}
                    />
                  )}
                  <Icon size={16} />
                  {viewNames[v]}
                </button>
              )
            })}
          </div>
        )}
        {error ? (
          <div className="notice" role="alert">
            {error} <button onClick={retry}>Retry</button>
          </div>
        ) : warnings.length > 0 ? (
          <div className="notice" role="status">
            <TriangleAlert size={16} />
            <span>{warnings.join(' ')}</span>
            {result?.clipped && (
              <button
                onClick={() => {
                  if (expanded) toggle()
                  requestAnimationFrame(() => {
                    const input = document.getElementById(
                      result.limitingField,
                    ) as HTMLInputElement | null
                    input?.focus()
                    input?.select()
                  })
                }}
              >
                Shorten text
              </button>
            )}
          </div>
        ) : null}
      </div>
      <div className="workspace-foot">
        <div className="checks">
          {result && !warnings.length && (
            <span className="fit">
              <CircleCheck size={16} />
              {p.id === 'custom' ? 'Fits canvas' : 'Fits all views'}
            </span>
          )}
          <button className="estimate" onClick={() => open('notes')}>
            {p.id === 'custom' ? 'Custom size' : 'Estimated preview'} <Info size={14} />
          </button>
          {draft.showElement && result && !result.element && !result.empty && (
            <span className="muted">Element hidden to fit</span>
          )}
        </div>
        <button
          className="shuffle"
          title="Try a random gallery design"
          onClick={() => {
            const options = gallery.filter((i) => i.headline !== draft.headline)
            edit(design(options[Math.floor(Math.random() * options.length)]))
          }}
        >
          <Shuffle size={16} />
          Surprise me
        </button>
      </div>
      {modal === 'profile' && <Profile close={close} />}
      {modal === 'preset' && <PlatformPicker close={close} />}
      {modal === 'notes' && <Notes p={p} close={close} />}
    </main>
  )
}
