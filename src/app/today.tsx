import { Flame, Play as PlayIcon, Trophy } from "lucide-react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { PaceChart } from "@/app/pace-chart"
import { GoalRing } from "@/components/goal-ring"
import { LevelPicker } from "@/components/level-picker"
import { RestingDial } from "@/components/resting-dial"
import { Button } from "@/components/ui/button"
import { range } from "@/lib/game"
import { openPlay } from "@/lib/native"
import { streak, today } from "@/lib/plan"
import { best, clock, plural } from "@/lib/stats"
import { timeText } from "@/lib/words"

export function Today({ rounds, settings, now, change }: PageProps) {
  const { level } = settings
  const day = today(rounds, settings, now)
  const inARow = streak(rounds, settings, now)
  const played = rounds.filter((round) => round.level === level)
  const top = best(played)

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
    <Page title="Today" controls={<LevelPicker level={level} onChange={(level) => change({ level })} />}>
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1.35fr)_minmax(0,1fr)] gap-3">
        <div className="grid min-h-0 grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3">
          <div className="grid min-h-0 place-items-center p-4 card [container-type:size]">
            <RestingDial key={level} level={level} className="w-[min(100cqw,100cqh)]">
              <div className="grid justify-items-center gap-2.5">
                <span className="font-medium">{range(level)}</span>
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
            <Fact icon={<Flame />} label="Streak" value={plural(inARow.current, "day")} note={`Longest ${inARow.longest}`} />
            <Fact
              icon={<Trophy />}
              label={top && !top.cleared ? "Furthest" : "Best time"}
              value={!top ? "None yet" : top.cleared ? clock(top.ms) : `${top.found} of ${top.level}`}
              note={range(level)}
            />
          </div>
        </div>
        <div className="flex min-h-0 flex-col px-5 pt-4 pb-3 card">
          <span className="text-muted-foreground">Numbers found per minute</span>
          <PaceChart rounds={played} />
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
