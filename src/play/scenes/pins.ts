import { startLevel, stick, turnDial } from "@/lib/rules/pins"
import { BRIGHT, type Canvas, corner, DARK, disc, line, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note } from "@/play/sound"

const Y = 130
const LONG = 104
const HEAD = 7.5
const [READY, SPEED] = [292, 1500]

export class Pins extends Scene {
  private game = startLevel(1)
  /** Where the flying pin is. */
  private flying: number | null = null
  private pop = 0
  /** No shots right after a new dial came, or a quick click would hit it. */
  private hold = 0
  private missed = false

  step(seconds: number): void {
    turnDial(this.game, seconds)
    this.pop = Math.max(0, this.pop - seconds * 4)
    this.hold -= seconds
    if (this.flying === null) return
    this.flying -= SPEED * seconds
    if (this.flying > Y + LONG) return
    this.flying = null
    const color = this.color()
    if (!stick(this.game)) {
      this.missed = true
      this.burst(MIDDLE, Y + LONG, "#ff4d5e", 22)
      return this.fail(this.game.count)
    }
    this.pop = 0.6
    note(this.game.count % 14, { length: 0.1 })
    this.burst(MIDDLE, Y + 46, color, 6, 90)
    if (this.game.left) return
    this.burst(MIDDLE, Y, color, 40, 260)
    this.say(`Level ${this.game.level + 1}`, MIDDLE, 60, DARK, 26)
    cheer()
    this.game = startLevel(this.game.level + 1, this.game.count)
    this.pop = 1
    this.hold = 0.4
  }

  press(): void {
    if (this.hold <= 0) this.flying ??= READY
  }

  private color = (): string => BRIGHT[(this.game.level * 2) % BRIGHT.length]!

  draw(c: Canvas): void {
    const { pins, turned, left, count } = this.game
    const color = this.color()
    for (const [index, pin] of pins.entries()) {
      const [x, y] = [Math.cos(pin + turned), Math.sin(pin + turned)]
      const tone = this.missed && index === pins.length - 1 ? "#ff2d40" : DARK
      line(c, [[MIDDLE + x * 40, Y + y * 40], [MIDDLE + x * LONG, Y + y * LONG]], tone, 2.5)
      disc(c, MIDDLE + x * LONG, Y + y * LONG, HEAD, tone)
    }
    if (this.flying !== null) {
      line(c, [[MIDDLE, this.flying - 60], [MIDDLE, this.flying]], DARK, 2.5)
      disc(c, MIDDLE, this.flying, HEAD, DARK)
    }
    disc(c, MIDDLE, Y, 44 + this.pop * 5, color)
    disc(c, MIDDLE, Y, 34, "rgb(255 255 255 / 25%)")
    text(c, left, MIDDLE, Y, 32, "#fff")
    const waiting = Math.min(left - (this.flying === null ? 0 : 1), 3)
    for (let pin = 0; pin < waiting; pin++) disc(c, MIDDLE, 274 + pin * 18, HEAD, DARK)
    corner(c, count, DARK)
  }
}
