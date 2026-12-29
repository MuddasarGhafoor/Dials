import { clamp, mod, TAU } from "@/lib/rules/angles"
import { makeShade, match, rgb, type Shade as Color, SHADES, tenths } from "@/lib/rules/close"
import { box, type Canvas, DARK, disc, hoop, text, tries } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note } from "@/play/sound"

const Y = 128
const [RING, BAND, INSIDE, REACH] = [100, 22, 76, 52]
const DONE = { x: 108, y: 247, width: 104, height: 34 }
const LOOK = 2.2
const SHOWN = 1.6

const css = (color: Color): string => `rgb(${rgb(color).join(" ")})`

export class Shade extends Scene {
  private readonly goals = Array.from({ length: SHADES }, () => makeShade(this.random))
  private mine: Color = [this.random(), 0.5, 0.75]
  private moment: "look" | "mix" | "shown" = "look"
  private since = 0
  private held: "ring" | "disc" | null = null
  private percents: number[] = []

  private get goal(): Color {
    return this.goals[Math.min(this.moment === "shown" ? this.percents.length - 1 : this.percents.length, SHADES - 1)]!
  }

  step(seconds: number): void {
    this.since += seconds
    if (this.moment === "look" && this.since > LOOK) this.moment = "mix"
    if (this.moment !== "shown" || this.since < SHOWN || this.over) return
    this.moment = "look"
    this.since = 0
    this.mine = [this.random(), 0.5, 0.75]
  }

  down(x: number, y: number): void {
    if (this.moment !== "mix") return
    if (y > DONE.y - 4) {
      if (x > DONE.x && x < DONE.x + DONE.width && y < DONE.y + DONE.height + 4) this.press()
      return
    }
    this.held = Math.hypot(x - MIDDLE, y - Y) > (RING + INSIDE) / 2 ? "ring" : "disc"
    this.move(x, y)
  }
  move(x: number, y: number): void {
    const [dx, dy] = [x - MIDDLE, y - Y]
    if (this.held === "ring") this.mine[0] = mod(Math.atan2(dy, dx) / TAU, 1)
    if (this.held === "disc") {
      this.mine[1] = clamp(0.5 + dx / (2 * REACH))
      this.mine[2] = clamp(0.5 - dy / (2 * REACH))
    }
  }
  up(): void {
    this.held = null
  }
  press(): void {
    if (this.moment !== "mix") return
    const percent = match(this.goal, this.mine)
    this.percents.push(percent)
    this.moment = "shown"
    this.since = 0
    this.held = null
    if (percent > 90) {
      this.burst(MIDDLE, Y, css(this.mine), 36, 260)
      cheer()
    } else note(Math.round(percent / 10), { length: 0.35 })
    this.say(`${Math.round(percent)}%`, MIDDLE, Y, "#fff", 46)
    if (this.percents.length === SHADES) this.end({ found: tenths(this.percents) }, SHOWN)
  }

  draw(c: Canvas): void {
    if (this.moment === "look") {
      disc(c, MIDDLE, Y, 100, css(this.goal))
      hoop(c, MIDDLE, Y, 107, DARK, 4, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - this.since / LOOK))
      text(c, "Remember this color", MIDDLE, 264, 17, DARK)
    } else if (this.moment === "shown") {
      for (const [color, from] of [[this.goal, Math.PI / 2], [this.mine, -Math.PI / 2]] as const) {
        c.fillStyle = css(color)
        c.beginPath()
        c.arc(MIDDLE, Y, 107, from, from + Math.PI)
        c.fill()
      }
      text(c, "Goal", MIDDLE - 54, 262, 16, DARK)
      text(c, "Yours", MIDDLE + 54, 262, 16, DARK)
    } else this.mixer(c)
    tries(c, this.percents, SHADES, DARK)
  }

  private mixer(c: Canvas): void {
    const [hue, strength, light] = this.mine
    const wheel = c.createConicGradient(0, MIDDLE, Y)
    for (let step = 0; step <= 12; step++) wheel.addColorStop(step / 12, css([step / 12, 1, 1]))
    c.strokeStyle = wheel
    c.lineWidth = BAND
    c.beginPath()
    c.arc(MIDDLE, Y, RING, 0, TAU)
    c.stroke()

    // Stronger to the right, lighter to the top.
    c.save()
    c.beginPath()
    c.arc(MIDDLE, Y, INSIDE, 0, TAU)
    c.clip()
    const fill = (style: string | CanvasGradient) => {
      c.fillStyle = style
      c.fillRect(MIDDLE - INSIDE, Y - INSIDE, 2 * INSIDE, 2 * INSIDE)
    }
    fill(css([hue, 1, 1]))
    const white = c.createLinearGradient(MIDDLE - REACH, 0, MIDDLE + REACH, 0)
    white.addColorStop(0, "#fff")
    white.addColorStop(1, "rgb(255 255 255 / 0%)")
    fill(white)
    const black = c.createLinearGradient(0, Y - REACH, 0, Y + REACH)
    black.addColorStop(0, "rgb(0 0 0 / 0%)")
    black.addColorStop(1, "#000")
    fill(black)
    c.restore()

    const knob = (x: number, y: number) => {
      disc(c, x, y, 12, "#fff")
      disc(c, x, y, 9, css(this.mine))
    }
    knob(MIDDLE + Math.cos(hue * TAU) * RING, Y + Math.sin(hue * TAU) * RING)
    knob(MIDDLE + (strength - 0.5) * 2 * REACH, Y - (light - 0.5) * 2 * REACH)
    box(c, DONE.x, DONE.y, DONE.width, DONE.height, DONE.height / 2, css(this.mine))
    const [red, green, blue] = rgb(this.mine)
    text(c, "Done", MIDDLE, DONE.y + DONE.height / 2, 16, red * 0.3 + green * 0.59 + blue * 0.11 > 150 ? DARK : "#fff")
  }
}
