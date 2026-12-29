// Ink: a color's name, written in a color. The ink counts, not the word.

import { below, type Random } from "./luck.ts"

/** All of them are easy to read on the dark middle of the board. */
export const COLORS = [
  { name: "Red", color: "#ff5f57" },
  { name: "Blue", color: "#4da3ff" },
  { name: "Green", color: "#3fcf62" },
  { name: "Yellow", color: "#ffd21f" },
  { name: "White", color: "#ffffff" },
] as const

export const INK_LIMIT = 45_000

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
