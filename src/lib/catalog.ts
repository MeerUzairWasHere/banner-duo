import { z } from 'zod'
import data from '../data/catalog.json'
import { defaultElement, elementNames, elementSizes, type ElementName } from './elements'

export const catalog = data
export const views = ['desktop', 'mobile', 'TV', 'observed-crop-test', 'full image'] as const
export type View = (typeof views)[number]
export const formats = ['png', 'jpeg'] as const
export type Format = (typeof formats)[number]
const { shortestEdgePx, longestEdgePx, maxPixels } = catalog.customSize.proposedLimits
const edge = z.number().int().min(shortestEdgePx).max(longestEdgePx)
export const dimensions = z
  .object({ width: edge, height: edge })
  .refine((v) => v.width * v.height <= maxPixels)
const pair = z.tuple([z.number(), z.number()])
const presetSchema = z.object({
  id: z.string(),
  placement: z.string(),
  phase: z.enum(['first', 'expansion', 'related']),
  exportPx: dimensions,
  sizeBasis: z.enum(Object.keys(data.legend) as Array<keyof typeof data.legend>),
  sourceKeys: z.array(z.string()).min(1),
  sourceLabel: z.string(),
  previewNote: z.string(),
  previewStatus: z.string(),
  views: z.array(z.enum(views)).min(1),
  preferredFormat: z.enum(formats),
  aliases: z.array(z.string()).optional(),
  access: z.string().optional(),
  limitRule: z.literal('under').optional(),
  fileLimitMB: z.number().optional(),
  targetKB: z.number().optional(),
  testFramePx: z.array(pair).optional(),
  maxWords: z.number().optional(),
  cropRiskPx: z.object({ top: z.number(), bottom: z.number() }).optional(),
  centerSafeArea: z.object({ atCanvasPx: pair, sizePx: pair }).optional(),
})
export type Preset = z.infer<typeof presetSchema>
export const presets = z.array(presetSchema).parse(data.presets)
export const sources: Record<string, { name: string; url: string }> = catalog.sources
export const byId = new Map(presets.map((p) => [p.id, p]))
export const phases = { first: 'Popular', expansion: 'More platforms', related: 'More formats' }
export const fonts = ['Inter', 'Manrope', 'Space Grotesk', 'Lora', 'JetBrains Mono'] as const
export const art = ['Dusk', 'Ocean', 'Sorbet', 'Midnight'] as const
export const themes = { ...catalog.palettes, white: ['#FFFFFF', '#181826'] }
export const swatches: Record<string, string[]> = {
  Dusk: ['#F5CCEF', '#1C1634'],
  Ocean: ['#C4F3F3', '#0C3340'],
  Sorbet: ['#FFE3BA', '#47211D'],
  Midnight: ['#22224F', '#F8F5FF'],
  ...themes,
}
// Curated accents for the starter cards. Keep the catalog's explicit off setting.
const accents: Record<string, ElementName> = {
  'idea-02': 'Dashed',
  'idea-03': 'Swoop',
  'idea-04': 'Heart',
  'idea-06': 'Sparkles',
  'idea-07': 'Double',
  'idea-08': 'Orbit',
  'idea-10': 'Spiral',
  'idea-11': 'Bolt',
  'idea-12': 'Wave',
  'idea-13': 'Star',
  'idea-14': 'Ribbon',
  'idea-15': 'Plane',
  'idea-16': 'Arc',
  'idea-18': 'Scribble',
  'idea-19': 'Burst',
  'idea-20': 'Dashed',
  'idea-21': 'Plane',
  'idea-22': 'Swoop',
  'idea-23': 'Wave',
  'idea-24': 'Sparkles',
}
export const gallery = catalog.gallery.map((idea) => ({
  ...idea,
  element: accents[idea.id] ?? defaultElement.element,
}))
export type Idea = (typeof gallery)[number]
export function matches(search: string, ...terms: (string | undefined)[]) {
  return search
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((q) => terms.join(' ').toLowerCase().includes(q))
}
export function presetMatch(p: Preset, query: string) {
  return matches(
    query,
    p.placement,
    p.id,
    ...(p.aliases ?? []),
    String(p.exportPx.width),
    String(p.exportPx.height),
    p.sourceLabel,
  )
}
const aliases: Record<string, string> = {
  'linkedin-profile': 'linkedin-banner-maker',
  'youtube-channel': 'youtube-banner-maker',
  'teams-storyline': 'teams-banner-maker',
  'x-header': 'x-banner-maker',
  'facebook-profile': 'facebook-cover-maker',
}
export function slug(p: Preset) {
  return aliases[p.id] ?? p.id + (/-(cover|banner|header)$/.test(p.id) ? '-maker' : '-banner-maker')
}
export function pixels(p: Preset) {
  return p.exportPx.width + ' × ' + p.exportPx.height + ' px'
}
export const fileType = (format: Format) => (format === 'png' ? 'PNG' : 'JPG')
export function byteLimit(p: Preset) {
  return p.fileLimitMB ? p.fileLimitMB * 1000000 - (p.limitRule === 'under' ? 1 : 0) : Infinity
}
export function fileRule(p: Preset) {
  if (p.fileLimitMB) return (p.limitRule === 'under' ? 'Under ' : 'Up to ') + p.fileLimitMB + ' MB'
  if (p.targetKB) return 'Aim for under ' + p.targetKB + ' KB'
  return 'Check the platform for upload limits.'
}
export function parseIdeas(value: string) {
  return value
    .trim()
    .split(/\r?\n[ \t]*\r?\n(?:\s*\r?\n)*/)
    .map((pair) => pair.split(/\r?\n/).map((s) => s.trim()))
}
export const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const line = z
  .string()
  .max(240)
  .regex(/^[^\r\n]*$/)
