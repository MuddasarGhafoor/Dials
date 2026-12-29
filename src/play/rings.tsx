import { type PointerEvent, useEffect, useRef, useState } from "react"
import { Dial } from "@/lib/dial"
import { makeRings, pick, PLAY_HUB, position, ringCount, scatter, TIME_LIMIT } from "@/lib/rules/rings"
import { onThemeChange } from "@/lib/theme"
import { type GameProps, type Phase, useTest } from "@/play/stage"

/** The hub makes room for what is in the middle: the explanation, the next number or the result. */
const HUB: Record<Phase, number> = { intro: 0.62, countdown: PLAY_HUB, playing: PLAY_HUB, ended: 0.62 }
const HURRY = 10_000
const HIT_TIME = 320
const MISS_TIME = 420

/** What changes many times a second, and so stays out of React. */
interface Turning {
  turned: number
  hub: number
  next: number
  mistakes: number
  hit: { value: number; at: number } | null
  miss: { value: number; at: number } | null
}

/** Numbers on rings that turn against each other, to be found in order. */
export function Rings({ phase, level, random, clock, finish }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const dial = useRef<Dial>(null)
  const [cells] = useState(() => scatter(level, random))
  const state = useRef<Turning>({ turned: 0, hub: HUB[phase], next: 1, mistakes: 0, hit: null, miss: null })
  const [next, setNext] = useState(1)
  const [left, setLeft] = useState(TIME_LIMIT / 1000)

  const end = () => {
    const { next, mistakes } = state.current
    finish({ found: next - 1, mistakes, cleared: next > cells.length })
  }
  const latest = useRef({ phase, end })
  latest.current = { phase, end }

  useEffect(() => {
    const disc = (dial.current = new Dial(canvas.current!))
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let last = performance.now()
    let pending = 0

    const frame = () => {
      const now = performance.now()
      const passed = Math.min(now - last, 100) / 1000
      last = now
      const { phase, end } = latest.current
      const { hub: before, next, hit, miss } = state.current
      const hub = HUB[phase]
      state.current.turned += passed * (phase === "ended" ? 0.15 : 1)
      state.current.hub = Math.abs(hub - before) < 0.002 || calm.matches ? hub : before + (hub - before) * Math.min(1, passed * 10)

      const left = phase === "playing" ? Math.max(0, TIME_LIMIT - (now - clock.startedAt)) : TIME_LIMIT
      if (phase === "playing") {
        setLeft(Math.ceil(left / 1000))
        if (left === 0) end()
      }
      const effect = (event: Turning["hit"], length: number) =>
        event && now - event.at < length ? { value: event.value, progress: (now - event.at) / length } : null
      disc.draw({
        rings: makeRings(ringCount(level), state.current.hub),
        cells,
        turned: state.current.turned,
        hub: state.current.hub,
        next,
        showNumbers: phase === "playing" || phase === "ended",
        timeLeft: phase === "ended" ? null : left / TIME_LIMIT,
        hurry: left <= HURRY,
        hit: effect(hit, HIT_TIME),
        miss: effect(miss, MISS_TIME),
        reveal: phase === "ended",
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
  }, [cells, level, clock])

  const choose = (event: PointerEvent) => {
    if (phase !== "playing" || event.button !== 0) return
    const disc = dial.current!
    const rings = makeRings(ringCount(level), state.current.hub)
    const reach = Math.max(18, disc.textSize(rings) * 1.1) / disc.radius
    const cell = pick(cells, rings, state.current.turned, state.current.next, disc.toDisc(event.clientX, event.clientY), reach)
    if (!cell) return
    if (cell.value !== state.current.next) {
      state.current.mistakes++
      state.current.miss = { value: cell.value, at: performance.now() }
      return
    }
    state.current.hit = { value: cell.value, at: performance.now() }
    state.current.next++
    if (state.current.next > cells.length) end()
    else setNext(state.current.next)
  }

  useTest({
    where: (value: number) => {
      const cell = cells.find((other) => other.value === value)!
      const spot = position(cell, makeRings(ringCount(level), state.current.hub), state.current.turned)
      const box = canvas.current!.getBoundingClientRect()
      const radius = dial.current!.radius
      return { x: box.left + box.width / 2 + spot.x * radius, y: box.top + box.height / 2 + spot.y * radius }
    },
  })

  return (
    <>
      <canvas ref={canvas} aria-label="Rings with numbers" onPointerDown={choose} className="absolute inset-0 size-full rounded-full" />
      {phase === "playing" && (
        <span className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-1.5">
          <span className="text-6xl leading-none font-semibold tracking-tight">{next}</span>
          <span className={left * 1000 <= HURRY ? "font-semibold text-destructive" : "text-muted-foreground"}>{left} s left</span>
        </span>
      )}
    </>
  )
}
