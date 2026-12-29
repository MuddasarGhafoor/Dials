import { Check, Flame, Play as PlayIcon, Trophy } from "lucide-react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { GameIcon } from "@/components/game-icon"
import { GoalRing } from "@/components/goal-ring"
import { LevelPicker } from "@/components/level-picker"
import { RestingDial } from "@/components/resting-dial"
import { Button } from "@/components/ui/button"
import { alike, type Game, GAME_LIST, GAMES, levelOf } from "@/lib/games"
import { openPlay } from "@/lib/native"
import { dailyOpen, nextGame, streak, today } from "@/lib/plan"
import { range } from "@/lib/rules/rings"
import { best, plural, score } from "@/lib/stats"
import { timeText } from "@/lib/words"

export function Today({ rounds, settings, now, change }: PageProps) {
  const { level } = settings
  const day = today(rounds, settings, now)
  const inARow = streak(rounds, settings, now)
  const next = nextGame(rounds, settings)
  const bestOf = (game: Game) => best(alike(rounds, game, levelOf(game, level)))
  const top = bestOf(next)

  const note = !day.game
    ? "Day off"
    : day.done >= day.goal
      ? "Done for today"
      : day.due
        ? "Time to play"
        : day.next
          ? `Next at ${timeText(day.next)}`
          : null

  return (
    <Page title="Today" tall controls={next === "rings" && <LevelPicker level={level} onChange={(level) => change({ level })} />}>
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1.5fr)_auto] gap-3">
        <div className="grid min-h-0 grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3">
          <div className="grid min-h-0 place-items-center p-4 card [container-type:size]">
            <RestingDial key={level} level={level} className="w-[min(100cqw,100cqh)]">
              <div className="grid justify-items-center gap-2.5">
                <GameIcon game={next} className="size-11 @max-[320px]:hidden" />
                <span className="grid">
                  <span className="text-xl font-semibold tracking-tight">{GAMES[next].name}</span>
                  <span>{next === "rings" ? range(level) : dailyOpen(rounds, next, now) ? "Daily puzzle" : null}</span>
                </span>
                <Button onClick={() => void openPlay()} className="h-9 rounded-full px-5 text-[15px] font-semibold">
                  <PlayIcon className="fill-current" />
                  Play
                </Button>
              </div>
            </RestingDial>
          </div>

          <div className="grid min-h-0 grid-cols-2 grid-rows-[1.35fr_1fr] gap-3">
            <div className="col-span-2 flex items-center gap-5 px-6 card">
              <div className="size-28 shrink-0">
                <GoalRing done={day.done} goal={day.goal} width={11}>
                  <span className="text-2xl font-semibold tracking-tight">
                    {day.done}/{day.goal}
                  </span>
                </GoalRing>
              </div>
              <div className="grid gap-1">
                <span className="text-muted-foreground">Daily goal</span>
                <span className="text-lg font-semibold">
                  {day.done} of {plural(day.goal, "round")}
                </span>
                {note && <span className="text-muted-foreground">{note}</span>}
              </div>
            </div>
            <Fact
              icon={<Flame />}
              label="Streak"
              value={plural(inARow.current, "day")}
              note={inARow.freeUsed ? "Free day used this week" : `Longest ${inARow.longest}`}
            />
            <Fact icon={<Trophy />} label="Best" value={top ? score(top) : "None yet"} note={GAMES[next].name} />
          </div>
        </div>

        <div className="@container card">
          <div className="grid grid-cols-9 p-2 @[640px]:grid-cols-13">
            {GAME_LIST.map((game) => {
              const isPuzzle = GAMES[game].kind === "puzzle"
              const isOpen = dailyOpen(rounds, game, now)
              const top = bestOf(game)
              return (
                <button
                  key={game}
                  type="button"
                  title={`${GAMES[game].rule}\n${top ? `Best ${score(top)}` : "Not played yet"}`}
                  onClick={() => void openPlay(game)}
                  className="grid justify-items-center gap-1 rounded-xl py-2 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="relative">
                    <GameIcon game={game} className="size-10" />
                    {isPuzzle && (
                      <span
                        title={isOpen ? "Daily puzzle" : "Daily puzzle solved"}
                        className={`absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full text-white ring-2 ring-white ${isOpen ? "scale-65 bg-primary" : "bg-good"}`}
                      >
                        {!isOpen && <Check className="size-3" strokeWidth={3.5} />}
                      </span>
                    )}
                  </span>
                  <span className="text-[13px] font-medium">{GAMES[game].name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </Page>
  )
}

function Fact({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return (
    <div className="flex flex-col justify-center gap-1 px-5 card">
      <span className="flex items-center gap-1.5 text-muted-foreground [&_svg]:size-4">
        {icon}
        {label}
      </span>
      <span className="text-2xl font-semibold tracking-tight">{value}</span>
      <span className="text-muted-foreground">{note}</span>
    </div>
  )
}
