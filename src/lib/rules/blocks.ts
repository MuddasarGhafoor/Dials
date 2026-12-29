// Blocks: pieces go onto a board of 8 by 8. Full rows and columns burst.

import { any, below, type Random } from "./luck.ts"

export const ACROSS = 8
export const HANDS = 3

export type Piece = [x: number, y: number][]

/** Drawn as rows from the top. */
const SHAPES = ["##", "#/#", "###", "#/#/#", "##/##", "#/##", " #/##", "###/ #", "####", "#/#/#/#", "#/#/##", "###/###", "##/ ##", " ##/##", "###/#/#", "#"]
export const PIECES: Piece[] = SHAPES.map((rows) =>
  rows.split("/").flatMap((row, y) => [...row].flatMap((mark, x): Piece => (mark === "#" ? [[x, y]] : []))),
)

export interface Held {
  piece: Piece
  color: number
}

export interface Blocks {
  /** The color of every square, row by row, or nothing. */
  board: (number | null)[]
  hand: (Held | null)[]
  points: number
  /** Moves in a row that cleared something. */
  row: number
  colors: number
}

export const sizeOf = (piece: Piece): [width: number, height: number] => [
  Math.max(...piece.map(([x]) => x)) + 1,
  Math.max(...piece.map(([, y]) => y)) + 1,
]

export const canPut = ({ board }: Blocks, piece: Piece, x: number, y: number): boolean =>
  piece.every(([px, py]) => {
    const [across, down] = [x + px, y + py]
    return across >= 0 && down >= 0 && across < ACROSS && down < ACROSS && board[down * ACROSS + across] === null
  })

/** Every place where a piece can go. */
export const placesFor = (game: Blocks, piece: Piece): [x: number, y: number][] =>
  Array.from({ length: ACROSS * ACROSS }, (_, square): [number, number] => [square % ACROSS, Math.floor(square / ACROSS)]).filter(([x, y]) =>
    canPut(game, piece, x, y),
  )

export const isStuck = (game: Blocks): boolean => !game.hand.some((held) => held && placesFor(game, held.piece).length)

/** Three new pieces, of which at least one fits as long as anything does. */
function deal(game: Blocks, random: Random): void {
  do game.hand = Array.from({ length: HANDS }, () => ({ piece: any(PIECES, random), color: below(game.colors, random) }))
  while (isStuck(game) && game.board.includes(null))
}

/** Three rows are nearly full, so the first moves already burst something. */
export function startBlocks(colors: number, random: Random): Blocks {
  const hole = 1 + below(ACROSS - 3, random)
  const board = Array.from({ length: ACROSS * ACROSS }, (_, square) => {
    const [x, y] = [square % ACROSS, Math.floor(square / ACROSS)]
    return y < ACROSS - 3 || x === hole || x === hole + 1 || random() < 0.07 ? null : (x + y) % colors
  })
  const game: Blocks = { board, hand: [], points: 0, row: 0, colors }
  deal(game, random)
  game.hand[1] = { piece: PIECES[4]!, color: 1 }
  return game
}

export interface Cleared {
  lines: number
  squares: { square: number; color: number }[]
  points: number
}

/** Puts a piece down and clears what is full. */
export function putPiece(game: Blocks, hand: number, x: number, y: number, random: Random): Cleared {
  const { piece, color } = game.hand[hand]!
  for (const [px, py] of piece) game.board[(y + py) * ACROSS + x + px] = color
  game.hand[hand] = null
  const steps = Array.from({ length: ACROSS }, (_, index) => index)
  const lines = [...steps.map((row) => steps.map((x) => row * ACROSS + x)), ...steps.map((column) => steps.map((y) => y * ACROSS + column))].filter((line) =>
    line.every((square) => game.board[square] !== null),
  )
  const squares = [...new Set(lines.flat())].map((square) => ({ square, color: game.board[square]! }))
  for (const { square } of squares) game.board[square] = null
  game.row = lines.length ? game.row + 1 : 0
  const points = piece.length + lines.length ** 2 * 10 * game.row
  game.points += points
  if (game.hand.every((held) => !held)) deal(game, random)
  return { lines: lines.length, squares, points }
}
