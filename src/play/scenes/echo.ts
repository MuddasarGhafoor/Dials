import { mod, TAU } from "@/lib/rules/angles"
import { FIELDS, firstSteps, longer } from "@/lib/rules/echo"
import { type Canvas, disc, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note, thud } from "@/play/sound"

const TURN = TAU / FIELDS
const [INNER, OUTER] = [66, 146]
const HUES = [350, 22, 46, 130, 172, 205, 262, 315]
const WAIT = 0.6

/** Every field has its own color and its own note. */
export class Echo extends Scene {
  private steps = firstSteps(this.random)
  /** How many steps were repeated, or nothing while they are shown. */
  private at: number | null = null
  private since = 0
  /** How much each field shines, from 1 down to 0. */
  private light: number[] = Array(FIELDS).fill(0)
  private wrong = -1

  /** Seconds from one step to the next. Long rows go faster. */
  private get pace(): number {
    return Math.max(0.3, 0.58 - this.steps.length * 0.025)
  }

  step(seconds: number): void {
    this.rest(seconds)
    if (this.at !== null) return
    const before = Math.floor((this.since - WAIT) / this.pace)
    this.since += seconds
    const now = Math.floor((this.since - WAIT) / this.pace)
    if (now === before || now < 0) return
    if (now < this.steps.length) this.shine(this.steps[now]!)
    else this.at = 0
  }
  rest(seconds: number): void {
    this.light = this.light.map((light) => Math.max(0, light - seconds * 3))
  }

  private shine(field: number): void {
    this.light[field] = 1
    note(field + 2, { length: 0.35, loud: 0.14 })
  }

  down(x: number, y: number): void {
    const [dx, dy] = [x - MIDDLE, y - MIDDLE]
    const far = Math.hypot(dx, dy)
    if (this.at === null || this.over || far < INNER - 6 || far > OUTER + 10) return
    const field = Math.floor(mod(Math.atan2(dy, dx) + Math.PI / 2, TAU) / TURN)
    if (field !== this.steps[this.at]) {
      this.wrong = field
      this.light[this.steps[this.at]!] = 2.6
      this.shake(12)
      thud()
      return this.end({ found: this.steps.length > 3 ? this.steps.length - 1 : 0, mistakes: 1 }, 1.3)
    }
    this.shine(field)
    const middle = (field + 0.5) * TURN - Math.PI / 2
    this.burst(MIDDLE + Math.cos(middle) * 108, MIDDLE + Math.sin(middle) * 108, `hsl(${HUES[field]} 95% 70%)`, 8, 130)
    this.at++
    if (this.at < this.steps.length) return
    this.say(["Good", "Great", "Wow", "Amazing"][Math.min(3, Math.floor((this.steps.length - 3) / 2))]!, MIDDLE, 118, "#fff", 22)
    this.at = null
    this.since = 0
    this.steps = longer(this.steps, this.random)
  }

  draw(c: Canvas): void {
    for (let field = 0; field < FIELDS; field++) {
      const light = Math.min(1, this.light[field]!)
      const middle = (field + 0.5) * TURN - Math.PI / 2
      const [from, to] = [middle - TURN / 2 + 0.03, middle + TURN / 2 - 0.03]
      const out = light * 7
      c.save()
      c.translate(Math.cos(middle) * out, Math.sin(middle) * out)
      c.beginPath()
      c.arc(MIDDLE, MIDDLE, OUTER, from, to)
      c.arc(MIDDLE, MIDDLE, INNER, to - 0.02, from + 0.02, true)
      c.closePath()
      const color = field === this.wrong ? "#5b5f77" : `hsl(${HUES[field]} ${70 + light * 25}% ${42 + light * 28}%)`
      c.shadowColor = color
      c.shadowBlur = light * 44
      c.fillStyle = c.strokeStyle = color
      c.lineWidth = 6
      c.lineJoin = "round"
      c.fill()
      c.stroke()
      c.restore()
    }
    disc(c, MIDDLE, MIDDLE, INNER - 14, "rgb(255 255 255 / 10%)")
    text(c, this.steps.length, MIDDLE, MIDDLE - 9, 40, "#fff")
    text(c, this.at === null ? "Watch" : "Your turn", MIDDLE, MIDDLE + 23, 14, "rgb(255 255 255 / 85%)")
  }
}
