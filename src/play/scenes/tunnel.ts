import { TAU } from "@/lib/rules/angles"
import { startTunnel, stepTunnel, TRACK } from "@/lib/rules/tunnel"
import { type Canvas, corner, disc, hoop } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const STRIPES = 12

export class Tunnel extends Scene {
  private game = startTunnel()
  private flash = 0

  step(seconds: number): void {
    const { game } = this
    const happened = stepTunnel(game, seconds, this.random)
    this.flash = Math.max(0, this.flash - seconds * 4)
    if (happened === "passed") {
      this.flash = 1
      note(game.passed % 15, { length: 0.12 })
      if (game.passed % 10 === 0) this.say(`${game.passed}!`, MIDDLE, MIDDLE, "#fff", 40)
    }
    if (happened === "hit") {
      this.burst(...this.dot(), "#fff", 34, 260)
      this.fail(game.passed)
    }
  }

  move(x: number, y: number): void {
    this.game.aim = Math.atan2(y - MIDDLE, x - MIDDLE)
  }
  down(x: number, y: number): void {
    this.move(x, y)
  }

  private dot = (): [x: number, y: number] => [MIDDLE + Math.cos(this.game.at) * TRACK, MIDDLE + Math.sin(this.game.at) * TRACK]

  draw(c: Canvas): void {
    const { gates, passed } = this.game
    for (let stripe = 0; stripe < STRIPES; stripe += 2) {
      const angle = this.time * 0.3 + (stripe / STRIPES) * TAU
      c.fillStyle = "rgb(255 255 255 / 5%)"
      c.beginPath()
      c.moveTo(MIDDLE, MIDDLE)
      c.arc(MIDDLE, MIDDLE, 240, angle, angle + TAU / STRIPES)
      c.fill()
    }
    c.lineCap = "round"
    c.shadowBlur = 14
    for (const { radius, angle, open, number } of gates.toReversed()) {
      const color = `hsl(${(number * 28) % 360} 95% ${46 + Math.min(20, radius / 9)}%)`
      c.shadowColor = color
      hoop(c, MIDDLE, MIDDLE, radius, color, 2 + radius * 0.13, angle + open, angle - open + TAU)
    }
    c.shadowBlur = 0
    hoop(c, MIDDLE, MIDDLE, TRACK, "rgb(255 255 255 / 16%)", 1)
    if (!this.over) {
      c.shadowColor = "#fff"
      c.shadowBlur = 20
      disc(c, ...this.dot(), 9 + this.flash * 3, "#fff")
      c.shadowBlur = 0
    }
    corner(c, passed, "#fff")
  }
}
