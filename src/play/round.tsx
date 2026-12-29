import { ArrowRight, ChartColumn, RotateCcw } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { alike, type Game, GAMES, type Round as Finished } from "@/lib/games"
import { saveRound } from "@/lib/native"
import type { Random } from "@/lib/rules/luck"
import { type Level, nextLevel, range } from "@/lib/rules/rings"
import { best, isBetter, plural, score } from "@/lib/stats"
import { cn } from "@/lib/utils"
import { BOARDS } from "@/play/boards"
import { type Phase, type Result, useTest } from "@/play/stage"

const COUNT = 800
/** The buttons of the result appear under the pointer, so clicks meant for the game must not press them. */
const SETTLE = 700

/** One round of one game, as it was dealt. */
export interface Turn {
  id: number
  game: Game
  level: Level
  /** The day whose puzzle this is. */
  daily?: string
  random: Random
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
  const { name, rule, kind } = GAMES[game]
  const Game = BOARDS[game]
  const isRings = game === "rings"
  const [phase, setPhase] = useState<Phase>(() => (rounds.some((round) => round.game === game) ? "countdown" : "intro"))
  const [count, setCount] = useState(3)
  const [clock] = useState({ startedAt: 0 })
  const [outcome, setOutcome] = useState<{ round: Finished; before?: Finished } | null>(null)
  const [settled, setSettled] = useState(false)
  const [problem, setProblem] = useState("")

  useEffect(() => onBusy(phase !== "ended"), [phase, onBusy])

  useEffect(() => {
    if (phase !== "countdown") return
    const timer = setTimeout(() => {
      if (count > 1) return setCount(count - 1)
      clock.startedAt = performance.now()
      setPhase("playing")
    }, COUNT)
    return () => clearTimeout(timer)
  }, [phase, count, clock])

  useEffect(() => {
    if (phase !== "ended") return
    const timer = setTimeout(() => setSettled(true), SETTLE)
    return () => clearTimeout(timer)
  }, [phase])

  const over = useRef(false)
  const finish = (result: Result, after = 0) => {
    if (over.current) return
    over.current = true
    const ms = Math.round(performance.now() - clock.startedAt)
    const round: Finished = { ...result, game, at: Date.now(), level: isRings ? level : 1, ms, goal, daily }
    setOutcome({ round, before: best(alike(rounds, game, round.level)) })
    saveRound(round).catch((error) => setProblem(`This round could not be saved: ${error}`))
    ending.current = window.setTimeout(() => setPhase("ended"), after)
  }
  const ending = useRef(0)
  useEffect(() => () => clearTimeout(ending.current), [])

  useTest({ phase, skip: useCallback((ms: number) => void (clock.startedAt -= ms), [clock]) })

  const today = daily && <span className="font-medium text-mark">Daily puzzle</span>
  return (
    <div className="absolute inset-0 grid animate-in place-items-center p-5 duration-300 fade-in-0 [container-type:size]">
      <div data-game className="relative aspect-square w-[min(100cqw,100cqh)]">
        <div className={cn("absolute inset-0 transition-opacity duration-300", !isRings && phase !== "playing" && "opacity-40")}>
          <Game phase={phase} level={level} random={turn.random} clock={clock} finish={finish} />
        </div>

        {phase !== "playing" && (
          <div
            className={cn(
              "absolute inset-[19%] grid place-content-center justify-items-center gap-1.5 rounded-full px-5 text-center",
              !isRings && "bg-background/96 shadow-[0_6px_24px_rgb(0_0_0/16%)]",
            )}
          >
            {phase === "intro" && (
              <>
                {today}
                <span className="text-3xl font-semibold tracking-tight">{name}</span>
                <span className="text-balance">{rule}</span>
                <Button onClick={() => setPhase("countdown")} autoFocus className="mt-3 h-9 rounded-full px-6 text-[15px] font-semibold">
                  Play
                </Button>
              </>
            )}
            {phase === "countdown" && (
              <>
                {!isRings && (today || <span className="font-medium">{name}</span>)}
                <span key={count} className="animate-in text-7xl leading-tight font-semibold tracking-tight duration-300 zoom-in-75 fade-in-0">
                  {count}
                </span>
                {!isRings && <span className="text-balance">{rule}</span>}
              </>
            )}
            {phase === "ended" && outcome && (
              <div
                className={cn(
                  "pointer-events-none grid animate-in justify-items-center gap-1.5 delay-200 duration-500 fill-mode-both fade-in-0",
                  settled && "pointer-events-auto",
                )}
              >
                <Outcome {...outcome} />
                {problem && <span className="font-medium text-destructive">{problem}</span>}
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => start(game)}
                    className="size-9 rounded-full"
                    title={kind === "puzzle" ? "Another board" : "Play again"}
                    aria-label="Play again"
                  >
                    <RotateCcw />
                  </Button>
                  {isRings && outcome.round.cleared && nextLevel(level) && (
                    <Button variant="secondary" onClick={() => start(game, nextLevel(level))} className="h-9 rounded-full px-3 font-semibold">
                      {range(nextLevel(level)!)}
                    </Button>
                  )}
                  <Button onClick={() => start(next)} title="Next game" className="h-9 gap-1.5 rounded-full px-3.5 font-semibold">
                    {GAMES[next].name}
                    <ArrowRight />
                  </Button>
                  <Button variant="secondary" onClick={openReport} className="size-9 rounded-full" title="Open Dials" aria-label="Open Dials">
                    <ChartColumn />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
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
  return (
    <>
      <span className="text-base font-medium">{title}</span>
      <span className="text-5xl leading-tight font-semibold tracking-tight whitespace-nowrap">{score(round)}</span>
      <span className="text-muted-foreground">
        {game === "rings" && !cleared && <span className="block">You were looking for {found + 1}.</span>}
        {(game === "rings" || game === "ink") && (mistakes ? `${plural(mistakes, "wrong click")}.` : "No wrong clicks.")}
        {before && (
          <span className="block">
            {isBest ? "Before" : "Best"} {score(before)}
          </span>
        )}
      </span>
    </>
  )
}
