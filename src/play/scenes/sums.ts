import { ease, TAU } from "@/lib/rules/angles"
import { CHIPS, dealSum, SUMS_LIMIT, total } from "@/lib/rules/sums"
import { BRIGHT, type Canvas, DARK, disc, text, timeBar } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const Y = 170
const [AROUND, CHIP, GOAL] = [108, 25, 48]
const TURN = TAU / CHIPS
const LIMIT = SUMS_LIMIT / 1000
/** How long a solved sum or one that went too high stays, in seconds. */
const HOLD = 0.4

export class Sums extends Scene {
  private solved = 0
  private sum = dealSum(0, this.random)
  private chosen: number[] = []
  /** How far each ball has moved to the middle, from 0 to 1. */
  private near: number[] = Array(CHIPS).fill(0)
  private held = 0
  private row = 0
  private born = 0

  private get reached(): number {
    return total(this.sum.values, this.chosen)
  }

  step(seconds: number): void {
    const done = this.reached === this.sum.target
    this.near = this.near.map((near, chip) => near + ((this.chosen.includes(chip) ? (done ? 1.6 : 0.55) : 0) - near) * Math.min(1, seconds * 14))
    if (this.reached >= this.sum.target) {
      this.held += seconds
      if (this.held > HOLD) {
        this.held = 0
        this.chosen = []
        if (done) {
          this.sum = dealSum(this.solved, this.random)
          this.near.fill(0)
          this.born = this.time
        }
      }
    }
    if (this.time >= LIMIT) this.end({ found: this.solved })
  }

  private spot(chip: number): [x: number, y: number] {
    const angle = chip * TURN - Math.PI / 2
    const away = AROUND - 45 * Math.min(1.6, this.near[chip]!)
    return [MIDDLE + Math.cos(angle) * away, Y + Math.sin(angle) * away]
  }

  down(x: number, y: number): void {
    if (this.over || this.reached >= this.sum.target) return
    const chip = this.near.findIndex((_, index) => {
      const [cx, cy] = this.spot(index)
      return Math.hypot(cx - x, cy - y) < CHIP + 3
    })
    if (chip < 0) return
    const taken = this.chosen.includes(chip)
    this.chosen = taken ? this.chosen.filter((other) => other !== chip) : [...this.chosen, chip]
    note(taken ? 0 : 3 + this.chosen.length * 2, { length: 0.12 })
    if (this.reached > this.sum.target) {
      this.row = 0
      this.shake(8)
      note(-5, { kind: "sawtooth", length: 0.2, loud: 0.07 })
    }
    if (this.reached !== this.sum.target) return
    this.solved++
    this.row++
    this.burst(MIDDLE, Y, BRIGHT[this.solved % BRIGHT.length]!, 34, 260)
    for (let up = 0; up < 3; up++) note(5 + Math.min(this.row, 6) + up * 2, { length: 0.25, after: up * 0.06 })
    if (this.row > 1) this.say(`${this.row} in a row`, MIDDLE, 92, DARK, 18)
  }

  draw(c: Canvas): void {
    const { target, values } = this.sum
    const { reached } = this
    const color = reached === target ? "#1fa855" : reached > target ? "#ff2d40" : DARK
    disc(c, MIDDLE, Y, 146, "rgb(255 255 255 / 45%)")
    disc(c, MIDDLE, Y, GOAL, "#fff")
    const grown = ease((this.time - this.born) / 0.22)
    for (const [chip, value] of values.entries()) {
      const [x, y] = this.spot(chip)
      const chosen = this.chosen.includes(chip)
      const radius = CHIP * (0.3 + 0.7 * grown) * (chosen ? 0.9 : 1)
      disc(c, x, y + 2.5, radius, "rgb(20 60 60 / 18%)")
      disc(c, x, y, radius, chosen ? DARK : BRIGHT[chip % BRIGHT.length]!)
      disc(c, x - radius * 0.34, y - radius * 0.4, radius * 0.24, "rgb(255 255 255 / 40%)")
      text(c, value, x, y, 21 * grown, "#fff")
    }
    text(c, target, MIDDLE, Y - (reached && reached !== target ? 7 : 0), 40, color)
    if (reached && reached !== target) text(c, reached, MIDDLE, Y + 24, 15, color)
    timeBar(c, 1 - this.time / LIMIT, DARK, "rgb(0 0 0 / 12%)")
    text(c, this.solved, 16, 34, 20, DARK, "left")
  }
}
