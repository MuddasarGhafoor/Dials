import { ahead, LIVES, markWidth, moveHand, startSweep, stopHand } from "@/lib/rules/sweep"
import { type Canvas, disc, hoop, line, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note, thud } from "@/play/sound"

const [RADIUS, BAND] = [122, 38]
/** Degrees go to the right, starting at the top. */
const radians = (degrees: number): number => ((degrees - 90) * Math.PI) / 180
const EXACT = 3

export class Sweep extends Scene {
  private sweep = startSweep(this.random)
  private flash = 0
  private pop = 0
  private exact = 0

  step(seconds: number): void {
    this.flash = Math.max(0, this.flash - seconds * 4)
    this.pop = Math.max(0, this.pop - seconds * 5)
    if (moveHand(this.sweep, seconds, this.random)) this.missed()
  }

  private missed(): void {
    this.flash = 1
    this.exact = 0
    if (this.sweep.misses === LIVES) return this.fail(this.sweep.hits)
    this.shake(6)
    thud()
  }

  press(): void {
    if (this.over) return
    const [off, angle] = [Math.abs(ahead(this.sweep)), radians(this.sweep.angle)]
    if (!stopHand(this.sweep, this.random)) return this.missed()
    const [x, y] = [MIDDLE + Math.cos(angle) * RADIUS, MIDDLE + Math.sin(angle) * RADIUS]
    this.pop = 1
    this.exact = off < EXACT ? this.exact + 1 : 0
    this.burst(x, y, this.color(this.sweep.hits - 1), this.exact ? 26 : 12, this.exact ? 230 : 150)
    note(this.sweep.hits % 15, { length: 0.16 })
    if (this.exact) {
      note((this.sweep.hits % 15) + 4, { length: 0.25, after: 0.05 })
      this.say(this.exact > 1 ? `Perfect x${this.exact}` : "Perfect", MIDDLE, 116, "#fff", 18)
    }
  }

  private color = (hits: number): string => `hsl(${(190 + hits * 17) % 360} 95% 62%)`

  draw(c: Canvas): void {
    const { angle, mark, hits, misses } = this.sweep
    const color = this.color(hits)
    const half = markWidth(hits) / 2
    c.lineCap = "butt"
    hoop(c, MIDDLE, MIDDLE, RADIUS, this.flash ? `rgb(255 77 94 / ${0.2 + this.flash * 0.5})` : "rgb(255 255 255 / 12%)", BAND)
    c.shadowColor = color
    c.shadowBlur = 24
    hoop(c, MIDDLE, MIDDLE, RADIUS, color, BAND, radians(mark - half), radians(mark + half))
    c.shadowBlur = 0
    const at = (radius: number): [number, number] => [MIDDLE + Math.cos(radians(angle)) * radius, MIDDLE + Math.sin(radians(angle)) * radius]
    line(c, [at(RADIUS - BAND / 2 - 5), at(RADIUS + BAND / 2 + 5)], "#fff", 6)
    text(c, hits, MIDDLE, MIDDLE - 6, 60 + this.pop * 12, "#fff")
    for (let life = 0; life < LIVES; life++) disc(c, MIDDLE + (life - 1) * 17, MIDDLE + 42, 4.5, life < LIVES - misses ? "#ff5a6e" : "rgb(255 255 255 / 22%)")
  }
}
