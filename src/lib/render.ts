import { type Draft, type Preset } from './catalog'
import { layoutArea, contains, overlapsAvatar, type Rect } from './geometry'
import { background, contrast, drawArrow, loadDusk } from './painting'

type Ctx = CanvasRenderingContext2D
const rtl = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}]/u
function font(d: Draft, size: number, bold: boolean) {
  return (bold ? 780 : 460) + ' ' + size + 'px "' + d.font + ' Variable", sans-serif'
}
export async function prepare(d: Draft) {
  const sample = d.headline + d.subline || 'Banner'
  const [picture] = await Promise.all([
    d.scene === 'Dusk' ? loadDusk() : undefined,
    ...[false, true].map(async (bold) => {
      try {
        const faces = await document.fonts.load(font(d, 40, bold), sample + 'a')
        if (!faces.length) throw new Error()
      } catch {
        throw Error('Font unavailable. Choose another font or reload to try again.')
      }
    }),
  ])
  return picture
}
function measure(ctx: Ctx, d: Draft, text: string, range: Draft['boldTop'], size: number, top: boolean) {
  const reverse = rtl.test(text)
  const start = range?.[0] ?? 0,
    end = range?.[1] ?? 0
  const chunks = [text.slice(0, start), text.slice(start, end), text.slice(end)]
  ctx.direction = reverse ? 'rtl' : 'ltr'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const spacing = reverse || d.font === 'JetBrains Mono' ? 0 : -size * (top ? 0.045 : 0.032)
  ctx.letterSpacing = spacing + 'px'
  let width = 0,
    left = 0,
    right = 0,
    up = 0,
    down = 0
  const parts = chunks
    .map((str, i) => ({ str, font: font(d, size, i === 1) }))
    .filter((part) => part.str)
  if (reverse) parts.reverse()
  const runs = parts.map((part) => {
    ctx.font = part.font
    const metrics = ctx.measureText(part.str)
    const offset = width
    left = Math.min(left, offset - metrics.actualBoundingBoxLeft)
    right = Math.max(right, offset + metrics.actualBoundingBoxRight)
    width += metrics.width
    up = Math.max(up, metrics.actualBoundingBoxAscent)
    down = Math.max(down, metrics.actualBoundingBoxDescent)
    return { ...part, offset }
  })
  return {
    w: right - left,
    h: up + down,
    draw(x: number, y: number) {
      ctx.direction = reverse ? 'rtl' : 'ltr'
      ctx.letterSpacing = spacing + 'px'
      for (const part of runs) {
        ctx.font = part.font
        ctx.fillText(part.str, x + part.offset - left, y + up)
      }
    },
  }
}
function possibleMissingGlyphs(ctx: Ctx, d: Draft) {
  ctx.font = font(d, 32, false)
  ctx.letterSpacing = '0px'
  const metric = (char: string) => {
    const m = ctx.measureText(char)
    return [
      m.width,
      m.actualBoundingBoxAscent,
      m.actualBoundingBoxDescent,
      m.actualBoundingBoxRight,
    ].join(',')
  }
  const missing = metric('\u{10FFFF}')
  return [...new Set(d.headline + d.subline)].some(
    (char) => char === '�' || (char.codePointAt(0)! > 127 && metric(char) === missing),
  )
}

