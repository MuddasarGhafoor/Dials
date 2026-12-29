// Echo: fields light up one after the other, one more each time.

import { below, type Random } from "./luck.ts"

export const FIELDS = 8
const FIRST = 3

/** One step more, never the same field twice in a row. */
export function longer(steps: number[], random: Random): number[] {
  const last = steps.at(-1)
  const next = last === undefined ? below(FIELDS, random) : (last + 1 + below(FIELDS - 1, random)) % FIELDS
  return [...steps, next]
}

export function firstSteps(random: Random): number[] {
  let steps: number[] = []
  while (steps.length < FIRST) steps = longer(steps, random)
  return steps
}
