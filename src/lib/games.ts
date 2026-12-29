// Every game Dials knows, and what a finished round looks like.

import type { Level } from "./rules/rings.ts"

export type Game = "rings" | "follow" | "path" | "sweep" | "stars" | "echo" | "align" | "ink" | "sums"

interface About {
  name: string
  /** Quick games are over within about a minute. Puzzles have a board for every day. */
  kind: "quick" | "puzzle"
  rule: string
  /** What is counted, one and many. Rounds of the other games are about time. */
  unit?: [string, string]
  /** What its chart shows. */
  chart: string
}

/** In the order they take turns. A new game gets a line here and a component in `play/boards.ts`. */
export const GAMES: Record<Game, About> = {
  rings: {
    name: "Rings",
    kind: "quick",
    rule: "Click the numbers in order, starting at 1.",
    chart: "Numbers found per minute",
  },
  follow: {
    name: "Follow",
    kind: "quick",
    rule: "Remember the blue dots while all of them move.",
    unit: ["dot", "dots"],
    chart: "Most dots kept in sight",
  },
  path: {
    name: "Path",
    kind: "puzzle",
    rule: "Draw one line from 1 to 8 through every square.",
    chart: "Seconds to solve it",
  },
  sweep: {
    name: "Sweep",
    kind: "quick",
    rule: "Click while the hand is over the blue mark.",
    unit: ["hit", "hits"],
    chart: "Hits before the third miss",
  },
  stars: {
    name: "Stars",
    kind: "puzzle",
    rule: "One star in every row, column and color. Stars never touch. Click twice for a star.",
    chart: "Seconds to solve it",
  },
  echo: {
    name: "Echo",
    kind: "quick",
    rule: "Watch the fields light up, then repeat them.",
    unit: ["step", "steps"],
    chart: "Longest row repeated",
  },
  align: {
    name: "Align",
    kind: "puzzle",
    rule: "Turn the rings until the picture is whole. Each one turns the next one inside too.",
    chart: "Seconds to solve it",
  },
  ink: {
    name: "Ink",
    kind: "quick",
    rule: "Click the color of the letters, not the word.",
    unit: ["right", "right"],
    chart: "Right in 45 seconds",
  },
  sums: {
    name: "Sums",
    kind: "puzzle",
    rule: "Pick numbers that add up to the one in the middle.",
    unit: ["solved", "solved"],
    chart: "Solved in 60 seconds",
  },
}

export const GAME_LIST = Object.keys(GAMES) as Game[]

export const isGame = (value: unknown): value is Game => typeof value === "string" && Object.hasOwn(GAMES, value)

/** One finished round, as it is saved. */
export interface Round {
  game: Game
  /** When it ended, in milliseconds since 1970. */
  at: number
  /** The largest number on the rings, 1 in the other games. */
  level: number
  /** How many numbers, dots, steps, hits, words or sums. 1 for a solved puzzle. */
  found: number
  ms: number
  mistakes: number
  /** Everything was found or solved, so the time counts. */
  cleared: boolean
  /** The daily goal at that time, so changing it later leaves past days as they were. */
  goal: number
  /** The day whose puzzle this was, as "2026-12-29". */
  daily?: string
}

/** Rounds that can be compared with each other: the same game with as many numbers. */
export const alike = (rounds: Round[], game: Game, level: number): Round[] =>
  rounds.filter((round) => round.game === game && round.level === level)

export const levelOf = (game: Game, level: Level): number => (game === "rings" ? level : 1)
