// Sums: pick numbers around the dial that add up to the one in the middle.

import { type Random, shuffle } from "./luck.ts"

export const CHIPS = 9
export const SUMS_LIMIT = 60_000

export interface Sum {
  values: number[]
  target: number
  /** One way to do it. Any other that adds up is as good. */
  answer: number[]
}

/** Two numbers at first, three from the fourth sum on. */
export function dealSum(solved: number, random: Random): Sum {
  const values = shuffle(Array.from({ length: 14 }, (_, index) => index + 2), random).slice(0, CHIPS)
  const chips = shuffle(values.map((_, index) => index), random)
  const answer = chips.slice(0, solved < 3 ? 2 : 3)
  return { values, target: total(values, answer), answer }
}

export const total = (values: number[], chosen: number[]): number => chosen.reduce((sum, index) => sum + values[index]!, 0)
