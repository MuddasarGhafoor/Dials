// Path: one line through every square, meeting the numbers in order. Squares are counted row by row.

import { any, type Random } from "./luck.ts"

export const SIDE = 6
export const SQUARES = SIDE * SIDE
export const STOPS = 8

export interface Path {
  /** One line that solves it. */
  answer: number[]
  /** The number on a square, for the squares that have one. */
  stops: Map<number, number>
}

const near = (one: number, other: number): boolean =>
  Math.abs((one % SIDE) - (other % SIDE)) + Math.abs(Math.floor(one / SIDE) - Math.floor(other / SIDE)) === 1

/** Starts as a snake and is mixed by turning one end of the line around, again and again. */
export function makePath(random: Random): Path {
  let line = Array.from({ length: SQUARES }, (_, index) => {
    const row = Math.floor(index / SIDE)
    return row % 2 ? (row + 1) * SIDE - 1 - (index % SIDE) : index
  })
  for (let turn = 0; turn < 600; turn++) {
    if (random() < 0.5) line.reverse()
    const end = line.at(-1)!
    const to = line.indexOf(any(line.filter((square) => near(square, end) && square !== line.at(-2)), random))
    line = [...line.slice(0, to + 1), ...line.slice(to + 1).reverse()]
  }
  const stops = Array.from({ length: STOPS }, (_, index) => {
    const at = Math.round((index * (SQUARES - 1)) / (STOPS - 1))
    return [line[at]!, index + 1] as const
  })
  return { answer: line, stops: new Map(stops) }
}

const met = (line: number[], { stops }: Path): number => line.filter((square) => stops.has(square)).length

/** The line with one more square, one less when going back, or null when it cannot go there. */
export function step(line: number[], square: number, path: Path): number[] | null {
  if (square === line.at(-2)) return line.slice(0, -1)
  const head = line.at(-1)
  if (head === undefined || !near(head, square) || line.includes(square)) return null
  // The last number is the end of the line.
  if (path.stops.get(head) === STOPS) return null
  const stop = path.stops.get(square)
  return stop && stop !== met(line, path) + 1 ? null : [...line, square]
}

/** Walks straight on towards a square, for a mouse that moved over several at once. */
export function reach(line: number[], square: number, path: Path): number[] {
  for (let steps = 0; steps < SIDE; steps++) {
    const head = line.at(-1)
    if (head === undefined || head === square) return line
    const across = Math.sign((square % SIDE) - (head % SIDE))
    const down = Math.sign(Math.floor(square / SIDE) - Math.floor(head / SIDE))
    const further = across && down ? null : step(line, head + across + down * SIDE, path)
    if (!further) return line
    line = further
  }
  return line
}

export const isSolved = (line: number[]): boolean => line.length === SQUARES
