// Ink: a color's name, written in a color. The ink counts, not the word.

import { below, type Random } from "./luck.ts"

/** All of them are easy to read on the dark middle of the board. */
export const COLORS = [
  { name: "Red", color: "#ff5148" },
  { name: "Blue", color: "#4d9dff" },
  { name: "Green", color: "#33cf6a" },
  { name: "Yellow", color: "#ffd21f" },
  { name: "Purple", color: "#c56bff" },
] as const

/** Seconds: what the clock holds at most, and what a wrong click takes. */
export const TANK = 12
export const SPILL = 2

/** Every right click gives some time back, but less and less. */
export const refill = (right: number): number => Math.max(0.4, 1.6 * 0.965 ** right)

export interface Word {
  /** Which color it is written in, and which one it names. */
  ink: number
  word: number
}

/** Another ink than before. One word in five tells the truth. */
export function nextWord(before: number | null, random: Random): Word {
  const count = COLORS.length
  const ink = before === null ? below(count, random) : (before + 1 + below(count - 1, random)) % count
  const word = random() < 0.2 ? ink : (ink + 1 + below(count - 1, random)) % count
  return { ink, word }
}
