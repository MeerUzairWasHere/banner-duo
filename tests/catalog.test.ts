import { describe, expect, it } from 'vitest'
import {
  byId,
  byteLimit,
  catalog,
  design,
  dimensions,
  draftSchema,
  gallery,
  initialDraft,
  parseIdeas,
  presets,
  slug,
  sources,
} from '../src/lib/catalog'
import { contains, frameFor, layoutArea, overlapsAvatar } from '../src/lib/geometry'
import { createStudio, savedData } from '../src/lib/studio'
import { contrast } from '../src/lib/painting'

describe('catalog', () => {
  it('has 40 distinct linked placements, 7 core formats and 60 valid starting points', () => {
    expect(byId.size).toBe(40)
    expect(presets.filter((p) => p.phase === 'first')).toHaveLength(7)
    expect(new Set(presets.map(slug)).size).toBe(40)
    for (const p of presets)
      for (const key of p.sourceKeys) expect(sources[key].url).toMatch(/^https:\/\//)
    expect(gallery).toHaveLength(60)
    expect(new Set(gallery.map((item) => item.id)).size).toBe(gallery.length)
    expect(new Set(gallery.map((item) => item.headline)).size).toBe(gallery.length)
    expect(new Set(gallery.map((item) => item.category)).size).toBe(10)
    for (const item of gallery) {
      const draft = draftSchema.parse({ ...initialDraft(), ...design(item) })
      expect(draft.font).toBe(item.font)
      expect(draft.scene).toBe(item.scene)
      expect(draft.subline.slice(draft.boldBottom![0])).toBe(item.boldSuffix)
      expect(contrast(draft.bg, draft.fg)).toBeGreaterThan(4.5)
    }
  })
  it('checks strict and inclusive byte limits', () => {
    expect(byteLimit(byId.get('linkedin-profile')!)).toBe(7999999)
    expect(byteLimit(byId.get('linkedin-page')!)).toBe(3000000)
  })
  it('validates custom edges and area including combinations', () => {
    for (const [width, height, valid] of [
      [64, 64, true],
      [8192, 64, true],
      [4000, 4000, true],
      [4000, 4001, false],
      [8193, 64, false],
      [65.2, 100, false],
      [-1, 90, false],
      [63, 1024, false],
    ])
      expect(dimensions.safeParse({ width, height }).success).toBe(valid)
  })
  it('keeps blank lines as separators, code and punctuation literal and bad pairs editable', () => {
    expect(parseIdeas('  <em>\r\npay attention.\r\n \r\n\r\ntext\nwith\nextra ')).toEqual([
      ['<em>', 'pay attention.'],
      ['text', 'with', 'extra'],
    ])
  })
})
describe('safe bounds', () => {
  it.each(presets)('keeps the safe region inside each $id view', (p) => {
    const { safe, frames } = layoutArea(p)
    expect(safe.w).toBeGreaterThan(0)
    for (const frame of frames) {
      expect(contains(frame, safe)).toBe(true)
      expect(overlapsAvatar(frame, safe)).toBe(false)
    }
  })
  it('rounds the scaled TV strip inwards', () => {
    const frame = frameFor(byId.get('youtube-channel')!, 'mobile')
    expect([frame.w, frame.h]).toEqual([1543, 422])
  })
  it('rejects a right-edge design in the anonymized legacy Teams sample', () => {
    const sample = catalog.regressionFixtures[0]
    const p = {
      ...byId.get(sample.presetId)!,
      exportPx: { width: sample.inputPx[0], height: sample.inputPx[1] },
    }
    const crop = frameFor(p, 'observed-crop-test')
    expect(crop.w).toBeCloseTo((1600 * 651) / 978)
    expect(crop.h).toBeCloseTo((600 * 245) / 367)
    expect(contains(crop, { x: 900, y: 200, w: 600, h: 180 })).toBe(false)
    expect(contains(crop, layoutArea(p).safe)).toBe(true)
  })
})
it('groups typing and makes switching placement, remixing and deletions predictable', () => {
  const store = createStudio()
  const { edit, undo, redo, clear, favorite } = store.getState()
  edit({ headline: 'h' }, 'headline')
  edit({ headline: 'hi' }, 'headline')
  edit({ presetId: 'teams-storyline' })
  edit(design(gallery[0]))
  undo()
  expect(store.getState().draft).toMatchObject({ headline: 'hi', presetId: 'teams-storyline' })
  undo()
  undo()
  expect(store.getState().draft).toEqual(initialDraft())
  redo()
  expect(store.getState().draft.headline).toBe('hi')
  favorite('idea-01')
  clear()
  expect(store.getState()).toMatchObject({
    draft: initialDraft(),
    past: [],
    future: [],
    favorites: ['idea-01'],
  })
})

it.each([true, false])(
  'upgrades the original arrow setting (%s) without losing a saved draft',
  (arrow) => {
    const draft: Record<string, unknown> = { ...initialDraft(), headline: 'Previous draft', arrow }
    for (const key of ['element', 'showElement', 'elementFlip', 'elementSize', 'elementColor'])
      delete draft[key]
    const saved = savedData.parse({ draft, favorites: ['idea-01'] })
    expect(saved).toEqual({
      draft: { ...initialDraft(), headline: 'Previous draft', showElement: arrow },
      favorites: ['idea-01'],
    })
  },
)
