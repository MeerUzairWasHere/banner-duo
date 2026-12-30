import { catalog, type Draft, type Preset, type View } from './catalog'
import { elementHeight, elements, elementSizes } from './elements'
export type Rect = { x: number; y: number; w: number; h: number }
export type Frame = Rect & { avatar?: { x: number; y: number; r: number }; view: View }

// Coordinates stay in export pixels. Device frames are crops of this same artwork.
export function frameFor(p: Preset, view: View): Frame {
  const { width: w, height: h } = p.exportPx
  function center(width = w, height = h): Frame {
    return { view, x: (w - width) / 2, y: (h - height) / 2, w: width, h: height }
  }
  if (view === 'full image' || view === 'TV') return center()
  const phone = view === 'mobile'
  if (p.centerSafeArea) {
    const {
      atCanvasPx: [cw, ch],
      sizePx: [sw, sh],
    } = p.centerSafeArea
    return center(phone ? Math.floor((w * sw) / cw) : w, Math.floor((h * sh) / ch))
  }
  if (view === 'observed-crop-test') {
    const {
      scaledPx: [sw, sh],
      viewportPx: [vw, vh],
      avatarInViewport: a,
    } = catalog.regressionFixtures[0]
    const frame = center((w * vw) / sw, (h * vh) / sh)
    frame.avatar = {
      x: frame.x + (a.center[0] * w) / sw,
      y: frame.y + (a.center[1] * h) / sh,
      r: (a.radius * w) / sw,
    }
    return frame
  }
  const profile =
    /profile|linkedin-page|teams-storyline|facebook-page|x-header|business|community|kofi-page|etsy-big|etsy-mini|ebay-store/.test(
      p.id,
    )
  let frame = center()
  if (p.testFramePx) {
    const [a, b] = p.testFramePx[phone ? 1 : 0]
    const scale = Math.min(w / a, h / b)
    frame = center(scale * a, scale * b)
  } else if (p.cropRiskPx) {
    const { top, bottom } = p.cropRiskPx
    frame = { ...center(w, phone ? h : h - top - bottom), y: phone ? 0 : top }
  } else if (p.id === 'teams-storyline') {
    frame = center(phone ? w * 0.88 : w, phone ? h : h * 0.91)
  } else if (p.id === 'notion-cover') {
    frame = center(phone ? w * 0.75 : w, phone ? h * 0.78 : h * 0.62)
  } else if (p.id === 'twitch-profile') {
    frame = { ...center(phone ? w * 0.8 : w, h), x: 0 }
  } else if (phone && (profile || /group|event|header|linkedin|substack-profile|google-/.test(p.id))) {
    frame = center(w * (p.id === 'linkedin-profile' ? 0.92 : 0.88), h)
  }
  if (profile) {
    const radius = Math.min(frame.w * (phone ? 0.113 : 0.077), frame.h * 0.48)
    frame.avatar = {
      x: frame.x + frame.w * (phone ? 0.046 : 0.04) + radius,
      y: frame.y + frame.h * 0.99,
      r: radius,
    }
  }
  return frame
}

export function layoutArea(p: Preset) {
  const frames = p.views.map((view) => frameFor(p, view))
  const left = Math.max(...frames.map((f) => f.x))
  const right = Math.min(...frames.map((f) => f.x + f.w))
  const top = Math.max(...frames.map((f) => f.y))
  const bottom = Math.min(...frames.map((f) => f.y + f.h))
  // Leave room for uncertain UI edges and never draw text through an avatar.
  const padX = (right - left) * 0.045,
    padY = (bottom - top) * 0.095
  const x = Math.max(left, ...frames.map((f) => (f.avatar ? f.avatar.x + f.avatar.r : left))) + padX
  const safe = { x, y: top + padY, w: right - padX - x, h: bottom - top - 2 * padY }
  return { frames, safe, visible: { x: left, y: top, w: right - left, h: bottom - top } }
}
export function contains(a: Rect, b: Rect) {
  return (
    b.x >= a.x - 0.01 &&
    b.y >= a.y - 0.01 &&
    b.x + b.w <= a.x + a.w + 0.01 &&
    b.y + b.h <= a.y + a.h + 0.01
  )
}
export function overlapsAvatar(frame: Frame, b: Rect) {
  const c = frame.avatar
  if (!c) return false
  return (
    Math.hypot(Math.max(b.x - c.x, c.x - b.x - b.w, 0), Math.max(b.y - c.y, c.y - b.y - b.h, 0)) < c.r
  )
}

// Fit on the open side of the text first. Changing the decoration never reflows the copy.
export function fitElement(d: Draft, boxes: Rect[], visible: Rect, frames: Frame[]): Rect | undefined {
  if (!d.showElement || !boxes.length) return
  const ratio = elements[d.element].width / elementHeight
  const gap = visible.w * 0.026
  const left = Math.min(...boxes.map((b) => b.x)) - gap
  const right = Math.max(...boxes.map((b) => b.x + b.w)) + gap
  const target = Math.min(visible.w * 0.089, visible.h * 0.343) * elementSizes[d.elementSize]
  const minHeight = Math.min(visible.w * 0.044, visible.h * 0.17)
  const sides = d.align === 'left' ? ['right', 'left'] : ['left', 'right']
  for (const side of sides) {
    const room = (side === 'left' ? left - visible.x : visible.x + visible.w - right) - visible.w * 0.039
    for (let h = Math.min(target, room / ratio); h >= minHeight; h *= 0.85) {
      const w = h * ratio
      const x = side === 'left' ? left - w : right
      const y = visible.y + visible.h * 0.5 - Math.min(visible.h * 0.27, h * 0.96)
      const box = { x, y, w, h }
      if (frames.every((f) => contains(f, box) && !overlapsAvatar(f, box))) return box
    }
  }
}
