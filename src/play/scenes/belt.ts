import { clamp } from "@/lib/rules/angles"
import { type Ink, pickPictures, PICTURES, ROOM, ROWS, sendOff, type Shot, SQUARE, startBelt, stepBelt } from "@/lib/rules/belt"
import { box, type Canvas, corner, DARK, disc, hoop, line, stopwatch, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const TONES: Record<Ink, string> = {
  r: "#ff4d5e",
  o: "#ff8a1f",
  y: "#ffd02e",
  g: "#2fbf62",
  b: "#2f8bff",
  w: "#ffffff",
  k: "#3a3340",
  s: "#ffdca8",
  p: "#ff7ac6",
}
const LIGHT = new Set<Ink>(["y", "w", "s", "p", "o"])
const [Y, RADIUS] = [130, 113]
const [ROW_X, ROW_GAP] = [76, 56]
const FLIES = 0.12

export class Belt extends Scene {
  private readonly pictures = pickPictures(this.random)
  private picture = 0
  private belt = startBelt(this.pictures[0]!, this.random)
  private shots: (Shot & { age: number })[] = []
  private hits = 0
  private full = 0

  step(seconds: number): void {
    this.full = Math.max(0, this.full - seconds * 3)
    for (const shot of this.shots) shot.age += seconds
    this.shots = this.shots.filter(({ age }) => age < FLIES)
    for (const shot of stepBelt(this.belt, seconds)) {
      this.shots.push({ ...shot, age: 0 })
      this.burst(MIDDLE + shot.square.x, Y + shot.square.y, TONES[shot.square.ink], 4, 110)
      note(this.hits++ % 20, { kind: "sine", length: 0.08, loud: 0.07 })
    }
    if (this.belt.squares.length) return
    if (this.picture + 1 === PICTURES) return this.solve()
    this.picture++
    this.belt = startBelt(this.pictures[this.picture]!, this.random)
    this.say(`Picture ${this.picture + 1}`, MIDDLE, Y, DARK, 30)
    note(12, { length: 0.35 })
  }

  down(x: number, y: number): void {
    if (y < 245 || this.over) return
    const row = clamp(Math.floor((x - ROW_X) / ROW_GAP + 0.5), 0, ROWS - 1)
    if (sendOff(this.belt, row)) note(5, { length: 0.09 })
    else if (this.belt.riders.length >= ROOM) this.full = 1
  }

  private ball(c: Canvas, { ink, shots }: { ink: Ink; shots: number }, x: number, y: number, radius: number): void {
    disc(c, x, y + 1.5, radius, "rgb(40 30 90 / 22%)")
    disc(c, x, y, radius, TONES[ink])
    text(c, shots, x, y, radius, LIGHT.has(ink) ? DARK : "#fff")
  }

  draw(c: Canvas): void {
    const { squares, riders, rows } = this.belt
    hoop(c, MIDDLE, Y, RADIUS, this.full ? "#ffd3d8" : "rgb(255 255 255 / 80%)", 25)
    c.setLineDash([3, 11])
    c.lineDashOffset = -this.time * 60
    hoop(c, MIDDLE, Y, RADIUS, "rgb(70 60 140 / 25%)", 2)
    c.setLineDash([])
    for (const { x, y, ink } of squares) {
      const [left, top] = [MIDDLE + x - SQUARE / 2, Y + y - SQUARE / 2]
      box(c, left + 0.4, top + 0.4, SQUARE - 0.8, SQUARE - 0.8, 3, TONES[ink])
      box(c, left + 2, top + 1.6, SQUARE - 4, 2.6, 1.3, "rgb(255 255 255 / 45%)")
    }
    const place = (angle: number): [number, number] => [MIDDLE + Math.cos(angle) * RADIUS, Y + Math.sin(angle) * RADIUS]
    for (const { from, square } of this.shots) line(c, [place(from), [MIDDLE + square.x, Y + square.y]], TONES[square.ink], 3)
    for (const rider of riders) this.ball(c, rider, ...place(rider.angle), 13)
    for (const [index, row] of rows.entries()) {
      const x = ROW_X + index * ROW_GAP
      box(c, x - 24, 259, 48, 54, 14, "rgb(255 255 255 / 60%)")
      if (row[1]) {
        c.globalAlpha = 0.45
        this.ball(c, row[1], x, 300, 9)
        c.globalAlpha = 1
      }
      if (row[0]) this.ball(c, row[0], x, 276, 14)
    }
    corner(c, stopwatch(this.spent), DARK)
    text(c, `${this.picture + 1} of ${PICTURES}`, 304, 23, 16, DARK, "right")
    // How many shooters the belt still takes.
    for (let spot = 0; spot < ROOM; spot++) disc(c, 14 + (spot % 2) * 12, 281 + Math.floor(spot / 2) * 12, 4, spot < ROOM - riders.length ? "#5a4fd0" : "rgb(70 60 140 / 22%)")
  }
}
