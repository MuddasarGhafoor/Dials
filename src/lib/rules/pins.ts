// Pins: a dial turns, and pins shot from below stick to it. They must not touch.

import { mod, TAU, turn } from "./angles.ts"

export interface Pins {
  /** Counts from 1. */
  level: number
  /** How many are still to be shot in this level. */
  left: number
  /** Angles on the dial, which turns by `turned`. */
  pins: number[]
  turned: number
  count: number
  time: number
}

/** Pins closer than this touch. */
export const APART = 0.15
/** More pins than this in one level leave too little room. */
const MOST = 24
const BELOW = Math.PI / 2

/** How many are on the dial at the start of a level. */
const first = (level: number): number => Math.min(2 + level, 8)

export const startLevel = (level: number, count = 0): Pins => ({
  level,
  left: Math.min(7 + level * 2, MOST - first(level)),
  pins: Array.from({ length: first(level) }, (_, index) => (index / first(level)) * TAU),
  turned: 0,
  count,
  time: 0,
})

/** Radians per second. The dial speeds up, slows down, and turns the other way in the next level. */
export const speed = ({ level, time }: Pins): number =>
  (level % 2 ? 1 : -1) * Math.min(3.4, 1.4 + level * 0.2) * (1 + 0.55 * Math.sin(time * 1.3))

export function turnDial(game: Pins, seconds: number): void {
  game.time += seconds
  game.turned += speed(game) * seconds
}

/** Sticks a pin to the lowest point of the dial. Returns whether there was room. */
export function stick(game: Pins): boolean {
  const at = mod(BELOW - game.turned, TAU)
  const free = game.pins.every((pin) => Math.abs(turn(pin, at)) >= APART)
  game.pins.push(at)
  game.left--
  if (free) game.count++
  return free
}
