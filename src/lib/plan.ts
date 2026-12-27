// The settings, and what they say about today: which game, when to ask for it, the goal and the streak.

import { LEVELS, type Level, type Round } from "./game.ts"

/** Every game Dials knows. A new game gets a line here. */
export const GAMES = { rings: "Rings" } as const
export type Game = keyof typeof GAMES

export type Theme = "auto" | "light" | "dark"

export interface Settings {
  /** Rounds a day. */
  goal: number
  /** The game of each weekday, starting with Sunday. Nothing on a day off. */
  days: (Game | null)[]
  /** Minutes between two reminders, 0 for none. */
  every: number
  /** Set times for reminders as "HH:MM", in order. */
  times: string[]
  theme: Theme
  level: Level
}

export const MAX_GOAL = 10
export const INTERVALS = [0, 15, 30, 60, 120, 180]

export const DEFAULTS: Settings = {
  goal: 3,
  days: Array(7).fill("rings"),
  every: 60,
  times: [],
  theme: "auto",
  level: 25,
}

/** Takes whatever is saved and falls back to the defaults for anything missing or odd. */
export function readSettings(saved: unknown): Settings {
  const found = (typeof saved === "object" && saved ? saved : {}) as Partial<Record<keyof Settings, unknown>>
  const { goal, days, every, times, theme, level } = found
  return {
    goal: Number.isInteger(goal) && Number(goal) >= 1 && Number(goal) <= MAX_GOAL ? Number(goal) : DEFAULTS.goal,
    days:
      Array.isArray(days) && days.length === 7
        ? days.map((game) => (typeof game === "string" && game in GAMES ? (game as Game) : null))
        : DEFAULTS.days,
    every: INTERVALS.find((minutes) => minutes === every) ?? DEFAULTS.every,
    times: Array.isArray(times)
      ? [...new Set(times.filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time))))].sort()
      : DEFAULTS.times,
    theme: theme === "light" || theme === "dark" ? theme : "auto",
    level: LEVELS.find((value) => value === level) ?? DEFAULTS.level,
  }
}

export const gameOn = (settings: Settings, day: Date): Game | null => settings.days[day.getDay()] ?? null

// ---------- days ----------

/** The start of a day some days away. Counting in days keeps this right when the clocks change. */
export const addDays = (day: Date, count: number): Date =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + count)

export const startOfDay = (day: Date): Date => addDays(day, 0)

const dayKey = (day: Date): string => `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`

export function roundsByDay(rounds: Round[]): (day: Date) => Round[] {
  const days = Map.groupBy(rounds, (round) => dayKey(new Date(round.at)))
  return (day) => days.get(dayKey(day)) ?? []
}

/** Past days are held to the goal they were played with. */
export const metGoal = (played: Round[]): boolean => played.length > 0 && played.length >= played.at(-1)!.goal

export interface Streak {
  current: number
  longest: number
}

/** Days in a row that met the goal. Today only counts once it does, and days off are passed over. */
export function streak(rounds: Round[], settings: Settings, now: Date): Streak {
  if (!rounds.length) return { current: 0, longest: 0 }
  const on = roundsByDay(rounds)
  const today = startOfDay(now)
  let current = 0
  let longest = 0
  for (let day = startOfDay(new Date(rounds[0]!.at)); day <= today; day = addDays(day, 1)) {
    const played = on(day)
    const isToday = day.getTime() === today.getTime()
    const met = isToday ? played.length >= settings.goal : metGoal(played)
    if (met) current++
    else if (!isToday && gameOn(settings, day)) current = 0
    longest = Math.max(longest, current)
  }
  return { current, longest }
}

// ---------- set times and reminders ----------

export function timeOn(day: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes)
}

export interface Today {
  game: Game | null
  done: number
  goal: number
  /** A set time has come and nothing was played since. */
  due: boolean
  /** The next set time today, unless the goal is met. */
  next: Date | null
}

export function today(rounds: Round[], settings: Settings, now: Date): Today {
  const played = roundsByDay(rounds)(now)
  const game = gameOn(settings, now)
  const times = settings.times.map((time) => timeOn(now, time))
  const open = game !== null && played.length < settings.goal
  const latest = times.findLast((time) => time <= now)
  return {
    game,
    done: played.length,
    goal: settings.goal,
    due: open && latest !== undefined && !played.some((round) => round.at >= latest.getTime()),
    next: (open && times.find((time) => time > now)) || null,
  }
}

/** Whether to ask for a round now, when `since` was the last one, the last reminder or when the computer was opened. */
export function reminderDue(settings: Settings, since: number, now: Date): boolean {
  if (!gameOn(settings, now)) return false
  if (settings.every && now.getTime() - since >= settings.every * 60_000) return true
  return settings.times.some((time) => {
    const at = timeOn(now, time).getTime()
    return at > since && at <= now.getTime()
  })
}
