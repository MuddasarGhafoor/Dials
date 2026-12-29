import { ArrowRight, ChartColumn, RotateCcw } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { alike, type Game, GAMES, levelOf, type Round as Finished } from "@/lib/games"
import { saveRound } from "@/lib/native"
import type { Random } from "@/lib/rules/luck"
import { type Level, nextLevel, range } from "@/lib/rules/rings"
import { best, isBetter, nearMiss, plural, score } from "@/lib/stats"
import { cn } from "@/lib/utils"
import type { Result } from "@/play/scene"
import { SCENES } from "@/play/scenes"
import { type Phase, View } from "@/play/view"

const COUNT = 700
/** The buttons of the result appear under the pointer, so clicks meant for the game must not press them. */
const SETTLE = 450

/** One round of one game, as it was dealt. */
export interface Turn {
  id: number
  game: Game
  level: Level
  /** The day whose puzzle this is. */
  daily?: string
  random: Random
  /** The same game once more, which starts at once. */
  again: boolean
}

interface Props {
  turn: Turn
  rounds: Finished[]
  goal: number
  /** The game whose turn it is after this one. */
  next: Game
  start: (game: Game, level?: Level) => void
  openReport: () => void
  /** Told whether a round is running. */
  onBusy: (busy: boolean) => void
}

/** Explains a game before its first round, counts down, plays it and shows the result. */
export function Round({ turn, rounds, goal, next, start, openReport, onBusy }: Props) {
  const { game, level, daily } = turn
  const { name, rule } = GAMES[game]
  const [phase, setPhase] = useState<Phase>(() => {
    const known = rounds.some((round) => round.game === game && (game === "rings" || round.level === levelOf(game, level)))
    return !known ? "intro" : turn.again ? "playing" : "countdown"
  })
  const [count, setCount] = useState(3)
  const [clock] = useState({ startedAt: performance.now() })
  const [outcome, setOutcome] = useState<{ round: Finished; before?: Finished } | null>(null)
  const [settled, setSettled] = useState(false)
  const [problem, setProblem] = useState("")

  const ending = useRef(0)
  const finish = (result: Result, after: number) => {
    const ms = Math.round(scene.spent * 1000)
    const round: Finished = { ...result, game, at: Date.now(), level: levelOf(game, level), ms, goal, daily }
    const before = best(alike(rounds, game, round.level))
    setOutcome({ round, before })
    saveRound(round).catch((error) => setProblem(`This round could not be saved: ${error}`))
    ending.current = window.setTimeout(() => {
      if (before && isBetter(round, before)) scene.party()
      setPhase("ended")
    }, after * 1000)
  }
  const latest = useRef(finish)
  latest.current = finish
  const { scene: Scene, back } = SCENES[game]
  const [scene] = useState(() => new Scene({ random: turn.random, level, finish: (...args) => latest.current(...args) }))
  useEffect(() => () => clearTimeout(ending.current), [])

  const begin = () => {
    clock.startedAt = performance.now()
    setPhase("playing")
  }
  useEffect(() => onBusy(phase !== "ended"), [phase, onBusy])

  useEffect(() => {
    if (phase !== "countdown") return
    const timer = setTimeout(() => (count > 1 ? setCount(count - 1) : begin()), COUNT)
    return () => clearTimeout(timer)
  }, [phase, count])

  useEffect(() => {
    if (phase !== "ended") return
    const timer = setTimeout(() => setSettled(true), SETTLE)
    return () => clearTimeout(timer)
  }, [phase])

  // Lets the test script see what it has to click. Left out of the built app.
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { test: { game, phase, scene, skip: (ms: number) => void (clock.startedAt -= ms) } })
  })

  return (
    <div data-game className="relative grid aspect-square w-[min(100cqw,100cqh)] place-items-center overflow-hidden rounded-[20px]">
      <View scene={scene} back={back} phase={phase} clock={clock} />
      {phase !== "playing" && (
        <div
          key={phase}
          className={cn(
            "relative grid max-h-full w-[min(100%-1.5rem,18.5rem)] animate-in justify-items-center gap-1 rounded-[26px] bg-background p-5 text-center shadow-[0_10px_36px_rgb(0_0_0/30%)] duration-200 zoom-in-90 fade-in-0",
            phase === "ended" && !settled && "pointer-events-none",
          )}
        >
          {phase === "ended" && outcome ? (
            <>
              <Outcome {...outcome} />
              {problem && <span className="font-medium text-destructive">{problem}</span>}
              <div className="mt-3 grid w-full gap-2">
                {game === "rings" && outcome.round.cleared && nextLevel(level) && (
                  <Button variant="secondary" onClick={() => start(game, nextLevel(level))} className="h-10 w-full rounded-full font-semibold">
                    Try {range(nextLevel(level)!)}
                  </Button>
                )}
                <Button
                  key={String(settled)}
                  autoFocus={settled}
                  onClick={() => start(game)}
                  className="h-11 w-full gap-2 rounded-full text-[15px] font-semibold"
                >
                  <RotateCcw />
                  Play again
                </Button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => start(next)} title="Next game" className="h-10 min-w-0 flex-1 gap-1.5 rounded-full font-semibold">
                    Next: {GAMES[next].name}
                    <ArrowRight />
                  </Button>
                  <Button variant="secondary" onClick={openReport} className="size-10 shrink-0 rounded-full" title="Open Dials" aria-label="Open Dials">
                    <ChartColumn />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              {phase === "intro" ? (
                <span className="text-3xl font-semibold tracking-tight">{name}</span>
              ) : (
                <span key={count} className="animate-in text-6xl leading-tight font-semibold tracking-tight duration-300 zoom-in-50 fade-in-0">
                  {count}
                </span>
              )}
              <span className="text-[15px] leading-snug text-balance">{rule}</span>
              {phase === "intro" && (
                <Button onClick={begin} autoFocus className="mt-3 h-11 w-full rounded-full text-[15px] font-semibold">
                  Play
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function Outcome({ round, before }: { round: Finished; before?: Finished }) {
  const { game, daily, cleared, mistakes, level, found } = round
  const isBest = before && isBetter(round, before)
  const title = isBest
    ? "New best"
    : daily
      ? cleared
        ? "Daily puzzle solved"
        : "Daily puzzle"
      : game !== "rings"
        ? GAMES[game].name
        : cleared
          ? `${range(level)} cleared`
          : "Time's up"
  const reached = score(round)
  const near = before && !isBest && nearMiss(round, before)
  return (
    <>
      <span className={cn("text-base font-semibold", isBest && "rounded-full bg-good px-3.5 py-0.5 text-white")}>{title}</span>
      <span className={cn("leading-tight font-semibold tracking-tight whitespace-nowrap", reached.length > 10 ? "text-4xl" : "text-[44px]")}>{reached}</span>
      <span className="text-muted-foreground">
        {game === "rings" && !cleared && <span className="block">You were looking for {found + 1}.</span>}
        {COUNTS_MISTAKES.has(game) && <span className="block">{mistakes ? `${plural(mistakes, "wrong click")}.` : "No wrong clicks."}</span>}
        {before && <span className="block">{near || `${isBest ? "Before" : "Best"} ${score(before)}`}</span>}
      </span>
    </>
  )
}

const COUNTS_MISTAKES = new Set<Game>(["rings", "ink", "arrows"])
