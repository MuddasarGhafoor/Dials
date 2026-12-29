import { useEffect, useRef, useState } from "react"
import { CHANCES, chooseDots, DISC, DOT, FEWEST, MOST, moveDots, scatterDots } from "@/lib/rules/follow"
import { cn } from "@/lib/utils"
import { Board, type GameProps, Status, useFrame, useTest } from "@/play/stage"

type Step = "show" | "move" | "pick" | "reveal"

const SHOW = 1700
const MOVE = 5000
const REVEAL = 1100

/** Some dots light up, then all of them move. Which ones were lit? */
export function Follow({ phase, random, finish }: GameProps) {
  const [dots] = useState(() => scatterDots(random))
  const nodes = useRef<(SVGCircleElement | null)[]>([])
  const [step, setStep] = useState<Step>("show")
  const [lit, setLit] = useState(() => chooseDots(FEWEST, random))
  const [picked, setPicked] = useState<number[]>([])
  const [chances, setChances] = useState(CHANCES)
  const [most, setMost] = useState(0)
  const playing = phase === "playing"

  const begin = (count: number) => {
    setLit(chooseDots(count, random))
    setPicked([])
    setStep("show")
  }
  const missed = picked.some((dot) => !lit.includes(dot))

  // Shown, moved, and after the reveal the next try. Picking has no time limit.
  const next = { show: () => setStep("move"), move: () => setStep("pick"), pick: () => {}, reveal: () => begin(missed ? lit.length : lit.length + 1) }[step]
  const latest = useRef(next)
  latest.current = next
  useEffect(() => {
    const length = { show: SHOW, move: MOVE, pick: 0, reveal: REVEAL }[step]
    if (!playing || !length) return
    const timer = setTimeout(() => latest.current(), length)
    return () => clearTimeout(timer)
  }, [playing, step, lit])

  useFrame(playing && step === "move", (seconds) => {
    moveDots(dots, seconds)
    for (const [index, { x, y }] of dots.entries()) {
      nodes.current[index]!.setAttribute("cx", String(x))
      nodes.current[index]!.setAttribute("cy", String(y))
    }
  })

  const choose = (dot: number) => {
    if (!playing || step !== "pick" || picked.includes(dot)) return
    const all = [...picked, dot]
    setPicked(all)
    if (!lit.includes(dot)) {
      setChances(chances - 1)
      setStep("reveal")
      if (chances === 1) finish({ found: most, mistakes: CHANCES, cleared: false }, REVEAL)
    } else if (all.length === lit.length) {
      setMost(lit.length)
      setStep("reveal")
      if (lit.length === MOST) finish({ found: MOST, mistakes: CHANCES - chances, cleared: false }, REVEAL)
    }
  }

  useTest({ step, lit, spot: (dot: number) => [dots[dot]!.x, dots[dot]!.y] })

  return (
    <>
      {playing && <Status>{step === "pick" ? `Click the ${lit.length} dots` : `${lit.length} dots`}</Status>}
      <Board>
        <circle r={DISC + 6} className="fill-(--ring-a) stroke-(--ring-edge)" />
        {dots.map(({ x, y }, dot) => (
          <circle
            key={dot}
            ref={(node) => void (nodes.current[dot] = node)}
            cx={x}
            cy={y}
            r={DOT}
            onPointerDown={() => choose(dot)}
            className={cn(
              "fill-white stroke-black/25 transition-[fill] duration-200",
              playing && lit.includes(dot) && (step === "show" || step === "reveal" || picked.includes(dot)) && "fill-mark",
              picked.includes(dot) && !lit.includes(dot) && "fill-destructive",
            )}
          />
        ))}
      </Board>
    </>
  )
}
