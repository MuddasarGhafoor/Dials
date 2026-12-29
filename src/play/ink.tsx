import { useState } from "react"
import { COLORS, INK_LIMIT, nextWord } from "@/lib/rules/ink"
import { Board, type GameProps, polar, sector, Status, TimeLeft, useTest } from "@/play/stage"

const TURN = 360 / COLORS.length

/** A color's name, written in another color. The ink counts, not the word. */
export function Ink({ phase, random, clock, finish }: GameProps) {
  const [{ ink, word }, setWord] = useState(() => nextWord(null, random))
  const [right, setRight] = useState(0)
  const [wrong, setWrong] = useState(0)
  const playing = phase === "playing"

  const press = (color: number) => {
    if (!playing) return
    if (color !== ink) return setWrong(wrong + 1)
    setRight(right + 1)
    setWord(nextWord(ink, random))
  }

  useTest({ ink, spot: (color: number) => polar(165, color * TURN) })

  return (
    <>
      {playing && <Status>{right} right</Status>}
      <Board>
        {COLORS.map(({ name, color }, index) => (
          <path
            key={name}
            d={sector(124, 210, index * TURN - 34, index * TURN + 34)}
            fill={color}
            onPointerDown={() => press(index)}
            className="stroke-black/15 hover:brightness-110"
          />
        ))}
        <circle r={113} className="fill-[#2c2c2e]" />
        {playing && (
          // A new key shakes the word again after every wrong click.
          <g key={wrong} className={wrong ? "animate-shake" : ""}>
            <text y={16} fontSize={46} textAnchor="middle" fill={COLORS[ink]!.color} className="font-semibold tracking-tight">
              {COLORS[word]!.name}
            </text>
          </g>
        )}
        <TimeLeft phase={phase} clock={clock} limit={INK_LIMIT} onUp={() => finish({ found: right, mistakes: wrong, cleared: false })} />
      </Board>
    </>
  )
}
