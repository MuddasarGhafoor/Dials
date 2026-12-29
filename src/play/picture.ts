// Paints a landscape for Align, a different one for every board. 0, 0 is the middle.

import { any, below, type Random } from "@/lib/rules/luck"

interface Colors {
  sky: [string, string, string]
  sun: string
  far: string
  near: string
  land: string
  water: string
  tree: string
  snow: string
}

const LIGHTS: Colors[] = [
  { sky: ["#2b5fd9", "#f59ab0", "#ffd9a0"], sun: "#fff1b8", far: "#8a83d6", near: "#6a62c4", land: "#3f8f6b", water: "#2f6f9f", tree: "#1f5d44", snow: "#ffffff" },
  { sky: ["#2f8fe8", "#8fd0ff", "#e4f6ff"], sun: "#ffe27a", far: "#7fa6d8", near: "#4f7fc0", land: "#58a94a", water: "#2a86c7", tree: "#2c6e35", snow: "#ffffff" },
  { sky: ["#101a4a", "#33408f", "#7a6bc0"], sun: "#f4f1ff", far: "#3c3f86", near: "#2a2c66", land: "#23614f", water: "#1b3a78", tree: "#123f35", snow: "#d9dcff" },
  { sky: ["#d9480f", "#ff9b54", "#ffe3b0"], sun: "#fff6d8", far: "#b5586b", near: "#8a3a55", land: "#a86a2c", water: "#b34a3c", tree: "#5f3a1c", snow: "#ffe9d6" },
]
const SAILS = ["#e5533d", "#ffc83d", "#ffffff", "#e64980"]
const FULL = 2 * Math.PI
/** The width and height of the picture. */
export const PAINTED = 460

export function paint(c: CanvasRenderingContext2D, random: Random): void {
  const colors = any(LIGHTS, random)
  const between = (from: number, to: number) => from + random() * (to - from)
  const shape = (color: string, points: [number, number][]) => {
    c.fillStyle = color
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.fill()
  }
  const disc = (color: string, x: number, y: number, radius: number) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, radius, 0, FULL)
    c.fill()
  }

  const sky = c.createLinearGradient(0, -220, 0, 110)
  for (const [index, color] of colors.sky.entries()) sky.addColorStop(index / 2, color)
  c.fillStyle = sky
  c.fillRect(-230, -230, 460, 460)

  // The sun with its rays, or the moon.
  const [sunX, sunY] = [between(-110, 110), between(-120, -70)]
  c.strokeStyle = colors.sun
  c.globalAlpha = 0.5
  c.lineWidth = 7
  for (let ray = 0; ray < 16; ray++) {
    const [x, y] = [Math.cos((ray / 16) * FULL), Math.sin((ray / 16) * FULL)]
    c.beginPath()
    c.moveTo(sunX + x * 58, sunY + y * 58)
    c.lineTo(sunX + x * 86, sunY + y * 86)
    c.stroke()
  }
  c.globalAlpha = 1
  disc(colors.sun, sunX, sunY, 45)

  for (let cloud = 0; cloud < 4; cloud++) {
    const [x, y, size] = [between(-190, 130), between(-190, -20), between(0.6, 1.1)]
    const white = "rgb(255 255 255 / 88%)"
    disc(white, x, y, 19 * size)
    disc(white, x + 23 * size, y - 9 * size, 25 * size)
    disc(white, x + 48 * size, y, 18 * size)
    c.fillRect(x, y - 1, 48 * size, 19 * size)
  }

  // Two rows of mountains, the near ones with snow.
  const range = (color: string, foot: number, height: [number, number], snow: boolean) => {
    for (let x = -250 + below(40, random); x < 250; x += between(75, 115)) {
      const [top, half] = [foot - between(...height), between(75, 105)]
      shape(color, [[x - half, foot], [x, top], [x + half, foot]])
      if (!snow) continue
      const part = 0.24
      const [down, across] = [(foot - top) * part, half * part]
      shape(colors.snow, [[x, top], [x + across, top + down], [x + across * 0.3, top + down * 0.75], [x - across * 0.3, top + down * 1.15], [x - across, top + down]])
    }
  }
  range(colors.far, 90, [90, 135], false)
  range(colors.near, 95, [60, 115], true)

  shape(colors.land, [[-230, between(70, 100)], [between(-120, -60), between(52, 74)], [between(20, 100), between(66, 92)], [230, between(50, 80)], [230, 150], [-230, 150]])
  c.fillStyle = colors.water
  c.fillRect(-230, 128, 460, 110)

  const tree = (x: number, y: number, size: number) => {
    c.fillStyle = "#5a3a28"
    c.fillRect(x - 4 * size, y, 8 * size, 16 * size)
    shape(colors.tree, [[x - 23 * size, y + 4], [x, y - 50 * size], [x + 23 * size, y + 4]])
  }
  for (const side of [-1, 1]) for (let count = 0; count < 3; count++) tree(side * between(85, 195), between(92, 112), between(0.75, 1.1))

  // A house on the shore.
  const [houseX, wall, roof] = [between(-40, 40), "#fff4e4", any(SAILS.slice(0, 2), random)]
  c.fillStyle = wall
  c.fillRect(houseX - 27, 84, 54, 34)
  shape(roof, [[houseX - 36, 85], [houseX, 56], [houseX + 36, 85]])
  c.fillStyle = "#5a3a28"
  c.fillRect(houseX - 7, 95, 14, 23)

  // A boat, and light on the water.
  c.strokeStyle = "rgb(255 255 255 / 55%)"
  c.lineWidth = 5
  c.lineCap = "round"
  for (let wave = 0; wave < 9; wave++) {
    const [x, y, length] = [between(-170, 110), 140 + wave * 8, between(28, 64)]
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + length, y)
    c.stroke()
  }
  const [boatX, boatY] = [between(-90, 90), 172]
  shape("#5a3a28", [[boatX - 34, boatY], [boatX + 34, boatY], [boatX + 22, boatY + 15], [boatX - 22, boatY + 15]])
  shape(any(SAILS, random), [[boatX + 2, boatY - 4], [boatX + 2, boatY - 50], [boatX + 30, boatY - 4]])
  shape(any(SAILS, random), [[boatX - 3, boatY - 4], [boatX - 3, boatY - 38], [boatX - 24, boatY - 4]])
}
