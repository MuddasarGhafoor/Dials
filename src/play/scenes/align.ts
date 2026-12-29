import { turn } from "@/lib/rules/angles"
import { EDGES, isWhole, mixRings, rest as settle, ringAt, turnRing } from "@/lib/rules/align"
import { type Canvas, corner, hoop, stopwatch } from "@/play/draw"
import { PAINTED, paint } from "@/play/picture"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const RADIANS = Math.PI / 180
/** The picture is painted this many times larger, to stay sharp on every screen. */
const SHARP = 4
const Y = 166

/** A picture cut into rings. Turning one takes the next one inside along, the other way. */
export class Align extends Scene {
  /** How far each ring is turned, on its way to where it comes to rest. */
  private turned = mixRings(this.random)
  private held: { ring: number; angle: number } | null = null
  private readonly picture = this.painted()
  /** Shines when a ring comes into place, from 1 down to 0. */
  private shine: number[] = EDGES.map(() => 0)
  private notch = 0

  private painted(): HTMLCanvasElement {
    const canvas = document.createElement("canvas")
    const side = 2 * EDGES[0]! * SHARP
    canvas.width = canvas.height = side
    const c = canvas.getContext("2d")!
    c.setTransform(side / PAINTED, 0, 0, side / PAINTED, side / 2, side / 2)
    paint(c, this.random)
    return canvas
  }

  step(seconds: number): void {
    this.rest(seconds)
  }
  rest(seconds: number): void {
    this.shine = this.shine.map((shine) => Math.max(0, shine - seconds * 1.6))
    if (this.held) return
    this.turned = this.turned.map((angle) => {
      const to = settle(angle)
      return Math.abs(to - angle) < 0.05 ? to : angle + (to - angle) * Math.min(1, seconds * 18)
    })
  }

  down(x: number, y: number): void {
    const [dx, dy] = [x - MIDDLE, y - Y]
    const ring = ringAt(Math.hypot(dx, dy))
    if (ring < 0 || this.over) return
    this.turned = this.turned.map(settle)
    this.held = { ring, angle: Math.atan2(dy, dx) }
  }
  move(x: number, y: number): void {
    if (!this.held) return
    const angle = Math.atan2(y - Y, x - MIDDLE)
    this.turned = turnRing(this.turned, this.held.ring, turn(this.held.angle, angle) / RADIANS)
    this.held.angle = angle
    const notch = Math.round(this.turned[this.held.ring]! / 15)
    if (notch !== this.notch) note(this.held.ring, { kind: "sine", length: 0.04, loud: 0.05 })
    this.notch = notch
  }
  up(): void {
    if (!this.held) return
    const { ring } = this.held
    this.held = null
    for (const index of [ring, ring + 1]) {
      if (index >= EDGES.length || settle(this.turned[index]!) % 360) continue
      this.shine[index] = 1
      note(5 + index * 2, { length: 0.3 })
    }
    if (isWhole(this.turned)) this.solve()
  }

  draw(c: Canvas): void {
    const side = 2 * EDGES[0]!
    for (const [ring, edge] of EDGES.entries()) {
      c.save()
      c.beginPath()
      c.arc(MIDDLE, Y, edge, 0, 2 * Math.PI)
      c.clip()
      c.translate(MIDDLE, Y)
      c.rotate(this.turned[ring]! * RADIANS)
      c.drawImage(this.picture, -side / 2, -side / 2, side, side)
      c.restore()
    }
    for (const [ring, edge] of EDGES.entries()) {
      const grabbed = this.held && ring - this.held.ring
      const shine = this.shine[ring]!
      const width = (edge - (EDGES[ring + 1] ?? 0)) / 2
      if (shine) hoop(c, MIDDLE, Y, edge - width, `rgb(255 255 255 / ${shine * 0.45})`, 2 * width)
      if (!this.over) hoop(c, MIDDLE, Y, edge, grabbed === 0 ? "#ffd43b" : "rgb(255 255 255 / 85%)", grabbed === 0 || grabbed === 1 ? 3.5 : 1.6)
    }
    corner(c, stopwatch(this.spent), "#fff")
  }
}
