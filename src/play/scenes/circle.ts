import { clamp } from "@/lib/rules/angles"
import { CIRCLES, draw as add, isNearlyClosed, startStroke, tenths } from "@/lib/rules/close"
import { type Canvas, disc, hoop, line, text, tries } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note } from "@/play/sound"

const Y = 146
const SHOWN = 1.3

export class Circle extends Scene {
  private stroke = startStroke()
  private drawing = false
  /** Seconds since the circle was closed, while it is shown. */
  private shown = 0
  private percents: number[] = []

  step(seconds: number): void {
    if (!this.shown) return
    this.shown += seconds
    if (this.shown < SHOWN || this.over) return
    this.shown = 0
    this.stroke = startStroke()
  }

  down(x: number, y: number): void {
    if (this.shown || this.over) return
    this.stroke = startStroke()
    this.drawing = true
    this.move(x, y)
  }
  move(x: number, y: number): void {
    if (!this.drawing) return
    if (add(this.stroke, x - MIDDLE, y - Y)) return this.close()
    if (this.stroke.points.length % 7 === 0) note(Math.round(this.stroke.percent / 6), { kind: "sine", length: 0.05, loud: 0.04 })
  }
  up(): void {
    if (!this.drawing) return
    if (isNearlyClosed(this.stroke)) return this.close()
    this.drawing = false
    this.stroke = startStroke()
    this.say("Go all the way around", MIDDLE, 40, "#fff", 18)
  }

  private close(): void {
    const { percent, points } = this.stroke
    this.drawing = false
    this.shown = 0.001
    this.percents.push(percent)
    if (percent > 90) {
      for (const { x, y } of points.filter((_, index) => index % 6 === 0)) this.burst(MIDDLE + x, Y + y, "#30d158", 2, 90)
      cheer()
    } else note(4, { length: 0.3 })
    if (percent > 95) this.say("Almost perfect", MIDDLE, 40, "#fff", 22)
    if (this.percents.length === CIRCLES) this.end({ found: tenths([Math.max(...this.percents)]) }, SHOWN)
  }

  draw(c: Canvas): void {
    const { points, mean, percent } = this.stroke
    disc(c, MIDDLE, Y, 5, "#fff")
    if (this.shown) hoop(c, MIDDLE, Y, mean, "rgb(255 255 255 / 30%)", 2)
    for (const [index, { x, y, radius }] of points.entries()) {
      const next = points[index + 1]
      if (!next) break
      const off = clamp((Math.abs(radius - mean) / mean) * 9)
      line(c, [[MIDDLE + x, Y + y], [MIDDLE + next.x, Y + next.y]], `hsl(${135 * (1 - off)} 85% 58%)`, 7)
    }
    if (points.length > 5) text(c, `${percent.toFixed(1)}%`, MIDDLE, Y + 32, 26, "#fff")
    else if (!this.over) text(c, "Start anywhere", MIDDLE, Y + 30, 15, "rgb(255 255 255 / 75%)")
    tries(c, this.percents, CIRCLES, "#fff")
  }
}
