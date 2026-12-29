// The settings, and what they say about today: which game, when to ask for it, the goal and the streak.

import { type Game, GAME_LIST, GAMES, isGame, type Round } from "./games.ts"
import { LEVELS, type Level } from "./rules/rings.ts"

export type Theme = "auto" | "light" | "dark"

export interface Settings {
  /** Rounds a day. */
  goal: number
  /** The games that do not take turns. */
  off: Game[]
  /** Whether each weekday is for playing, starting with Sunday. */
  days: boolean[]
  /** Minutes between two reminders, 0 for none. */
  every: number
  /** Set times for reminders as "HH:MM", in order. */
  times: string[]
  /** The day the reminders are paused on, as "2026-12-29". */
  paused: string | null
  theme: Theme
  level: Level
  /** Whether the games play notes. */
  sound: boolean
}

export const MAX_GOAL = 10
export const INTERVALS = [0, 15, 30, 60, 120, 180]

export const DEFAULTS: Settings = {
  goal: 3,
  off: [],
  days: Array(7).fill(true),
  every: 60,
  times: [],
  paused: null,
  theme: "auto",
  level: 25,
  sound: true,
}

/** Takes whatever is saved and falls back to the defaults for anything missing or odd. */
export function readSettings(saved: unknown): Settings {
  const found = (typeof saved === "object" && saved ? saved : {}) as Partial<Record<keyof Settings, unknown>>
  const { goal, off, days, every, times, paused, theme, level, sound } = found
  return {
    goal: Number.isInteger(goal) && Number(goal) >= 1 && Number(goal) <= MAX_GOAL ? Number(goal) : DEFAULTS.goal,
    off: Array.isArray(off) ? off.filter(isGame) : DEFAULTS.off,
    // Older versions saved the game of each day, and nothing for a day off.
    days: Array.isArray(days) && days.length === 7 ? days.map(Boolean) : DEFAULTS.days,
    every: INTERVALS.find((minutes) => minutes === every) ?? DEFAULTS.every,
    times: Array.isArray(times)
      ? [...new Set(times.filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time))))].sort()
      : DEFAULTS.times,
    paused: typeof paused === "string" ? paused : null,
    theme: theme === "light" || theme === "dark" ? theme : "auto",
    level: LEVELS.find((value) => value === level) ?? DEFAULTS.level,
    sound: typeof sound === "boolean" ? sound : DEFAULTS.sound,
  }
}

// ---------- days ----------

/** The start of a day some days away. Counting in days keeps this right when the clocks change. */
export const addDays = (day: Date, count: number): Date =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + count)

export const startOfDay = (day: Date): Date => addDays(day, 0)

/** The Monday the week of a day starts with. */
export const weekStart = (day: Date): Date => addDays(day, -((day.getDay() + 6) % 7))

/** A day as "2026-12-29", the same everywhere. */
export const dayKey = (day: Date): string =>
  [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, "0")).join("-")

const playsOn = (settings: Settings, day: Date): boolean => settings.days[day.getDay()] ?? true

export function roundsByDay(rounds: Round[]): (day: Date) => Round[] {
  const days = Map.groupBy(rounds, (round) => dayKey(new Date(round.at)))
  return (day) => days.get(dayKey(day)) ?? []
}

/** Past days are held to the goal they were played with. */
export const metGoal = (played: Round[]): boolean => played.length > 0 && played.length >= played.at(-1)!.goal

export interface Streak {
  current: number
  longest: number
  /** Whether a missed day this week was already let through. */
  freeUsed: boolean
}

/**
 * Days in a row that met the goal. Today only counts once it does, and days off are passed over.
 * One missed day a week is free: it does not count, but it does not end the streak either.
 */
export function streak(rounds: Round[], settings: Settings, now: Date): Streak {
  if (!rounds.length) return { current: 0, longest: 0, freeUsed: false }
  const on = roundsByDay(rounds)
  const today = startOfDay(now)
  let current = 0
  let longest = 0
  /** The week whose free day is gone. */
  let used = 0
  for (let day = startOfDay(new Date(rounds[0]!.at)); day <= today; day = addDays(day, 1)) {
    const played = on(day)
    const isToday = day.getTime() === today.getTime()
    const met = isToday ? played.length >= settings.goal : metGoal(played)
    if (met) current++
    else if (!isToday && playsOn(settings, day) && current) {
      const week = weekStart(day).getTime()
      if (used === week) current = 0
      used = week
    }
    longest = Math.max(longest, current)
  }
  return { current, longest, freeUsed: current > 0 && used === weekStart(today).getTime() }
}

// ---------- the games ----------

/** The one that was not played for the longest time, so the games stay mixed however they are started. */
export function nextGame(rounds: Round[], settings: Settings): Game {
  const last = new Map(rounds.map((round) => [round.game, round.at]))
  const turns = GAME_LIST.filter((game) => !settings.off.includes(game))
  return (turns.length ? turns : GAME_LIST).toSorted((one, other) => (last.get(one) ?? 0) - (last.get(other) ?? 0))[0]!
}

/** Whether today's board of a puzzle is still to be solved. */
export function dailyOpen(rounds: Round[], game: Game, now: Date): boolean {
  const day = dayKey(now)
  return GAMES[game].kind === "puzzle" && !rounds.some((round) => round.game === game && round.daily === day)
}

// ---------- set times and reminders ----------

export function timeOn(day: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes)
}

export const isPaused = (settings: Settings, now: Date): boolean => settings.paused === dayKey(now)

export interface Today {
  /** The game whose turn it is, or nothing on a day off. */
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
  const game = playsOn(settings, now) ? nextGame(rounds, settings) : null
  const times = settings.times.map((time) => timeOn(now, time))
  const open = game !== null && played.length < settings.goal && !isPaused(settings, now)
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
  if (!playsOn(settings, now) || isPaused(settings, now)) return false
  if (settings.every && now.getTime() - since >= settings.every * 60_000) return true
  return settings.times.some((time) => {
    const at = timeOn(now, time).getTime()
    return at > since && at <= now.getTime()
  })
}