export function render(canvas: HTMLCanvasElement, d: Draft, p: Preset, picture?: HTMLImageElement) {
  const { width: w, height: h } = p.exportPx
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!ctx) throw Error('Canvas is unavailable. Try a smaller custom size or another browser.')
  background(ctx, d, picture)
  const { safe, visible, frames } = layoutArea(p)
  const warnings: string[] = []
  const empty = !d.headline.trim() && !d.subline.trim()
  if (empty) warnings.push('Enter at least one line of text.')
  if (p.maxWords && (d.headline + ' ' + d.subline).trim().split(/\s+/).length > p.maxWords)
    warnings.push('This placement allows up to ' + p.maxWords + ' words.')
  if (possibleMissingGlyphs(ctx, d))
    warnings.push('A character may be missing. Check the lettering or switch fonts.')
  const lines = (size: number) => {
    const items = []
    if (d.headline.trim()) items.push(measure(ctx, d, d.headline, d.boldTop, size, true))
    if (d.subline.trim())
      items.push(measure(ctx, d, d.subline, d.boldBottom, d.headline.trim() ? size * 0.59 : size, false))
    const gap = items.length === 2 ? size * 0.16 : 0
    return {
      items,
      gap,
      width: Math.max(0, ...items.map((item) => item.w)),
      height: items.reduce((acc, item) => acc + item.h, 0) + gap,
    }
  }
  // Fit both lines as a unit. Reduce the decorative arrow before reducing type.
  const reference = Math.min(safe.h * 0.41, visible.w * 0.08)
  const minSize = Math.min(reference, Math.max(11, reference * 0.39))
  let size = reference * d.scale
  let content = lines(size)
  for (let i = 0; i < 5 && (content.width > safe.w || content.height > safe.h); i++) {
    size = Math.max(minSize, size * Math.min(safe.w / content.width, safe.h / content.height) * 0.99)
    content = lines(size)
    if (size === minSize) break
  }
  const y = safe.y + (safe.h - content.height) / 2
  let rowY = y
  const boxes = content.items.map((item) => {
    const x = safe.x + (safe.w - item.w) * { left: 0, center: 0.5, right: 1 }[d.align]
    const box = { x, y: rowY, w: item.w, h: item.h }
    rowY += item.h + content.gap
    return box
  })
  const start = Math.min(...boxes.map((b) => b.x))
  let arrow: Rect | undefined
  if (d.arrow && !empty) {
    const limit = Math.min(visible.w * 0.174, visible.h * 0.67, start - visible.x - visible.w * 0.065)
    for (let width = limit; width >= visible.w * 0.086; width *= 0.85) {
      const x = start - visible.w * 0.026 - width
      const box = {
        x,
        y: visible.y + visible.h * 0.5 - Math.min(visible.h * 0.27, width * 0.49),
        w: width,
        h: width * 0.51,
      }
      if (frames.every((f) => contains(f, box) && !overlapsAvatar(f, box))) {
        arrow = box
        break
      }
    }
  }
  const limitingField =
    !d.headline.trim() || (boxes[1]?.w ?? 0) > (boxes[0]?.w ?? 0) ? 'subline' : 'headline'
  const clipped = boxes.some((b) => !contains(safe, b))
  if (clipped) {
    const risky = frames.filter((f) => boxes.some((box) => !contains(f, box) || overlapsAvatar(f, box)))
    warnings.push(
      'Text extends outside the safe area' +
        (risky.length ? ' on ' + risky.map((f) => f.view).join(', ') : '') +
        '.',
    )
  }
  if (!empty) {
    const low = boxes.some((b) => {
      if (!d.scene) return contrast(d.fg, d.bg) < 3
      for (const u of [0.06, 0.5, 0.94])
        for (const v of [0.2, 0.8]) {
          const [r, g, blue] = ctx.getImageData(b.x + b.w * u, b.y + b.h * v, 1, 1).data
          const hex = '#' + [r, g, blue].map((n) => n.toString(16).padStart(2, '0')).join('')
          if (contrast(d.fg, hex) < 3) return true
        }
      return false
    })
    if (low) warnings.push('Low contrast. Try a different text color.')
    ctx.fillStyle = d.fg
    content.items.forEach((line, i) => line.draw(boxes[i].x, boxes[i].y))
    if (arrow) drawArrow(ctx, arrow.x, arrow.y, arrow.w, arrow.h, d.fg)
  }
  return { safe, boxes, arrow, warnings, clipped, empty, size, limitingField }
}
export type Result = ReturnType<typeof render>
