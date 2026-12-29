// Leap: a spark circles a dial and flies off to the next one. It must not stay too long.

import { clamp } from "./angles.ts"
import { between, type Random } from "./luck.ts"

export interface Wheel {
  x: number
  /** The way up is negative. */
  y: number
  radius: number
  /** Radians per second. */
  spin: number
}

export interface Leap {
  wheels: Wheel[]
  /** The wheel the spark is on, or flew off from. */
  on: number
  angle: number
  x: number
  y: number
  flying: [vx: number, vy: number] | null
  /** The time left on this wheel, from 1 down to 0. */
  left: number
}

export const START_Y = 236
export const ABOVE = 8
const AHEAD = 4
const SPEED = 640

function addWheel(game: Leap, random: Random): void {
  const last = game.wheels.at(-1)!
  const count = game.wheels.length
  const aside = (random() < 0.5 ? -1 : 1) * between(30, 110, random)
  game.wheels.push({
    x: clamp(last.x + aside, 62, 258),
    y: last.y - between(112, 138, random),
    radius: Math.max(20, 40 - count * 0.9) * between(0.85, 1.1, random),
    spin: (random() < 0.5 ? -1 : 1) * Math.min(4.6, 2.1 + count * 0.09),
  })
}

export function startLeap(random: Random): Leap {
  const game: Leap = { wheels: [{ x: 160, y: START_Y, radius: 40, spin: 2 }], on: 0, angle: 0, x: 0, y: 0, flying: null, left: 1 }
  while (game.wheels.length <= AHEAD) addWheel(game, random)
  place(game)
  return game
}

function place(game: Leap): void {
  const { x, y, radius } = game.wheels[game.on]!
  game.x = x + Math.cos(game.angle) * (radius + ABOVE)
  game.y = y + Math.sin(game.angle) * (radius + ABOVE)
}

export function jump(game: Leap): boolean {
  if (game.flying) return false
  game.flying = [Math.cos(game.angle) * SPEED, Math.sin(game.angle) * SPEED]
  return true
}

/** Moves the spark on. The first wheel has no time limit. */
export function stepLeap(game: Leap, seconds: number, random: Random): "landed" | "lost" | "late" | null {
  if (!game.flying) {
    game.angle += game.wheels[game.on]!.spin * seconds
    if (game.on) game.left -= seconds / Math.max(2.2, 4.4 - game.on * 0.08)
    place(game)
    return game.left <= 0 ? "late" : null
  }
  const from = game.wheels[game.on]!
  game.x += game.flying[0] * seconds
  game.y += game.flying[1] * seconds
  const reached = game.wheels.findIndex((wheel, index) => index > game.on && Math.hypot(wheel.x - game.x, wheel.y - game.y) < wheel.radius + ABOVE)
  if (reached > 0) {
    const { x, y } = game.wheels[reached]!
    game.on = reached
    game.angle = Math.atan2(game.y - y, game.x - x)
    game.flying = null
    game.left = 1
    while (game.wheels.length <= game.on + AHEAD) addWheel(game, random)
    place(game)
    return "landed"
  }
  const out = game.x < -20 || game.x > 340 || game.y < from.y - 290 || game.y > from.y + 110
  return out ? "lost" : null
}
