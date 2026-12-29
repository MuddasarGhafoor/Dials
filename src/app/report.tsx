import { ChevronLeft, ChevronRight, Download, FolderOpen } from "lucide-react"
import { useState } from "react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { scale, steps, Tip, useSize } from "@/app/trend"
import { GameIcon } from "@/components/game-icon"
import { Button } from "@/components/ui/button"
import { GAMES } from "@/lib/games"
import { saveReport, showReport } from "@/lib/native"
import { addDays, dayKey, startOfDay, weekStart } from "@/lib/plan"
import { range } from "@/lib/rules/rings"
import { brief, DAY_PARTS, plural } from "@/lib/stats"
import { type Pair, report, type Report as ReportType } from "@/lib/week"
import { dayText, weekdayShort, whole } from "@/lib/words"

type Saving = { state: "ready" } | { state: "saving" } | { state: "saved" } | { state: "failed"; why: string }

export function Report({ rounds, now }: PageProps) {
  const thisWeek = weekStart(now)
  const [start, setStart] = useState(thisWeek)
  const [saving, setSaving] = useState<Saving>({ state: "ready" })
  const week = report(rounds, start)
  const isLatest = start >= thisWeek
  const isFirst = !rounds.length || start <= weekStart(new Date(rounds[0]!.at))
  const title = `${dayText(start)} - ${dayText(addDays(start, 6))}`

  const move = (weeks: number) => {
    setStart(addDays(start, weeks * 7))
    setSaving({ state: "ready" })
  }
  const save = async () => {
    setSaving({ state: "saving" })
    try {
      await saveReport(`Dials report ${dayKey(start)}`)
      setSaving({ state: "saved" })
    } catch (error) {
      setSaving({ state: "failed", why: String(error) })
    }
  }

  const controls = (
    <div className="flex items-center gap-3">
      {saving.state === "failed" && <span className="font-medium text-destructive">Not saved: {saving.why}</span>}
      <div className="flex items-center rounded-full bg-secondary p-0.5">
        <Button variant="ghost" size="icon-sm" aria-label="Week before" disabled={isFirst} onClick={() => move(-1)} className="rounded-full">
          <ChevronLeft />
        </Button>
        <span className="min-w-30 text-center text-[13px] font-medium">{title}</span>
        <Button variant="ghost" size="icon-sm" aria-label="Week after" disabled={isLatest} onClick={() => move(1)} className="rounded-full">
          <ChevronRight />
        </Button>
      </div>
      {saving.state === "saved" ? (
        <Button variant="secondary" onClick={() => void showReport()} className="w-36 rounded-full font-semibold">
          <FolderOpen />
          In Downloads
        </Button>
      ) : (
        <Button onClick={() => void save()} disabled={saving.state === "saving" || !week.rounds.now} className="w-36 rounded-full font-semibold">
          <Download />
          Save as PDF
        </Button>
      )}
    </div>
  )

  return (
    <Page title="Weekly report" controls={controls}>
      <h1 className="mb-5 hidden text-2xl font-semibold print:block">Dials, {title}</h1>
      <div className="grid flex-1 grid-rows-[auto_minmax(13rem,1fr)_auto] gap-3 print:grid-rows-[auto_240px_auto]">
        <div className="grid grid-cols-3 gap-3">
          <Fact name="Rounds" pair={week.rounds} />
          <Fact name="Minutes played" pair={week.minutes} />
          <Fact name="Days on goal" pair={week.goalDays} />
        </div>
        <div className="grid min-h-0 grid-cols-[1.35fr_1fr] gap-3">
          <DaysChart week={week} today={startOfDay(now)} />
          <Parts week={week} />
        </div>
        <Bests week={week} />
      </div>
    </Page>
  )
}

function Fact({ name, pair }: { name: string; pair: Pair<number> }) {
  return (
    <div className="grid gap-1 px-5 py-3.5 card">
      <span className="text-muted-foreground">{name}</span>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight">{pair.now}</span>
        <span className="text-[13px] text-muted-foreground">Week before {pair.before}</span>
      </span>
    </div>
  )
}

const EDGE = { top: 8, bottom: 24, left: 26 }

