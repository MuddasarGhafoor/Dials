// Merge: balls fall into a bowl, and two of the same size become the next bigger one.

import { clamp } from "./angles.ts"
import { below, between, type Random } from "./luck.ts"

export interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
}

export interface Merge {
  balls: Ball[]
  /** The size of the ball that falls next. */
  next: number
  /** Seconds until another one may fall. */
  wait: number
  points: number
  /** Seconds that a resting ball has been above the line. */
  high: number
}

export const RADII = [11, 15, 20, 26, 33, 41, 50, 62]
/** Straight walls down to `y`, and half a circle below. */
export const BOWL = { x: 160, y: 182, radius: 124, top: 58 }
export const LINE = 72
export const DROP_Y = 34
const WAIT = 0.36
const PATIENCE = 1
const GRAVITY = 1000
const PARTS = 4
const PASSES = 5

const small = (random: Random): number => below(3, random)

export function startMerge(random: Random): Merge {
  const balls = Array.from({ length: 9 }, (_, index) => ({
    x: BOWL.x + ((index % 3) - 1) * 65 + between(-6, 6, random),
    y: 130 + Math.floor(index / 3) * 58,
    vx: 0,
    vy: 0,
    size: below(4, random),
    age: 0,
  }))
  return { balls, next: small(random), wait: 0, points: 0, high: 0 }
}

/** The nearest place to `x` where a ball fits between the walls. */
export const dropX = (x: number, size: number): number =>
  clamp(x, BOWL.x - BOWL.radius + RADII[size]!, BOWL.x + BOWL.radius - RADII[size]!)

export function dropBall(game: Merge, x: number, random: Random): boolean {
  if (game.wait > 0) return false
  // A little to the side, or balls could stand on top of each other.
  const aside = between(-0.5, 0.5, random)
  game.balls.push({ x: dropX(x + aside, game.next), y: DROP_Y, vx: 0, vy: 60, size: game.next, age: 0 })
  game.next = small(random)
  game.wait = WAIT
  return true
}

/** Pushes two balls apart, the lighter one further. */
function push(one: Ball, other: Ball, dx: number, dy: number, far: number, overlap: number): void {
  const [a, b] = [RADII[one.size]! ** 2, RADII[other.size]! ** 2]
  const [x, y] = [(dx / far) * overlap, (dy / far) * overlap]
  one.x -= x * (b / (a + b))
  one.y -= y * (b / (a + b))
  other.x += x * (a / (a + b))
  other.y += y * (a / (a + b))
}

function keepInside(ball: Ball): void {
  const reach = BOWL.radius - RADII[ball.size]!
  if (ball.y < BOWL.y) {
    ball.x = clamp(ball.x, BOWL.x - reach, BOWL.x + reach)
    return
  }
  const [dx, dy] = [ball.x - BOWL.x, ball.y - BOWL.y]
  const far = Math.hypot(dx, dy)
  if (far <= reach) return
  ball.x = BOWL.x + (dx / far) * reach
  ball.y = BOWL.y + (dy / far) * reach
}

export interface Merged {
  x: number
  y: number
  size: number
  points: number
}

/** Moves everything on and returns the balls that came together. */
export function stepMerge(game: Merge, seconds: number): Merged[] {
  const merged: Merged[] = []
  // The first picture of a round can come with no time passed, and speeds are worked out by dividing by it.
  if (seconds <= 0) return merged
  const time = seconds / PARTS
  game.wait -= seconds
  for (let part = 0; part < PARTS; part++) {
    const before = game.balls.map(({ x, y }) => ({ x, y }))
    for (const ball of game.balls) {
      ball.vy += GRAVITY * time
      ball.x += ball.vx * time
      ball.y += ball.vy * time
      ball.age += time
    }
    const gone = new Set<Ball>()
    const born: Ball[] = []
    for (let pass = 0; pass < PASSES; pass++) {
      for (const [index, one] of game.balls.entries()) {
        for (let second = index + 1; second < game.balls.length; second++) {
          const other = game.balls[second]!
          if (gone.has(one) || gone.has(other)) continue
          const [dx, dy] = [other.x - one.x, other.y - one.y]
          const reach = RADII[one.size]! + RADII[other.size]!
          const far = Math.hypot(dx, dy) || 0.01
          if (far >= reach) continue
          if (one.size !== other.size) {
            push(one, other, dx, dy, far, reach - far)
            continue
          }
          gone.add(one).add(other)
          const size = one.size + 1
          const [x, y] = [(one.x + other.x) / 2, (one.y + other.y) / 2]
          const points = size * 5
          game.points += points
          merged.push({ x, y, size, points })
          // Two of the biggest leave the bowl for good.
          if (size < RADII.length) born.push({ x, y, vx: 0, vy: -40, size, age: 0 })
        }
      }
      game.balls.forEach(keepInside)
    }
    // The way a ball really went is its speed, so pushes and walls slow it down.
    for (const [index, ball] of game.balls.entries()) {
      ball.vx = clamp(((ball.x - before[index]!.x) / time) * 0.992, -420, 420)
      ball.vy = clamp(((ball.y - before[index]!.y) / time) * 0.998, -320, 900)
    }
    if (gone.size) game.balls = [...game.balls.filter((ball) => !gone.has(ball)), ...born]
  }
  const over = game.balls.some((ball) => ball.age > 1.4 && Math.abs(ball.vy) < 90 && ball.y - RADII[ball.size]! < LINE)
  game.high = over ? game.high + seconds : 0
  return merged
}

export const isFull = (game: Merge): boolean => game.high > PATIENCE
