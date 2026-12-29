import { type ReactNode, useEffect, useRef } from "react"
import { Dial } from "@/lib/dial"
import { type Level, makeRings, ringCount, scatter } from "@/lib/rules/rings"
import { onThemeChange } from "@/lib/theme"

/** The middle of the resting dial, which holds its content. */
const HUB = 0.46
/** A slow turn at few frames per second. */
const FRAME = 50
const RATE = 0.4

interface Props {
  level: Level
  children?: ReactNode
  className?: string
}

export function RestingDial({ level, children, className = "" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const dial = new Dial(canvas.current!)
    const cells = scatter(level, Math.random)
    const rings = makeRings(ringCount(level), HUB)
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let turned = 0
    let last = performance.now()
    let timer = 0

    const draw = () =>
      dial.draw({
        rings,
        cells,
        turned,
        hub: HUB,
        next: 1,
        showNumbers: true,
        timeLeft: null,
        hurry: false,
        hit: null,
        miss: null,
        reveal: false,
      })

    const step = () => {
      // After a pause, such as a sleeping laptop, carry on instead of jumping ahead.
      turned += (Math.min(performance.now() - last, 100) / 1000) * RATE
      last = performance.now()
      draw()
      if (!calm.matches) timer = window.setTimeout(step, FRAME)
    }

    step()
    void document.fonts.load('600 16px "Inter Variable"').then(draw)
    const sizes = new ResizeObserver(() => {
      dial.resize()
      draw()
    })
    sizes.observe(dial.canvas)
    const stopTheme = onThemeChange(() => {
      dial.readColors()
      draw()
    })
    return () => {
      clearTimeout(timer)
      sizes.disconnect()
      stopTheme()
    }
  }, [level])

  return (
    <div className={`relative aspect-square ${className}`}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="absolute inset-[27%] grid place-items-center text-center">{children}</div>
    </div>
  )
}
