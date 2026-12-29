import { ACROSS, canPut, isStuck, type Piece, putPiece, sizeOf, startBlocks } from "@/lib/rules/blocks"
import { grouped } from "@/lib/stats"
import { BRIGHT, box, type Canvas, text, tile } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const SQUARE = 25
const [LEFT, TOP] = [60, 34]
const SMALL = 16
const [HAND_X, HAND_Y, HAND_GAP] = [70, 278, 90]
/** A held piece floats above the pointer, so the hand does not cover it. */
const LIFT = 46

export class Blocks extends Scene {
  private game = startBlocks(BRIGHT.length, this.random)
  private held: { hand: number; x: number; y: number } | null = null

  down(x: number, y: number): void {
    const hand = Math.floor((x - 25) / HAND_GAP)
    if (y > 240 && this.game.hand[hand]) this.held = { hand, x, y: y - LIFT }
  }
  move(x: number, y: number): void {
    if (this.held) Object.assign(this.held, { x, y: y - LIFT })
  }
  up(): void {
    if (!this.held || this.over) return
    const { hand } = this.held
    const { piece } = this.game.hand[hand]!
    const [x, y] = this.under(piece)
    this.held = null
    if (canPut(this.game, piece, x, y)) this.put(hand, x, y)
    else note(-4, { kind: "sine", length: 0.1 })
  }

  private put(hand: number, x: number, y: number): void {
    const { lines, squares } = putPiece(this.game, hand, x, y, this.random)
    note(3, { length: 0.08 })
    for (const { square, color } of squares) {
      this.burst(LEFT + ((square % ACROSS) + 0.5) * SQUARE, TOP + (Math.floor(square / ACROSS) + 0.5) * SQUARE, BRIGHT[color]!, 5, 150)
    }
    if (lines) {
      const { row } = this.game
      this.shake(3 + lines * 3)
      this.say(row > 1 ? `Combo x${row}` : lines > 1 ? `${lines} lines!` : "Nice!", MIDDLE, 110, "#fff", 22 + lines * 4)
      for (let up = 0; up < 3; up++) note(5 + row * 2 + up * 2, { length: 0.25, after: up * 0.07 })
    }
    if (isStuck(this.game)) this.end({ found: this.game.points }, 1.1)
  }

  /** The square under the upper left corner of the held piece. */
  private under(piece: Piece): [x: number, y: number] {
    const [width, height] = sizeOf(piece)
    const { x, y } = this.held!
    return [Math.round((x - (width * SQUARE) / 2 - LEFT) / SQUARE), Math.round((y - (height * SQUARE) / 2 - TOP) / SQUARE)]
  }

  private piece(c: Canvas, piece: Piece, x: number, y: number, side: number, color: string): void {
    const [width, height] = sizeOf(piece)
    for (const [px, py] of piece) tile(c, x + (px - width / 2) * side, y + (py - height / 2) * side, side, color)
  }

  draw(c: Canvas): void {
    const { board, hand, points } = this.game
    box(c, LEFT - 5, TOP - 5, ACROSS * SQUARE + 10, ACROSS * SQUARE + 10, 12, "rgb(0 0 0 / 28%)")
    for (const [square, color] of board.entries()) {
      const [x, y] = [LEFT + (square % ACROSS) * SQUARE, TOP + Math.floor(square / ACROSS) * SQUARE]
      if (color === null) box(c, x + 1, y + 1, SQUARE - 2, SQUARE - 2, 4, "rgb(255 255 255 / 6%)")
      else tile(c, x, y, SQUARE, BRIGHT[color]!)
    }
    for (const [index, held] of hand.entries()) {
      if (held && this.held?.hand !== index) this.piece(c, held.piece, HAND_X + index * HAND_GAP, HAND_Y, SMALL, BRIGHT[held.color]!)
    }
    if (this.held) {
      const { piece, color } = hand[this.held.hand]!
      const [x, y] = this.under(piece)
      if (canPut(this.game, piece, x, y)) {
        for (const [px, py] of piece) box(c, LEFT + (x + px) * SQUARE + 1, TOP + (y + py) * SQUARE + 1, SQUARE - 2, SQUARE - 2, 5, "rgb(255 255 255 / 35%)")
      }
      this.piece(c, piece, this.held.x, this.held.y, SQUARE, BRIGHT[color]!)
    }
    text(c, grouped(points), MIDDLE, 16, 21, "#fff")
  }
}
