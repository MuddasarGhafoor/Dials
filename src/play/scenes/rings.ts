import { clamp, ease, TAU } from "@/lib/rules/angles"
import { makeRings, pick, PLAY_HUB, position, RIM, ringCount, scatter, TIME_LIMIT } from "@/lib/rules/rings"
import { type Canvas, disc, hoop, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note, thud } from "@/play/sound"

const RADIUS = 152
const LIMIT = TIME_LIMIT / 1000
const HUES = [205, 265, 320, 25, 165]
/** Numbers found faster than this, in seconds, count as a row. */
const QUICK = 1.8
const GOLD = "#ffd43b"

export class Rings extends Scene {
  private readonly cells = scatter(this.stage.level, this.random)
  private readonly rings = makeRings(ringCount(this.stage.level), PLAY_HUB)
  private next = 1
  private mistakes = 0
  private turned = 0
  private foundAt = 0
  private row = 0
  private hit = { value: 0, at: -9 }
  private miss = { value: 0, at: -9 }
  private readonly size = Math.min((this.rings[0]!.outer - this.rings[0]!.inner) * RADIUS * 0.5, 17)

  step(seconds: number): void {
    this.turned += seconds
    if (this.time >= LIMIT) this.finish()
  }
  rest(seconds: number): void {
    this.turned += seconds * 0.15
  }
  private finish(): void {
    const found = this.next - 1
    const cleared = found === this.cells.length
    if (cleared) this.party()
    else thud()
    this.end({ found, mistakes: this.mistakes, cleared }, cleared ? 1 : 1.6)
  }

  private spot(value: number): { x: number; y: number; hue: number } {
    const cell = this.cells.find((other) => other.value === value)!
    const { x, y } = position(cell, this.rings, this.turned)
    return { x: MIDDLE + x * RADIUS, y: MIDDLE + y * RADIUS, hue: HUES[cell.ring]! }
  }

  down(x: number, y: number): void {
    if (this.over) return
    // Small numbers can still be hit easily.
    const reach = Math.max(12, this.size * 1.1) / RADIUS
    const cell = pick(this.cells, this.rings, this.turned, this.next, { x: (x - MIDDLE) / RADIUS, y: (y - MIDDLE) / RADIUS }, reach)
    if (!cell) return
    if (cell.value !== this.next) {
      this.mistakes++
      this.row = 0
      this.miss = { value: cell.value, at: this.time }
      return note(-5, { kind: "sine", length: 0.15 })
    }
    this.row = this.time - this.foundAt < QUICK ? this.row + 1 : 0
    this.foundAt = this.time
    this.hit = { value: cell.value, at: this.time }
    const { x: hitX, y: hitY, hue } = this.spot(cell.value)
    this.burst(hitX, hitY, `hsl(${hue} 95% 70%)`, 10 + this.row * 2, 140)
    note(3 + (this.next % 5) + Math.min(this.row, 10), { length: 0.2 })
    if (this.row > 1) this.say(`x${this.row}`, hitX, hitY - 10, GOLD, 18)
    this.next++
    if (this.next > this.cells.length) this.finish()
  }

  draw(c: Canvas): void {
    const left = clamp(1 - this.spent / LIMIT)
    for (const [index, { inner, outer, mid }] of this.rings.entries()) {
      const hue = HUES[index]!
      hoop(c, MIDDLE, MIDDLE, mid * RADIUS, `hsl(${hue} 80% 58% / 34%)`, (outer - inner) * RADIUS)
      hoop(c, MIDDLE, MIDDLE, outer * RADIUS, `hsl(${hue} 90% 75% / 55%)`, 1)
    }
    disc(c, MIDDLE, MIDDLE, PLAY_HUB * RADIUS, "rgb(8 10 40 / 55%)")
    c.lineCap = "round"
    const hurry = left * LIMIT <= 10 && !this.over
    if (left > 0) hoop(c, MIDDLE, MIDDLE, ((RIM + 0.995) / 2) * RADIUS + 2, hurry ? "#ff5a6e" : GOLD, 4, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(left, 0.001))

    for (const { value } of this.cells) this.number(c, value)
    if (this.next <= this.cells.length) {
      text(c, this.next, MIDDLE, MIDDLE - 5, 36, "#fff")
      text(c, `${Math.ceil(left * LIMIT)} s`, MIDDLE, MIDDLE + 21, 12, hurry ? "#ff8a98" : "rgb(255 255 255 / 80%)")
    }
  }

  private number(c: Canvas, value: number): void {
    const spot = this.spot(value)
    if (value < this.next) {
      disc(c, spot.x, spot.y, this.size * 0.12, "rgb(255 255 255 / 45%)")
      const part = value === this.hit.value ? (this.time - this.hit.at) / 0.32 : 1
      if (part < 1) hoop(c, spot.x, spot.y, this.size * (0.8 + part * 1.4), `rgb(255 212 59 / ${1 - part})`, 3)
      return
    }
    const part = value === this.miss.value ? (this.time - this.miss.at) / 0.42 : 1
    const shaking = part < 1 ? Math.sin(part * Math.PI * 6) * 3 * (1 - ease(part)) : 0
    if (this.over && value === this.next) disc(c, spot.x, spot.y, this.size * 1.1, "#ff4d5e")
    text(c, value, spot.x + shaking, spot.y, this.size, part < 1 ? "#ff8a98" : "#fff")
  }
}

