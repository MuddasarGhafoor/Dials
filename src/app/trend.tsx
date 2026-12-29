import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react"
import { type Game, GAMES, type Round } from "@/lib/games"
import { charted, plural, score } from "@/lib/stats"
import { dayText, timeText, whole } from "@/lib/words"

/** Only the latest rounds are drawn. */
const SHOWN = 30
const EDGE = { top: 14, bottom: 24 }
/** The width of one digit. */
const DIGIT = 8

/** A round number at or above the highest value, split into whole steps. */
export function scale(highest: number): { top: number; step: number } {
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find((size) => highest <= size * 4) ?? Math.ceil(highest / 400) * 100
  return { top: Math.max(step, Math.ceil(highest / step) * step), step }
}

/** The same for percentages, which are often all close to 100, so the scale does not start at 0. */
function percentScale(lowest: number): { top: number; step: number; from: number } {
  const step = [1, 2, 5, 10].find((size) => 100 - lowest <= size * 4) ?? 25
  return { top: 100, step, from: 100 - step * 4 }
}

export const steps = (top: number, step: number, from = 0): number[] =>
  Array.from({ length: (top - from) / step + 1 }, (_, i) => from + i * step)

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

/** How a game went over the latest rounds. */
export function Trend({ game, rounds }: { game: Game; rounds: Round[] }) {
  const [box, { width, height }] = useSize()
  const [pointed, setPointed] = useState<number | null>(null)
  const shown = rounds.slice(-SHOWN)
  const values = shown.map(charted)
  const last = shown.length - 1

  const { top, step, from } = GAMES[game].unit === "%" ? percentScale(Math.min(...values)) : { ...scale(Math.max(...values, 1)), from: 0 }
  const left = 12 + String(top).length * DIGIT
  const right = 20 + String(whole(values[last]!)).length * DIGIT
  const inside = { width: width - left - right, height: height - EDGE.top - EDGE.bottom }
  const x = (index: number) => left + (last ? (index / last) * inside.width : inside.width / 2)
  const y = (value: number) => EDGE.top + inside.height * (1 - (value - from) / (top - from))
  const at = pointed !== null && pointed <= last ? pointed : null
  const everyDot = shown.length <= 12

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const along = (event.clientX - event.currentTarget.getBoundingClientRect().left - left) / inside.width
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
      aria-label={`${GAMES[game].chart} over ${plural(shown.length, "round")}, latest ${whole(values[last]!)}. Every round is in the table below.`}
      onPointerMove={point}
      onPointerLeave={() => setPointed(null)}
      onKeyDown={walk}
      onBlur={() => setPointed(null)}
      className="relative min-h-0 flex-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {width > 0 && (
        <svg width={width} height={height} className="absolute inset-0 fill-muted-foreground text-xs">
          {steps(top, step, from).map((value) => (
            <g key={value}>
              <line x1={left} x2={width - right} y1={y(value)} y2={y(value)} className="stroke-border" />
              <text x={left - 10} y={y(value) + 4} textAnchor="end">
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
            points={values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
            className="fill-none stroke-mark stroke-2 [stroke-linejoin:round]"
          />
          {values.map(
            (value, index) =>
              (everyDot || index === last || index === at) && (
                <circle key={index} cx={x(index)} cy={y(value)} r={4.5} className="fill-mark" />
              ),
          )}
          <text x={x(last) + 11} y={y(values[last]!) + 5} className="fill-foreground text-sm font-semibold">
            {whole(values[last]!)}
          </text>
        </svg>
      )}
      {at !== null && (
        <Tip x={x(at)} y={y(values[at]!)} width={width}>
          <strong className="font-semibold">{score(shown[at]!)}</strong>
          {game === "rings" && <span className="text-muted-foreground">{whole(values[at]!)} per minute</span>}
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
