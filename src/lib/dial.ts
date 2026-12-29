// Draws the disc: the rings, the numbers on them and the time left around the edge.

import { type Cell, position, RIM, type Ring } from "./rules/rings.ts"

export interface View {
  rings: Ring[]
  cells: Cell[]
  /** How long the rings have been turning, in seconds. */
  turned: number
  hub: number
  /** Numbers below this are found. */
  next: number
  /** Numbers stay hidden during the countdown. */
  showNumbers: boolean
  /** From 1 down to 0, or null outside a round. */
  timeLeft: number | null
  hurry: boolean
  /** The number just found, and how far its effect has run, from 0 to 1. */
  hit: { value: number; progress: number } | null
  miss: { value: number; progress: number } | null
  /** Points at the number the player was looking for when time ran out. */
  reveal: boolean
}

/** CSS variables from `styles.css`. */
const COLORS = ["ring-a", "ring-b", "ring-edge", "hub", "foreground", "found", "mark", "on-mark", "wrong"] as const
const FULL = Math.PI * 2
const TOP = -Math.PI / 2

export class Dial {
  readonly canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D
  private colors = {} as Record<(typeof COLORS)[number], string>
  /** The disc's radius in CSS pixels. */
  radius = 0

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.context = canvas.getContext("2d")!
    this.readColors()
    this.resize()
  }

  readColors(): void {
    const style = getComputedStyle(document.documentElement)
    for (const name of COLORS) this.colors[name] = style.getPropertyValue(`--${name}`).trim()
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    this.radius = Math.min(clientWidth, clientHeight) / 2
    this.canvas.width = Math.round(clientWidth * devicePixelRatio)
    this.canvas.height = Math.round(clientHeight * devicePixelRatio)
  }

  /** A point in the window, in fractions of the disc's radius from its middle. */
  toDisc(x: number, y: number): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect()
    return { x: (x - box.left - box.width / 2) / this.radius, y: (y - box.top - box.height / 2) / this.radius }
  }

  textSize(rings: Ring[]): number {
    const band = (rings[0]!.outer - rings[0]!.inner) * this.radius
    return Math.min(band * 0.46, 24)
  }

  draw(view: View): void {
    const { context: c, colors, radius: R } = this
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, this.canvas.width / 2, this.canvas.height / 2)
    c.clearRect(-R, -R, 2 * R, 2 * R)

    // The rings are see-through, so each one is only its own band.
    for (const [index, ring] of view.rings.entries()) {
      c.beginPath()
      c.arc(0, 0, ring.outer * R, 0, FULL)
      c.arc(0, 0, ring.inner * R, 0, FULL, true)
      c.fillStyle = index % 2 ? colors["ring-b"] : colors["ring-a"]
      c.fill()
      this.circle(ring.outer * R - 0.5)
      c.strokeStyle = colors["ring-edge"]
      c.lineWidth = 1
      c.stroke()
    }
    this.circle(view.hub * R)
    c.fillStyle = colors.hub
    c.fill()

    if (view.timeLeft !== null) this.drawTime(view.timeLeft, view.hurry)
    if (view.showNumbers) this.drawNumbers(view)
  }

  private circle(radius: number, x = 0, y = 0): void {
    this.context.beginPath()
    this.context.arc(x, y, radius, 0, FULL)
  }

  private drawTime(left: number, hurry: boolean): void {
    const { context: c, colors, radius: R } = this
    c.beginPath()
    c.arc(0, 0, ((RIM + 0.995) / 2) * R, TOP, TOP + FULL * left)
    c.strokeStyle = hurry ? colors.wrong : colors.mark
    c.lineWidth = 0.022 * R
    c.lineCap = "round"
    c.stroke()
  }

  private drawNumbers({ rings, cells, turned, next, hit, miss, reveal }: View): void {
    const { context: c, colors, radius: R } = this
    const size = this.textSize(rings)
    c.textAlign = "center"
    c.textBaseline = "alphabetic"
    c.font = `600 ${size}px "Inter Variable", "Segoe UI", sans-serif`

    for (const cell of cells) {
      const spot = position(cell, rings, turned)
      let x = spot.x * R
      const y = spot.y * R
      const dot = (radius: number, color: string) => {
        this.circle(radius, x, y)
        c.fillStyle = color
        c.fill()
      }

      if (cell.value < next) {
        dot(Math.max(1.5, size * 0.1), colors.found)
        if (hit?.value === cell.value) {
          c.globalAlpha = 1 - hit.progress
          dot(size * (0.9 + hit.progress * 0.5), colors.mark)
          c.globalAlpha = 1
        }
        continue
      }

      let color = colors.foreground
      if (miss?.value === cell.value) {
        color = colors.wrong
        x += Math.sin(miss.progress * Math.PI * 6) * 4 * (1 - miss.progress)
      } else if (reveal && cell.value === next) {
        dot(size * 1.15, colors.mark)
        color = colors["on-mark"]
      }
      c.fillStyle = color
      // Digits are about 0.72 of the font size tall, so this centers them on the spot.
      c.fillText(String(cell.value), x, y + size * 0.36)
    }
  }
}
