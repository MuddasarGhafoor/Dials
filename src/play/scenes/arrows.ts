import { type Arrow, BOARDS, isFree, makeArrows, PENALTY } from "@/lib/rules/arrows"
import { BRIGHT, type Canvas, corner, DARK, disc, line, type Point, shape, stopwatch, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note, thud } from "@/play/sound"

interface Shown extends Arrow {
  color: string
  /** How far it has flown, once it is free. */
  gone: number
  leaving: boolean
  /** Shakes after a click while it is blocked, from 1 down to 0. */
  bump: number
}

const [LEFT, TOP, WIDTH] = [24, 40, 272]

export class Arrows extends Scene {
  private readonly boards = BOARDS.map((across) => makeArrows(across, this.random))
  private board = 0
  private arrows = this.show()
  private row = 0
  private mistakes = 0

  private show(): Shown[] {
    return this.boards[this.board]!.map((arrow, index) => ({ ...arrow, color: BRIGHT[index % BRIGHT.length]!, gone: 0, leaving: false, bump: 0 }))
  }
  private get across(): number {
    return BOARDS[this.board]!
  }
  private get waiting(): Shown[] {
    return this.arrows.filter(({ leaving }) => !leaving)
  }

  step(seconds: number): void {
    this.rest(seconds)
    if (this.arrows.length) return
    if (this.board + 1 === BOARDS.length) return this.solve(this.mistakes)
    this.board++
    this.arrows = this.show()
    this.say(`Board ${this.board + 1}`, MIDDLE, 170, DARK, 34)
    note(12, { length: 0.35 })
  }

  rest(seconds: number): void {
    for (const arrow of this.arrows) {
      if (arrow.leaving) arrow.gone += seconds * (260 + arrow.gone * 5)
      arrow.bump = Math.max(0, arrow.bump - seconds * 3)
    }
    this.arrows = this.arrows.filter(({ gone }) => gone < 560)
  }

  down(x: number, y: number): void {
    const square = WIDTH / this.across
    const [across, down] = [Math.floor((x - LEFT) / square), Math.floor((y - TOP) / square)]
    const arrow = this.waiting.find(({ squares }) => squares.some(([ax, ay]) => ax === across && ay === down))
    if (!arrow || this.over) return
    if (isFree(arrow, this.waiting, this.across)) {
      arrow.leaving = true
      note(++this.row % 15, { length: 0.14 })
      return
    }
    arrow.bump = 1
    this.row = 0
    this.mistakes++
    this.extra += PENALTY
    this.shake(7)
    this.say(`+${PENALTY} s`, x, y - 10, "#e01030", 22)
    thud()
  }

  draw(c: Canvas): void {
    const { across } = this
    const square = WIDTH / across
    const at = ([x, y]: [number, number]): Point => [LEFT + (x + 0.5) * square, TOP + (y + 0.5) * square]
    for (let spot = 0; spot < across * across; spot++) disc(c, ...at([spot % across, Math.floor(spot / across)]), 1.6, "rgb(40 60 120 / 18%)")
    for (const arrow of this.arrows) this.arrow(c, arrow, arrow.squares.map(at), square)
    corner(c, stopwatch(this.spent), DARK)
    text(c, `${this.board + 1} of ${BOARDS.length}`, 304, 23, 16, DARK, "right")
  }

  /** The body follows the way it lies on, and then straight on out of the board. */
  private arrow(c: Canvas, { way, color, gone, bump }: Shown, points: Point[], square: number): void {
    const head = points.at(-1)!
    const long = (points.length - 1) * square
    const track: Point[] = [...points, [head[0] + way[0] * 900, head[1] + way[1] * 900]]
    const along = (distance: number): { x: number; y: number; part: number } => {
      let left = distance
      for (let part = 0; ; part++) {
        const [[x1, y1], [x2, y2]] = [track[part]!, track[part + 1]!]
        const length = Math.hypot(x2 - x1, y2 - y1)
        if (left <= length || part === track.length - 2) return { x: x1 + ((x2 - x1) * left) / length, y: y1 + ((y2 - y1) * left) / length, part }
        left -= length
      }
    }
    const [tail, tip] = [along(gone), along(gone + long + Math.max(0, Math.sin(bump * 14)) * bump * 5)]
    const tone = bump ? "#ff2d40" : color
    const body: Point[] = [[tail.x, tail.y], ...track.slice(tail.part + 1, tip.part + 1), [tip.x, tip.y]]
    const thick = Math.min(8, square * 0.25)
    line(c, body, tone, thick)
    const [[x1, y1], [x2, y2]] = [track[tip.part]!, track[tip.part + 1]!]
    c.save()
    c.translate(tip.x, tip.y)
    c.rotate(Math.atan2(y2 - y1, x2 - x1))
    c.lineWidth = thick / 2
    c.strokeStyle = tone
    shape(c, [[thick * 1.4, 0], [-thick * 0.2, -thick * 1.15], [-thick * 0.2, thick * 1.15]], tone)
    c.stroke()
    c.restore()
  }
}
