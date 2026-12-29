// Small sums that many games share. Angles are radians, 0 to the right, growing clockwise.

export const TAU = 2 * Math.PI

export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value))

/** The rest of a division, never negative. */
export const mod = (value: number, by: number): number => ((value % by) + by) % by

/** How far to turn from one angle to another, the short way around. */
export const turn = (from: number, to: number): number => mod(to - from + Math.PI, TAU) - Math.PI

/** Starts and ends slowly. Takes and gives a part from 0 to 1. */
export const ease = (part: number): number => {
  const inside = clamp(part)
  return inside * inside * (3 - 2 * inside)
}
