import { ChartColumn, RotateCcw } from "lucide-react"
import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dial } from "@/lib/dial"
import {
  type Cell,
  type Level,
  makeRings,
  nextLevel,
  pick,
  PLAY_HUB,
  position,
  range,
  ringCount,
  type Round,
  scatter,
  TIME_LIMIT,
} from "@/lib/game"
import { onChange, saveRound } from "@/lib/native"
import type { Settings } from "@/lib/plan"
import { best, clock, isBetter, plural } from "@/lib/stats"
import { onThemeChange } from "@/lib/theme"

type Phase = "countdown" | "playing" | "ended"

const HUB: Record<Phase, number> = { countdown: PLAY_HUB, playing: PLAY_HUB, ended: 0.56 }
const COUNT = 800
const HURRY = 10_000
const HIT_TIME = 320
const MISS_TIME = 420
/** The buttons of the outcome appear under the pointer, so clicks meant for numbers must not press them. */
const SETTLE = 700

/** What changes many times a second, and so stays out of React. */
interface Game {
  phase: Phase
  cells: Cell[]
  turned: number
  hub: number
  next: number
  mistakes: number
  startedAt: number
  hit: { value: number; at: number } | null
  miss: { value: number; at: number } | null
}

const deal = (level: Level): Game => ({
  phase: "countdown",
  cells: scatter(level),
  turned: 0,
  hub: PLAY_HUB,
  next: 1,
  mistakes: 0,
  startedAt: 0,
  hit: null,
  miss: null,
})

interface Props {
  level: Level
  goal: number
  rounds: Round[]
  change: (part: Partial<Settings>) => void
  openReport: () => void
}

