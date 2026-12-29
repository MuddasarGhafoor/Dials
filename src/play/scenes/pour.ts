import { ease } from "@/lib/rules/angles"
import { amount, canPour, FULL, GLASSES, type Glasses, isDone, isSorted, mixGlasses, movesOf, pour } from "@/lib/rules/pour"
import { box, type Canvas, corner, DARK, stopwatch, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note } from "@/play/sound"

const TONES = ["#ff4d5e", "#ffb31a", "#2f8bff", "#2ecc71", "#a55eea"]
const [TOP, WIDTH, HEIGHT, PART] = [108, 33, 142, 32]
const GAP = 43
const x = (glass: number): number => MIDDLE + (glass - (GLASSES - 1) / 2) * GAP
const BACK = { x: 124, y: 272, width: 72, height: 30 }
const LASTS = 0.55

interface Pouring {
  from: number
  to: number
  count: number
  color: number
  part: number
}

export class Pour extends Scene {
  private glasses = mixGlasses(this.random)
  private before: Glasses[] = []
  private picked: number | null = null
  private pouring: Pouring | null = null
  private stuck = false

  step(seconds: number): void {
    const { pouring } = this
    if (!pouring) return
    const drop = Math.floor(pouring.part * 24)
    pouring.part += seconds / LASTS
    if (pouring.part > 0.3 && pouring.part < 0.72 && Math.floor(pouring.part * 24) !== drop) note(drop - 5, { kind: "sine", length: 0.07, loud: 0.06 })
    if (pouring.part < 1) return
    const { from, to } = pouring
    this.before.push(this.glasses)
    this.glasses = pour(this.glasses, from, to)
    this.pouring = null
    if (isSorted(this.glasses)) return this.solve()
    if (isDone(this.glasses[to]!)) {
      this.burst(x(to), TOP, TONES[pouring.color]!, 26, 230)
      cheer(5)
    }
    this.stuck = !movesOf(this.glasses).length
  }

  down(px: number, py: number): void {
    if (this.pouring || this.over) return
    if (py > BACK.y - 6) {
      if (px > BACK.x && px < BACK.x + BACK.width && this.before.length) {
        this.glasses = this.before.pop()!
        this.picked = null
        this.stuck = false
        note(0, { length: 0.1 })
      }
      return
    }
    const glass = Math.round((px - MIDDLE) / GAP + (GLASSES - 1) / 2)
    if (glass < 0 || glass >= GLASSES || py < 60) return
    const { picked, glasses } = this
    if (picked !== null && canPour(glasses, picked, glass)) {
      this.pouring = { from: picked, to: glass, count: amount(glasses, picked, glass), color: glasses[picked]!.at(-1)!, part: 0 }
      this.picked = null
      return
    }
    this.picked = picked === glass || !glasses[glass]!.length ? null : glass
    if (this.picked !== null) note(4, { kind: "sine", length: 0.07 })
  }

  draw(c: Canvas): void {
    const { pouring } = this
    // The glass that pours is drawn last, above the others.
    const order = this.glasses.map((_, glass) => glass).sort((one, other) => Number(one === pouring?.from) - Number(other === pouring?.from))
    for (const glass of order) this.glass(c, glass)
    if (pouring && pouring.part > 0.29 && pouring.part < 0.74) this.stream(c, pouring)
    corner(c, stopwatch(this.spent), DARK)
    if (this.before.length && !this.over) {
      box(c, BACK.x, BACK.y, BACK.width, BACK.height, BACK.height / 2, this.stuck ? "#0a6cff" : "rgb(255 255 255 / 85%)")
      text(c, "Undo", MIDDLE, BACK.y + BACK.height / 2, 14, this.stuck ? "#fff" : DARK)
    }
  }

  private flown = ({ part }: Pouring): number => ease((part - 0.3) / 0.42)

  private glass(c: Canvas, glass: number): void {
    const { pouring } = this
    c.save()
    let lift = this.picked === glass ? 16 : 0
    let [aside, tilt] = [0, 0]
    if (pouring?.from === glass) {
      const there = ease(pouring.part / 0.28) * (1 - ease((pouring.part - 0.76) / 0.24))
      const side = x(pouring.to) > x(glass) ? 1 : -1
      aside = (x(pouring.to) - side * 24 - x(glass)) * there
      lift = 16 + 50 * there
      tilt = side * 1.05 * there
    }
    c.translate(x(glass) + aside, TOP - lift)
    c.rotate(tilt)
    c.beginPath()
    c.roundRect(-WIDTH / 2, 0, WIDTH, HEIGHT, [4, 4, 16, 16])
    c.fillStyle = "rgb(255 255 255 / 55%)"
    c.fill()
    c.save()
    c.clip()
    const parts = this.glasses[glass]!.map((color): [color: number, high: number] => [color, 1])
    if (pouring?.from === glass) for (const part of parts.slice(-pouring.count)) part[1] = 1 - this.flown(pouring)
    if (pouring?.to === glass) parts.push([pouring.color, pouring.count * this.flown(pouring)])
    let bottom = HEIGHT
    for (const [color, high] of parts) {
      bottom -= PART * high
      c.fillStyle = TONES[color]!
      c.fillRect(-WIDTH / 2, bottom, WIDTH, PART * high + 0.7)
    }
    c.fillStyle = "rgb(255 255 255 / 30%)"
    c.fillRect(-WIDTH / 2 + 5, 0, 5, HEIGHT)
    c.restore()
    c.strokeStyle = "#fff"
    c.lineWidth = 3
    c.stroke()
    c.restore()
  }

  private stream(c: Canvas, pouring: Pouring): void {
    const { from, to, count, color } = pouring
    const side = x(to) > x(from) ? 1 : -1
    const level = TOP + HEIGHT - PART * Math.min(FULL, this.glasses[to]!.length + count * this.flown(pouring))
    c.strokeStyle = TONES[color]!
    c.lineWidth = 6
    c.lineCap = "round"
    c.beginPath()
    c.moveTo(x(to) - side * 13, TOP - 52)
    c.quadraticCurveTo(x(to), TOP - 48, x(to), TOP - 22)
    c.lineTo(x(to), level)
    c.stroke()
  }
}
