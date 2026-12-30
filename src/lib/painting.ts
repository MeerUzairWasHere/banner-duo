import { type Draft } from './catalog'
import { elementHeight, elements } from './elements'
import type { Rect } from './geometry'

type Ctx = CanvasRenderingContext2D
let image: Promise<HTMLImageElement> | undefined
export function loadDusk() {
  if (!image) {
    const pic = new Image()
    pic.src = '/dusk.webp'
    image = pic
      .decode()
      .then(() => pic)
      .catch(() => {
        image = undefined
        throw Error('The illustration could not load. Retry or choose a solid background.')
      })
  }
  return image
}
export function background(ctx: Ctx, d: Draft, picture?: HTMLImageElement) {
  const { width: w, height: h } = ctx.canvas
  ctx.fillStyle = d.bg
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  if (d.scene === 'Dusk' && picture) {
    // Anchor the sun near the left fifth and keep it round, even on TV covers.
    const height = Math.min(Math.max(h, w / 3), w * 0.63)
    const width = height * 3
    const offset = (w - width) * 0.2
    if (h > height) {
      // Extend the open sky above the scene on tall custom canvases.
      ctx.drawImage(picture, 0, 0, picture.width, 1, offset, 0, width, h - height + 1)
    }
    ctx.drawImage(picture, offset, h > height ? h - height : (h - height) * 0.53, width, height)
  } else if (d.scene) {
    ctx.scale(w, h)
    const wash = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, color + '00')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 1, 1)
    }
    if (d.scene === 'Sorbet') {
      wash(0.1, 0.95, 0.72, '#F5775A')
      wash(0.38, 0.12, 0.55, '#FFF3C7')
      wash(0.96, 0.77, 0.51, '#FCA6BC')
      wash(0.32, 0.96, 0.37, '#FFBC6E')
    } else if (d.scene === 'Midnight') {
      ctx.fillStyle = '#0D112A'
      ctx.fillRect(0, 0, 1, 1)
      wash(0, 1, 0.76, '#5550EE')
      wash(1, -0.5, 0.91, '#712F9F')
      for (let i = 0; i < 32; i++) {
        ctx.beginPath()
        ctx.moveTo(-0.01, 0.14 + i * 0.03)
        ctx.bezierCurveTo(0.17, 0.01 + i * 0.024, 0.19, 1.2 - i * 0.009, 0.8, 1.16 - i * 0.01)
        ctx.strokeStyle = 'rgba(171,176,255,.47)'
        ctx.lineWidth = 0.0015
        ctx.stroke()
      }
    } else {
      wash(0.15, 0, 0.75, '#72C6ED')
      wash(0.9, 0.5, 0.7, '#E7FFE7')
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        ctx.moveTo(0, 0.12 + i * 0.18)
        ctx.bezierCurveTo(0.22, 0.2 + i * 0.1, 0.18, 0.92 + i * 0.05, 0.55, 0.85 + i * 0.054)
        ctx.quadraticCurveTo(0.86, 0.78 + i * 0.08, 1, 0.6 + i * 0.1)
        ctx.lineTo(1, 1)
        ctx.lineTo(0, 1)
        ctx.fillStyle = ['#6DD3D799', '#2EB8BC88', '#0592AC99', '#075D91BB'][i]
        ctx.fill()
      }
    }
  }
  ctx.restore()
}

export function drawElement(ctx: Ctx, d: Draft, box: Rect) {
  const shape = elements[d.element]
  ctx.save()
  ctx.translate(box.x + (d.elementFlip ? box.w : 0), box.y)
  ctx.scale(((d.elementFlip ? -1 : 1) * box.w) / shape.width, box.h / elementHeight)
  ctx.strokeStyle = d.elementColor ?? d.fg
  ctx.lineWidth = 4.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash(shape.dash ?? [])
  ctx.stroke(new Path2D(shape.path))
  if (shape.solid) {
    ctx.setLineDash([])
    ctx.stroke(new Path2D(shape.solid))
  }
  ctx.restore()
}
export function contrast(fg: string, bg: string) {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const a = light(fg),
    b = light(bg)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
