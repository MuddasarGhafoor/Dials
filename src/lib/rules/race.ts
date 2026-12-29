// Race: marbles run down through pegs. Pick one, and push it on three times.

import { clamp } from "./angles.ts"
import { between, type Random } from "./luck.ts"

export interface Marble {
  x: number
  y: number
  vx: number
  vy: number
  /** The furthest it got, and for how long it got no further. */
  far: number
  still: number
  /** Seconds that it still slips past the pegs after a push. */
  slips: number
}

export interface Peg {
  x: number
  y: number
  radius: number
  /** Wide pegs throw a marble back harder. */
  wide: boolean
  /** Lights up when hit, from 1 down to 0. */
  flash: number
}

export interface Race {
  marbles: Marble[]
  pegs: Peg[]
  /** The player's marble. */
  pick: number | null
  pushes: number
  /** Marbles that arrived, the winner first. */
  order: number[]
}

export const MARBLES = 5
export const MARBLE = 9.5
export const LENGTH = 940
export const RACES = 3
/** What the first to the last place are worth. */
export const POINTS = [10, 6, 3, 1, 0]
const PUSHES = 3
const SLIPS = 0.35
const PARTS = 4
const [LEFT, RIGHT] = [10, 310]
const ROW = 46

export function startRace(random: Random): Race {
  const pegs: Peg[] = []
  for (let row = 0, y = 112; y < LENGTH - 60; row++, y += ROW) {
    const wide = row % 5 === 4
    for (let x = row % 2 ? 22 : 46; x < 312; x += wide ? 72 : 48) pegs.push({ x: x + between(-5, 5, random), y, radius: wide ? 13 : 5.5, wide, flash: 0 })
  }
  const marbles = Array.from({ length: MARBLES }, (_, index) => ({ x: 80 + index * 40, y: 40, vx: between(-12, 12, random), vy: 0, far: 0, still: 0, slips: 0 }))
  return { marbles, pegs, pick: null, pushes: PUSHES, order: [] }
}

/** Pushes the player's marble down and towards the middle. */
export function pushOn(race: Race): boolean {
  if (race.pick === null || !race.pushes || race.order.includes(race.pick)) return false
  const marble = race.marbles[race.pick]!
  race.pushes--
  marble.slips = SLIPS
  marble.vy = Math.max(marble.vy, 0) + 230
  marble.vx = clamp((160 - marble.x) * 0.5, -70, 70)
  return true
}

/** Moves the marbles on. Returns the pegs that were hit hard. */
export function stepRace(race: Race, seconds: number, random: Random): Peg[] {
  const hit: Peg[] = []
  const time = seconds / PARTS
  for (const peg of race.pegs) peg.flash = Math.max(0, peg.flash - seconds * 4)
  for (let part = 0; part < PARTS; part++) {
    for (const [index, marble] of race.marbles.entries()) {
      marble.slips -= time
      marble.vy += 330 * time
      marble.vx *= 1 - 0.3 * time
      marble.x += marble.vx * time
      marble.y += marble.vy * time
      if (marble.x < LEFT || marble.x > RIGHT) {
        marble.vx = (marble.x < LEFT ? 0.7 : -0.7) * Math.abs(marble.vx)
        marble.x = clamp(marble.x, LEFT, RIGHT)
      }
      for (const peg of race.pegs) {
        const reach = peg.radius + MARBLE
        const [dx, dy] = [marble.x - peg.x, marble.y - peg.y]
        if (marble.slips > 0 || Math.abs(dx) > reach || Math.abs(dy) > reach) continue
        const far = Math.hypot(dx, dy) || 0.01
        if (far > reach) continue
        const [nx, ny] = [dx / far, dy / far]
        marble.x = peg.x + nx * reach
        marble.y = peg.y + ny * reach
        const into = marble.vx * nx + marble.vy * ny
        if (into >= 0) continue
        const bounce = peg.wide ? 2.05 : 1.5
        marble.vx -= bounce * into * nx + between(-22, 22, random)
        marble.vy -= bounce * into * ny
        peg.flash = 1
        if (into < -60) hit.push(peg)
      }
      if (marble.y > LENGTH && !race.order.includes(index)) race.order.push(index)
    }
    for (const [index, one] of race.marbles.entries()) {
      for (const other of race.marbles.slice(index + 1)) {
        const [dx, dy] = [other.x - one.x, other.y - one.y]
        const far = Math.hypot(dx, dy) || 0.01
        const overlap = 2 * MARBLE - far
        if (overlap <= 0) continue
        const [nx, ny] = [dx / far, dy / far]
        one.x -= (nx * overlap) / 2
        one.y -= (ny * overlap) / 2
        other.x += (nx * overlap) / 2
        other.y += (ny * overlap) / 2
        const closing = (other.vx - one.vx) * nx + (other.vy - one.vy) * ny
        if (closing >= 0) continue
        one.vx += closing * nx * 0.9
        one.vy += closing * ny * 0.9
        other.vx -= closing * nx * 0.9
        other.vy -= closing * ny * 0.9
      }
    }
  }
  // Nobody stays lying on a peg.
  for (const marble of race.marbles) {
    if (marble.y > marble.far + 4) [marble.far, marble.still] = [marble.y, 0]
    else if ((marble.still += seconds) > 0.9) {
      marble.still = 0
      marble.vx = (marble.x > 160 ? -1 : 1) * between(90, 170, random)
      marble.vy = -between(60, 120, random)
    }
  }
  return hit
}

/** The place of the player's marble, counted from 0, once it arrived. */
export const placeOf = (race: Race): number => (race.pick === null ? -1 : race.order.indexOf(race.pick))
