import { axis, BASE, floors, HEIGHT, land, type Slab, slide, sliding, startTower } from "@/lib/rules/tower"
import { type Canvas, DARK, type Point, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

/** A piece that was cut off, on its way down. */
interface Falling {
  slab: Slab
  along: "x" | "z"
  side: number
  floor: number
  y: number
  speed: number
}

const SHOWN = 16

export class Tower extends Scene {
  private tower = startTower()
  private falling: Falling[] = []
  private camera = 0
  private glow = 0
  private readonly hue = Math.random() * 360

  step(seconds: number): void {
    slide(this.tower, seconds)
    this.rest(seconds)
  }

  rest(seconds: number): void {
    this.glow = Math.max(0, this.glow - seconds * 2.5)
    this.camera += (floors(this.tower) * HEIGHT - this.camera) * Math.min(1, seconds * 6)
    for (const piece of this.falling) {
      piece.speed += 700 * seconds
      piece.y -= piece.speed * seconds
      piece.slab[piece.along] += piece.side * 40 * seconds
    }
    this.falling = this.falling.filter(({ y }) => y > this.camera - 260)
  }

  press(): void {
    if (this.over) return
    const { tower } = this
    const along = axis(tower)
    const floor = tower.slabs.length
    const { kept, cut, side } = land(tower)
    if (cut) this.falling.push({ slab: { ...cut }, along, side, floor, y: floor * HEIGHT, speed: 0 })
    if (!kept) return this.fail(floors(tower), 1)
    if (cut) return note(1, { length: 0.1 })
    this.glow = 1
    note(tower.exact + 4, { length: 0.3 })
    if (tower.exact > 1) this.say(`Perfect x${tower.exact}`, MIDDLE, 112, DARK, 18)
  }

  private slab(c: Canvas, { x, z, width, depth }: Slab, y: number, floor: number, glow = 0): void {
    const at = (across: number, back: number, up: number): Point => [
      MIDDLE + (across - back) * 0.86,
      214 + this.camera - y + (across + back) * 0.46 - up,
    ]
    const hue = (this.hue + floor * 9) % 360
    const [left, right, back, front] = [x - width / 2, x + width / 2, z - depth / 2, z + depth / 2]
    const side = (points: Point[], color: string) => {
      c.fillStyle = c.strokeStyle = color
      c.lineWidth = 0.7
      c.beginPath()
      for (const point of points) c.lineTo(...point)
      c.closePath()
      c.fill()
      c.stroke()
    }
    side([at(left, front, 0), at(right, front, 0), at(right, front, HEIGHT), at(left, front, HEIGHT)], `hsl(${hue} 62% 50%)`)
    side([at(right, back, 0), at(right, front, 0), at(right, front, HEIGHT), at(right, back, HEIGHT)], `hsl(${hue} 58% 40%)`)
    side([at(left, back, HEIGHT), at(right, back, HEIGHT), at(right, front, HEIGHT), at(left, front, HEIGHT)], `hsl(${hue} 78% ${67 + glow * 28}%)`)
  }

  draw(c: Canvas): void {
    const { slabs } = this.tower
    const pieces = (side: number) => {
      for (const piece of this.falling) if (piece.side === side) this.slab(c, piece.slab, piece.y, piece.floor)
    }
    pieces(-1)
    for (let floor = Math.max(0, slabs.length - SHOWN); floor < slabs.length; floor++) {
      this.slab(c, slabs[floor]!, floor * HEIGHT, floor, floor === slabs.length - 1 ? this.glow : 0)
    }
    pieces(1)
    if (!this.over) this.slab(c, sliding(this.tower), slabs.length * HEIGHT, slabs.length)
    text(c, slabs.length - BASE, MIDDLE, 36, 38, DARK)
  }
}
