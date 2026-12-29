// Belt: a picture of small squares, and shooters that ride around it. Each clears squares of its own color.

import { TAU } from "./angles.ts"
import { type Random, shuffle } from "./luck.ts"

/** The colors by letter: red, orange, yellow, green, blue, white, dark, skin and pink. */
export type Ink = "r" | "o" | "y" | "g" | "b" | "w" | "k" | "s" | "p"

export interface Square {
  x: number
  y: number
  ink: Ink
}

export interface Shooter {
  ink: Ink
  shots: number
}

export interface Rider extends Shooter {
  angle: number
  /** How far around it has come. */
  gone: number
  wait: number
}

export interface Belt {
  squares: Square[]
  /** Waiting shooters, the first of each row can go. */
  rows: Shooter[][]
  riders: Rider[]
}

export const SQUARE = 13
export const ROOM = 4
export const ROWS = 4
export const PICTURES = 3
const SPEED = 2.1
const MOST_SHOTS = 10

/** A mushroom, a duck, a heart, a fish, a cactus, a rocket, a ladybird and an ice cream. */
const ART = [
  "...rrrrr.../..rrwwrrr../.rrrwwrrrr./rrwrrrrrwwr/rrrrrrrrwwr/rrwwrrrrrrr/.sssssssss./...sksks.../...sssss.../...sssss.../....sss....",
  "....yyyy.../...yyyyyy../..yykyyyy../.ooyyyyyy../..yyyyyyy.y/...yyyyyyyy/..yyyooyyyy/..yyyyoooyy/...yyyyyyy./....yyyyy../....o..o...",
  ".........../..pp...pp../.pppp.pppp./ppwwppppppp/ppwppppppp./ppppppppppp/.ppppppppp./..ppppppp../...ppppp.../....ppp..../.....p.....",
  ".........../....bbb..../...bbbbb..o/.bbbbbbb.oo/bbkbbwwbooo/bbbbbwwbooo/bbbbbwwboo./.bbbbbbb.oo/...bbbbb..o/....bbb....",
  "....ggg..../....gwg..../.gg.ggg..../.gg.gwg.gg./.gg.ggg.gg./.gggggg.gg./..ggwgggg../....gggg.../....gwg..../..ooooooo../...ooooo...",
  ".....r...../....rrr..../....www..../...wwwww.../...wbbww.../...wbbww.../...wwwww.../..rwwwwwr../.rrwwwwwrr./.r..yyy..r./....yoy....",
  "...kkkkk.../..kwkkkwk../..kkkkkkk../.rrrrkrrrr./rrkrrkrrkrr/rrrrrkrrrrr/rrrkrkrkrrr/rrrrrkrrrrr/.rkrrkrrkr./..rrrkrrr../...rrkrr...",
  ".....r...../...ppppp.../..ppppppp../.ppwppppppp/.pppppppppp/..wwwwwwww./..sosososo./...sososo../...ososos../....soso.../.....so....",
].map((rows) => rows.split("/"))

/** The mouth of the belt, below the picture. */
const START = Math.PI / 2

export function startBelt(picture: number, random: Random): Belt {
  const squares = ART[picture]!.flatMap((row, y) =>
    [...row].flatMap((ink, x): Square[] => (ink === "." ? [] : [{ x: (x - 5) * SQUARE, y: (y - 5) * SQUARE, ink: ink as Ink }])),
  )
  const shooters = [...Map.groupBy(squares, ({ ink }) => ink)].flatMap(([ink, { length }]) => {
    const parts = Math.ceil((length - 3) / MOST_SHOTS) || 1
    return Array.from({ length: parts }, (_, part) => ({ ink, shots: Math.floor((length + part) / parts) }))
  })
  const rows: Shooter[][] = Array.from({ length: ROWS }, () => [])
  for (const [index, shooter] of shuffle(shooters, random).entries()) rows[index % ROWS]!.push(shooter)
  return { squares, rows, riders: [] }
}

export const pickPictures = (random: Random): number[] => shuffle(ART.map((_, index) => index), random).slice(0, PICTURES)

/** The outermost square that can be seen from a place on the belt. */
export function seen({ squares }: Belt, angle: number): Square | undefined {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)]
  let first: Square | undefined
  let furthest = -Infinity
  for (const square of squares) {
    const along = square.x * ux + square.y * uy
    if (along <= furthest || Math.abs(square.x * uy - square.y * ux) >= SQUARE * 0.56) continue
    furthest = along
    first = square
  }
  return first
}

export function sendOff(belt: Belt, row: number): boolean {
  const shooter = belt.rows[row]?.[0]
  if (!shooter || belt.riders.length >= ROOM) return false
  belt.rows[row]!.shift()
  belt.riders.push({ ...shooter, angle: START, gone: 0, wait: 0 })
  return true
}

export interface Shot {
  from: number
  square: Square
}

/** Moves the riders on and returns what they shot. After a whole way around they queue up again. */
export function stepBelt(belt: Belt, seconds: number): Shot[] {
  const shots: Shot[] = []
  for (const rider of belt.riders) {
    rider.angle += SPEED * seconds
    rider.gone += SPEED * seconds
    rider.wait -= seconds
    if (rider.wait > 0 || !rider.shots) continue
    const square = seen(belt, rider.angle)
    if (square?.ink !== rider.ink) continue
    belt.squares.splice(belt.squares.indexOf(square), 1)
    rider.shots--
    rider.wait = 0.045
    shots.push({ from: rider.angle, square })
  }
  for (const { ink, shots, gone } of belt.riders) {
    if (!shots || gone < TAU) continue
    const shortest = belt.rows.reduce((least, row) => (row.length < least.length ? row : least))
    shortest.push({ ink, shots })
  }
  belt.riders = belt.riders.filter(({ shots, gone }) => shots && gone < TAU)
  return shots
}
