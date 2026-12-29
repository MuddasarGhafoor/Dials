// The games about how close you get: a circle, halves, a color and a time. All of them give a percentage.

import { clamp, TAU, turn } from "./angles.ts"
import { any, between, type Random, shuffle } from "./luck.ts"

type Point = [x: number, y: number]

/** Saved in tenths of a percent. */
export const tenths = (percents: number[]): number => Math.round((percents.reduce((sum, percent) => sum + percent, 0) / percents.length) * 10)

// ---------- Circle ----------

export const CIRCLES = 3
/** Closer to the dot than this is not a circle around it. */
const NEAREST = 25

export interface Stroke {
  points: { x: number; y: number; radius: number; angle: number }[]
  /** How far around the dot it went, in radians. */
  around: number
  /** The average distance from the dot. */
  mean: number
  percent: number
}

export const startStroke = (): Stroke => ({ points: [], around: 0, mean: 0, percent: 100 })

/** Adds a point, given from the dot in the middle. Returns whether the circle is closed. */
export function draw(stroke: Stroke, x: number, y: number): boolean {
  const [radius, angle] = [Math.hypot(x, y), Math.atan2(y, x)]
  const last = stroke.points.at(-1)
  if (radius < NEAREST) return false
  if (last) {
    const by = turn(last.angle, angle)
    if (Math.abs(by) < 0.008) return false
    stroke.around += by
  }
  stroke.points.push({ x, y, radius, angle })
  const { points } = stroke
  const mean = points.reduce((sum, point) => sum + point.radius, 0) / points.length
  const off = points.reduce((sum, point) => sum + Math.abs(point.radius - mean), 0) / points.length / mean
  const gap = Math.abs(points[0]!.radius - radius) / mean
  stroke.mean = mean
  stroke.percent = clamp(100 - off * 260 - gap * 12, 0, 100)
  return Math.abs(stroke.around) >= TAU * 0.985
}

export const isNearlyClosed = ({ around }: Stroke): boolean => Math.abs(around) >= TAU * 0.9

// ---------- Slice ----------

export const SLICES = 5

export const area = (points: Point[]): number =>
  Math.abs(points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]!
    return sum + x * nextY - nextX * y
  }, 0) / 2)

/** The part of a shape on the positive side. */
function part(points: Point[], side: (point: Point) => number): Point[] {
  return points.flatMap((one, index) => {
    const other = points[(index + 1) % points.length]!
    const [a, b] = [side(one), side(other)]
    const kept: Point[] = a >= 0 ? [one] : []
    if (a >= 0 !== b >= 0) kept.push([one[0] + ((other[0] - one[0]) * a) / (a - b), one[1] + ((other[1] - one[1]) * a) / (a - b)])
    return kept
  })
}

export interface Cut {
  halves: [Point[], Point[]]
  /** The way the first half moves, one unit long. */
  away: Point
  /** The first half's share, from 0 to 100. */
  share: number
  percent: number
}

/** Cuts along a line that goes on forever. Nothing if it misses. */
export function cut(points: Point[], from: Point, to: Point): Cut | null {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  if (length < 30) return null
  const away: Point = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length]
  const side = ([x, y]: Point) => (x - from[0]) * away[0] + (y - from[1]) * away[1]
  const halves: [Point[], Point[]] = [part(points, side), part(points, (point) => -side(point))]
  const [one, other] = halves.map(area) as [number, number]
  if (Math.min(one, other) < 40) return null
  const share = (one / (one + other)) * 100
  return { halves, away, share, percent: 100 - Math.abs(50 - share) * 2 }
}

/** A closed line from a point for every angle. */
const curve = (count: number, point: (angle: number) => Point): Point[] =>
  Array.from({ length: count }, (_, index) => point((index / count) * TAU))
const spot = (angle: number, radius: number): Point => [Math.cos(angle) * radius, Math.sin(angle) * radius]

/** A blob, a star, an L, a heart, a drop and an arrow. */
const SHAPES: ((random: Random) => Point[])[] = [
  (random) => {
    const [a, b, c] = [random() * TAU, random() * TAU, random() * TAU]
    return curve(90, (angle) => spot(angle, 88 + 17 * Math.sin(angle * 2 + a) + 12 * Math.sin(angle * 3 + b) + 7 * Math.sin(angle * 5 + c)))
  },
  () => Array.from({ length: 10 }, (_, index) => spot((index / 10) * TAU, index % 2 ? 58 : 122)),
  () => [[-87, -88], [-7, -88], [-7, 2], [103, 2], [103, 77], [-87, 77]],
  () => curve(90, (t) => [109 * Math.sin(t) ** 3, -88 * Math.cos(t) + 34 * Math.cos(2 * t) + 13.6 * Math.cos(3 * t) + 6.8 * Math.cos(4 * t) - 10]),
  () => curve(80, (t) => [82 * Math.sin(t) * Math.sin(t / 2) ** 1.4, -108 * Math.cos(t)]),
  () => [[0, -112], [88, -18], [38, -18], [38, 98], [-38, 98], [-38, -18], [-88, -18]],
]

/** Shapes to cut, turned by chance, around 0, 0. */
export const makeShapes = (random: Random): Point[][] =>
  shuffle([...SHAPES], random)
    .slice(0, SLICES)
    .map((make) => {
      const by = random() * TAU
      const [cos, sin] = [Math.cos(by), Math.sin(by)]
      return make(random).map(([x, y]) => [x * cos - y * sin, x * sin + y * cos])
    })

// ---------- Shade ----------

export const SHADES = 3
/** Hue, strength and light, each from 0 to 1. */
export type Shade = [hue: number, strength: number, light: number]

export const makeShade = (random: Random): Shade => [random(), between(0.45, 0.95, random), between(0.6, 0.98, random)]

export function rgb([hue, strength, light]: Shade): [red: number, green: number, blue: number] {
  const part = (from: number) => {
    const k = (from + hue * 6) % 6
    return Math.round(255 * light * (1 - strength * Math.max(0, Math.min(k, 4 - k, 1))))
  }
  return [part(5), part(3), part(1)]
}

/** How alike two colors look. Green counts most, as it does for the eye. */
export function match(one: Shade, other: Shade): number {
  const [a, b] = [rgb(one), rgb(other)]
  const far = Math.sqrt(2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2) / 765
  return clamp(100 - far * 190, 0, 100)
}

// ---------- Exact ----------

export const STOPS = 3

/** Three different times to stop at, in seconds. */
export const makeTimes = (random: Random): number[] => [any([4, 5], random), any([2, 3], random), any([6, 7], random)]

export const accuracy = (seconds: number, goal: number): number => clamp(100 - (Math.abs(seconds - goal) / goal) * 100, 0, 100)
