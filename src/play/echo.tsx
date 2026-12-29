import { useEffect, useRef, useState } from "react"
import { FIELDS, firstSteps, longer } from "@/lib/rules/echo"
import { cn } from "@/lib/utils"
import { Board, type GameProps, Label, polar, sector, useTest } from "@/play/stage"

const TURN = 360 / FIELDS
const WAIT = 600
const EVERY = 550
const LIGHT = 360
const TAP = 200

/** Fields light up one after the other. Repeat them, one more each time. */
export function Echo({ phase, random, finish }: GameProps) {
  const [steps, setSteps] = useState(() => firstSteps(random))
  /** How many steps were repeated, or nothing while they are shown. */
  const [at, setAt] = useState<number | null>(null)
  const [lit, setLit] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)
  const tap = useRef(0)
  const playing = phase === "playing"

  useEffect(() => {
    if (!playing) return
    const timers = steps.flatMap((field, index) => {
      const start = WAIT + index * EVERY
      return [setTimeout(() => setLit(field), start), setTimeout(() => setLit(null), start + LIGHT)]
    })
    timers.push(setTimeout(() => setAt(0), WAIT + steps.length * EVERY - (EVERY - LIGHT)))
    return () => timers.forEach(clearTimeout)
  }, [playing, steps])
  useEffect(() => () => clearTimeout(tap.current), [])

  const press = (field: number) => {
    if (!playing || at === null || wrong !== null) return
    if (field !== steps[at]) {
      clearTimeout(tap.current)
      setWrong(field)
      setLit(steps[at]!)
      return finish({ found: steps.length > 3 ? steps.length - 1 : 0, mistakes: 1, cleared: false }, 1200)
    }
    setLit(field)
    clearTimeout(tap.current)
    tap.current = window.setTimeout(() => setLit(null), TAP)
    if (at + 1 < steps.length) return setAt(at + 1)
    setAt(null)
    setSteps(longer(steps, random))
  }

  useTest({ field: at === null ? null : steps[at], spot: (field: number) => polar(155, (field + 0.5) * TURN) })

  return (
    <Board>
      {Array.from({ length: FIELDS }, (_, field) => (
        <path
          key={field}
          d={sector(98, 214, field * TURN + 2, (field + 1) * TURN - 2)}
          onPointerDown={() => press(field)}
          className={cn(
            "fill-(--ring-a) stroke-(--ring-edge) transition-[fill] duration-150",
            at !== null && lit !== field && "hover:fill-(--hub)",
            lit === field && "fill-mark",
            wrong === field && "fill-destructive",
          )}
        />
      ))}
      {playing && (
        <>
          <Label y={-10} size={46}>
            {steps.length}
          </Label>
          <Label y={30} size={15} className="font-medium">
            {at === null ? "Watch" : "Your turn"}
          </Label>
        </>
      )}
    </Board>
  )
}
