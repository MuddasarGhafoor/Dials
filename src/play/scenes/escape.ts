import { TAU } from "@/lib/rules/angles"
import { BALL, ESCAPE_LIMIT, opening, startEscape, stepEscape } from "@/lib/rules/escape"
import { type Canvas, disc, hoop, text, timeBar } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const hue = (number: number): number => (190 + number * 38) % 360

export class Escape extends Scene {
  private game = startEscape(this.random)
  private trail: [x: number, y: number][] = []

  step(seconds: number): void {
    const { bounced, left } = stepEscape(this.game, seconds, this.random)
    if (bounced) {
      note(this.game.bounces % 15, { kind: "sine", length: 0.14 })
      this.burst(this.game.x, this.game.y, `hsl(${hue(bounced.number)} 95% 75%)`, 4, 90)
    }
    if (left) {
      for (let spot = 0; spot < 24; spot++) {
        const angle = (spot / 24) * TAU
        this.burst(MIDDLE + Math.cos(angle) * left.radius, MIDDLE + Math.sin(angle) * left.radius, `hsl(${hue(left.number)} 95% 65%)`, 2, 120)
      }
      note(5 + (this.game.out % 5) * 2, { length: 0.4, loud: 0.16 })
      note(10 + (this.game.out % 5) * 2, { length: 0.4, after: 0.07 })
      this.say(String(this.game.out), MIDDLE, 120, "#fff", 40)
      this.shake(5)
      this.trail = []
    }
    this.trail.push([this.game.x, this.game.y])
    if (this.trail.length > 16) this.trail.shift()
    if (this.time >= ESCAPE_LIMIT) this.end({ found: this.game.out })
  }

  move(x: number, y: number): void {
    this.game.aim = Math.atan2(y - MIDDLE, x - MIDDLE)
  }
  down(x: number, y: number): void {
    this.move(x, y)
  }

  draw(c: Canvas): void {
    const { hoops, x, y } = this.game
    const open = opening(this.game)
    c.lineCap = "round"
    for (const { radius, angle, number, flash } of hoops) {
      c.shadowColor = `hsl(${hue(number)} 100% 60%)`
      c.shadowBlur = 16 + flash * 20
      hoop(c, MIDDLE, MIDDLE, radius, `hsl(${hue(number)} 95% ${64 + flash * 25}%)`, 5 + flash * 2, angle + open + 0.03, angle - open - 0.03 + TAU)
    }
    c.shadowBlur = 0
    for (const [index, [tx, ty]] of this.trail.entries()) {
      c.globalAlpha = index / 26
      disc(c, tx, ty, 2 + index * 0.32, `hsl(${(this.time * 90 + index * 9) % 360} 95% 65%)`)
    }
    c.globalAlpha = 1
    c.shadowColor = "#fff"
    c.shadowBlur = 20
    disc(c, x, y, BALL, "#fff")
    c.shadowBlur = 0
    text(c, this.game.out, 16, 32, 20, "#fff", "left")
    timeBar(c, 1 - this.time / ESCAPE_LIMIT, "#fff", "rgb(255 255 255 / 16%)")
  }
}
