import { Plus, X } from "lucide-react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { Choice } from "@/components/choice"
import { GameIcon } from "@/components/game-icon"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { type Game, GAME_LIST, GAMES } from "@/lib/games"
import { remind } from "@/lib/native"
import { dayKey, INTERVALS, isPaused, startOfDay, timeOn } from "@/lib/plan"
import { cn } from "@/lib/utils"
import { timeText, weekday, weekdayShort } from "@/lib/words"

/** Every half hour of a day, from 5 in the morning on. */
const HALF_HOURS = Array.from(
  { length: 48 },
  (_, index) => `${String(((index >> 1) + 5) % 24).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
)
/** Monday first. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const EVERY = INTERVALS.map((minutes): [string, string] => [
  String(minutes),
  !minutes ? "Never" : minutes < 60 ? `Every ${minutes} minutes` : minutes === 60 ? "Every hour" : `Every ${minutes / 60} hours`,
])

export function Reminders({ settings, now, change }: PageProps) {
  const { days, every, off, times } = settings
  const paused = isPaused(settings, now)
  const dateOf = (day: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + day)
  const text = (time: string) => timeText(timeOn(startOfDay(now), time))
  const setGame = (game: Game, on: boolean) => change({ off: on ? off.filter((other) => other !== game) : [...off, game] })
  const lastOne = off.length === GAME_LIST.length - 1

  return (
    <Page title="Reminders">
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="card">
          <div className="flex h-15 items-center justify-between border-b px-5">
            <span className="font-medium">Remind me</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => void remind()} className="h-8.5 rounded-full px-3.5">
                Show me
              </Button>
              <Button
                variant="secondary"
                onClick={() => change({ paused: paused ? null : dayKey(now) })}
                className={cn("h-8.5 rounded-full px-3.5", paused && "bg-primary text-primary-foreground hover:bg-primary/85")}
              >
                {paused ? "Paused for today" : "Pause for today"}
              </Button>
              <Choice label="Remind me" value={String(every)} options={EVERY} onChange={(choice) => change({ every: Number(choice) })} className="w-44" />
            </div>
          </div>
          <div className="flex min-h-15 items-center justify-between gap-6 px-5 py-3">
            <span className="font-medium">{every ? "Also at" : "At"}</span>
            <div className="flex flex-wrap justify-end gap-2">
              {times.map((time) => (
                <span key={time} className="flex h-8.5 items-center gap-1 rounded-full bg-secondary pr-1.5 pl-3.5 font-medium">
                  {text(time)}
                  <button
                    type="button"
                    aria-label={`Remove ${text(time)}`}
                    onClick={() => change({ times: times.filter((other) => other !== time) })}
                    className="grid size-6 place-items-center rounded-full outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
              <Select value={null} onValueChange={(time) => time && change({ times: [...times, String(time)].sort() })}>
                <SelectTrigger
                  aria-label="Add a time"
                  className="size-8.5! justify-center rounded-full border-0 bg-primary p-0 text-primary-foreground data-placeholder:text-primary-foreground dark:bg-primary dark:hover:bg-primary/85 [&>svg:last-child]:hidden"
                >
                  <Plus />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} align="end" className="max-h-72 rounded-xl backdrop-blur-xl">
                  <SelectGroup>
                    {HALF_HOURS.filter((time) => !times.includes(time)).map((time) => (
                      <SelectItem key={time} value={time}>
                        {text(time)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex h-15 shrink-0 items-center justify-between px-5 card">
          <span className="font-medium">Play on</span>
          <div className="flex gap-1.5">
            {WEEK.map((day) => (
              <button
                key={day}
                type="button"
                aria-label={weekday(dateOf(day))}
                aria-pressed={days[day]}
                onClick={() => change({ days: days.map((on, index) => (index === day ? !on : on)) })}
                className={cn(
                  "h-8.5 w-13 rounded-full font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  days[day] ? "bg-primary text-primary-foreground" : "bg-secondary",
                )}
              >
                {weekdayShort(dateOf(day))}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-5 pt-4 pb-2 card">
          <span className="font-medium">Games that take turns</span>
          <div className="grid flex-1 grid-cols-3 gap-x-8">
            {GAME_LIST.map((game) => {
              const on = !off.includes(game)
              return (
                <label key={game} title={GAMES[game].rule} className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-mark">
                    <GameIcon game={game} className="size-5" />
                  </span>
                  <span className="grid flex-1 leading-snug">
                    <span className="font-medium">{GAMES[game].name}</span>
                    <span className="text-[13px] text-muted-foreground">{GAMES[game].kind === "puzzle" ? "Puzzle" : "Quick"}</span>
                  </span>
                  <Switch
                    aria-label={GAMES[game].name}
                    checked={on}
                    disabled={on && lastOne}
                    onCheckedChange={(on) => setGame(game, on)}
                    className="data-checked:bg-good"
                  />
                </label>
              )
            })}
          </div>
        </div>
      </div>
    </Page>
  )
}
