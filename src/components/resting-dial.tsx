import { type ReactNode, useEffect, useRef } from "react"
import { type Level, makeRings, position, ringCount, scatter } from "@/lib/rules/rings"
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

/** The rings of the first game, turning slowly around something. */
export function RestingDial({ level, children, className = "" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const shown = canvas.current!
    const c = shown.getContext("2d")!
    const cells = scatter(level, Math.random)
    const rings = makeRings(ringCount(level), HUB)
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let turned = 0
    let last = performance.now()
    let timer = 0

    const draw = () => {
      const side = Math.round(shown.clientWidth * devicePixelRatio)
      if (shown.width !== side) shown.width = shown.height = side
      const style = getComputedStyle(shown)
      const radius = side / 2
      const circle = (part: number) => {
        c.beginPath()
        c.arc(0, 0, part * radius, 0, 2 * Math.PI)
      }
      c.setTransform(1, 0, 0, 1, radius, radius)
      c.clearRect(-radius, -radius, side, side)
      for (const [index, { inner, outer }] of rings.entries()) {
        // The rings are see-through, so each one is only its own band.
        circle(outer)
        c.arc(0, 0, inner * radius, 0, 2 * Math.PI, true)
        c.fillStyle = style.getPropertyValue(index % 2 ? "--ring-b" : "--ring-a")
        c.fill()
        circle(outer)
        c.strokeStyle = style.getPropertyValue("--ring-edge")
        c.lineWidth = devicePixelRatio
        c.stroke()
      }
      circle(HUB)
      c.fillStyle = style.getPropertyValue("--hub")
      c.fill()

      const size = Math.min((rings[0]!.outer - rings[0]!.inner) * radius * 0.46, 24 * devicePixelRatio)
      c.textAlign = "center"
      c.font = `600 ${size}px "Inter Variable", "Segoe UI", sans-serif`
      c.fillStyle = style.getPropertyValue("--foreground")
      for (const cell of cells) {
        const { x, y } = position(cell, rings, turned)
        c.fillText(String(cell.value), x * radius, y * radius + size * 0.36)
      }
    }

    const step = () => {
      // After a pause, such as a sleeping laptop, carry on instead of jumping ahead.
      turned += (Math.min(performance.now() - last, 100) / 1000) * RATE
      last = performance.now()
      draw()
      if (!calm.matches) timer = window.setTimeout(step, FRAME)
    }

    step()
    void document.fonts.load('600 16px "Inter Variable"').then(draw)
    const sizes = new ResizeObserver(draw)
    sizes.observe(shown)
    const stopTheme = onThemeChange(draw)
    return () => {
      clearTimeout(timer)
      sizes.disconnect()
      stopTheme()
    }
  }, [level])

  return (
    <div className={`@container relative aspect-square ${className}`}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="absolute inset-[27%] grid place-items-center text-center">{children}</div>
    </div>
  )
}
