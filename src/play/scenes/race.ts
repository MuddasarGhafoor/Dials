import { clamp } from "@/lib/rules/angles"
import { LENGTH, MARBLE, MARBLES, placeOf, POINTS, pushOn, RACES, startRace, stepRace } from "@/lib/rules/race"
import { BRIGHT, box, type Canvas, corner, DARK, disc, face, shape, text } from "@/play/draw"
import { MIDDLE, Scene, SIDE } from "@/play/scene"
import { cheer, note, thud } from "@/play/sound"

const PLACES = ["1st", "2nd", "3rd", "4th", "Last"]
const WAIT = 0.5
const PAUSE = 1.7
const PLATE = "rgb(255 255 255 / 80%)"

export class Race extends Scene {
  private race = startRace(this.random)
  private number = 1
  private points = 0
  private camera = 0
  private waited = 0
  private pause = 0

  step(seconds: number): void {
    const { marbles, pick } = this.race
    if (pick === null) return
    this.waited += seconds
    if (this.waited < WAIT) return
    for (const _ of stepRace(this.race, seconds, this.random)) note(6 + Math.floor(Math.random() * 9), { kind: "sine", length: 0.06, loud: 0.03 })
    const lead = this.pause ? marbles[pick]!.y : Math.max(...marbles.map(({ y }) => Math.min(y, LENGTH)))
    this.camera += (clamp(lead - 190, 0, LENGTH - 270) - this.camera) * Math.min(1, seconds * 5)

    const place = placeOf(this.race)
    if (place < 0) return
    if (!this.pause) this.arrive(place)
    this.pause += seconds
    if (this.pause < PAUSE || this.over) return
    this.race = startRace(this.random)
    this.number++
    this.camera = this.waited = this.pause = 0
  }

  private arrive(place: number): void {
    const marble = this.race.marbles[this.race.pick!]!
    this.points += POINTS[place]!
    this.say(`${PLACES[place]}  +${POINTS[place]}`, MIDDLE, 130, DARK, 34)
    if (place === 0) {
      this.burst(marble.x, LENGTH - this.camera, BRIGHT[this.race.pick!]!, 34, 280)
      cheer()
    } else if (place === MARBLES - 1) thud()
    else note(5, { length: 0.3 })
    if (this.number === RACES) this.end({ found: this.points }, PAUSE)
  }

  down(x: number): void {
    if (this.race.pick === null) {
      this.race.pick = clamp(Math.round((x - 80) / 40), 0, MARBLES - 1)
      note(5)
    } else this.press()
  }
  press(): void {
    if (this.waited < WAIT || !pushOn(this.race)) return
    const { x, y } = this.race.marbles[this.race.pick!]!
    this.burst(x, y - this.camera - MARBLE, "#ffffff", 10, 120)
    note(8, { length: 0.12 })
  }

  draw(c: Canvas): void {
    const { marbles, pegs, pick, pushes } = this.race
    c.save()
    c.translate(0, -this.camera)
    for (const { x, y, radius, wide, flash } of pegs) {
      if (y < this.camera - 20 || y > this.camera + SIDE + 20) continue
      disc(c, x, y, radius + flash * 2.5, flash ? (wide ? "#ffd43b" : "#ffffff") : wide ? "#ff922b" : "#6b8bd6")
    }
    for (let square = 0; square < 40; square++) {
      c.fillStyle = (square + Math.floor(square / 20)) % 2 ? "#fff" : DARK
      c.fillRect((square % 20) * 16, LENGTH + Math.floor(square / 20) * 10, 16, 10)
    }
    for (const [index, { x, y, slips }] of marbles.entries()) {
      if (index === pick) {
        disc(c, x, y, MARBLE + 3.5, slips > 0 ? "#ffd43b" : "#fff")
        shape(c, [[x - 6, y - 26], [x + 6, y - 26], [x, y - 17]], DARK)
      }
      face(c, x, y, pick === null ? 13 : MARBLE, BRIGHT[index]!)
    }
    c.restore()

    if (pick === null) {
      text(c, "Pick a marble", MIDDLE, 82, 19, DARK)
      text(c, `Race ${this.number} of ${RACES}`, 16, 17, 14, DARK, "left")
      return
    }
    // On plates, since pegs roll by below.
    box(c, 8, 9, 17 + 11 * String(this.points).length, 27, 13.5, PLATE)
    corner(c, this.points, DARK)
    box(c, 306, 14, 6, 292, 3, "rgb(255 255 255 / 60%)")
    for (const [index, { y }] of marbles.entries()) disc(c, 309, 14 + 292 * clamp(y / LENGTH), index === pick ? 6.5 : 4.5, BRIGHT[index]!)
    // The pushes that are left.
    if (pushes) box(c, 8, 289, 13 + 17 * pushes, 27, 13.5, PLATE)
    for (let push = 0; push < pushes; push++) shape(c, [[16 + push * 17, 298], [29 + push * 17, 298], [22.5 + push * 17, 308]], DARK)
  }
}
