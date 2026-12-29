import { ease, TAU } from "@/lib/rules/angles"
import { CHANCES, dealCups, moved } from "@/lib/rules/follow"
import { type Canvas, corner, disc, type Point, shape, text } from "@/play/draw"
import { MIDDLE, Scene } from "@/play/scene"
import { cheer, note, thud } from "@/play/sound"

const Y = 172
const AROUND: Point = [102, 78]
const REACH = 30
/** Seconds for each part of a level. */
const [SHOW, COVER, REVEAL] = [1.1, 0.35, 1.2]
const LIFT = 40
const GEM = "#ffd43b"

/** Cups change places, and a gem hides under one of them. */
export class Follow extends Scene {
  private level = 1
  private deal = dealCups(1, this.random)
  private moment: "show" | "mix" | "pick" | "reveal" = "show"
  private since = 0
  private found = 0
  private chances = CHANCES
  private picked: number[] = []
  private pointer: Point = [0, 0]

  /** Where the gems are now. While the cups move this counts the finished steps. */
  private get gems(): number[] {
    if (this.moment === "show") return this.deal.gems
    const done = this.moment === "mix" ? Math.floor(this.since / this.deal.pace) : this.deal.steps.length
    return this.deal.gems.map((gem) => this.deal.steps.slice(0, done).reduce(moved, gem))
  }

  step(seconds: number): void {
    const before = Math.floor(this.since / this.deal.pace)
    this.since += seconds
    if (this.moment === "show" && this.since > SHOW + COVER) this.go("mix")
    else if (this.moment === "mix") {
      const step = Math.floor(this.since / this.deal.pace)
      if (step >= this.deal.steps.length) this.go("pick")
      else if (step !== before) note(step % 5, { kind: "sine", length: 0.08, loud: 0.06 })
    } else if (this.moment === "reveal" && this.since > REVEAL && !this.over) {
      this.deal = dealCups(this.level, this.random)
      this.picked = []
      this.go("show")
    }
  }
  private go(moment: typeof this.moment): void {
    this.moment = moment
    this.since = 0
  }

  move(x: number, y: number): void {
    this.pointer = [x, y]
  }
  down(x: number, y: number): void {
    this.move(x, y)
    const cup = this.under()
    if (this.moment !== "pick" || cup < 0 || this.picked.includes(cup)) return
    this.picked.push(cup)
    const [cx, cy] = this.place(cup)
    if (!this.gems.includes(cup)) {
      this.chances--
      this.go("reveal")
      this.shake(8)
      if (this.chances) thud()
      else this.fail(this.found, REVEAL)
      return
    }
    this.found++
    this.burst(cx, cy, GEM, 26, 220)
    if (this.picked.length < this.gems.length) return note(9, { length: 0.25 })
    cheer(4 + Math.min(this.level, 8))
    this.level++
    this.say(`Level ${this.level}`, MIDDLE, Y - 10, "#fff", 28)
    this.go("reveal")
  }

  private place(place: number): Point {
    const angle = (place / this.deal.cups) * TAU - Math.PI / 2
    return [MIDDLE + Math.cos(angle) * AROUND[0], Y + Math.sin(angle) * AROUND[1]]
  }
  private under(): number {
    const [x, y] = this.pointer
    const far = Array.from({ length: this.deal.cups }, (_, cup) => {
      const [cx, cy] = this.place(cup)
      return Math.hypot(cx - x, cy - 8 - y)
    })
    const nearest = far.indexOf(Math.min(...far))
    return far[nearest]! < REACH + 6 ? nearest : -1
  }

  /** Two cups that change places go around each other. */
  private spot(place: number): Point {
    const [x, y] = this.place(place)
    if (this.moment !== "mix") return [x, y]
    const step = Math.floor(this.since / this.deal.pace)
    const other = moved(place, this.deal.steps[step] ?? [])
    if (other === place) return [x, y]
    const [ox, oy] = this.place(other)
    const angle = ease(this.since / this.deal.pace - step) * Math.PI
    const [hx, hy] = [(x - ox) / 2, (y - oy) / 2]
    const [cos, sin] = [Math.cos(angle), Math.sin(angle) * 0.55]
    return [(x + ox) / 2 + hx * cos - hy * sin, (y + oy) / 2 + hy * cos + hx * sin]
  }

