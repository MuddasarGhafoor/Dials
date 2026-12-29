import { useState } from "react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { Trend } from "@/app/trend"
import { Choice } from "@/components/choice"
import { LevelPicker } from "@/components/level-picker"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { alike, type Game, GAME_LIST, GAMES, levelOf, type Round } from "@/lib/games"
import { openPlay } from "@/lib/native"
import { range } from "@/lib/rules/rings"
import { average, averageText, best, clock, pace, plural, score } from "@/lib/stats"
import { dayText, timeText, whole } from "@/lib/words"

type Column = [name: string, text: (round: Round) => string]

const BY_NAME = GAME_LIST.toSorted((one, other) => GAMES[one].name.localeCompare(GAMES[other].name))

const DAILY: Column = ["Daily puzzle", ({ daily }) => (daily ? "Yes" : "-")]
const WRONG: Column = ["Wrong clicks", ({ mistakes }) => String(mistakes)]
const TIME: Column = ["Time", ({ ms }) => clock(ms)]

function columnsOf(game: Game): Column[] {
  const { kind, unit } = GAMES[game]
  if (game === "rings") {
    return [["Found", ({ found, level }) => `${found} of ${level}`], TIME, ["A minute", (round) => whole(pace(round))], WRONG]
  }
  if (!unit) return [TIME, DAILY]
  return [["Result", score], TIME, ...(game === "ink" ? [WRONG] : kind === "puzzle" ? [DAILY] : [])]
}

export function Rounds({ rounds, settings, change }: PageProps) {
  const [game, setGame] = useState<Game>(() => rounds.at(-1)?.game ?? "rings")
  const [level, setLevel] = useState(settings.level)
  const { name, kind, chart } = GAMES[game]
  const isRings = game === "rings"
  const played = alike(rounds, game, levelOf(game, level))
  const top = best(played)
  const columns = columnsOf(game)
  const style = { gridTemplateColumns: `1.6fr repeat(${columns.length}, 1fr)` }

  const play = () => {
    if (isRings && level !== settings.level) change({ level })
    void openPlay(game)
  }
  const facts = [
    ["Rounds", String(played.length)],
    ["Best", top ? score(top) : "-"],
    [isRings ? "Numbers a minute" : "Average", averageText(game, played)],
    isRings || game === "ink"
      ? ["Wrong per round", average(played.map(({ mistakes }) => mistakes)).toFixed(1)]
      : kind === "puzzle"
        ? ["Daily puzzles", String(played.filter(({ daily }) => daily).length)]
        : ["Minutes played", whole(played.reduce((sum, { ms }) => sum + ms, 0) / 60_000)],
  ] as const

  const controls = (
    <div className="flex items-center gap-2">
      {isRings && <LevelPicker level={level} onChange={setLevel} />}
      <Choice label="Game" value={game} options={BY_NAME.map((game) => [game, GAMES[game].name])} onChange={setGame} className="w-28" />
      <Button onClick={play} className="rounded-full px-4 font-semibold">
        Play
      </Button>
    </div>
  )

  return (
    <Page title="Rounds" controls={controls} tall>
      {!played.length ? (
        <div className="grid flex-1 place-content-center justify-items-center gap-4 card">
          <span className="text-base font-medium">
            No rounds of {name}
            {isRings && ` ${range(level)}`} yet
          </span>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <dl className="grid shrink-0 grid-cols-4 gap-3">
            {facts.map(([label, value]) => (
              <div key={label} className="grid gap-1 px-5 py-3.5 card">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex h-44 shrink-0 flex-col px-5 pt-3.5 pb-3 card">
            <span className="text-muted-foreground">{chart}</span>
            <Trend key={game} game={game} rounds={played} />
          </div>
          <div role="table" aria-label={plural(played.length, `round of ${name}`, `rounds of ${name}`)} className="flex min-h-0 flex-1 flex-col card">
            <div role="row" style={style} className="grid h-10 shrink-0 items-center border-b px-5 text-[13px] text-muted-foreground [&>*+*]:text-right">
              {["When", ...columns.map(([name]) => name)].map((name) => (
                <span key={name} role="columnheader">
                  {name}
                </span>
              ))}
            </div>
            <ScrollArea className="min-h-0 flex-1">
              {played.toReversed().map((round) => (
                <div key={round.at} role="row" style={style} className="grid h-10 items-center border-b px-5 last:border-0 [&>*+*]:text-right">
                  <span role="cell">
                    {dayText(round.at)}, {timeText(round.at)}
                  </span>
                  {columns.map(([name, text]) => (
                    <span key={name} role="cell">
                      {text(round)}
                    </span>
                  ))}
                </div>
              ))}
            </ScrollArea>
          </div>
        </div>
      )}
    </Page>
  )
}
