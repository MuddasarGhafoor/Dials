import { cut, type Cut, makeShapes, SLICES, tenths } from "@/lib/rules/close"
import { type Canvas, DARK, disc, line, type Point, text, tries } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note } from "@/play/sound"

const Y = 148
const SHOWN = 1.25

export class Slice extends Scene {
  private readonly shapes = makeShapes(this.random)
  private readonly hue = Math.random() * 360
  private line: [from: Point, to: Point] | null = null
  private cut: Cut | null = null
  private shown = 0
  private percents: number[] = []

  step(seconds: number): void {
    if (!this.cut) return
    this.shown += seconds
    if (this.shown < SHOWN || this.over) return
    this.cut = null
    this.shown = 0
  }
  rest(seconds: number): void {
    this.shown += seconds
  }

  /** The shape on screen, also while its halves are shown. */
  private get index(): number {
    return Math.min(this.cut ? this.percents.length - 1 : this.percents.length, SLICES - 1)
  }

  down(x: number, y: number): void {
    if (!this.cut && !this.over) this.line = [[x - MIDDLE, y - Y], [x - MIDDLE, y - Y]]
  }
  move(x: number, y: number): void {
    if (this.line) this.line[1] = [x - MIDDLE, y - Y]
  }
  up(): void {
    if (!this.line) return
    const [from, to] = this.line
    this.line = null
    const made = cut(this.shapes[this.index]!, from, to)
    if (!made) return this.say("Cut right through it", MIDDLE, 90, DARK, 18)
    this.cut = made
    this.percents.push(made.percent)
    for (let spot = 0; spot <= 12; spot++) {
      const part = spot / 12
      this.burst(MIDDLE + from[0] + (to[0] - from[0]) * part, Y + from[1] + (to[1] - from[1]) * part, `hsl(${this.hue + (spot % 4) * 40} 85% 65%)`, 2, 90)
    }
    note(9, { length: 0.12 })
    if (made.percent > 97) cheer()
    if (this.percents.length === SLICES) this.end({ found: tenths(this.percents) }, SHOWN)
  }

  private part(c: Canvas, points: Point[], way: number): void {
    const gap = way * 20 * (1 - Math.exp(-this.shown * 7))
    const [ax, ay] = this.cut?.away ?? [0, 0]
    const hue = this.hue + this.index * 70
    c.save()
    c.translate(MIDDLE + ax * gap, Y + ay * gap)
    c.beginPath()
    for (const point of points) c.lineTo(...point)
    c.closePath()
    c.shadowColor = "rgb(80 30 60 / 25%)"
    c.shadowBlur = 20
    c.shadowOffsetY = 8
    c.fillStyle = `hsl(${hue} 85% 70%)`
    c.fill()
    c.shadowColor = "transparent"
    c.clip()
    // Layers of colored sand.
    for (let layer = 0; layer < 12; layer++) {
      c.fillStyle = `hsl(${hue + (layer % 4) * 40} 85% ${66 + (layer % 3) * 6}%)`
      c.beginPath()
      for (let x = -160; x <= 160; x += 16) c.lineTo(x, -130 + layer * 24 + Math.sin(x / 34 + layer) * 6)
      c.lineTo(160, 160)
      c.lineTo(-160, 160)
      c.fill()
    }
    c.restore()
  }

  draw(c: Canvas): void {
    if (this.cut) {
      const { halves, share, percent } = this.cut
      this.part(c, halves[0], 1)
      this.part(c, halves[1], -1)
      const first = Math.round(share)
      text(c, `${first} | ${100 - first}`, MIDDLE, 19, 25, DARK)
      if (percent > 97) text(c, percent > 99 ? "Perfect halves" : "So close", MIDDLE, 43, 13, DARK)
    } else this.part(c, this.shapes[this.index]!, 0)
    if (this.line) {
      const [from, to] = this.line.map(([x, y]): Point => [MIDDLE + x, Y + y]) as [Point, Point]
      c.setLineDash([7, 6])
      line(c, [from, to], DARK, 2.5)
      c.setLineDash([])
      disc(c, ...to, 5, DARK)
    }
    tries(c, this.percents, SLICES, DARK)
  }
}
