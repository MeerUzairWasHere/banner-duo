import { elementHeight, elements, type ElementName } from '@/lib/elements'

export function ElementIcon({ name, flip = false }: { name: ElementName; flip?: boolean }) {
  const shape = elements[name]
  return (
    <svg
      aria-hidden
      viewBox={'0 0 ' + shape.width + ' ' + elementHeight}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={flip ? 'translate(' + shape.width + ' 0) scale(-1 1)' : undefined}>
        <path d={shape.path} strokeDasharray={shape.dash?.join(' ')} />
        {shape.solid && <path d={shape.solid} />}
      </g>
    </svg>
  )
}
