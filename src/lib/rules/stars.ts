// Stars: one star in every row, column and color, and no two touch. Squares are counted row by row.

import { any, type Random } from "./luck.ts"

export const SIDE = 6

export interface Stars {
  /** The color of each square, from 0 to 5. */
  zones: number[]
  /** The squares of the only solution, from the top row down. */
  answer: number[]
}

const column = (square: number): number => square % SIDE
const row = (square: number): number => Math.floor(square / SIDE)

/** Whether two stars may not stand on these squares together. */
export const clash = (zones: number[], one: number, other: number): boolean =>
  column(one) === column(other) ||
  row(one) === row(other) ||
  zones[one] === zones[other] ||
  (Math.abs(column(one) - column(other)) === 1 && Math.abs(row(one) - row(other)) === 1)

export const isSolved = (zones: number[], stars: number[]): boolean =>
  stars.length === SIDE && stars.every((one, index) => stars.slice(index + 1).every((other) => !clash(zones, one, other)))

/** Counts the solutions, but stops looking at the second one. */
export function solutions(zones: number[], stars: number[] = []): number {
  if (stars.length === SIDE) return 1
  let count = 0
  for (let across = 0; across < SIDE && count < 2; across++) {
    const square = stars.length * SIDE + across
    if (!stars.some((other) => clash(zones, square, other))) count += solutions(zones, [...stars, square])
  }
  return count
}

/** A star in every row and column, without two that touch. */
function placeStars(random: Random): number[] {
  for (;;) {
    const across: number[] = []
    while (across.length < SIDE) {
      const last = across.at(-1)
      const free = Array.from({ length: SIDE }, (_, index) => index).filter(
        (index) => !across.includes(index) && (last === undefined || Math.abs(last - index) > 1),
      )
      if (!free.length) break
      across.push(any(free, random))
    }
    if (across.length === SIDE) return across.map((index, down) => down * SIDE + index)
  }
}

const around = (square: number): number[] =>
  [
    column(square) > 0 ? square - 1 : -1,
    column(square) < SIDE - 1 ? square + 1 : -1,
    square - SIDE,
    square + SIDE,
  ].filter((other) => other >= 0 && other < SIDE * SIDE)

/** Grows a color out of every star, until only one solution is left. */
export function makeStars(random: Random): Stars {
  for (;;) {
    const answer = placeStars(random)
    const zones = Array<number>(SIDE * SIDE).fill(-1)
    for (const [zone, square] of answer.entries()) zones[square] = zone
    while (zones.includes(-1)) {
      const open = zones.flatMap((zone, square) => (zone === -1 && around(square).some((other) => zones[other] !== -1) ? [square] : []))
      const square = any(open, random)
      zones[square] = any(around(square).map((other) => zones[other]!).filter((zone) => zone !== -1), random)
    }
    if (solutions(zones) === 1) return { zones, answer }
  }
}
