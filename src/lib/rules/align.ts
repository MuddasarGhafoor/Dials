// Align: a picture cut into rings. Turning one also turns the next one inside, the other way.

import { below, type Random } from "./luck.ts"

/** The outer edge of each ring on the 460 wide board, from the outside in. */
export const EDGES = [212, 174, 136, 98, 60]
/** Rings come to rest at every 15 degrees. */
export const REST = 15

/** How far each ring is turned. None of them starts in place. */
export const mixRings = (random: Random): number[] => EDGES.map(() => (3 + below(18, random)) * REST)

export const ringAt = (distance: number): number =>
  distance > EDGES[0]! ? -1 : EDGES.findLastIndex((edge) => distance <= edge)

export const turnRing = (turned: number[], ring: number, degrees: number): number[] =>
  turned.map((angle, index) => (index === ring ? angle + degrees : index === ring + 1 ? angle - degrees : angle))

export const rest = (angle: number): number => Math.round(angle / REST) * REST

export const isWhole = (turned: number[]): boolean => turned.every((angle) => rest(angle) % 360 === 0)
