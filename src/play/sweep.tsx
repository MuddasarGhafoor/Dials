import { useEffect, useRef, useState } from "react"
import { ahead, LIVES, markWidth, moveHand, startSweep, stopHand } from "@/lib/rules/sweep"
import { cn } from "@/lib/utils"
import { arc, Board, type GameProps, Label, useFrame, useTest } from "@/play/stage"

const RADIUS = 172
const BAND = 52
const FLASH = 260

/** A hand goes around the dial. Click while it is over the mark. */
export function Sweep({ phase, random, finish }: GameProps) {
  const [sweep] = useState(() => startSweep(random))
  const mark = useRef<SVGPathElement>(null)
  const hand = useRef<SVGLineElement>(null)
  const [hits, setHits] = useState(0)
  const [misses, setMisses] = useState(0)
  /** Goes up with every miss, which lights the ring for a moment. */
  const [flash, setFlash] = useState(false)
  const playing = phase === "playing" && misses < LIVES

  const draw = () => {
    const half = markWidth(sweep.hits) / 2
    mark.current!.setAttribute("d", arc(RADIUS, sweep.mark - half, sweep.mark + half))
    hand.current!.setAttribute("transform", `rotate(${sweep.angle})`)
  }
  useEffect(draw)

  const missed = () => {
    setMisses(sweep.misses)
    setFlash(true)
    if (sweep.misses === LIVES) finish({ found: sweep.hits, mistakes: LIVES, cleared: false }, 700)
  }
  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(false), FLASH)
    return () => clearTimeout(timer)
  }, [flash])

  useFrame(playing, (seconds) => {
    if (moveHand(sweep, seconds, random)) missed()
    else draw()
  })

  const stop = () => {
    if (!playing) return
    if (stopHand(sweep, random)) setHits(sweep.hits)
    else missed()
  }
  const latest = useRef(stop)
  latest.current = stop
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return
      event.preventDefault()
      latest.current()
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  }, [])

  useTest({ ahead: () => ahead(sweep) })

  return (
    <Board onPointerDown={stop}>
      <rect x={-230} y={-230} width={460} height={460} fill="transparent" />
      <circle r={RADIUS} strokeWidth={BAND} className={cn("fill-none stroke-(--ring-a) transition-colors", flash && "stroke-destructive/45")} />
      <path ref={mark} strokeWidth={BAND} className="fill-none stroke-mark" opacity={phase === "playing" ? 1 : 0} />
      <line ref={hand} y1={-RADIUS + BAND / 2 + 6} y2={-RADIUS - BAND / 2 - 6} strokeWidth={6} strokeLinecap="round" className="stroke-foreground" />
      {phase === "playing" && (
        <>
          <Label y={-8} size={76}>
            {hits}
          </Label>
          {Array.from({ length: LIVES }, (_, life) => (
            <circle key={life} cx={(life - 1) * 20} cy={56} r={5} className="fill-foreground" opacity={life < LIVES - misses ? 1 : 0.2} />
          ))}
        </>
      )}
    </Board>
  )
}
