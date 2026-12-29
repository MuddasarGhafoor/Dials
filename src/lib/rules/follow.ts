// Follow: a gem hides under one of the cups, and the cups change places.

import { below, type Random, shuffle } from "./luck.ts"

export type Swap = [one: number, other: number]

export interface Shuffle {
  cups: number
  /** The places that hide a gem at first. */
  gems: number[]
  /** Places that change, one step after the other. From a high level on, two pairs at once. */
  steps: Swap[][]
  /** Seconds for each step. */
  pace: number
}

export const CHANCES = 2
const MOST_CUPS = 8

/** Levels count from 1. More cups, more steps, faster, and later a second gem. */
export function dealCups(level: number, random: Random): Shuffle {
  const cups = Math.min(MOST_CUPS, 3 + Math.floor((level - 1) / 2))
  const places = Array.from({ length: cups }, (_, index) => index)
  const pairs = level >= 7 ? 2 : 1
  let last = -1
  const steps = Array.from({ length: Math.min(14, 3 + level) }, () => {
    const mixed = shuffle([...places], random)
    // Never the same pair again at once, which would undo the step before.
    while (pairs === 1 && mixed[0]! * mixed[1]! + mixed[0]! + mixed[1]! === last) shuffle(mixed, random)
    last = mixed[0]! * mixed[1]! + mixed[0]! + mixed[1]!
    return Array.from({ length: pairs }, (_, pair): Swap => [mixed[pair * 2]!, mixed[pair * 2 + 1]!])
  })
  const first = below(cups, random)
  const gems = level >= 5 ? [first, (first + 1 + below(cups - 1, random)) % cups] : [first]
  return { cups, gems, steps, pace: Math.max(0.2, 0.62 * 0.91 ** (level - 1)) }
}

/** Where something at a place is after a step. */
export const moved = (place: number, step: Swap[]): number => {
  for (const [one, other] of step) if (place === one || place === other) return place === one ? other : one
  return place
}

/** Where the gems are after all steps. */
export const gemsAfter = ({ gems, steps }: Shuffle): number[] => gems.map((gem) => steps.reduce(moved, gem))
