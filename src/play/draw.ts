// Shapes the games are drawn with.

import { TAU } from "@/lib/rules/angles"

export type Canvas = CanvasRenderingContext2D
export type Point = [x: number, y: number]

export const BRIGHT = ["#ff4d5e", "#ffb31a", "#2ecc71", "#2f8bff", "#a55eea", "#ff7ac6", "#16c7c7"] as const
export const DARK = "#1c1c1e"

export function disc(c: Canvas, x: number, y: number, radius: number, color: string): void {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, Math.max(0, radius), 0, TAU)
  c.fill()
}

export function hoop(c: Canvas, x: number, y: number, radius: number, color: string, width: number, from = 0, to = TAU): void {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.arc(x, y, Math.max(0, radius), from, to)
  c.stroke()
}

export function box(c: Canvas, x: number, y: number, width: number, height: number, radius: number, color: string): void {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, width, height, radius)
  c.fill()
}

export function line(c: Canvas, points: Point[], color: string, width: number): void {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = c.lineJoin = "round"
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.stroke()
}

export function shape(c: Canvas, points: Point[], color: string): void {
  c.fillStyle = color
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fill()
}

export function text(c: Canvas, words: string | number, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center"): void {
  c.font = `${size < 16 ? 600 : 750} ${size}px "Inter Variable", "Segoe UI", sans-serif`
  c.textAlign = align
  c.textBaseline = "alphabetic"
  c.fillStyle = color
  // Digits and capitals are about 0.72 of the font size tall, so this centers them.
  c.fillText(String(words), x, y + size * 0.36)
}

/** The score or the time, in the upper left corner. */
export const corner = (c: Canvas, words: string | number, color: string): void => text(c, words, 16, 23, 18, color, "left")

/** A ball with a light spot, and a smile if there is room for one. */
export function face(c: Canvas, x: number, y: number, radius: number, color: string): void {
  disc(c, x, y, radius, color)
  disc(c, x - radius * 0.3, y - radius * 0.38, radius * 0.34, "rgb(255 255 255 / 28%)")
  for (const side of [-1, 1]) disc(c, x + side * radius * 0.32, y - radius * 0.05, radius * 0.11, "#20222b")
  c.lineCap = "round"
  hoop(c, x, y + radius * 0.12, radius * 0.24, "#20222b", Math.max(1, radius * 0.09), 0.35, Math.PI - 0.35)
}

/** A square with rounded corners and a light edge, like a piece of candy. */
export function tile(c: Canvas, x: number, y: number, side: number, color: string): void {
  box(c, x + 0.8, y + 0.8, side - 1.6, side - 1.6, side * 0.2, color)
  box(c, x + side * 0.16, y + side * 0.12, side * 0.68, side * 0.2, side * 0.1, "rgb(255 255 255 / 35%)")
}

export const starPoints = (x: number, y: number, radius: number, tilt = 0): Point[] =>
  Array.from({ length: 10 }, (_, index) => {
    const angle = tilt - Math.PI / 2 + (index / 10) * TAU
    const away = index % 2 ? radius * 0.45 : radius
    return [x + Math.cos(angle) * away, y + Math.sin(angle) * away]
  })

/** The time left as a bar along the top. */
export function timeBar(c: Canvas, left: number, color: string, behind: string): void {
  box(c, 16, 8, 288, 5, 2.5, behind)
  if (left > 0) box(c, 16, 8, Math.max(5, 288 * left), 5, 2.5, left < 0.2 ? "#ff4d5e" : color)
}

/** 48 s, or 1:12 from a minute up. */
export const stopwatch = (seconds: number): string =>
  seconds < 60 ? `${Math.floor(seconds)} s` : `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

/** The tries of a round along the bottom, with what the finished ones reached. */
export function tries(c: Canvas, percents: number[], count: number, color: string): void {
  const width = 46
  for (let index = 0; index < count; index++) {
    const x = 160 + (index - (count - 1) / 2) * width
    const percent = percents[index]
    c.globalAlpha = percent === undefined ? 0.4 : 1
    if (percent === undefined) disc(c, x, 303, 3.5, color)
    else text(c, `${Math.round(percent)}%`, x, 303, 14, color)
  }
  c.globalAlpha = 1
}
