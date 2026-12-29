// What every game is: a square picture that moves, takes clicks, and bursts when something goes well.

import { clamp, ease, TAU } from "@/lib/rules/angles"
import { between, type Random } from "@/lib/rules/luck"
import type { Level } from "@/lib/rules/rings"
import { BRIGHT, type Canvas, DARK, disc, text } from "@/play/draw"
import { cheer, thud } from "@/play/sound"

/** Every picture is this wide and high, with 0, 0 in the upper left corner, and stretched to its place. */
export const SIDE = 320
export const MIDDLE = SIDE / 2

export interface Result {
  found: number
  mistakes: number
  /** Everything was solved, so the time counts. */
  cleared: boolean
}

export interface Stage {
  random: Random
  level: Level
  /** Saves the round at once and shows its result after some seconds. */
  finish: (result: Result, after: number) => void
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  life: number
  age: number
  color: string
}

interface Words {
  words: string
  x: number
  y: number
  size: number
  color: string
  age: number
}

const GRAVITY = 320
const WORDS_LAST = 0.9

export abstract class Scene {
  protected readonly stage: Stage
  protected readonly random: Random
  /** Seconds since the round started, set before every step. Goes on after the end. */
  time = 0
  /** Seconds added for mistakes. */
  extra = 0
  over = false
  private ended = 0
  private sparks: Spark[] = []
  private said: Words[] = []
  private shaking = 0
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches

  constructor(stage: Stage) {
    this.stage = stage
    this.random = stage.random
  }

  /** The time the round took, or has taken so far. */
  get spent(): number {
    return this.over ? this.ended : this.time
  }

  /** Moves the game on, while it runs. */
  step(_seconds: number): void {}
  /** Moves what still moves after the end. */
  rest(_seconds: number): void {}
  abstract draw(c: Canvas): void

  /** A click where the place does not matter, or the space bar. */
  press(): void {}
  down(_x: number, _y: number): void {
    this.press()
  }
  move(_x: number, _y: number): void {}
  up(): void {}

  protected end(result: Partial<Result> & { found: number }, after = 0.7): void {
    if (this.over) return
    this.ended = this.time
    this.over = true
    this.stage.finish({ mistakes: 0, cleared: false, ...result }, after)
  }

  /** The end of a puzzle, which is about its time. */
  protected solve(mistakes = 0, after = 1): void {
    this.party()
    this.end({ found: 1, mistakes, cleared: true }, after)
  }

  /** The end of a game that lasts until something goes wrong. */
  protected fail(found: number, after = 0.8): void {
    this.shake(12)
    thud()
    this.end({ found, mistakes: 1 }, after)
  }

  // ---------- effects ----------

  // They never use the round's own luck, so a daily puzzle stays the same for everyone.

  burst(x: number, y: number, color: string, count = 14, speed = 170): void {
    for (let spark = 0; spark < (this.calm ? count / 4 : count); spark++) {
      const angle = Math.random() * TAU
      const away = between(0.3, 1, Math.random) * speed
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * away,
        vy: Math.sin(angle) * away,
        radius: between(1.5, 4.5, Math.random),
        life: between(0.35, 0.75, Math.random),
        age: 0,
        color,
      })
    }
  }

  /** Bursts all over the picture. */
  party(): void {
    for (const color of BRIGHT) this.burst(between(50, 270, Math.random), between(60, 230, Math.random), color, 16, 240)
    cheer()
  }

  say(words: string, x: number, y: number, color: string = DARK, size = 18): void {
    this.said.push({ words, x, y, color, size, age: 0 })
  }

  shake(strength: number): void {
    if (!this.calm) this.shaking = Math.max(this.shaking, strength)
  }

  /** Called before every picture, also before the start and after the end. */
  moveEffects(seconds: number): void {
    this.shaking = Math.max(0, this.shaking - seconds * 30)
    for (const spark of this.sparks) {
      spark.age += seconds
      spark.vy += GRAVITY * seconds
      spark.x += spark.vx * seconds
      spark.y += spark.vy * seconds
    }
    for (const words of this.said) words.age += seconds
    this.sparks = this.sparks.filter(({ age, life }) => age < life)
    this.said = this.said.filter(({ age }) => age < WORDS_LAST)
  }

  paint(c: Canvas): void {
    c.save()
    if (this.shaking) c.translate(between(-0.5, 0.5, Math.random) * this.shaking, between(-0.5, 0.5, Math.random) * this.shaking)
    c.save()
    this.draw(c)
    c.restore()
    for (const { x, y, radius, age, life, color } of this.sparks) {
      c.globalAlpha = clamp(1 - age / life)
      disc(c, x, y, radius, color)
    }
    for (const { words, x, y, size, color, age } of this.said) {
      c.globalAlpha = 1 - ease(age / WORDS_LAST)
      text(c, words, x, y - 34 * ease(age), size, color)
    }
    c.restore()
  }
}
