// Follow: some dots light up, then all of them move. Lengths are units of the 460 wide board.

import { type Random, shuffle } from "./luck.ts"

export interface Dot {
  x: number
  y: number
  /** The direction it moves in, one unit long. */
  vx: number
  vy: number
}

export const DOTS = 10
export const DOT = 16
/** The radius of the disc they stay in. */
export const DISC = 208
export const FEWEST = 2
export const MOST = 7
export const CHANCES = 2
const SPEED = 105

export function scatterDots(random: Random): Dot[] {
  const dots: Dot[] = []
  while (dots.length < DOTS) {
    const away = Math.sqrt(random()) * 175
    const angle = random() * 2 * Math.PI
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away]
    if (dots.some((dot) => Math.hypot(dot.x - x, dot.y - y) < 44)) continue
    const way = random() * 2 * Math.PI
    dots.push({ x, y, vx: Math.cos(way), vy: Math.sin(way) })
  }
  return dots
}

export const chooseDots = (count: number, random: Random): number[] =>
  shuffle(Array.from({ length: DOTS }, (_, index) => index), random).slice(0, count)

/** Moves all dots on. They bounce off the edge and off each other. */
export function moveDots(dots: Dot[], seconds: number): void {
  for (const dot of dots) {
    dot.x += dot.vx * SPEED * seconds
    dot.y += dot.vy * SPEED * seconds
  }
  for (const [index, one] of dots.entries()) {
    for (const other of dots.slice(index + 1)) {
      const [dx, dy] = [other.x - one.x, other.y - one.y]
      const far = Math.hypot(dx, dy) || 1
      const overlap = 2 * DOT + 2 - far
      if (overlap <= 0) continue
      const [nx, ny] = [dx / far, dy / far]
      const closing = (one.vx - other.vx) * nx + (one.vy - other.vy) * ny
      if (closing > 0) {
        one.vx -= closing * nx
        one.vy -= closing * ny
        other.vx += closing * nx
        other.vy += closing * ny
      }
      one.x -= (nx * overlap) / 2
      one.y -= (ny * overlap) / 2
      other.x += (nx * overlap) / 2
      other.y += (ny * overlap) / 2
    }
  }
  for (const dot of dots) {
    const far = Math.hypot(dot.x, dot.y)
    if (far > DISC - DOT) {
      const [nx, ny] = [dot.x / far, dot.y / far]
      const out = dot.vx * nx + dot.vy * ny
      if (out > 0) {
        dot.vx -= 2 * out * nx
        dot.vy -= 2 * out * ny
      }
      dot.x = nx * (DISC - DOT)
      dot.y = ny * (DISC - DOT)
    }
    // Bumps share the speed out unevenly, but every dot keeps the same one.
    const speed = Math.hypot(dot.vx, dot.vy)
    if (speed < 0.01) [dot.vx, dot.vy] = [1, 0]
    else [dot.vx, dot.vy] = [dot.vx / speed, dot.vy / speed]
  }
}