export function Rings({ level, goal, rounds, change, openReport }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const dial = useRef<Dial>(null)
  const game = useRef<Game>(null as never)
  game.current ??= deal(level)
  const [phase, setPhase] = useState<Phase>("countdown")
  const [count, setCount] = useState(3)
  const [next, setNext] = useState(1)
  const [left, setLeft] = useState(TIME_LIMIT / 1000)
  const [outcome, setOutcome] = useState<{ round: Round; isBest: boolean } | null>(null)
  const [settled, setSettled] = useState(false)
  const [problem, setProblem] = useState("")

  const start = useCallback((level: Level) => {
    game.current = deal(level)
    setProblem("")
    setNext(1)
    setCount(3)
    setLeft(TIME_LIMIT / 1000)
    setPhase("countdown")
  }, [])

  const finish = () => {
    const { cells, next, mistakes, startedAt } = game.current
    const round: Round = {
      game: "rings",
      at: Date.now(),
      level: cells.length,
      found: next - 1,
      ms: Math.round(Math.min(TIME_LIMIT, performance.now() - startedAt)),
      mistakes,
      cleared: next > cells.length,
      goal,
    }
    const earlier = rounds.filter((past) => past.level === round.level)
    game.current.phase = "ended"
    setOutcome({ round, isBest: earlier.length > 0 && isBetter(round, best(earlier)) })
    setSettled(false)
    setPhase("ended")
    saveRound(round).catch((error) => setProblem(`This round could not be saved: ${error}`))
  }
  const finishNow = useRef(finish)
  finishNow.current = finish

  // The countdown.
  useEffect(() => {
    if (phase !== "countdown") return
    const timer = setTimeout(() => {
      if (count > 1) return setCount(count - 1)
      game.current.phase = "playing"
      game.current.startedAt = performance.now()
      setPhase("playing")
    }, COUNT)
    return () => clearTimeout(timer)
  }, [phase, count])

  useEffect(() => {
    if (phase !== "ended") return
    const timer = setTimeout(() => setSettled(true), SETTLE)
    return () => clearTimeout(timer)
  }, [phase])

  // The drawing.
  useEffect(() => {
    const disc = (dial.current = new Dial(canvas.current!))
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let last = performance.now()
    let pending = 0

    const frame = () => {
      const now = performance.now()
      const passed = Math.min(now - last, 100) / 1000
      last = now
      const state = game.current
      state.turned += passed * (state.phase === "ended" ? 0.15 : 1)
      const hub = HUB[state.phase]
      state.hub = Math.abs(hub - state.hub) < 0.002 || calm.matches ? hub : state.hub + (hub - state.hub) * Math.min(1, passed * 10)

      const left = state.phase === "playing" ? Math.max(0, TIME_LIMIT - (now - state.startedAt)) : TIME_LIMIT
      if (state.phase === "playing") {
        setLeft(Math.ceil(left / 1000))
        if (left === 0) finishNow.current()
      }
      const effect = (event: { value: number; at: number } | null, length: number) =>
        event && now - event.at < length ? { value: event.value, progress: (now - event.at) / length } : null
      disc.draw({
        rings: makeRings(ringCount(state.cells.length as Level), state.hub),
        cells: state.cells,
        turned: state.turned,
        hub: state.hub,
        next: state.next,
        showNumbers: state.phase !== "countdown",
        timeLeft: state.phase === "ended" ? null : left / TIME_LIMIT,
        hurry: left <= HURRY,
        hit: effect(state.hit, HIT_TIME),
        miss: effect(state.miss, MISS_TIME),
        reveal: state.phase === "ended",
      })
      pending = requestAnimationFrame(frame)
    }
    frame()

    const sizes = new ResizeObserver(() => disc.resize())
    sizes.observe(disc.canvas)
    const stopTheme = onThemeChange(() => disc.readColors())
    return () => {
      cancelAnimationFrame(pending)
      sizes.disconnect()
      stopTheme()
    }
  }, [])

  // Asked for another round while the last result is still on screen.
  useEffect(() => {
    if (phase !== "ended") return
    return onChange("play-asked", () => start(level))
  }, [phase, level, start])

  const choose = (event: PointerEvent) => {
    const state = game.current
    if (state.phase !== "playing" || event.button !== 0) return
    const disc = dial.current!
    const rings = makeRings(ringCount(state.cells.length as Level), state.hub)
    const reach = Math.max(18, disc.textSize(rings) * 1.1) / disc.radius
    const cell = pick(state.cells, rings, state.turned, state.next, disc.toDisc(event.clientX, event.clientY), reach)
    if (!cell) return
    if (cell.value !== state.next) {
      state.mistakes++
      state.miss = { value: cell.value, at: performance.now() }
      return
    }
    state.hit = { value: state.next, at: performance.now() }
    state.next++
    if (state.next > state.cells.length) finish()
    else setNext(state.next)
  }

  // Lets the test script find numbers on the canvas. Left out of the built app.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      test: {
        where: (value: number) => {
          const { cells, hub, turned } = game.current
          const cell = cells.find((other) => other.value === value)!
          const spot = position(cell, makeRings(ringCount(cells.length as Level), hub), turned)
          const box = canvas.current!.getBoundingClientRect()
          const radius = dial.current!.radius
          return { x: box.left + box.width / 2 + spot.x * radius, y: box.top + box.height / 2 + spot.y * radius }
        },
        skip: (ms: number) => (game.current.startedAt -= ms),
      },
    })
  }

  const harder = outcome?.round.cleared ? nextLevel(outcome.round.level) : undefined
  const again = (level: Level) => {
    change({ level })
    start(level)
  }

  return (
    <div className="absolute inset-0 grid animate-in place-items-center p-5 duration-300 fade-in-0 [container-type:size]">
      <div className="relative aspect-square w-[min(100cqw,100cqh)]">
        <canvas ref={canvas} aria-label="Rings with numbers" onPointerDown={choose} className="absolute inset-0 size-full rounded-full" />
        <div className="pointer-events-none absolute inset-[22%] grid place-items-center text-center">
          {phase === "countdown" && (
            <span key={count} className="animate-in text-7xl font-semibold tracking-tight duration-300 zoom-in-75 fade-in-0">
              {count}
            </span>
          )}
          {phase === "playing" && (
            <span className="grid gap-1.5">
              <span className="text-6xl leading-none font-semibold tracking-tight">{next}</span>
              <span className={left * 1000 <= HURRY ? "font-semibold text-destructive" : "text-muted-foreground"}>{left} s left</span>
            </span>
          )}
          {phase === "ended" && outcome && (
            <div className={`grid animate-in justify-items-center gap-1.5 delay-200 duration-500 fill-mode-both fade-in-0 ${settled ? "pointer-events-auto" : ""}`}>
              <span className="text-base font-medium">
                {outcome.isBest ? "New best" : outcome.round.cleared ? `${range(outcome.round.level)} cleared` : "Time's up"}
              </span>
              <span className="text-5xl font-semibold tracking-tight">
                {outcome.round.cleared ? clock(outcome.round.ms) : `${outcome.round.found} of ${outcome.round.level}`}
              </span>
              <span className="text-muted-foreground">
                {!outcome.round.cleared && <span className="block">You were looking for {outcome.round.found + 1}.</span>}
                {outcome.round.mistakes ? `${plural(outcome.round.mistakes, "wrong click")}.` : "No wrong clicks."}
              </span>
              {problem && <span className="font-medium text-destructive">{problem}</span>}
              <div className="mt-3 flex gap-2">
                <Button
                  variant={harder ? "secondary" : "default"}
                  onClick={() => again(outcome.round.level as Level)}
                  className={`h-9 rounded-full font-semibold ${harder ? "w-9" : "px-4"}`}
                  title={harder && "Play again"}
                  aria-label="Play again"
                >
                  <RotateCcw />
                  {!harder && "Play again"}
                </Button>
                {harder && (
                  <Button onClick={() => again(harder)} className="h-9 rounded-full px-4 font-semibold">
                    Try {range(harder)}
                  </Button>
                )}
                <Button variant="secondary" onClick={openReport} className="size-9 rounded-full" title="Open Dials" aria-label="Open Dials">
                  <ChartColumn />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
