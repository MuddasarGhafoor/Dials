// Chain: one click makes a circle that grows. Every dot it touches grows too, and so on.

import { ease, TAU } from "./angles.ts"
import { between, type Random } from "./luck.ts"

export interface Mote {
  x: number
  y: number
  vx: number
  vy: number
  color: number
}

export interface Bloom {
  x: number
  y: number
  color: number
  age: number
}

export interface Chain {
  /** Counts from 0. */
  level: number
  motes: Mote[]
  blooms: Bloom[]
  used: boolean
  /** Burst in this level, and in all of them. */
  count: number
  total: number
}

/** How many dots there are in each level, and how many of them have to burst. */
export const LEVELS: [dots: number, goal: number][] = [
  [14, 2],
  [20, 4],
  [26, 5],
  [32, 8],
  [38, 12],
  [44, 18],
  [50, 27],
  [56, 37],
  [62, 47],
]
export const REACH = 34
export const MOTE = 5
const [GROW, STAY, SHRINK] = [0.35, 1, 0.3]
const LASTS = GROW + STAY + SHRINK
const [LOW, HIGH] = [6, 314]

function scatter(count: number, colors: number, random: Random): Mote[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = random() * TAU
    const speed = between(28, 62, random)
    return { x: between(14, 306, random), y: between(14, 306, random), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: index % colors }
  })
}

export const startChain = (colors: number, random: Random, level = 0, total = 0): Chain => ({
  level,
  motes: scatter(LEVELS[level]![0], colors, random),
  blooms: [],
  used: false,
  count: 0,
  total,
})

export const goalOf = ({ level }: Chain): number => LEVELS[level]![1]

export const bloomRadius = ({ age }: Bloom): number =>
  REACH * (age < GROW + STAY ? ease(age / GROW) : 1 - ease((age - GROW - STAY) / SHRINK))

/** The one click of a level. */
export function light(game: Chain, x: number, y: number): boolean {
  if (game.used) return false
  game.used = true
  game.blooms.push({ x, y, color: -1, age: 0 })
  return true
}

/** Moves everything on and returns the dots that burst. */
export function stepChain(game: Chain, seconds: number): Mote[] {
  for (const mote of game.motes) {
    mote.x += mote.vx * seconds
    mote.y += mote.vy * seconds
    if (mote.x < LOW) mote.vx = Math.abs(mote.vx)
    if (mote.x > HIGH) mote.vx = -Math.abs(mote.vx)
    if (mote.y < LOW) mote.vy = Math.abs(mote.vy)
    if (mote.y > HIGH) mote.vy = -Math.abs(mote.vy)
  }
  for (const bloom of game.blooms) bloom.age += seconds
  game.blooms = game.blooms.filter(({ age }) => age < LASTS)
  const hit = game.motes.filter((mote) => game.blooms.some((bloom) => Math.hypot(bloom.x - mote.x, bloom.y - mote.y) < bloomRadius(bloom) + MOTE))
  if (!hit.length) return hit
  game.motes = game.motes.filter((mote) => !hit.includes(mote))
  game.blooms.push(...hit.map(({ x, y, color }) => ({ x, y, color, age: 0 })))
  game.count += hit.length
  game.total += hit.length
  return hit
}

/** The click is used and nothing grows anymore. */
export const isSpent = ({ used, blooms }: Chain): boolean => used && !blooms.length
