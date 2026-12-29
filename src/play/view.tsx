import { type PointerEvent, useEffect, useLayoutEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { type Scene, SIDE } from "@/play/scene"

/** The explanation before a first round, the countdown, the round and its result. */
export type Phase = "intro" | "countdown" | "playing" | "ended"

interface Props {
  scene: Scene
  back: [top: string, bottom: string]
  phase: Phase
  /** When the round started, on the clock of `performance.now()`. */
  clock: { startedAt: number }
}

/** The picture goes on for this long behind the result, in milliseconds. */
const AFTERWARDS = 4000

/** Draws a scene, and hands it the mouse and the space bar. */
export function View({ scene, back: [top, bottom], phase, clock }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const started = phase === "playing" || phase === "ended"

  // A layout effect ends together with its canvas, so nothing is drawn on one that is already gone.
  useLayoutEffect(() => {
    const shown = canvas.current!
    const c = shown.getContext("2d")!
    const began = performance.now()
    let last = began
    let pending = 0

    const draw = () => {
      const side = Math.round(shown.clientWidth * devicePixelRatio)
      if (side && shown.width !== side) shown.width = shown.height = side
      c.setTransform(shown.width / SIDE, 0, 0, shown.width / SIDE, 0, 0)
      c.clearRect(0, 0, SIDE, SIDE)
      scene.paint(c)
    }
    const frame = () => {
      const now = performance.now()
      const seconds = Math.min(now - last, 50) / 1000
      last = now
      scene.time = (now - clock.startedAt) / 1000 + scene.extra
      if (scene.over) scene.rest(seconds)
      else scene.step(seconds)
      scene.moveEffects(seconds)
      draw()
      if (phase === "playing" || now - began < AFTERWARDS) pending = requestAnimationFrame(frame)
    }
    if (started) frame()
    else draw()
    const sizes = new ResizeObserver(draw)
    sizes.observe(shown)
    return () => {
      cancelAnimationFrame(pending)
      sizes.disconnect()
    }
  }, [scene, phase, started, clock])

  const runs = () => phase === "playing" && !scene.over
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.code !== "Space" || phase !== "playing") return
      event.preventDefault()
      if (!event.repeat && !scene.over) scene.press()
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  }, [scene, phase])

  const at = (event: PointerEvent): [x: number, y: number] => {
    const box = event.currentTarget.getBoundingClientRect()
    return [((event.clientX - box.left) / box.width) * SIDE, ((event.clientY - box.top) / box.height) * SIDE]
  }

  return (
    <canvas
      ref={canvas}
      onPointerDown={(event) => {
        if (!runs() || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        scene.down(...at(event))
      }}
      onPointerMove={(event) => runs() && scene.move(...at(event))}
      onPointerUp={() => runs() && scene.up()}
      onPointerCancel={() => runs() && scene.up()}
      style={{ background: `linear-gradient(170deg, ${top}, ${bottom})` }}
      // Nobody gets to study a board before its time runs.
      className={cn("absolute inset-0 size-full touch-none transition-[filter,scale] duration-200", !started && "scale-110 blur-lg")}
    />
  )
}
