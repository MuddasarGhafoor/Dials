// Pour: colored water in glasses, to be poured until every glass holds one color.

import { type Random, shuffle } from "./luck.ts"

/** The colors in each glass, the lowest first. */
export type Glasses = number[][]

export const COLORS = 5
export const GLASSES = COLORS + 2
export const FULL = 4

/** How many of the uppermost parts have the same color. */
export function onTop(glass: number[]): number {
  let count = 0
  while (count < glass.length && glass.at(-1 - count) === glass.at(-1)) count++
  return count
}

export const canPour = (glasses: Glasses, from: number, to: number): boolean => {
  const [one, other] = [glasses[from]!, glasses[to]!]
  return from !== to && one.length > 0 && other.length < FULL && (!other.length || other.at(-1) === one.at(-1))
}

export const amount = (glasses: Glasses, from: number, to: number): number => Math.min(onTop(glasses[from]!), FULL - glasses[to]!.length)

export function pour(glasses: Glasses, from: number, to: number): Glasses {
  const count = amount(glasses, from, to)
  const color = glasses[from]!.at(-1)!
  return glasses.map((glass, index) =>
    index === from ? glass.slice(0, glass.length - count) : index === to ? [...glass, ...Array<number>(count).fill(color)] : glass,
  )
}

export const isDone = (glass: number[]): boolean => glass.length === FULL && onTop(glass) === FULL
export const isSorted = (glasses: Glasses): boolean => glasses.every((glass) => !glass.length || isDone(glass))

/** Pouring a glass of one color into an empty one changes nothing. */
const helps = (glasses: Glasses, from: number, to: number): boolean =>
  canPour(glasses, from, to) && !isDone(glasses[from]!) && (glasses[to]!.length > 0 || onTop(glasses[from]!) < glasses[from]!.length)

export type Move = [from: number, to: number]

export function movesOf(glasses: Glasses): Move[] {
  const moves: Move[] = []
  for (let from = 0; from < glasses.length; from++) for (let to = 0; to < glasses.length; to++) if (helps(glasses, from, to)) moves.push([from, to])
  return moves
}

/** One way to sort the glasses, or nothing if none was found soon enough. */
export function sortGlasses(start: Glasses): Move[] | null {
  const seen = new Set<string>()
  const search = (glasses: Glasses, way: Move[]): Move[] | null => {
    if (isSorted(glasses)) return way
    const key = glasses.map((glass) => glass.join("")).sort().join(" ")
    if (seen.has(key) || seen.size > 5000) return null
    seen.add(key)
    for (const [from, to] of movesOf(glasses)) {
      const found = search(pour(glasses, from, to), [...way, [from, to]])
      if (found) return found
    }
    return null
  }
  return search(start, [])
}

/** Mixed glasses that can be sorted, with two empty ones. */
export function mixGlasses(random: Random): Glasses {
  while (true) {
    const parts = shuffle(Array.from({ length: COLORS * FULL }, (_, index) => index % COLORS), random)
    const glasses = Array.from({ length: GLASSES }, (_, glass) => parts.slice(glass * FULL, (glass + 1) * FULL))
    if (!glasses.some(isDone) && sortGlasses(glasses)) return glasses
  }
}
