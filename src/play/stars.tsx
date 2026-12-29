import { useState } from "react"
import { clash, isSolved, makeStars, SIDE } from "@/lib/rules/stars"
import { cn } from "@/lib/utils"
import { Board, type GameProps, polar, Stopwatch, useTest } from "@/play/stage"

const SQUARE = 66
const START = (-SIDE * SQUARE) / 2
const corner = (square: number): [x: number, y: number] => [
  START + (square % SIDE) * SQUARE,
  START + Math.floor(square / SIDE) * SQUARE,
]
const STAR = Array.from({ length: 10 }, (_, index) => polar(index % 2 ? 8.8 : 20.5, index * 36).map((value) => value.toFixed(1)).join(","))

/** What a square holds. A dot is a note that no star goes there. */
type Mark = "dot" | "star" | undefined
const AFTER = new Map<Mark, Mark>([
  [undefined, "dot"],
  ["dot", "star"],
])

/** One star in every row, column and color, and no two touch. */
export function Stars({ phase, random, clock, finish }: GameProps) {
  const [{ zones, answer }] = useState(() => makeStars(random))
  const [marks, setMarks] = useState<Mark[]>([])
  const stars = marks.flatMap((mark, square) => (mark === "star" ? [square] : []))
  const solved = isSolved(zones, stars)
  const shown = phase === "playing" || phase === "ended"

  const press = (square: number) => {
    if (phase !== "playing" || solved) return
    const after = Array.from({ length: SIDE * SIDE }, (_, index) => (index === square ? AFTER.get(marks[index]) : marks[index]))
    setMarks(after)
    if (isSolved(zones, after.flatMap((mark, index) => (mark === "star" ? [index] : [])))) {
      finish({ found: 1, mistakes: 0, cleared: true }, 800)
    }
  }

  // Thick lines wherever the color changes.
  const walls = zones.flatMap((zone, square) => {
    const [x, y] = corner(square)
    return [
      square % SIDE < SIDE - 1 && zones[square + 1] !== zone ? `M${x + SQUARE} ${y}v${SQUARE}` : "",
      square + SIDE < zones.length && zones[square + SIDE] !== zone ? `M${x} ${y + SQUARE}h${SQUARE}` : "",
    ]
  })

  useTest({ answer, spot: (square: number) => corner(square).map((value) => value + SQUARE / 2) })

  const frame = { x: START, y: START, width: SIDE * SQUARE, height: SIDE * SQUARE, rx: 18 }
  return (
    <>
      {phase === "playing" && <Stopwatch running={!solved} clock={clock} />}
      <Board>
        <clipPath id="frame">
          <rect {...frame} />
        </clipPath>
        <g clipPath="url(#frame)">
          {zones.map((zone, square) => {
            const [x, y] = corner(square)
            return (
              <rect
                key={square}
                x={x}
                y={y}
                width={SQUARE}
                height={SQUARE}
                onPointerDown={(event) => event.button === 0 && press(square)}
                style={{ fill: shown ? `var(--zone-${zone + 1})` : "var(--hub)" }}
                className="stroke-foreground/15"
              />
            )
          })}
        </g>
        <g className="pointer-events-none fill-none stroke-foreground" strokeWidth={2.4} strokeLinecap="round">
          {shown && <path d={walls.join("")} />}
          <rect {...frame} />
        </g>
        {marks.map((mark, square) => {
          const [x, y] = corner(square).map((value) => value + SQUARE / 2)
          if (mark === "dot") return <circle key={square} cx={x} cy={y} r={4} className="pointer-events-none fill-foreground/50" />
          if (mark !== "star") return null
          const wrong = stars.some((other) => other !== square && clash(zones, square, other))
          return (
            <polygon
              key={square}
              points={STAR.join(" ")}
              transform={`translate(${x} ${y})`}
              className={cn("pointer-events-none fill-foreground", wrong && "fill-destructive", solved && "fill-(--right)")}
            />
          )
        })}
      </Board>
    </>
  )
}
