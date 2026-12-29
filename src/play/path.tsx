import { type PointerEvent, useRef, useState } from "react"
import { isSolved, makePath, reach, SIDE, SQUARES } from "@/lib/rules/path"
import { cn } from "@/lib/utils"
import { Board, type GameProps, Label, onBoard, Stopwatch, useTest } from "@/play/stage"

const SQUARE = 66
const START = (-SIDE * SQUARE) / 2
const middle = (square: number): [x: number, y: number] => [
  START + ((square % SIDE) + 0.5) * SQUARE,
  START + (Math.floor(square / SIDE) + 0.5) * SQUARE,
]

/** One line through every square, meeting the numbers in order. */
export function Path({ phase, random, clock, finish }: GameProps) {
  const [path] = useState(() => makePath(random))
  const [line, setLine] = useState<number[]>([])
  const held = useRef(false)
  const solved = isSolved(line)
  const playing = phase === "playing" && !solved

  const squareAt = (event: PointerEvent): number | null => {
    const { x, y } = onBoard(event)
    const [across, down] = [Math.floor((x - START) / SQUARE), Math.floor((y - START) / SQUARE)]
    return across < 0 || down < 0 || across >= SIDE || down >= SIDE ? null : down * SIDE + across
  }
  const draw = (next: number[]) => {
    if (next === line) return
    setLine(next)
    if (!isSolved(next)) return
    held.current = false
    finish({ found: 1, mistakes: 0, cleared: true }, 700)
  }
  const down = (event: PointerEvent) => {
    const square = squareAt(event)
    if (!playing || square === null || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    held.current = true
    // On the line it is cut there, on the 1 it starts, and anywhere else it goes on if it can.
    if (line.includes(square)) draw(line.slice(0, line.indexOf(square) + 1))
    else draw(path.stops.get(square) === 1 ? [square] : reach(line, square, path))
  }
  const move = (event: PointerEvent) => {
    const square = squareAt(event)
    if (playing && held.current && square !== null) draw(reach(line, square, path))
  }

  useTest({ answer: path.answer, spot: middle })

  // A line of one square still needs two points to be a dot.
  const points = (line.length === 1 ? [line[0]!, line[0]!] : line).map((square) => middle(square).join(",")).join(" ")
  return (
    <>
      {phase === "playing" && <Stopwatch running={!solved} clock={clock} />}
      <Board onPointerDown={down} onPointerMove={move} onPointerUp={() => (held.current = false)}>
        {Array.from({ length: SQUARES }, (_, square) => {
          const [x, y] = middle(square)
          return (
            <rect
              key={square}
              x={x - SQUARE / 2 + 1.5}
              y={y - SQUARE / 2 + 1.5}
              width={SQUARE - 3}
              height={SQUARE - 3}
              rx={12}
              className="fill-(--hub) stroke-(--ring-edge)"
            />
          )
        })}
        <polyline
          points={points}
          strokeWidth={30}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("fill-none stroke-mark transition-[stroke] duration-300", solved && "stroke-(--right)")}
        />
        {phase !== "intro" &&
          phase !== "countdown" &&
          [...path.stops].map(([square, number]) => {
            const [x, y] = middle(square)
            return (
              <g key={number}>
                <circle cx={x} cy={y} r={19} className="fill-foreground" />
                <Label x={x} y={y} size={18} className="fill-background">
                  {number}
                </Label>
              </g>
            )
          })}
      </Board>
    </>
  )
}