function DaysChart({ week, today }: { week: ReportType; today: Date }) {
  const [box, { width, height }] = useSize()
  const [pointed, setPointed] = useState<number | null>(null)
  const { top, step } = scale(Math.max(...week.days.flatMap(({ now, before }) => [now, before]), 3))
  const inside = { width: width - EDGE.left, height: height - EDGE.top - EDGE.bottom }
  const slot = inside.width / 7
  const bar = Math.min(26, slot / 3)
  const y = (value: number) => EDGE.top + inside.height * (1 - value / top)
  /** Round at the top, square on the line it stands on. */
  const shape = (x: number, value: number) => {
    const r = Math.min(4, (height - EDGE.bottom - y(value)) / 2)
    return `M${x},${y(0)}V${y(value) + r}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}V${y(0)}z`
  }
  const summary = week.days.map(({ now, before }, day) => `${weekdayShort(addDays(week.start, day))} ${now}, week before ${before}`)

  return (
    <div className="flex min-h-0 flex-col px-5 pt-3.5 pb-3 card">
      <div className="flex items-center justify-between text-muted-foreground">
        <span>Rounds a day</span>
        <span className="flex gap-4 text-[13px]">
          <span className="flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-mark" />
            Week
          </span>
          <span className="flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-past" />
            Week before
          </span>
        </span>
      </div>
      <div
        ref={box}
        role="img"
        aria-label={`Rounds a day. ${summary.join("; ")}`}
        onPointerMove={(event) => {
          const along = event.clientX - event.currentTarget.getBoundingClientRect().left - EDGE.left
          setPointed(Math.min(6, Math.max(0, Math.floor(along / slot))))
        }}
        onPointerLeave={() => setPointed(null)}
        className="relative min-h-0 flex-1"
      >
        {width > 0 && (
          <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full fill-muted-foreground text-xs">
            {steps(top, step).map((value) => (
              <g key={value}>
                <line x1={EDGE.left} x2={width} y1={y(value)} y2={y(value)} className="stroke-border" />
                <text x={EDGE.left - 10} y={y(value) + 4} textAnchor="end">
                  {value}
                </text>
              </g>
            ))}
            {week.days.map(({ now, before }, day) => {
              const middle = EDGE.left + slot * (day + 0.5)
              const date = addDays(week.start, day)
              const isToday = date.getTime() === today.getTime()
              return (
                <g key={day} opacity={pointed === null || pointed === day ? 1 : 0.55}>
                  {before > 0 && <path d={shape(middle - bar - 1, before)} className="fill-past" />}
                  {now > 0 && <path d={shape(middle + 1, now)} className="fill-mark" />}
                  <text x={middle} y={height - 5} textAnchor="middle" className={isToday ? "fill-foreground font-semibold" : ""}>
                    {weekdayShort(date)}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
        {pointed !== null && (
          <Tip x={EDGE.left + slot * (pointed + 0.5) + (pointed > 3 ? -bar : bar)} y={EDGE.top + inside.height / 2} width={width}>
            <strong className="font-semibold">{plural(week.days[pointed]!.now, "round")}</strong>
            <span className="text-muted-foreground">Week before {week.days[pointed]!.before}</span>
          </Tip>
        )}
      </div>
    </div>
  )
}

const BESTS = "grid grid-cols-[minmax(0,1fr)_3rem_4rem_5.75rem] items-center border-b whitespace-nowrap [&>*+*]:text-right"

/** Two games side by side, where there is room. */
function Bests({ week }: { week: ReportType }) {
  return (
    <div role="table" aria-label="Best rounds" className="@container min-h-44 px-5 pt-1.5 pb-2.5 card">
      <div className="grid gap-x-8 @[620px]:grid-cols-2">
        {week.games.slice(0, 2).map(({ game }, column) => (
          <div key={game} role="row" className={`${BESTS} h-8 text-[13px] text-muted-foreground ${column ? "@max-[620px]:hidden" : ""}`}>
            {["Best rounds", "Rounds", "Week", "Week before"].map((name) => (
              <span key={name} role="columnheader">
                {name}
              </span>
            ))}
          </div>
        ))}
        {week.games.length === 1 && <span className="@max-[620px]:hidden" />}
        {week.games.map(({ game, level, rounds, best }) => (
          <div key={game} role="row" className={`${BESTS} h-9 print:break-inside-avoid`}>
            <span role="cell" className="flex items-center gap-2">
              <GameIcon game={game} className="size-5" />
              {GAMES[game].name}
              {game === "rings" && <span className="text-muted-foreground">{range(level)}</span>}
            </span>
            <span role="cell">{rounds.now}</span>
            <span role="cell" className="font-semibold">
              {best.now ? brief(best.now) : "-"}
            </span>
            <span role="cell">{best.before ? brief(best.before) : "-"}</span>
          </div>
        ))}
      </div>
      {!week.games.length && <span className="grid h-40 place-items-center font-medium">No rounds in these weeks</span>}
    </div>
  )
}

function Parts({ week: { parts } }: { week: ReportType }) {
  const highest = Math.max(...(parts ?? []).map(({ index }) => index), 1)
  return (
    <div className="flex min-h-0 flex-col px-5 pt-3.5 pb-3 card">
      <span className="flex h-6 justify-between gap-2 text-[13px] whitespace-nowrap text-muted-foreground">
        <span>Best time of day</span>
        {parts && <span>Average 100</span>}
      </span>
      {parts ? (
        <ul className="grid flex-1 items-center print:min-h-36">
          {parts.map(({ rounds, index }, part) => (
            <li key={part} title={DAY_PARTS[part]!.hours} className="grid grid-cols-[76px_1fr] items-center print:break-inside-avoid">
              <span>{DAY_PARTS[part]!.name}</span>
              {rounds ? (
                <span className="flex items-center gap-2">
                  <i className="h-3.5 rounded-r-[4px] bg-mark" style={{ width: `calc((100% - 34px) * ${index / highest})` }} />
                  <b className={index === highest ? "font-semibold" : "font-normal"}>{whole(index)}</b>
                </span>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <span className="grid flex-1 place-items-center pb-6 font-medium">No rounds this week</span>
      )}
    </div>
  )
}
