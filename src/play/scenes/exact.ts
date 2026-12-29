import { clamp, ease, TAU } from "@/lib/rules/angles"
import { accuracy, makeTimes, STOPS, tenths } from "@/lib/rules/close"
import { type Canvas, hoop, line, text, tries } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note } from "@/play/sound"

const Y = 146
const GOLD = "#ffd43b"
const READY = 1.4
const SHOWN = 1.6
/** The numbers fade out between these seconds. */
const [FADES, GONE] = [1, 1.8]

export class Exact extends Scene {
  private readonly goals = makeTimes(this.random)
  private moment: "ready" | "runs" | "shown" = "ready"
  /** The round's time when this moment began. */
  private began = 0
  private stopped = 0
  private percents: number[] = []

  private get goal(): number {
    return this.goals[Math.min(this.moment === "shown" ? this.percents.length - 1 : this.percents.length, STOPS - 1)]!
  }
  private get since(): number {
    return this.time - this.began
  }

  step(): void {
    if (this.moment === "ready" && this.since > READY) this.go("runs", this.began + READY)
    else if (this.moment === "runs" && this.since > this.goal * 1.7) this.press()
    else if (this.moment === "shown" && this.since > SHOWN && !this.over) this.go("ready", this.time)
  }

  private go(moment: typeof this.moment, began: number): void {
    this.moment = moment
    this.began = began
    if (moment === "runs") note(5, { length: 0.12 })
  }

  press(): void {
    if (this.moment !== "runs" || this.since < 0.4) return
    this.stopped = this.since
    const percent = accuracy(this.stopped, this.goal)
    this.percents.push(percent)
    this.go("shown", this.time)
    if (percent > 97) {
      this.burst(MIDDLE, Y, GOLD, 40, 280)
      cheer()
    } else note(3, { length: 0.35 })
    if (this.percents.length === STOPS) this.end({ found: tenths(this.percents) }, SHOWN)
  }

  draw(c: Canvas): void {
    for (let mark = 0; mark < 60; mark++) {
      const angle = (mark / 60) * TAU - Math.PI / 2
      const big = mark % 15 === 0
      const [x, y] = [Math.cos(angle), Math.sin(angle)]
      const inner = big ? 108 : 114
      line(c, [[MIDDLE + x * 123, Y + y * 123], [MIDDLE + x * inner, Y + y * inner]], big ? "#fff" : "rgb(255 255 255 / 35%)", big ? 4 : 2)
    }
    const { goal, since, moment } = this
    if (moment === "ready") {
      text(c, "Stop at", MIDDLE, Y - 36, 17, "rgb(255 255 255 / 85%)")
      text(c, `${goal.toFixed(2)} s`, MIDDLE, Y + 4, 44, GOLD)
    } else {
      const seconds = moment === "shown" ? this.stopped : since
      const seen = moment === "shown" ? 1 : 1 - ease((since - FADES) / (GONE - FADES))
      c.globalAlpha = seen
      hoop(c, MIDDLE, Y, 94, GOLD, 9, -Math.PI / 2, -Math.PI / 2 + clamp(seconds / goal, 0.001, 0.999) * TAU)
      text(c, seconds.toFixed(2), MIDDLE, Y, 54, "#fff")
      c.globalAlpha = 1 - seen
      text(c, "?", MIDDLE, Y, 78 + 3 * Math.sin(this.time * 5), "#fff")
      c.globalAlpha = 1
      const off = this.stopped - goal
      const words = moment === "shown" ? (Math.abs(off) < 0.015 ? "Exact!" : `${Math.abs(off).toFixed(2)} s ${off < 0 ? "early" : "late"}`) : `Stop at ${goal.toFixed(2)}`
      text(c, words, MIDDLE, Y + 48, 16, "rgb(255 255 255 / 90%)")
    }
    tries(c, this.percents, STOPS, "#fff")
  }
}
