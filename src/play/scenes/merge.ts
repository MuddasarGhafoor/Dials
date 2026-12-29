import { ease } from "@/lib/rules/angles"
import { BOWL, DROP_Y, dropBall, dropX, isFull, LINE, RADII, startMerge, stepMerge } from "@/lib/rules/merge"
import { grouped } from "@/lib/stats"
import { type Canvas, DARK, face, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { note } from "@/play/sound"

const TONES = ["#ff7ac6", "#a55eea", "#2f8bff", "#16c7c7", "#2ecc71", "#ffd43b", "#ff922b", "#ff4d5e"]

export class Merge extends Scene {
  private game = startMerge(this.random)
  private at = MIDDLE

  step(seconds: number): void {
    for (const { x, y, size, points } of stepMerge(this.game, seconds)) {
      this.burst(x, y, TONES[size] ?? TONES[0]!, 8 + size * 3, 120 + size * 25)
      this.say(`+${points}`, x, y - 8, DARK, 13 + size * 2)
      note(size * 2 + 2, { length: 0.25 })
      if (size > 4) this.shake(size * 1.4)
    }
    if (isFull(this.game)) this.end({ found: this.game.points })
  }

  move(x: number): void {
    this.at = x
  }
  down(x: number): void {
    this.at = x
    this.press()
  }
  press(): void {
    if (dropBall(this.game, this.at, this.random)) note(1, { length: 0.08, loud: 0.07 })
  }

  draw(c: Canvas): void {
    const { balls, next, high, points } = this.game
    const [left, right] = [BOWL.x - BOWL.radius, BOWL.x + BOWL.radius]
    c.beginPath()
    c.moveTo(left, BOWL.top)
    c.lineTo(left, BOWL.y)
    c.arc(BOWL.x, BOWL.y, BOWL.radius, Math.PI, 0, true)
    c.lineTo(right, BOWL.top)
    c.fillStyle = "rgb(255 255 255 / 55%)"
    c.fill()
    c.strokeStyle = "#fff"
    c.lineWidth = 6
    c.lineCap = "round"
    c.stroke()

    const x = dropX(this.at, next)
    c.setLineDash([5, 7])
    c.lineWidth = 1.5
    c.strokeStyle = high ? "#ff4d5e" : "rgb(0 0 0 / 18%)"
    c.beginPath()
    c.moveTo(left + 6, LINE)
    c.lineTo(right - 6, LINE)
    c.stroke()
    c.strokeStyle = "rgb(0 0 0 / 13%)"
    c.beginPath()
    c.moveTo(x, 54)
    c.lineTo(x, 290)
    c.stroke()
    c.setLineDash([])

    if (!this.over) face(c, x, DROP_Y, RADII[next]!, TONES[next]!)
    for (const ball of balls) face(c, ball.x, ball.y, RADII[ball.size]! * (0.75 + 0.25 * ease(ball.age / 0.15)), TONES[ball.size]!)
    // Down here the falling balls never cover it.
    text(c, grouped(points), 14, 300, 20, DARK, "left")
  }
}
