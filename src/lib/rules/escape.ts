// Escape: a ball bounces inside rings that each have one opening. The innermost ring follows the mouse.

import { clamp, TAU, turn } from "./angles.ts"
import { between, type Random } from "./luck.ts"

export interface Hoop {
  radius: number
  /** Where its opening is. */
  angle: number
  way: 1 | -1
  /** Counts from the first ring of the round, for its color. */
  number: number
  /** Lights up when hit, from 1 down to 0. */
  flash: number
}

export interface Escape {
  x: number
  y: number
  vx: number
  vy: number
  hoops: Hoop[]
  out: number
  bounces: number
  /** Where the player wants the opening. */
  aim: number
  /** The ball is on its way through an opening. */
  passing: boolean
}

export const ESCAPE_LIMIT = 45
export const BALL = 7
const MIDDLE = 160
const HOOPS = 5
const GRAVITY = 240
const TURN = 8
const [SLOWEST, FASTEST] = [210, 380]
const PARTS = 5

/** Half of the opening, a little smaller for every ring that is out. */
export const opening = (game: Escape): number => Math.max(0.3, 0.46 - game.out * 0.008)

function fill(game: Escape, random: Random): void {
  const angle = random() * TAU
  Object.assign(game, { x: MIDDLE, y: MIDDLE - 10, vx: Math.cos(angle) * SLOWEST, vy: Math.sin(angle) * SLOWEST, passing: false })
  game.hoops = Array.from({ length: HOOPS }, (_, index) => ({
    radius: 42 + index * 25,
    angle: random() * TAU,
    way: index % 2 ? 1 : -1,
    number: game.out + index,
    flash: 0,
  }))
}

export function startEscape(random: Random): Escape {
  const game: Escape = { x: 0, y: 0, vx: 0, vy: 0, hoops: [], out: 0, bounces: 0, aim: 0, passing: false }
  fill(game, random)
  game.aim = game.hoops[0]!.angle
  return game
}

/** Moves everything on. Returns the ring the ball bounced off, or the one it got out of. */
export function stepEscape(game: Escape, seconds: number, random: Random): { bounced?: Hoop; left?: Hoop } {
  const happened: { bounced?: Hoop; left?: Hoop } = {}
  for (const [index, hoop] of game.hoops.entries()) {
    hoop.flash = Math.max(0, hoop.flash - seconds * 4)
    hoop.angle += index ? hoop.way * seconds * 0.8 : clamp(turn(hoop.angle, game.aim), -TURN * seconds, TURN * seconds)
  }
  const time = seconds / PARTS
  for (let part = 0; part < PARTS; part++) {
    const hoop = game.hoops[0]!
    game.vy += GRAVITY * time
    game.x += game.vx * time
    game.y += game.vy * time
    const [dx, dy] = [game.x - MIDDLE, game.y - MIDDLE]
    const far = Math.hypot(dx, dy)
    if (far > hoop.radius + BALL) {
      game.hoops.shift()
      game.out++
      game.passing = false
      happened.left = hoop
      if (!game.hoops.length) fill(game, random)
      return happened
    }
    if (far + BALL <= hoop.radius) {
      game.passing = false
      continue
    }
    if (Math.abs(turn(hoop.angle, Math.atan2(dy, dx))) < opening(game)) game.passing = true
    if (game.passing) continue
    const [nx, ny] = [dx / far, dy / far]
    const outwards = game.vx * nx + game.vy * ny
    if (outwards > 0) {
      const [vx, vy] = [game.vx - 2 * outwards * nx, game.vy - 2 * outwards * ny]
      const speed = clamp(Math.hypot(vx, vy) * 1.03, SLOWEST, FASTEST)
      const angle = Math.atan2(vy, vx) + between(-0.35, 0.35, random)
      ;[game.vx, game.vy] = [Math.cos(angle) * speed, Math.sin(angle) * speed]
      hoop.flash = 1
      game.bounces++
      happened.bounced = hoop
    }
    game.x = MIDDLE + nx * (hoop.radius - BALL)
    game.y = MIDDLE + ny * (hoop.radius - BALL)
  }
  return happened
}
