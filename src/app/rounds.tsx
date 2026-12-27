import { useState } from "react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { LevelPicker } from "@/components/level-picker"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { range } from "@/lib/game"
import { openPlay } from "@/lib/native"
import { average, clock, pace } from "@/lib/stats"
import { dayText, timeText, whole } from "@/lib/words"

const COLUMNS = "grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr] items-center px-5"

export function Rounds({ rounds, settings, change }: PageProps) {
  const [level, setLevel] = useState(settings.level)
  const played = rounds.filter((round) => round.level === level)
  const play = () => {
    if (level !== settings.level) change({ level })
    void openPlay()
  }
  const facts = [
    ["Rounds", String(played.length)],
    ["Cleared", String(played.filter((round) => round.cleared).length)],
    ["Numbers a minute", whole(average(played.map(pace)))],
    ["Wrong per round", average(played.map((round) => round.mistakes)).toFixed(1)],
  ]

  return (
    <Page title="Rounds" controls={<LevelPicker level={level} onChange={setLevel} />}>
      {played.length === 0 ? (
        <div className="grid flex-1 place-content-center justify-items-center gap-4 card">
          <span className="text-base font-medium">No rounds of {range(level)} yet</span>
          <Button onClick={play} className="h-9 rounded-full px-5 font-semibold">
            Play
          </Button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <dl className="grid shrink-0 grid-cols-4 gap-3">
            {facts.map(([label, value]) => (
              <div key={label} className="grid gap-1 px-5 py-4 card">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
          <div role="table" aria-label={`Rounds of ${range(level)}`} className="flex min-h-0 flex-1 flex-col card">
            <div role="row" className={`${COLUMNS} h-10 shrink-0 border-b text-[13px] text-muted-foreground [&>*+*]:text-right`}>
              {["When", "Found", "Time", "A minute", "Wrong clicks"].map((name) => (
                <span key={name} role="columnheader">
                  {name}
                </span>
              ))}
            </div>
            <ScrollArea className="min-h-0 flex-1">
              {played.toReversed().map((round) => (
                <div key={round.at} role="row" className={`${COLUMNS} h-10 border-b last:border-0 [&>*+*]:text-right`}>
                  <span role="cell">
                    {dayText(round.at)}, {timeText(round.at)}
                  </span>
                  <span role="cell">
                    {round.found} of {round.level}
                  </span>
                  <span role="cell">{clock(round.ms)}</span>
                  <span role="cell">{whole(pace(round))}</span>
                  <span role="cell">{round.mistakes}</span>
                </div>
              ))}
            </ScrollArea>
          </div>
        </div>
      )}
    </Page>
  )
}
