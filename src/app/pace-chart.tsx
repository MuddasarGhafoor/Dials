import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react"
import type { Round } from "@/lib/game"
import { clock, pace, plural } from "@/lib/stats"
import { dayText, timeText, whole } from "@/lib/words"

/** Only the latest rounds are drawn. */
const SHOWN = 30
const EDGE = { top: 14, right: 38, bottom: 24, left: 30 }

/** A round number at or above the highest value, split into whole steps. */
export function scale(highest: number): { top: number; step: number } {
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find((size) => highest <= size * 4) ?? Math.ceil(highest / 400) * 100
  return { top: Math.max(step, Math.ceil(highest / step) * step), step }
}

export const steps = (top: number, step: number): number[] => Array.from({ length: top / step + 1 }, (_, i) => i * step)

/** The size of an element, kept up to date. */
export function useSize() {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const read = () => setSize({ width: box.current!.clientWidth, height: box.current!.clientHeight })
    read()
    const sizes = new ResizeObserver(read)
    sizes.observe(box.current!)
    return () => sizes.disconnect()
  }, [])
  return [box, size] as const
}

export function PaceChart({ rounds }: { rounds: Round[] }) {
  const [box, { width, height }] = useSize()
  const [pointed, setPointed] = useState<number | null>(null)
  const shown = rounds.slice(-SHOWN)
  const paces = shown.map(pace)
  const last = shown.length - 1

  if (!shown.length) {
    return (
      <div ref={box} className="grid min-h-0 flex-1 place-items-center font-medium">
        Your first round starts the chart
      </div>
    )
  }

  const { top, step } = scale(Math.max(...paces))
  const inside = { width: width - EDGE.left - EDGE.right, height: height - EDGE.top - EDGE.bottom }
  const x = (index: number) => EDGE.left + (last ? (index / last) * inside.width : inside.width / 2)
  const y = (value: number) => EDGE.top + inside.height * (1 - value / top)
  const at = pointed !== null && pointed <= last ? pointed : null
  const everyDot = shown.length <= 12

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const along = (event.clientX - event.currentTarget.getBoundingClientRect().left - EDGE.left) / inside.width
    setPointed(Math.round(Math.min(1, Math.max(0, along)) * last))
  }
  const walk = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!by) return
    event.preventDefault()
    setPointed((before) => Math.min(last, Math.max(0, (before ?? last + 1) + by)))
  }

  return (
    <div
      ref={box}
      tabIndex={0}
      role="img"
      aria-label={`Pace over ${plural(shown.length, "round")}, latest ${whole(paces[last]!)} numbers per minute. Every round is on the Rounds page.`}
      onPointerMove={point}
      onPointerLeave={() => setPointed(null)}
      onKeyDown={walk}
      onBlur={() => setPointed(null)}
      className="relative min-h-0 flex-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {width > 0 && (
        <svg width={width} height={height} className="absolute inset-0 fill-muted-foreground text-xs">
          {steps(top, step).map((value) => (
            <g key={value}>
              <line x1={EDGE.left} x2={width - EDGE.right} y1={y(value)} y2={y(value)} className="stroke-border" />
              <text x={EDGE.left - 10} y={y(value) + 4} textAnchor="end">
                {value}
              </text>
            </g>
          ))}
          <text x={x(0)} y={height - 4} textAnchor={last ? "start" : "middle"}>
            {dayText(shown[0]!.at)}
          </text>
          {last > 0 && dayText(shown[0]!.at) !== dayText(shown[last]!.at) && (
            <text x={x(last)} y={height - 4} textAnchor="end">
              {dayText(shown[last]!.at)}
            </text>
          )}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={EDGE.top} y2={height - EDGE.bottom} className="stroke-muted-foreground" />}
          <polyline
            points={paces.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
            className="fill-none stroke-mark stroke-2 [stroke-linejoin:round]"
          />
          {paces.map(
            (value, index) =>
              (everyDot || index === last || index === at) && (
                <circle key={index} cx={x(index)} cy={y(value)} r={4.5} className="fill-mark" />
              ),
          )}
          <text x={x(last) + 11} y={y(paces[last]!) + 5} className="fill-foreground text-sm font-semibold">
            {whole(paces[last]!)}
          </text>
        </svg>
      )}
      {at !== null && (
        <Tip x={x(at)} y={y(paces[at]!)} width={width}>
          <strong className="font-semibold">{whole(paces[at]!)} per minute</strong>
          <span className="text-muted-foreground">
            {shown[at]!.found} of {shown[at]!.level} in {clock(shown[at]!.ms)}
          </span>
          <span className="text-muted-foreground">
            {dayText(shown[at]!.at)}, {timeText(shown[at]!.at)}
          </span>
        </Tip>
      )}
    </div>
  )
}

/** A small panel beside a point of a chart, on the side with more room. */
export function Tip({ x, y, width, children }: { x: number; y: number; width: number; children: React.ReactNode }) {
  const left = x > width / 2
  return (
    <div
      className="pointer-events-none absolute z-10 grid gap-0.5 rounded-xl bg-popover px-3 py-2 text-[13px] whitespace-nowrap shadow-md ring-1 ring-foreground/10 backdrop-blur-xl"
      style={{ left: x + (left ? -12 : 12), top: y, translate: `${left ? "-100%" : "0"} -50%` }}
    >
      {children}
    </div>
  )
}
