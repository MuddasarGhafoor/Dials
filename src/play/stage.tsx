// What the games share: their props, a square board and the ways to tell the time.

import { type ComponentProps, type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react"
import type { Random } from "@/lib/rules/luck"
import type { Level } from "@/lib/rules/rings"
import { cn } from "@/lib/utils"

/** The explanation before a first round, the countdown, the round and its result. */
export type Phase = "intro" | "countdown" | "playing" | "ended"

export interface Result {
  found: number
  mistakes: number
  cleared: boolean
}

export interface GameProps {
  phase: Phase
  level: Level
  random: Random
  /** When the round started, on the clock of `performance.now()`. */
  clock: { startedAt: number }
  /** Saves the round at once and shows its result after a moment. */
  finish: (result: Result, after?: number) => void
}

/** Boards are drawn this wide, with 0, 0 in the middle, and stretched to their place. */
const WIDTH = 460

export function Board({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      viewBox={`${-WIDTH / 2} ${-WIDTH / 2} ${WIDTH} ${WIDTH}`}
      className={cn("absolute inset-0 size-full touch-none [&_text]:pointer-events-none", className)}
      {...props}
    />
  )
}

/** Where the pointer is on a board. */
export function onBoard(event: PointerEvent): { x: number; y: number } {
  const box = event.currentTarget.getBoundingClientRect()
  return {
    x: ((event.clientX - box.left) / box.width - 0.5) * WIDTH,
    y: ((event.clientY - box.top) / box.height - 0.5) * WIDTH,
  }
}

/** Text in the middle of a point. */
export function Label({ x = 0, y = 0, size, className, children }: { x?: number; y?: number; size: number; className?: string; children: ReactNode }) {
  return (
    <text x={x} y={y + size * 0.36} fontSize={size} textAnchor="middle" className={cn("fill-foreground font-semibold", className)}>
      {children}
    </text>
  )
}

/** Beside the board, in the upper left corner. */
export function Status({ children }: { children: ReactNode }) {
  return <span className="pointer-events-none absolute top-0 left-1 text-[15px] font-semibold">{children}</span>
}

// ---------- shapes ----------

/** Degrees go to the right, starting at the top. */
export function polar(radius: number, degrees: number): [x: number, y: number] {
  const angle = (degrees * Math.PI) / 180
  return [radius * Math.sin(angle), -radius * Math.cos(angle)]
}

const point = (radius: number, degrees: number): string => polar(radius, degrees).map((value) => value.toFixed(2)).join(" ")

export const arc = (radius: number, from: number, to: number): string =>
  `M${point(radius, from)}A${radius} ${radius} 0 0 1 ${point(radius, to)}`

export const sector = (inner: number, outer: number, from: number, to: number): string =>
  `${arc(outer, from, to)}L${point(inner, to)}A${inner} ${inner} 0 0 0 ${point(inner, from)}Z`

// ---------- time ----------

/**
 * Runs something before every picture, with the seconds since the last one.
 * As a layout effect it ends together with its board, so nothing is drawn on one that is already gone.
 */
export function useFrame(active: boolean, run: (seconds: number) => void): void {
  const latest = useRef(run)
  latest.current = run
  useLayoutEffect(() => {
    if (!active) return
    let last = performance.now()
    let pending = 0
    const frame = () => {
      pending = requestAnimationFrame(frame)
      const now = performance.now()
      latest.current(Math.min(now - last, 50) / 1000)
      last = now
    }
    pending = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(pending)
  }, [active])
}

/** The time left, running around the board. */
export function TimeLeft({ phase, clock, limit, onUp }: Pick<GameProps, "phase" | "clock"> & { limit: number; onUp: () => void }) {
  const line = useRef<SVGCircleElement>(null)
  useFrame(phase === "playing", () => {
    const left = 1 - (performance.now() - clock.startedAt) / limit
    line.current!.style.strokeDashoffset = String(1 - Math.max(0, left))
    line.current!.classList.toggle("stroke-destructive", left * limit <= 10_000)
    if (left <= 0) onUp()
  })
  return (
    <circle
      ref={line}
      r={222}
      pathLength={1}
      strokeDasharray="1 2"
      strokeWidth={5}
      strokeLinecap="round"
      transform="rotate(-90)"
      opacity={phase === "playing" ? 1 : 0}
      className="fill-none stroke-mark"
    />
  )
}

/** The time a puzzle takes. It stops as soon as `running` does. */
export function Stopwatch({ running, clock }: Pick<GameProps, "clock"> & { running: boolean }) {
  const [seconds, setSeconds] = useState(0)
  useFrame(running, () => setSeconds(Math.floor((performance.now() - clock.startedAt) / 1000)))
  return <Status>{seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</Status>
}

// ---------- tests ----------

/** Lets the test script see what it has to click. Left out of the built app. */
export function useTest(hooks: Record<string, unknown>): void {
  if (!import.meta.env.DEV) return
  const page = window as { test?: Record<string, unknown> }
  page.test = Object.assign(page.test ?? {}, hooks)
}
