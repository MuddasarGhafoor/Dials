// Every game Dials knows, and what a finished round looks like.

import type { Level } from "./rules/rings.ts"

const NAMES = [
  "merge",
  "circle",
  "blocks",
  "pins",
  "rings",
  "arrows",
  "escape",
  "ink",
  "tower",
  "path",
  "slice",
  "chain",
  "sweep",
  "pour",
  "leap",
  "follow",
  "shade",
  "belt",
  "echo",
  "stars",
  "race",
  "exact",
  "align",
  "tunnel",
  "sums",
] as const
export type Game = (typeof NAMES)[number]

interface About {
  name: string
  /** Puzzles have a board for every day. */
  kind: "quick" | "puzzle"
  rule: string
  /** What is counted, one and many, or a percentage. Rounds of the other games are about time. */
  unit?: [one: string, many: string] | "%"
  /** What its chart shows. */
  chart: string
  /** The color of its icon. */
  color: string
  /** Goes up when a game changes so much that old rounds cannot be compared. */
  edition?: number
}

const SOLVE = "Seconds to solve it"

/** In the order they take turns. A new game gets a line here and a scene in `play/scenes.ts`. */
export const GAMES: Record<Game, About> = {
  merge: { name: "Merge", kind: "quick", rule: "Drop the balls. Two of the same become a bigger one.", unit: ["point", "points"], chart: "Points", color: "#e0457b" },
  circle: { name: "Circle", kind: "quick", rule: "Draw a perfect circle around the dot. The best of three counts.", unit: "%", chart: "How round it was, in percent", color: "#1fa855" },
  blocks: { name: "Blocks", kind: "quick", rule: "Drag the pieces onto the board. Full lines burst.", unit: ["point", "points"], chart: "Points", color: "#4a55d8" },
  pins: { name: "Pins", kind: "quick", rule: "Click to shoot the pins into the dial. They must not touch.", unit: ["pin", "pins"], chart: "Pins in the dial", color: "#d9632a" },
  rings: { name: "Rings", kind: "quick", rule: "Click the numbers in order, starting at 1.", chart: "Numbers found per minute", color: "#6a4bd6" },
  arrows: { name: "Arrows", kind: "puzzle", rule: "Click the arrows that are free to fly out. A blocked one costs 5 seconds.", chart: SOLVE, color: "#2378e6" },
  escape: { name: "Escape", kind: "quick", rule: "Turn the opening to the ball and let it out. 45 seconds.", unit: ["ring", "rings"], chart: "Rings it got out of", color: "#a033c4" },
  ink: { name: "Ink", kind: "quick", rule: "Click the color of the letters, not the word. Be quick, right clicks give time back.", unit: ["right", "right"], chart: "Right clicks", color: "#c2410c", edition: 2 },
  tower: { name: "Tower", kind: "quick", rule: "Click to stack the slabs. What hangs over falls off.", unit: ["floor", "floors"], chart: "Floors", color: "#2a8fbd" },
  path: { name: "Path", kind: "puzzle", rule: "Draw one line from 1 to 8 through every square.", chart: SOLVE, color: "#0e7c86" },
  slice: { name: "Slice", kind: "quick", rule: "Cut each shape into two equal halves with one line.", unit: "%", chart: "How equal the halves were, in percent", color: "#d14a9b" },
  chain: { name: "Chain", kind: "quick", rule: "One click for each level. Burst enough dots to go on.", unit: ["dot", "dots"], chart: "Dots that burst", color: "#0f766e" },
  sweep: { name: "Sweep", kind: "quick", rule: "Click while the hand is over the bright mark.", unit: ["hit", "hits"], chart: "Hits before the third miss", color: "#8b3fd1" },
  pour: { name: "Pour", kind: "puzzle", rule: "Pour until every glass has one color.", chart: SOLVE, color: "#1d7fd1" },
  leap: { name: "Leap", kind: "quick", rule: "Click to jump from dial to dial before the time runs out.", unit: ["jump", "jumps"], chart: "Jumps", color: "#b7791f" },
  follow: { name: "Follow", kind: "quick", rule: "Keep your eyes on the cup with the gem.", unit: ["gem", "gems"], chart: "Gems found before the second miss", color: "#dc3f52", edition: 2 },
  shade: { name: "Shade", kind: "quick", rule: "Remember the color, then mix it again.", unit: "%", chart: "How alike the colors were, in percent", color: "#7048c9" },
  belt: { name: "Belt", kind: "puzzle", rule: "Send colors around the belt to shoot the pictures away.", chart: SOLVE, color: "#5a4fd0" },
  echo: { name: "Echo", kind: "quick", rule: "Watch the fields light up, then repeat them.", unit: ["step", "steps"], chart: "Longest row repeated", color: "#cf3f6f" },
  stars: { name: "Stars", kind: "puzzle", rule: "One star in every row, column and color. Stars never touch. Click twice for a star.", chart: SOLVE, color: "#a8700a" },
  race: { name: "Race", kind: "quick", rule: "Pick a marble. Three clicks push it on. Three races.", unit: ["point", "points"], chart: "Points of 30", color: "#3b6fd4" },
  exact: { name: "Exact", kind: "quick", rule: "Stop the clock at the right time. The numbers hide.", unit: "%", chart: "How exact it was, in percent", color: "#0b7a5b" },
  align: { name: "Align", kind: "puzzle", rule: "Turn the rings until the picture is whole. Each one turns the next one inside too.", chart: SOLVE, color: "#28749e" },
  tunnel: { name: "Tunnel", kind: "quick", rule: "Move the dot to the openings. It gets faster.", unit: ["gate", "gates"], chart: "Gates passed", color: "#5b2ba8" },
  sums: { name: "Sums", kind: "puzzle", rule: "Pick numbers that add up to the one in the middle.", unit: ["solved", "solved"], chart: "Solved in 60 seconds", color: "#0d8a6a" },
}

export const GAME_LIST: readonly Game[] = NAMES

export const isGame = (value: unknown): value is Game => typeof value === "string" && Object.hasOwn(GAMES, value)

/** One finished round, as it is saved. */
export interface Round {
  game: Game
  /** When it ended, in milliseconds since 1970. */
  at: number
  /** The largest number on the rings, the edition of the other games. */
  level: number
  /** How many of the game's units, or tenths of a percent. 1 for a solved puzzle. */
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

export const levelOf = (game: Game, level: Level): number => (game === "rings" ? level : (GAMES[game].edition ?? 1))
