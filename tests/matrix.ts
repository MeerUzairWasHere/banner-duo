import { encode } from '../src/lib/download'
import { byteLimit, initialDraft, design, gallery, presets } from '../src/lib/catalog'
import { layoutArea, contains, overlapsAvatar } from '../src/lib/geometry'
import { prepare, render } from '../src/lib/render'

export async function matrix() {
  const canvas = document.createElement('canvas')
  const errors: string[] = []
  let core = 0,
    total = 0
  const illustration = await prepare(initialDraft())
  for (const p of presets) {
    const { frames } = layoutArea(p)
    const example = render(canvas, initialDraft(), p, illustration)
    if (example.warnings.length) errors.push([p.id, 'example', ...example.warnings].join(' '))
    const { file } = await encode(canvas, p, p.preferredFormat)
    if (!file.size || file.size > byteLimit(p)) errors.push(p.id + ' example file size')
    for (const g of gallery) {
      const draft = { ...initialDraft(), ...design(g), presetId: p.id }
      const { boxes, warnings, arrow } = render(canvas, draft, p)
      const objects = arrow ? [...boxes, arrow] : boxes
      if (boxes.length !== 2 || boxes.some((b) => b.w <= 0 || b.h <= 0) || warnings.length)
        errors.push([p.id, g.id, ...warnings].join(' '))
      for (const f of frames)
        if (objects.some((b) => !contains(f, b) || overlapsAvatar(f, b)))
          errors.push([p.id, f.view, g.id].join(' '))
      if (p.phase === 'first') core++
      total++
    }
  }
  return { errors, total, core }
}
