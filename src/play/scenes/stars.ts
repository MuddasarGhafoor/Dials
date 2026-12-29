import { ease } from "@/lib/rules/angles"
import { clash, isSolved, makeStars, SIDE as ACROSS } from "@/lib/rules/stars"
import { type Canvas, corner, DARK, disc, type Point, shape, starPoints, stopwatch } from "@/play/draw"
import { Scene } from "@/play/scene"
import { note } from "@/play/sound"

const SQUARE = 44
const [LEFT, TOP] = [28, 42]
const WIDTH = ACROSS * SQUARE
const ZONES = ["#ff9db0", "#8cc0ff", "#93e6a4", "#ffd76b", "#c3a6ff", "#7fe3e6"]
const middle = (square: number): Point => [LEFT + ((square % ACROSS) + 0.5) * SQUARE, TOP + (Math.floor(square / ACROSS) + 0.5) * SQUARE]

/** A dot is a note that no star goes there. */
type Mark = "dot" | "star" | undefined

export class Stars extends Scene {
  private readonly board = makeStars(this.random)
  private marks: Mark[] = Array.from({ length: ACROSS * ACROSS })
  /** When each square was last changed, for the way stars pop up. */
  private changed: number[] = this.marks.map(() => -9)
  /** Dots are drawn while the mouse is held. */
  private held = false
  private since = 0

  rest(seconds: number): void {
    this.since += seconds
  }

  private get stars(): number[] {
    return this.marks.flatMap((mark, square) => (mark === "star" ? [square] : []))
  }
  private squareAt(x: number, y: number): number | null {
    const [across, down] = [Math.floor((x - LEFT) / SQUARE), Math.floor((y - TOP) / SQUARE)]
    return across < 0 || down < 0 || across >= ACROSS || down >= ACROSS ? null : down * ACROSS + across
  }
  private put(square: number, mark: Mark): void {
    this.marks[square] = mark
    this.changed[square] = this.time
  }

  down(x: number, y: number): void {
    const square = this.squareAt(x, y)
    if (square === null || this.over) return
    const before = this.marks[square]
    this.held = before === undefined
    if (before === undefined) {
      this.put(square, "dot")
      return note(0, { kind: "sine", length: 0.06, loud: 0.08 })
    }
    if (before === "star") return this.put(square, undefined)
    this.put(square, "star")
    note(4 + this.stars.length * 2, { length: 0.3 })
    this.burst(...middle(square), "#ffd43b", 12, 130)
    if (isSolved(this.board.zones, this.stars)) this.solve()
  }
  move(x: number, y: number): void {
    const square = this.held && !this.over ? this.squareAt(x, y) : null
    if (square === null || this.marks[square]) return
    this.put(square, "dot")
    note(0, { kind: "sine", length: 0.05, loud: 0.05 })
  }
  up(): void {
    this.held = false
  }

  draw(c: Canvas): void {
    const { zones } = this.board
    c.save()
    c.beginPath()
    c.roundRect(LEFT, TOP, WIDTH, WIDTH, 14)
    c.clip()
    for (const [square, zone] of zones.entries()) {
      const [x, y] = [LEFT + (square % ACROSS) * SQUARE, TOP + Math.floor(square / ACROSS) * SQUARE]
      c.fillStyle = ZONES[zone]!
      c.fillRect(x, y, SQUARE + 0.5, SQUARE + 0.5)
      c.strokeStyle = "rgb(30 20 60 / 13%)"
      c.lineWidth = 1
      c.strokeRect(x, y, SQUARE, SQUARE)
    }
    c.restore()

    // Thick lines wherever the color changes.
    c.strokeStyle = DARK
    c.lineWidth = 2.2
    c.lineCap = "round"
    c.beginPath()
    for (const [square, zone] of zones.entries()) {
      const [x, y] = [LEFT + (square % ACROSS) * SQUARE, TOP + Math.floor(square / ACROSS) * SQUARE]
      if (square % ACROSS < ACROSS - 1 && zones[square + 1] !== zone) {
        c.moveTo(x + SQUARE, y)
        c.lineTo(x + SQUARE, y + SQUARE)
      }
      if (square + ACROSS < zones.length && zones[square + ACROSS] !== zone) {
        c.moveTo(x, y + SQUARE)
        c.lineTo(x + SQUARE, y + SQUARE)
      }
    }
    c.roundRect(LEFT, TOP, WIDTH, WIDTH, 14)
    c.stroke()

    const { stars } = this
    for (const [square, mark] of this.marks.entries()) {
      const [x, y] = middle(square)
      if (mark === "dot") disc(c, x, y, 3.5, "rgb(30 20 60 / 50%)")
      if (mark !== "star") continue
      const wrong = stars.some((other) => other !== square && clash(zones, square, other))
      const age = this.time - this.changed[square]!
      const hop = this.over ? Math.max(0, Math.sin(this.since * 9 - stars.indexOf(square) * 0.7)) * Math.max(0, 1 - this.since * 0.6) * 9 : 0
      const size = 15.5 * (0.4 + 0.6 * ease(age / 0.14)) * (1 + 0.25 * Math.max(0, 1 - age / 0.3))
      shape(c, starPoints(x, y - hop + 1.5, size + 2.5), DARK)
      shape(c, starPoints(x, y - hop, size), wrong ? "#ff2d40" : "#ffd43b")
    }
    corner(c, stopwatch(this.spent), DARK)
  }
}
