import { clamp, TAU } from "@/lib/rules/angles"
import { COLORS, nextWord, refill, SPILL, TANK } from "@/lib/rules/ink"
import { type Canvas, DARK, disc, text, timeBar } from "@/play/draw"
import { MIDDLE, Scene, SIDE } from "@/play/scene"
import { note } from "@/play/sound"

const Y = 172
const [AROUND, POT, WORD] = [106, 33, 62]
const TURN = TAU / COLORS.length
const SHARP = 3

/** Every right click splashes paint on the paper and gives some time back. */
export class Ink extends Scene {
  private word = nextWord(null, this.random)
  private left = TANK
  private right = 0
  private wrong = 0
  private row = 0
  /** How far each pot is pressed in, from 1 down to 0. */
  private pressed: number[] = COLORS.map(() => 0)
  private pop = 0
  private readonly paper = this.sheet()

  private sheet(): HTMLCanvasElement {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = SIDE * SHARP
    canvas.getContext("2d")!.scale(SHARP, SHARP)
    return canvas
  }

  step(seconds: number): void {
    this.left -= seconds
    this.rest(seconds)
    if (this.left <= 0) this.end({ found: this.right, mistakes: this.wrong })
  }
  rest(seconds: number): void {
    this.pressed = this.pressed.map((part) => Math.max(0, part - seconds * 5))
    this.pop = Math.max(0, this.pop - seconds * 6)
  }

  private pot = (index: number): [x: number, y: number] => [
    MIDDLE + Math.cos(index * TURN - Math.PI / 2) * AROUND,
    Y + Math.sin(index * TURN - Math.PI / 2) * AROUND,
  ]

  down(x: number, y: number): void {
    const pot = COLORS.findIndex((_, index) => {
      const [px, py] = this.pot(index)
      return Math.hypot(px - x, py - y) < POT + 5
    })
    if (pot < 0 || this.over) return
    this.pressed[pot] = 1
    if (pot !== this.word.ink) {
      this.wrong++
      this.row = 0
      this.left -= SPILL
      this.shake(9)
      this.say(`-${SPILL} s`, x, y - 20, "#e01030", 22)
      return note(-5, { kind: "sawtooth", length: 0.2, loud: 0.07 })
    }
    this.right++
    this.row++
    this.left = Math.min(TANK, this.left + refill(this.right))
    this.pop = 1
    this.splash(COLORS[pot]!.color)
    this.burst(x, y, COLORS[pot]!.color, 14 + Math.min(this.row, 16), 200)
    note(2 + (this.row % 14), { length: 0.18 })
    if (this.row % 10 === 0) this.say(`${this.row} in a row`, MIDDLE, 84, DARK, 22)
    this.word = nextWord(this.word.ink, this.random)
  }

  /** Leaves a blot with drops around it on the paper. */
  private splash(color: string): void {
    const c = this.paper.getContext("2d")!
    const [x, y, size] = [Math.random() * SIDE, Math.random() * SIDE, 20 + Math.random() * 26]
    c.globalAlpha = 0.85
    c.fillStyle = color
    c.beginPath()
    const phase = Math.random() * TAU
    for (let step = 0; step < 40; step++) {
      const angle = (step / 40) * TAU
      const radius = size * (1 + 0.16 * Math.sin(angle * 5 + phase) + 0.12 * Math.sin(angle * 8 + phase * 2))
      c.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius)
    }
    c.fill()
    for (let drop = 0; drop < 9; drop++) {
      const [angle, away] = [Math.random() * TAU, size * (1.25 + Math.random() * 0.9)]
      disc(c, x + Math.cos(angle) * away, y + Math.sin(angle) * away, 1.5 + Math.random() * 5, color)
    }
  }

  draw(c: Canvas): void {
    c.drawImage(this.paper, 0, 0, SIDE, SIDE)
    for (const [index, { color }] of COLORS.entries()) {
      const [x, y] = this.pot(index)
      const radius = POT - this.pressed[index]! * 4
      disc(c, x, y + 3, radius + 4, "rgb(40 30 20 / 22%)")
      disc(c, x, y, radius + 4, "#fff")
      disc(c, x, y, radius, color)
      disc(c, x - radius * 0.32, y - radius * 0.36, radius * 0.22, "rgb(255 255 255 / 45%)")
    }
    disc(c, MIDDLE, Y + 3, WORD + 2, "rgb(40 30 20 / 25%)")
    disc(c, MIDDLE, Y, WORD, "#26262b")
    const { ink, word } = this.word
    text(c, COLORS[word]!.name, MIDDLE, Y, 31 + this.pop * 5, COLORS[ink]!.color)
    timeBar(c, clamp(this.left / TANK), DARK, "rgb(0 0 0 / 12%)")
    disc(c, 30, 40, 19, "rgb(255 255 255 / 88%)")
    text(c, this.right, 30, 40, 18, DARK)
  }
}
