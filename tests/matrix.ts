import { elementNames } from '../src/lib/elements'
import { encode } from '../src/lib/download'
import { byteLimit, initialDraft, design, gallery, presets } from '../src/lib/catalog'
import { layoutArea, contains, overlapsAvatar } from '../src/lib/geometry'
import { prepare, render } from '../src/lib/render'

export async function matrix() {
  const canvas = document.createElement('canvas')
  const errors: string[] = []
  let elementChecks = 0
  let core = 0,
    total = 0
  const illustration = await prepare(initialDraft())
  const designs = await Promise.all(
    gallery.map(async (idea) => {
      const draft = { ...initialDraft(), ...design(idea) }
      return { id: idea.id, draft, picture: await prepare(draft) }
    }),
  )
  for (const p of presets) {
    const { frames } = layoutArea(p)
    const example = render(canvas, initialDraft(), p, illustration)
    if (example.warnings.length) errors.push([p.id, 'example', ...example.warnings].join(' '))
    const { file } = await encode(canvas, p, p.preferredFormat)
    if (!file.size || file.size > byteLimit(p)) errors.push(p.id + ' example file size')
    for (const name of elementNames) {
      const draft = {
        ...initialDraft(),
        scene: null,
        element: name,
        elementColor: '#009966',
        presetId: p.id,
      }
      const { element, boxes } = render(canvas, draft, p)
      if (
        !element ||
        !frames.every((f) => contains(f, element) && !overlapsAvatar(f, element)) ||
        boxes.some((b) => b.x < element.x + element.w && b.x + b.w > element.x)
      ) {
        errors.push(p.id + ' ' + name + ' did not fit')
        continue
      }
      const ink = canvas.getContext('2d')!.getImageData(element.x, element.y, element.w, element.h).data
      if (!ink.some((value, i) => i % 4 === 0 && value < 100 && ink[i + 1] > 125))
        errors.push(p.id + ' ' + name + ' missing stroke')
      elementChecks++
    }
    for (const g of designs) {
      const { boxes, warnings, element } = render(canvas, { ...g.draft, presetId: p.id }, p, g.picture)
      const objects = element ? [...boxes, element] : boxes
      if (boxes.length !== 2 || boxes.some((b) => b.w <= 0 || b.h <= 0) || warnings.length)
        errors.push([p.id, g.id, ...warnings].join(' '))
      for (const f of frames)
        if (objects.some((b) => !contains(f, b) || overlapsAvatar(f, b)))
          errors.push([p.id, f.view, g.id].join(' '))
      if (p.phase === 'first') core++
      total++
    }
  }
  return { errors, total, core, elementChecks }
}
