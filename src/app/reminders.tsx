import { Plus, X } from "lucide-react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { remind } from "@/lib/native"
import { type Game, GAMES, INTERVALS, startOfDay, timeOn } from "@/lib/plan"
import { timeText, weekday } from "@/lib/words"

/** Every half hour of a day, from 5 in the morning on. */
const HALF_HOURS = Array.from(
  { length: 48 },
  (_, index) => `${String(((index >> 1) + 5) % 24).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
)
/** Monday first. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const OFF = "off"
const EVERY = Object.fromEntries(
  INTERVALS.map((minutes) => [
    String(minutes),
    !minutes ? "Never" : minutes < 60 ? `Every ${minutes} minutes` : minutes === 60 ? "Every hour" : `Every ${minutes / 60} hours`,
  ]),
)
const CHOICES: Record<string, string> = { ...GAMES, [OFF]: "Day off" }

export function Reminders({ settings, now, change }: PageProps) {
  const { days, every, times } = settings
  const nameOf = (day: number) => weekday(new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + day))
  const text = (time: string) => timeText(timeOn(startOfDay(now), time))
  const setDay = (day: number, choice: string) =>
    change({ days: days.map((game, index) => (index === day ? (choice === OFF ? null : (choice as Game)) : game)) })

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
              <Select value={String(every)} onValueChange={(choice) => change({ every: Number(choice) })} items={EVERY}>
                <SelectTrigger aria-label="Remind me" className="w-44 rounded-full pl-3.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} align="end" className="rounded-xl backdrop-blur-xl">
                  <SelectGroup>
                    {INTERVALS.map((minutes) => (
                      <SelectItem key={minutes} value={String(minutes)}>
                        {EVERY[minutes]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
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

        <div className="flex flex-1 flex-col card">
          {WEEK.map((day) => (
            <div key={day} className="flex flex-1 items-center justify-between border-b px-5 last:border-0">
              <span className="font-medium">{nameOf(day)}</span>
              <Select value={days[day] ?? OFF} onValueChange={(choice) => setDay(day, String(choice))} items={CHOICES}>
                <SelectTrigger aria-label={nameOf(day)} className="w-32 rounded-full pl-3.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} align="end" className="rounded-xl backdrop-blur-xl">
                  <SelectGroup>
                    {Object.entries(CHOICES).map(([value, name]) => (
                      <SelectItem key={value} value={value}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </div>
    </Page>
  )
}