const range = z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).nullable()
export const draftSchema = z.object({
  headline: line,
  subline: line,
  boldTop: range,
  boldBottom: range,
  font: z.enum(fonts),
  align: z.enum(['left', 'center', 'right']),
  bg: color,
  fg: color,
  scene: z.enum(art).nullable(),
  showElement: z.boolean(),
  element: z.enum(elementNames),
  elementSize: z.enum(Object.keys(elementSizes) as (keyof typeof elementSizes)[]),
  elementFlip: z.boolean(),
  elementColor: color.nullable(),
  scale: z.number().min(0.55).max(1.4),
  presetId: z.string().refine((id) => byId.has(id) || id === 'custom'),
  custom: dimensions,
  format: z.enum(formats),
})
export type Draft = z.infer<typeof draftSchema>
export function initialDraft(): Draft {
  return {
    headline: 'self.attention()',
    subline: 'a little self-promotion.',
    boldTop: [0, 16],
    boldBottom: [9, 24],
    font: 'Inter',
    align: 'right',
    scene: 'Dusk',
    bg: swatches.Dusk[0],
    fg: swatches.Dusk[1],
    ...defaultElement,
    scale: 1,
    presetId: presets[0].id,
    custom: { width: 1600, height: 600 },
    format: 'png',
  }
}
export function getPreset(d: Draft): Preset {
  return (
    byId.get(d.presetId) ?? {
      ...presets[0],
      id: 'custom',
      placement: 'Custom size',
      exportPx: d.custom,
      sourceLabel: 'Custom',
      sourceKeys: [],
      previewNote: 'Full image only. No device crop is applied.',
      views: ['full image'],
      fileLimitMB: undefined,
      limitRule: undefined,
    }
  )
}
export function design(idea: Idea): Partial<Draft> {
  const [bg, fg] = swatches[idea.style]
  const end = idea.subline.length
  return {
    headline: idea.headline,
    subline: idea.subline,
    boldTop: [0, idea.headline.length],
    boldBottom: [end - idea.boldSuffix.length, end],
    scene: null,
    fg,
    bg,
    ...defaultElement,
    element: idea.element,
    showElement: idea.arrow !== 'off',
    align: 'right',
    font: 'Inter',
    scale: 1,
  }
}
