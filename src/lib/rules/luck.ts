// The luck that deals the boards.

export type Random = () => number

export const below = (count: number, random: Random): number => Math.floor(random() * count)

export const between = (low: number, high: number, random: Random): number => low + random() * (high - low)

export const any = <T>(items: readonly T[], random: Random): T => items[below(items.length, random)]!

/** Mixes the list itself and returns it. */
export function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = below(i + 1, random)
    ;[items[i], items[j]] = [items[j]!, items[i]!]
  }
  return items
}

/** Always deals the same for the same text, on every computer. */
export function seeded(seed: string): Random {
  let state = 2166136261
  for (const letter of seed) state = Math.imul(state ^ letter.codePointAt(0)!, 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
