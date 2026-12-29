import { isSolved, makePath, reach, SIDE as ACROSS, SQUARES } from "@/lib/rules/path"
import { box, type Canvas, corner, DARK, disc, line, type Point, stopwatch, text } from "@/play/draw"
import { Scene } from "@/play/scene"
import { note } from "@/play/sound"

const SQUARE = 44
const [LEFT, TOP] = [28, 42]
const middle = (square: number): Point => [LEFT + ((square % ACROSS) + 0.5) * SQUARE, TOP + (Math.floor(square / ACROSS) + 0.5) * SQUARE]
const hue = (index: number): number => (190 + index * 7) % 360

export class Path extends Scene {
  private readonly path = makePath(this.random)
  private line: number[] = []
  private held = false
  /** Seconds since the end, for the light that runs along the line. */
  private since = 0

  rest(seconds: number): void {
    this.since += seconds
  }

  private squareAt(x: number, y: number): number | null {
    const [across, down] = [Math.floor((x - LEFT) / SQUARE), Math.floor((y - TOP) / SQUARE)]
    return across < 0 || down < 0 || across >= ACROSS || down >= ACROSS ? null : down * ACROSS + across
  }

  private change(next: number[]): void {
    if (next === this.line || next.join() === this.line.join()) return
    const last = next.at(-1)!
    if (next.length > this.line.length) {
      note(next.length / 2, { length: 0.12, loud: 0.08 })
      if (this.path.stops.has(last)) {
        this.burst(...middle(last), `hsl(${hue(next.length)} 95% 70%)`, 14, 150)
        note(next.length / 2 + 4, { length: 0.25, after: 0.04 })
      }
    } else note(-2, { kind: "sine", length: 0.07, loud: 0.06 })
    this.line = next
    if (!isSolved(next)) return
    this.held = false
    this.solve()
  }

  down(x: number, y: number): void {
    const square = this.squareAt(x, y)
    if (square === null || this.over) return
    this.held = true
    // On the line it is cut there, on the 1 it starts, and anywhere else it goes on if it can.
    if (this.line.includes(square)) this.change(this.line.slice(0, this.line.indexOf(square) + 1))
    else this.change(this.path.stops.get(square) === 1 ? [square] : reach(this.line, square, this.path))
  }
  move(x: number, y: number): void {
    const square = this.squareAt(x, y)
    if (this.held && square !== null) this.change(reach(this.line, square, this.path))
  }
  up(): void {
    this.held = false
  }

  draw(c: Canvas): void {
    for (let square = 0; square < SQUARES; square++) {
      const [x, y] = middle(square)
      box(c, x - SQUARE / 2 + 1.2, y - SQUARE / 2 + 1.2, SQUARE - 2.4, SQUARE - 2.4, 9, "rgb(255 255 255 / 9%)")
    }
    const lit = this.over ? this.since * 45 : -9
    for (const [index, square] of this.line.entries()) {
      const near = Math.max(0, 1 - Math.abs(index - lit) / 5)
      const color = `hsl(${hue(index)} 92% ${62 + near * 33}%)`
      const before = this.line[index - 1]
      if (before === undefined) disc(c, ...middle(square), 11, color)
      else line(c, [middle(before), middle(square)], color, 22)
    }
    const reached = this.line.filter((square) => this.path.stops.has(square)).length
    for (const [square, number] of this.path.stops) {
      const [x, y] = middle(square)
      const waits = number === reached + 1 && !this.over
      if (waits) disc(c, x, y, 16 + 2 * Math.sin(this.time * 6), "rgb(255 212 59 / 45%)")
      disc(c, x, y, 13.5, waits ? "#ffd43b" : "#fff")
      text(c, number, x, y, 15.9, DARK)
    }
    corner(c, stopwatch(this.spent), "#fff")
  }
}
