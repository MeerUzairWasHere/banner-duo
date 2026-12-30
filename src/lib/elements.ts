// The picker, gallery and Canvas share the same paths and coordinate system.
// Every drawing includes its stroke inside the view box so fit checks are conservative.
export const elementHeight = 82
type Shape = {
  width: number
  path: string
  dash?: number[]
  solid?: string
}
const arrows = {
  Loop: {
    width: 160,
    path: 'M155 31C136 8 93 1 77 22C53 56 103 56 93 30C84 8 31 35 6 75M11 51Q9 64 6 75L32 70',
  },
  Arc: {
    width: 160,
    path: 'M154 51C116 1 41 -12 7 73M6 44L7 73L35 62',
  },
  Wave: {
    width: 160,
    path: 'M154 22C109 -29 112 80 72 45S26 36 6 74M5 48L6 74L32 66',
  },
  Spiral: {
    width: 160,
    path: 'M154 55C155 3 83 -12 75 32C69 68 118 75 123 42C127 15 95 13 93 33Q92 45 104 40M77 50Q42 23 7 73M10 47L7 73L32 68',
  },
  Dashed: {
    width: 160,
    path: 'M154 12C117 75 47 -10 7 73',
    dash: [12, 11],
    solid: 'M7 73L11 47M7 73L34 67',
  },
  Double: {
    width: 174,
    path: 'M168 28C138 1 88 10 98 36C107 60 139 33 112 23C79 10 38 34 53 51C67 66 87 36 61 34C39 33 17 52 6 75M8 53L6 75L30 70',
  },
  Ribbon: {
    width: 155,
    path: 'M149 16C93 2 52 10 26 44L12 30L5 77L57 66L43 55C64 26 106 18 149 16Z',
  },
  Swoop: {
    width: 160,
    path: 'M154 6C142 61 71 94 6 39M32 33L6 39L12 65',
  },
}
const doodles = {
  Sparkles: {
    width: 110,
    path: 'M44 6C46 29 51 38 76 41C52 44 47 51 44 76C40 52 36 45 11 41C36 38 41 30 44 6ZM88 6Q88 18 101 20Q89 21 88 34Q86 21 74 20Q87 18 88 6ZM83 56V74M74 65H92',
  },
  Heart: {
    width: 98,
    path: 'M52 76C32 60 -5 39 9 16C19 0 38 8 47 28C55 3 80 -2 89 14C101 36 70 57 49 72M73 16Q80 16 80 25',
  },
  Bolt: {
    width: 74,
    path: 'M43 6L7 49L33 45L20 77L67 29L41 32L59 5L43 6Z',
  },
  Star: {
    width: 94,
    path: 'M48 6L57 31L88 27L64 45L74 74L47 57L19 76L28 46L6 29L36 31L48 6ZM72 13L77 7M80 18L87 16',
  },
  Burst: {
    width: 100,
    path: 'M48 5L49 25M29 11L38 26M13 22L29 32M5 42L26 41M12 61L31 51M30 72L39 57M51 77L50 58M71 71L62 55M87 58L70 49M95 39L73 40M84 19L69 30M68 10L60 25',
  },
  Plane: {
    width: 151,
    path: 'M7 28L91 6L55 70L39 45L7 28ZM39 45L91 6M43 52L79 76L91 6M55 70L62 65',
    solid: 'M91 51Q95 57 100 59M110 64Q117 66 121 63M130 56Q134 50 137 49M145 44L146 44',
  },
  Orbit: {
    width: 124,
    path: 'M30 50A32 32 0 1 1 91 54M85 63A32 32 0 0 1 35 62M31 41C-6 62 -8 78 51 60C111 41 139 6 94 18M43 30Q48 21 57 20M13 10V24M6 17H20M106 58V74M98 66H114',
  },
  Scribble: {
    width: 144,
    path: 'M6 38C67 4 158 -9 83 21C10 50 -26 81 67 47C128 25 171 21 104 51C54 73 66 82 103 68Q129 57 138 64',
  },
}
export const elementGroups = { Arrows: arrows, Doodles: doodles }
export type ElementName = keyof typeof arrows | keyof typeof doodles
export const elements: Record<ElementName, Shape> = { ...arrows, ...doodles }
export const elementNames = Object.keys(elements) as ElementName[]
export const elementSizes = { Small: 0.72, Medium: 1, Large: 1.3 }
export const defaultElement = {
  element: 'Loop',
  elementSize: 'Medium',
  elementFlip: false,
  elementColor: null,
  showElement: true,
} as const
