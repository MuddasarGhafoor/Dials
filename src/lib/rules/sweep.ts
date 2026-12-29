// Sweep: a hand goes around the dial and has to be stopped over the mark. Angles are degrees, 0 at the top.

import type { Random } from "./luck.ts"

export interface Sweep {
  angle: number
  /** 1 goes to the right, -1 to the left. */
  way: 1 | -1
  /** The middle of the mark. */
  mark: number
  hits: number
  misses: number
}

export const LIVES = 3
/** A click just beside the mark still counts. */
const KIND = 2

export const markWidth = (hits: number): number => Math.max(17, 40 - hits * 1.1)
const speed = (hits: number): number => Math.min(330, 135 + hits * 8)

/** Less than half a turn ahead, or it would count as passed already. */
const place = (sweep: Sweep, random: Random): void => {
  sweep.mark = sweep.angle + sweep.way * (65 + random() * 105)
}

export function startSweep(random: Random): Sweep {
  const sweep: Sweep = { angle: 0, way: 1, mark: 0, hits: 0, misses: 0 }
  place(sweep, random)
  return sweep
}

/** Degrees from the hand to the middle of the mark. Negative once it is passed. */
export const ahead = ({ angle, way, mark }: Sweep): number => (mark - angle) * way

const miss = (sweep: Sweep): void => {
  sweep.misses++
}

/** Returns whether the hand was over the mark. Either way it turns around and gets a new mark. */
export function stopHand(sweep: Sweep, random: Random): boolean {
  const hit = Math.abs(ahead(sweep)) <= markWidth(sweep.hits) / 2 + KIND
  if (hit) sweep.hits++
  else miss(sweep)
  sweep.way = sweep.way === 1 ? -1 : 1
  place(sweep, random)
  return hit
}

/** Moves the hand on. Returns true when it left the mark behind, which is a miss too. */
export function moveHand(sweep: Sweep, seconds: number, random: Random): boolean {
  sweep.angle += sweep.way * speed(sweep.hits) * seconds
  if (ahead(sweep) >= -markWidth(sweep.hits) / 2 - KIND) return false
  miss(sweep)
  place(sweep, random)
  return true
}
