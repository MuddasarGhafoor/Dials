import { bloomRadius, goalOf, isSpent, LEVELS, light, MOTE, REACH, startChain, stepChain } from "@/lib/rules/chain"
import { BRIGHT, type Canvas, corner, disc, hoop, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const PAUSE = 0.9

export class Chain extends Scene {
  private game = startChain(BRIGHT.length, this.random)
  private pointer: [x: number, y: number] | null = null
  /** Seconds until the next level. */
  private pause = 0

  step(seconds: number): void {
    for (const { x, y, color } of stepChain(this.game, seconds)) {
      this.burst(x, y, BRIGHT[color]!, 7, 130)
      note(this.game.count, { kind: "sine", length: 0.3 })
      if (this.game.count === goalOf(this.game)) this.say("Goal!", MIDDLE, 100, "#fff", 30)
    }
    if (!isSpent(this.game)) return
    const { level, count, total } = this.game
    if (count < goalOf(this.game)) return this.fail(total)
    if (level + 1 === LEVELS.length) {
      this.party()
      return this.end({ found: total }, 1.2)
    }
    if (!this.pause) this.say(`Level ${level + 2}`, MIDDLE, 170, "#fff", 34)
    this.pause += seconds
    if (this.pause < PAUSE) return
    this.pause = 0
    this.game = startChain(BRIGHT.length, this.random, level + 1, total)
  }

  move(x: number, y: number): void {
    this.pointer = [x, y]
  }
  down(x: number, y: number): void {
    if (light(this.game, x, y)) note(0, { length: 0.3 })
  }

  draw(c: Canvas): void {
    const { blooms, motes, used, level, count } = this.game
    for (const bloom of blooms) {
      const color = BRIGHT[bloom.color] ?? "#ffffff"
      c.globalAlpha = 0.5
      disc(c, bloom.x, bloom.y, bloomRadius(bloom), color)
      c.globalAlpha = 1
      hoop(c, bloom.x, bloom.y, bloomRadius(bloom), color, 2)
    }
    for (const { x, y, color } of motes) disc(c, x, y, MOTE, BRIGHT[color]!)
    if (!used && this.pointer) {
      c.setLineDash([4, 5])
      hoop(c, ...this.pointer, REACH, "rgb(255 255 255 / 70%)", 1.5)
      c.setLineDash([])
    }
    corner(c, `Level ${level + 1}`, "#fff")
    const goal = goalOf(this.game)
    text(c, `${count} of ${goal}`, 304, 23, 18, count >= goal ? "#5dffa0" : "#fff", "right")
  }
}
