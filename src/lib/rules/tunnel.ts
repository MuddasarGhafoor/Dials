// Tunnel: rings come closer, each with one opening. The dot has to be in front of it in time.

import { clamp, turn } from "./angles.ts"
import { between, type Random } from "./luck.ts"

export interface Gate {
  radius: number
  angle: number
  /** Half of the opening. */
  open: number
  number: number
}

export interface Tunnel {
  gates: Gate[]
  /** Where the dot is, and where the player wants it. */
  at: number
  aim: number
  wait: number
  made: number
  passed: number
  time: number
}

/** The dot stays this far from the middle. */
export const TRACK = 112
const FAR = 300
const TURN = 16

export const startTunnel = (): Tunnel => ({ gates: [], at: -Math.PI / 2, aim: -Math.PI / 2, wait: 0, made: 0, passed: 0, time: 0 })

/** Moves everything on. Returns whether a gate was passed or hit. */
export function stepTunnel(game: Tunnel, seconds: number, random: Random): "passed" | "hit" | null {
  const pace = 1.25 + Math.min(1.25, game.time * 0.03)
  game.time += seconds
  game.wait -= seconds * pace
  if (game.wait <= 0) {
    const before = game.gates.at(-1)?.angle ?? -Math.PI / 2
    game.wait = 0.92
    game.gates.push({ radius: 5, angle: before + between(-1.7, 1.7, random), open: Math.max(0.33, 0.62 - game.time * 0.008), number: game.made++ })
  }
  game.at += clamp(turn(game.at, game.aim), -TURN * seconds, TURN * seconds)
  let happened: "passed" | "hit" | null = null
  for (const gate of game.gates) {
    const before = gate.radius
    gate.radius *= 1 + 1.75 * pace * seconds
    if (before >= TRACK || gate.radius < TRACK) continue
    // The dot has a width too.
    if (Math.abs(turn(gate.angle, game.at)) >= gate.open - 0.04) return "hit"
    game.passed++
    happened = "passed"
  }
  game.gates = game.gates.filter(({ radius }) => radius < FAR)
  return happened
}
