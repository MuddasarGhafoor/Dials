import { TAU } from "@/lib/rules/angles"
import { ABOVE, jump, START_Y, startLeap, stepLeap } from "@/lib/rules/leap"
import { type Canvas, disc, hoop, line, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const GOLD = "#ffd43b"

export class Leap extends Scene {
  private game = startLeap(this.random)
  private camera = 0
  private pop = 0
  private trail: [x: number, y: number][] = []

  step(seconds: number): void {
    const { game } = this
    const happened = stepLeap(game, seconds, this.random)
    this.pop = Math.max(0, this.pop - seconds * 3)
    this.camera += (START_Y - game.wheels[game.on]!.y - this.camera) * Math.min(1, seconds * 5)
    this.trail.push([game.x, game.y])
    if (this.trail.length > 14) this.trail.shift()
    if (happened === "landed") {
      this.pop = 1
      this.burst(game.x, game.y + this.camera, GOLD, 14)
      note(game.on, { length: 0.25 })
    } else if (happened) {
      if (happened === "late") this.say("Too slow", MIDDLE, 120, "#fff", 26)
      this.fail(game.on)
    }
  }

  press(): void {
    if (jump(this.game)) note(3, { kind: "sine", length: 0.08 })
  }

  draw(c: Canvas): void {
    const { wheels, on, left, x, y } = this.game
    c.save()
    c.translate(0, this.camera)
    for (const [index, wheel] of wheels.entries()) {
      if (wheel.y + this.camera > 400) continue
      const here = index === on
      const radius = wheel.radius + (here ? this.pop * 5 : 0)
      disc(c, wheel.x, wheel.y, radius, here ? "rgb(255 255 255 / 26%)" : "rgb(255 255 255 / 13%)")
      hoop(c, wheel.x, wheel.y, radius, "rgb(255 255 255 / 65%)", 2)
      for (let mark = 0; mark < 8; mark++) {
        const angle = wheel.spin * this.time + (mark / 8) * TAU
        const [dx, dy] = [Math.cos(angle) * radius, Math.sin(angle) * radius]
        line(c, [[wheel.x + dx * 0.7, wheel.y + dy * 0.7], [wheel.x + dx * 0.86, wheel.y + dy * 0.86]], "rgb(255 255 255 / 65%)", 2)
      }
      if (here) hoop(c, wheel.x, wheel.y, radius * 0.48, left < 0.3 ? "#ff4d5e" : GOLD, 4, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, left))
    }
    for (const [index, [tx, ty]] of this.trail.entries()) {
      c.globalAlpha = index / 24
      disc(c, tx, ty, 2 + index * 0.35, GOLD)
    }
    c.globalAlpha = 1
    disc(c, x, y, ABOVE, GOLD)
    c.restore()
    text(c, on, MIDDLE, 34, 36, "#fff")
  }
}