  private lift(place: number): number {
    if (this.moment === "show") return this.gems.includes(place) ? Math.min(ease(this.since / 0.25), 1 - ease((this.since - SHOW) / COVER)) : 0
    if (this.moment === "reveal") return this.picked.includes(place) || this.gems.includes(place) ? Math.min(ease(this.since / 0.2), 1 - ease((this.since - REVEAL + 0.25) / 0.25) * (this.over ? 0 : 1)) : 0
    if (this.moment === "pick") return this.picked.includes(place) ? 1 : this.under() === place ? 0.12 : 0
    return 0
  }

  draw(c: Canvas): void {
    c.save()
    c.translate(MIDDLE, Y + 12)
    c.scale(1, 0.76)
    disc(c, 0, 0, 144, "rgb(255 255 255 / 12%)")
    disc(c, 0, 0, 128, "rgb(255 255 255 / 9%)")
    c.restore()

    const cups = Array.from({ length: this.deal.cups }, (_, place) => ({ place, at: this.spot(place) }))
    for (const { place, at } of cups.sort((one, other) => one.at[1] - other.at[1])) {
      const lift = this.lift(place)
      const wrong = this.moment === "reveal" && this.picked.includes(place) && !this.gems.includes(place)
      if (lift > 0.2 && this.gems.includes(place)) this.gem(c, at[0], at[1] + 6)
      this.cup(c, at[0], at[1] - lift * LIFT, lift, wrong)
    }
    corner(c, `Level ${this.level}`, "#fff")
    for (let chance = 0; chance < CHANCES; chance++) disc(c, 300 - chance * 17, 23, 5.5, chance < this.chances ? "#ff5a6e" : "rgb(255 255 255 / 25%)")
    if (this.moment === "pick" || this.moment === "show") {
      const many = this.deal.gems.length > 1
      text(c, this.moment === "pick" ? (many ? "Where are the gems?" : "Where is the gem?") : many ? "Follow the gems" : "Follow the gem", MIDDLE, 298, 17, "#fff")
    }
  }

  private gem(c: Canvas, x: number, y: number): void {
    const shine = 1 + 0.06 * Math.sin(this.time * 9)
    const point = (px: number, py: number): Point => [x + px * shine, y + py * shine]
    shape(c, [point(-13, -4), point(-7, -12), point(7, -12), point(13, -4), point(0, 12)], GEM)
    shape(c, [point(-6, -4), point(-3, -12), point(3, -12), point(6, -4), point(0, 12)], "#fff3b0")
  }

  private cup(c: Canvas, x: number, y: number, lift: number, wrong: boolean): void {
    if (lift) {
      c.save()
      c.translate(x, y + 20 + lift * LIFT)
      c.scale(1, 0.35)
      disc(c, 0, 0, 24, "rgb(0 0 0 / 22%)")
      c.restore()
    }
    shape(c, [[x - 17, y - 26], [x + 17, y - 26], [x + 25, y + 18], [x - 25, y + 18]], wrong ? "#8b90b5" : "#ff5a6e")
    shape(c, [[x - 17, y - 26], [x - 8, y - 26], [x - 12, y + 18], [x - 25, y + 18]], "rgb(255 255 255 / 22%)")
    shape(c, [[x - 20.5, y - 7], [x + 20.5, y - 7], [x + 22.3, y + 3], [x - 22.3, y + 3]], "rgb(255 255 255 / 85%)")
    c.fillStyle = wrong ? "#a9adcb" : "#ff8a98"
    c.beginPath()
    c.ellipse(x, y - 26, 17, 5, 0, 0, TAU)
    c.fill()
    c.fillStyle = wrong ? "#6f7499" : "#d93850"
    c.beginPath()
    c.roundRect(x - 27, y + 15, 54, 7, 3.5)
    c.fill()
  }
}
