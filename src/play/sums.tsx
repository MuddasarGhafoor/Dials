import { useEffect, useState } from "react"
import { CHIPS, dealSum, SUMS_LIMIT, total } from "@/lib/rules/sums"
import { cn } from "@/lib/utils"
import { Board, type GameProps, Label, polar, Status, TimeLeft, useTest } from "@/play/stage"

const TURN = 360 / CHIPS
/** How long a solved sum or one that went too high stays. */
const HOLD = 420

/** Pick the numbers that add up to the one in the middle. */
export function Sums({ phase, random, clock, finish }: GameProps) {
  const [sum, setSum] = useState(() => dealSum(0, random))
  const [chosen, setChosen] = useState<number[]>([])
  const [solved, setSolved] = useState(0)
  const playing = phase === "playing"
  const reached = total(sum.values, chosen)
  const done = reached === sum.target
  const over = reached > sum.target

  useEffect(() => {
    if (!done && !over) return
    const timer = setTimeout(() => {
      setChosen([])
      if (done) setSum(dealSum(solved, random))
    }, HOLD)
    return () => clearTimeout(timer)
  }, [done, over, solved, random])

  const press = (chip: number) => {
    if (!playing || done || over) return
    const after = chosen.includes(chip) ? chosen.filter((other) => other !== chip) : [...chosen, chip]
    setChosen(after)
    if (total(sum.values, after) === sum.target) setSolved(solved + 1)
  }

  useTest({ left: done || over ? [] : sum.answer.filter((chip) => !chosen.includes(chip)), spot: (chip: number) => polar(150, chip * TURN) })

  return (
    <>
      {playing && <Status>{solved} solved</Status>}
      <Board>
        <circle r={150} strokeWidth={84} className="fill-none stroke-(--ring-a)" />
        <circle r={86} className="fill-(--hub)" />
        {sum.values.map((value, chip) => {
          const [x, y] = polar(150, chip * TURN)
          return (
            <g key={chip} onPointerDown={() => press(chip)}>
              <circle
                cx={x}
                cy={y}
                r={33}
                className={cn("fill-white stroke-black/10 transition-[fill] duration-150 dark:fill-white/20", chosen.includes(chip) && "fill-mark dark:fill-mark")}
              />
              {playing && (
                <Label x={x} y={y} size={23} className={chosen.includes(chip) ? "fill-(--on-mark)" : ""}>
                  {value}
                </Label>
              )}
            </g>
          )
        })}
        {playing && (
          <g className={over ? "animate-shake" : ""}>
            <Label y={-8} size={58} className={done ? "fill-(--right)" : over ? "fill-destructive" : ""}>
              {sum.target}
            </Label>
            <Label y={38} size={17} className="font-medium">
              {reached || ""}
            </Label>
          </g>
        )}
        <TimeLeft phase={phase} clock={clock} limit={SUMS_LIMIT} onUp={() => finish({ found: solved, mistakes: 0, cleared: false })} />
      </Board>
    </>
  )
}
