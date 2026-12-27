// The rules and geometry of the rotating rings. Nothing here touches the page.
// Lengths are fractions of the disc's radius, so the same round can be drawn at any size.

export const LEVELS = [25, 50, 75, 100] as const
export type Level = (typeof LEVELS)[number]

export const TIME_LIMIT = 90_000

export const range = (level: number): string => `1 to ${level}`

/** One finished round, as it is saved. */
export interface Round {
  /** Which game it was, such as "rings". */
  game: string
  /** When it ended, in milliseconds since 1970. */
  at: number
  /** The largest number on the rings. */
  level: number
  found: number
  ms: number
  mistakes: number
  cleared: boolean
  /** The daily goal at that time, so changing it later leaves past days as they were. */
  goal: number
}

export interface Ring {
  inner: number
  outer: number
  mid: number
  /** Radians per second. Negative turns to the left, as seen at the top. */
  spin: number
}

export interface Cell {
  value: number
  ring: number
  angle: number
  /** How far off the middle of its ring the number sits, from -1 to 1. */
  drift: number
}

const RING_COUNT: Record<Level, number> = { 25: 3, 50: 4, 75: 5, 100: 5 }
/** Where the outermost ring ends. The time left runs outside it. */
export const RIM = 0.93
/** The hub's radius while playing, which decides how many numbers fit on each ring. */
export const PLAY_HUB = 0.26
/** Every ring moves this far per second, so the inner ones turn faster. */
const SPEED = 0.12

export const ringCount = (level: Level): number => RING_COUNT[level]

/** Ring 0 is the outermost. It turns left, the next one right, and so on inwards. */
export function makeRings(count: number, hub: number): Ring[] {
  const width = (RIM - hub) / count
  return Array.from({ length: count }, (_, index) => {
    const outer = RIM - index * width
    const mid = outer - width / 2
    return { inner: outer - width, outer, mid, spin: ((index % 2 === 0 ? -1 : 1) * SPEED) / mid }
  })
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j]!, items[i]!]
  }
  return items
}

/** Shares the numbers out by ring length, so the spacing is similar everywhere. */
function share(total: number, rings: Ring[]): number[] {
  const length = rings.reduce((sum, ring) => sum + ring.mid, 0)
  const exact = rings.map((ring) => (total * ring.mid) / length)
  const counts = exact.map(Math.floor)
  const byRemainder = exact.map((value, i) => ({ i, rest: value % 1 })).sort((a, b) => b.rest - a.rest)
  const left = total - counts.reduce((sum, count) => sum + count, 0)
  for (const { i } of byRemainder.slice(0, left)) counts[i]!++
  return counts
}

/** Scatters 1 to `level` over the rings in a random order with uneven gaps. */
export function scatter(level: Level, random: () => number = Math.random): Cell[] {
  const values = shuffle(Array.from({ length: level }, (_, i) => i + 1), random)
  return share(level, makeRings(ringCount(level), PLAY_HUB)).flatMap((count, ring) => {
    const step = (2 * Math.PI) / count
    const start = random() * 2 * Math.PI
    return Array.from({ length: count }, (_, i) => ({
      value: values.pop()!,
      ring,
      // Moving at most this far keeps two neighbours from overlapping.
      angle: start + (i + (random() - 0.5) * 0.35) * step,
      drift: random() * 2 - 1,
    }))
  })
}

/** Where a number is after the rings have turned for `seconds`. The disc's middle is 0, 0. */
export function position(cell: Cell, rings: Ring[], seconds: number): { x: number; y: number } {
  const ring = rings[cell.ring]!
  const angle = cell.angle + ring.spin * seconds
  const radius = ring.mid + cell.drift * (ring.outer - ring.inner) * 0.14
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }
}

/** The number nearest to a click among those still to be found, if one is within reach. */
export function pick(
  cells: Cell[],
  rings: Ring[],
  seconds: number,
  next: number,
  point: { x: number; y: number },
  reach: number,
): Cell | undefined {
  let best: Cell | undefined
  let nearest = reach
  for (const cell of cells) {
    if (cell.value < next) continue
    const { x, y } = position(cell, rings, seconds)
    const distance = Math.hypot(x - point.x, y - point.y)
    if (distance <= nearest) {
      nearest = distance
      best = cell
    }
  }
  return best
}

/** The side of the square game window, large enough for the numbers on it. */
const WINDOW: Record<Level, number> = { 25: 500, 50: 580, 75: 680, 100: 680 }
export const windowSide = (level: Level): number => WINDOW[level]

export const nextLevel = (level: number): Level | undefined => LEVELS.find((other) => other > level)
